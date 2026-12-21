const { sendOrUpdateNowPlaying } = require("../../helpers/nowPlayingEmbed");
const {
  startInactivityTimer,
  clearInactivityTimer,
} = require("../../helpers/inactivityTimer");
const { updateBotPresence } = require("../../helpers/presenceManager");
const print = require("../../helpers/print");

module.exports = {
  name: "pause",
  alias: ["hold", "wait"],
  description: "pause or resume the current song",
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
      updateBotPresence(client);
      clearInactivityTimer(player);

      if (player.nowPlayingMessage && player.queue.current) {
        await sendOrUpdateNowPlaying(player, client);
      }

      print.debug(
        `User ${message.author.tag} resumed playback in guild ${message.guild.name}.`,
      );
      return message.reply(
        `resumed the current song!\n-# (requested by ${message.author.displayName})`,
      );
    } else {
      await player.pause();
      updateBotPresence(client);
      startInactivityTimer(player, client, "playback was paused");

      if (player.nowPlayingMessage && player.queue.current) {
        await sendOrUpdateNowPlaying(player, client);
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
