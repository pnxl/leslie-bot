const { buildNowPlayingMessage } = require("../../helpers/nowPlayingEmbed");
const {
  startInactivityTimer,
  clearInactivityTimer,
} = require("../../helpers/inactivityTimer");
const print = require("../../helpers/print");

module.exports = {
  name: "pause",
  description: "pauses the current song",
  usage: "{cmdName}",
  cooldown: 1,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    if (!player || !player.playing) {
      print.debug(
        `User ${message.author.tag} tried to pause playback in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing at the moment!");
    }

    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel || voiceChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${message.author.tag} tried to pause playback in guild ${message.guild.name}, but they were not in the same voice channel.`,
      );
      return message.reply(
        "you must be in the same voice channel as me to control playback!",
      );
    }

    if (player.paused) {
      await player.resume();
      clearInactivityTimer(player);

      if (player.nowPlayingMessage && player.queue.current) {
        const updated = await buildNowPlayingMessage(
          player,
          player.queue.current,
          player.position,
        );
        print.debug(
          `User ${message.author.tag} updated the now playing message in guild ${message.guild.name}.`,
        );
        await player.nowPlayingMessage.edit(updated).catch(() => null);
      }

      print.debug(
        `User ${message.author.tag} resumed playback in guild ${message.guild.name}.`,
      );
      return message.reply(
        `resumed the current song!\n-# (requested by ${message.author.displayName})`,
      );
    } else {
      await player.pause();
      startInactivityTimer(player, client, "playback was paused");

      if (player.nowPlayingMessage && player.queue.current) {
        const updated = await buildNowPlayingMessage(
          player,
          player.queue.current,
          player.position,
        );
        print.debug(
          `User ${message.author.tag} updated the now playing message in guild ${message.guild.name}.`,
        );
        await player.nowPlayingMessage.edit(updated).catch(() => null);
      }

      print.debug(
        `User ${message.author.tag} paused playback in guild ${message.guild.name}.`,
      );
      return message.reply(
        `paused the current song!\n-# (requested by ${message.author.displayName})`,
      );
    }
  },
};
