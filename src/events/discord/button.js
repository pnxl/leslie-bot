const { Events, ComponentType } = require("discord.js");
const print = require("../../helpers/print");
const { buildQueuePage } = require("../../commands/queue/list");
const { buildNowPlayingMessage } = require("../../helpers/nowPlayingEmbed");
const { updateBotPresence } = require("../../helpers/presenceManager");
// Adjust this path if your inactivity timer helper lives elsewhere
const {
  startInactivityTimer,
  clearInactivityTimer,
} = require("../../helpers/inactivityTimer");

/**
 * Safely calls interaction.update() without crashing on deleted messages (10008)
 * or expired interactions (10062).
 */
async function safeUpdate(interaction, payload) {
  try {
    return await interaction.update(payload);
  } catch (error) {
    if (error.code === 10008 || error.code === 10062) {
      print.debug(
        `Ignored stale/deleted message interaction (${error.code}) in guild ${interaction.guild?.name}.`,
      );
      return null;
    }
    throw error;
  }
}

module.exports = {
  name: Events.InteractionCreate,
  once: false,

  async execute(interaction) {
    if (!interaction.isButton()) return;
    if (!interaction.customId.startsWith("music_")) return;

    const client = interaction.client;
    const player = client.lavalink.getPlayer(interaction.guild.id);

    if (!player || !player.queue.current) {
      print.debug(
        `User ${interaction.user.tag} tried to interact with a music button in guild ${interaction.guild.name}, but there was nothing playing.`,
      );
      return interaction
        .reply({
          content: "there is nothing playing right now!",
          ephemeral: true,
        })
        .catch(() => null);
    }

    // Allow anyone to view the queue ephemerally without needing to be in VC
    if (interaction.customId === "music_queue") {
      let currentPage = 0;
      const initial = buildQueuePage(player, currentPage);

      const replyMsg = await interaction
        .reply({
          embeds: initial.embeds,
          components: initial.components,
          ephemeral: true,
          fetchReply: true,
        })
        .catch(() => null);

      if (!replyMsg || initial.totalPages <= 1) return;

      const collector = replyMsg.createMessageComponentCollector({
        componentType: ComponentType.Button,
        time: 60_000,
      });

      collector.on("collect", async (btnInt) => {
        const activePlayer = client.lavalink.getPlayer(interaction.guild.id);
        if (!activePlayer || !activePlayer.queue.current) {
          collector.stop();
          return safeUpdate(btnInt, {
            content: "the queue has ended!",
            embeds: [],
            components: [],
          });
        }

        if (btnInt.customId === "queue_prev") {
          currentPage = Math.max(0, currentPage - 1);
        } else if (btnInt.customId === "queue_next") {
          currentPage += 1;
        }

        const updated = buildQueuePage(activePlayer, currentPage);
        await safeUpdate(btnInt, {
          embeds: updated.embeds,
          components: updated.components,
        });
      });

      collector.on("end", async () => {
        await interaction.editReply({ components: [] }).catch(() => null);
      });

      return;
    }

    // Guard against clicks on outdated Now Playing messages
    // (Matches if you store the message on player.nowPlayingMessage or player.get("nowPlayingMessage"))
    const activeMsg = player.nowPlayingMessage;
    if (activeMsg && activeMsg.id !== interaction.message.id) {
      return interaction
        .reply({
          content: "this player message is outdated—use the latest one below!",
          ephemeral: true,
        })
        .catch(() => null);
    }

    // All other buttons require being in the same voice channel
    const memberChannel = interaction.member?.voice?.channel;

    if (!memberChannel || memberChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${interaction.user.tag} tried to interact with a music button in guild ${interaction.guild.name}, but is not in the correct voice channel.`,
      );
      return interaction
        .reply({
          content:
            "you must be in the same voice channel as me to control playback!",
          ephemeral: true,
        })
        .catch(() => null);
    }

    switch (interaction.customId) {
      case "music_pause_resume": {
        if (player.paused) {
          await player.resume();
          updateBotPresence(client);
          clearInactivityTimer(player);
        } else {
          await player.pause();
          updateBotPresence(client);
          startInactivityTimer(player, client, "playback was paused");
        }

        const updated = await buildNowPlayingMessage(
          player,
          player.queue.current,
          player.position,
        );
        await safeUpdate(interaction, updated);

        print.debug(
          `User ${interaction.user.tag} ${player.paused ? "paused" : "resumed"} playback in guild ${interaction.guild.name}.`,
        );
        return interaction.channel.send(
          `${player.paused ? "paused" : "resumed"} the current song!\n-# (requested by ${interaction.user.displayName})`,
        );
      }

      case "music_skip": {
        if (player.queue.tracks.length === 0) {
          const updated = await buildNowPlayingMessage(
            player,
            player.queue.current,
            player.position,
          );
          await safeUpdate(interaction, updated);
          print.debug(
            `User ${interaction.user.tag} tried to skip songs in guild ${interaction.guild.name}, but there are no more songs in the queue.`,
          );
          return interaction.followUp({
            content: "there are no more songs in the queue to skip to!",
            ephemeral: true,
          });
        }

        const skippedTrack = player.queue.current;
        // Acknowledge/clear buttons BEFORE skipping so trackStart doesn't delete the message first
        await safeUpdate(interaction, { components: [] });
        await player.skip();

        print.debug(
          `User ${interaction.user.tag} skipped the current song in guild ${interaction.guild.name}.`,
        );
        return interaction.channel.send(
          `skipped **${skippedTrack.info.title}** by **${skippedTrack.info.author}**!\n-# (requested by ${interaction.user.displayName})`,
        );
      }

      case "music_stop": {
        // Clear buttons BEFORE destroying so playerDestroy doesn't delete the message first
        await safeUpdate(interaction, { components: [] });
        await player.destroy();
        updateBotPresence(client);

        print.debug(
          `User ${interaction.user.tag} stopped playback and disconnected the bot from the voice channel in guild ${interaction.guild.name}.`,
        );
        return interaction.channel.send(
          `i've stopped playback and left the channel—see you later! 👋\n-# (requested by ${interaction.user.displayName})`,
        );
      }

      case "music_loop": {
        const modes = ["off", "track", "queue"];
        const nextMode =
          modes[(modes.indexOf(player.repeatMode) + 1) % modes.length];
        await player.setRepeatMode(nextMode);

        const updated = await buildNowPlayingMessage(
          player,
          player.queue.current,
          player.position,
        );
        print.debug(
          `User ${interaction.user.tag} changed the repeat mode to ${nextMode} in guild ${interaction.guild.name}.`,
        );
        return safeUpdate(interaction, updated);
      }

      case "music_radio": {
        player.autoplay = !player.autoplay;

        const updated = await buildNowPlayingMessage(
          player,
          player.queue.current,
          player.position,
        );
        print.debug(
          `User ${interaction.user.tag} ${
            player.autoplay ? "enabled" : "disabled"
          } radio mode in guild ${interaction.guild.name}.`,
        );
        return safeUpdate(interaction, updated);
      }
    }
  },
};
