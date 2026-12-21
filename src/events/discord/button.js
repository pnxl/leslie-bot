const { Events } = require("discord.js");
const print = require("../../helpers/print");
const { buildNowPlayingMessage } = require("../../helpers/nowPlayingEmbed");

module.exports = {
  name: Events.InteractionCreate,
  once: false,

  async execute(interaction) {
    if (!interaction.isButton()) return;

    if (!interaction.customId.startsWith("music_")) return;

    const player = interaction.client.lavalink.getPlayer(interaction.guild.id);

    if (!player) {
      print.debug(
        `User ${interaction.user.tag} tried to interact with a music button in guild ${interaction.guild.name}, but there was nothing playing.`,
      );
      return interaction.reply({
        content: "there is nothing playing right now!",
        ephemeral: true,
      });
    }

    const memberChannel = interaction.member?.voice?.channel;

    if (!memberChannel || memberChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${interaction.user.tag} tried to interact with a music button in guild ${interaction.guild.name}, but is not in the correct voice channel.`,
      );
      return interaction.reply({
        content:
          "you must be in the same voice channel as me to control playback!",
        ephemeral: true,
      });
    }

    switch (interaction.customId) {
      case "music_pause_resume": {
        if (player.paused) {
          await player.resume();
          clearInactivityTimer(player);
        } else {
          await player.pause();
          startInactivityTimer(player, client, "playback was paused");
        }
        const updated = await buildNowPlayingMessage(
          player,
          player.queue.current,
          player.position,
        );
        interaction.update(updated);
        print.debug(
          `User ${interaction.user.tag} ${player.paused ? "paused" : "resumed"} playback in guild ${interaction.guild.name}.`,
        );
        return interaction.channel.send(
          ` ${player.paused ? "paused" : "resumed"} the current song!\n-# (requested by ${interaction.user.displayName})`,
        );
      }
      case "music_skip": {
        if (player.queue.tracks.length === 0) {
          const updated = await buildNowPlayingMessage(
            player,
            player.queue.current,
            player.position,
          );
          await interaction.update(updated);
          print.debug(
            `User ${interaction.user.tag} tried to skip songs in guild ${interaction.guild.name}, but there are no more songs in the queue.`,
          );
          return interaction.followUp({
            content: "there are no more songs in the queue to skip to!",
            ephemeral: true,
          });
        }

        interaction.channel.send(
          `skipped **${player.queue.current.info.title}** by **${player.queue.current.info.author}**!\n-# (requested by ${interaction.user.displayName})`,
        );
        await player.skip();
        await interaction.update({ components: [] });
        print.debug(
          `User ${interaction.user.tag} skipped the current song in guild ${interaction.guild.name}.`,
        );
        break;
      }
      case "music_stop": {
        await player.destroy();
        await interaction.update({ components: [] });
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
        return interaction.update(updated);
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
        return interaction.update(updated);
      }
    }
  },
};
