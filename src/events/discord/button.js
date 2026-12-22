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
const {
  cleanTrackTitle,
  paginateLyrics,
  fetchLyricsFromLrclib,
} = require("../../commands/fun/lyrics");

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

    if (!client.lavalink?.useable) {
      // Acknowledge silently without replying or crashing
      return interaction.deferUpdate().catch(() => null);
    }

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

    // Allow anyone to view the lyrics ephemerally without needing to be in VC
    if (interaction.customId === "music_lyrics") {
      const currentTrack = player.queue.current;
      await interaction.deferReply({ ephemeral: true }).catch(() => null);

      const cleanedTitle = cleanTrackTitle(
        currentTrack.info.title,
        currentTrack.info.author,
      );
      const cleanedAuthor = currentTrack.info.author
        .replace(/\s*-\s*Topic$/i, "")
        .trim();

      try {
        const match = await fetchLyricsFromLrclib({
          title: cleanedTitle,
          author: cleanedAuthor,
          durationMs: currentTrack.info.duration,
          rawQuery: `${cleanedTitle} ${cleanedAuthor}`,
        });

        if (!match) {
          return interaction.editReply(
            `i couldn't find any lyrics for **${cleanedTitle}** by **${cleanedAuthor}**!`,
          );
        }

        const displayTitle = cleanTrackTitle(match.trackName, match.artistName);

        if (match.instrumental) {
          const instEmbed = new EmbedBuilder()
            .setAuthor({ name: "lyrics viewer" })
            .setTitle(`${displayTitle} – ${match.artistName}`)
            .setDescription("*this track is an instrumental*")
            .setColor(currentTrack._embedColor || 0xfcfc80);

          return interaction.editReply({ embeds: [instEmbed] });
        }

        const plainText = match.plainLyrics;
        if (!plainText) {
          return interaction.editReply(
            `i couldn't find any plain lyrics for **${displayTitle}** by **${match.artistName}** :(`,
          );
        }

        const pages = paginateLyrics(plainText, 1800);
        let currentPage = 0;

        const buildEmbed = (pageIdx) =>
          new EmbedBuilder()
            .setAuthor({ name: "lyrics viewer" })
            .setTitle(`${displayTitle} – ${match.artistName}`)
            .setDescription(pages[pageIdx])
            .setColor(currentTrack._embedColor || 0xfcfc80)
            .setThumbnail(currentTrack.info.artworkUrl || null)
            .setFooter({
              text:
                pages.length > 1
                  ? `page ${pageIdx + 1}/${pages.length}  •  source: lrclib`
                  : "source: lrclib",
            });

        const buildRow = (pageIdx) =>
          new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setCustomId("np_lyrics_prev")
              .setEmoji("1584593992396578973")
              .setStyle(ButtonStyle.Secondary)
              .setDisabled(pageIdx === 0),
            new ButtonBuilder()
              .setCustomId("np_lyrics_next")
              .setEmoji("1584593989640781824")
              .setStyle(ButtonStyle.Secondary)
              .setDisabled(pageIdx >= pages.length - 1),
          );

        const replyMsg = await interaction.editReply({
          embeds: [buildEmbed(currentPage)],
          components: pages.length > 1 ? [buildRow(currentPage)] : [],
        });

        if (pages.length <= 1) return;

        const collector = replyMsg.createMessageComponentCollector({
          componentType: ComponentType.Button,
          time: 120_000,
        });

        collector.on("collect", async (btnInt) => {
          if (btnInt.customId === "np_lyrics_prev") {
            currentPage = Math.max(0, currentPage - 1);
          } else if (btnInt.customId === "np_lyrics_next") {
            currentPage = Math.min(pages.length - 1, currentPage + 1);
          }

          await safeUpdate(btnInt, {
            embeds: [buildEmbed(currentPage)],
            components: [buildRow(currentPage)],
          });
        });

        collector.on("end", async () => {
          await interaction.editReply({ components: [] }).catch(() => null);
        });
      } catch (err) {
        print.error(`Error handling music_lyrics button: ${err.stack || err}`);
        return interaction
          .editReply("something went wrong while fetching lyrics!")
          .catch(() => null);
      }

      return;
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
