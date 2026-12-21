const { sendOrUpdateNowPlaying } = require("../../helpers/nowPlayingEmbed");
const {
  startInactivityTimer,
  clearInactivityTimer,
} = require("../../helpers/inactivityTimer");
const print = require("../../helpers/print");

module.exports = {
  name: "resume",
  alias: ["unpause", "continue"],
  description: "resumes the current song",
  usage: "{cmdName}",
  cooldown: 1,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    if (!player || !player.playing) {
      print.debug(
        `User ${message.author.tag} tried to resume playback in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing at the moment!");
    }

    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel || voiceChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${message.author.tag} tried to resume playback in guild ${message.guild.name}, but they were not in the same voice channel.`,
      );
      return message.reply(
        "you must be in the same voice channel as me to control playback!",
      );
    }

    if (!player.paused) {
      print.debug(
        `User ${message.author.tag} tried to resume playback in guild ${message.guild.name}, but playback was not paused.`,
      );
      return message.reply("playback is not currently paused!");
    }

    await player.resume();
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
  },
};
