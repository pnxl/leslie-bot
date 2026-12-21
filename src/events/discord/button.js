const { Events } = require("discord.js");
const { buildNowPlayingMessage } = require("../../helpers/nowPlayingEmbed");

module.exports = {
  name: Events.InteractionCreate,
  once: false,

  async execute(interaction) {
    if (!interaction.isButton()) return;

    if (!interaction.customId.startsWith("music_")) return;

    const player = interaction.client.lavalink.getPlayer(interaction.guild.id);

    if (!player) {
      return interaction.reply({
        content: "there is nothing playing right now!",
        ephemeral: true,
      });
    }

    const memberChannel = interaction.member?.voice?.channel;

    if (!memberChannel || memberChannel.id !== player.voiceChannelId) {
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
        } else {
          await player.pause();
        }
        const updated = await buildNowPlayingMessage(
          player,
          player.queue.current,
          player.position,
        );
        interaction.update(updated);
        return interaction.channel.send(
          `paused the current song!\n-# (requested by ${interaction.user.displayName})`,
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
          return interaction.followUp({
            content: "there are no more songs in the queue to skip to!",
            ephemeral: true,
          });
        }

        await player.skip();
        await interaction.update({ components: [] });
        return interaction.channel.send(
          `skipped **${player.queue.current.info.title}** by **${player.queue.current.info.author}**!\n-# (requested by ${interaction.user.displayName})`,
        );
      }
      case "music_stop": {
        await player.destroy();
        await interaction.update({ components: [] });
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
        return interaction.update(updated);
      }
    }
  },
};
