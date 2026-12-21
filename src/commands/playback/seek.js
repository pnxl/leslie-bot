const { sendOrUpdateNowPlaying } = require("../../helpers/nowPlayingEmbed");
const { formatTime } = require("../../helpers/timeParser");
const print = require("../../helpers/print");

function parseTimestampToMs(input) {
  if (!input) return null;

  // Support raw seconds (e.g., "90" or "90s")
  if (/^\d+s?$/i.test(input)) {
    return parseInt(input, 10) * 1000;
  }

  // Support MM:SS or HH:MM:SS (e.g., "1:30" or "1:02:15")
  const parts = input.split(":");
  if (parts.length < 2 || parts.length > 3) return null;
  if (parts.some((p) => !/^\d+$/.test(p))) return null;

  const numbers = parts.map((p) => parseInt(p, 10));
  if (numbers.length === 2) {
    const [minutes, seconds] = numbers;
    if (seconds >= 60) return null;
    return (minutes * 60 + seconds) * 1000;
  }

  const [hours, minutes, seconds] = numbers;
  if (minutes >= 60 || seconds >= 60) return null;
  return (hours * 3600 + minutes * 60 + seconds) * 1000;
}

module.exports = {
  name: "seek",
  alias: ["scrub", "timestamp"],
  description: "jumps to a specific timestamp in the current song",
  usage: "{cmdName} <time>",
  cooldown: 1,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    if (!player || !player.playing) {
      print.debug(
        `User ${message.author.tag} tried to seek playback in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing at the moment!");
    }

    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel || voiceChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${message.author.tag} tried to seek playback in guild ${message.guild.name}, but they were not in the same voice channel.`,
      );
      return message.reply(
        "you must be in the same voice channel as me to control playback!",
      );
    }

    const currentTrack = player.queue.current;
    if (currentTrack.info.isStream || !currentTrack.info.isSeekable) {
      print.debug(
        `User ${message.author.tag} tried to seek in guild ${message.guild.name}, but the current track is a stream or not seekable.`,
      );
      return message.reply("this track doesn't support seeking!");
    }

    if (!args[1]) {
      print.debug(
        `User ${message.author.tag} tried to seek in guild ${message.guild.name}, but did not provide a timestamp.`,
      );
      return message.reply(
        "please provide a timestamp! (e.g. `$seek 1:30` or `$seek 90`)",
      );
    }

    const targetMs = parseTimestampToMs(args[1]);
    if (targetMs === null || targetMs < 0) {
      print.debug(
        `User ${message.author.tag} tried to seek in guild ${message.guild.name}, but provided an invalid timestamp: ${args[1]}`,
      );
      return message.reply(
        "invalid timestamp format! use `MM:SS` (e.g. `1:30`) or seconds (e.g. `90`).",
      );
    }

    const maxDuration = currentTrack.info.duration;
    if (targetMs >= maxDuration) {
      print.debug(
        `User ${message.author.tag} tried to seek in guild ${message.guild.name}, but provided a timestamp past the end of the song: ${args[1]} (max duration: ${formatTime(maxDuration)})`,
      );
      return message.reply(
        `that timestamp is past the end of the song (**${formatTime(maxDuration)}**)!`,
      );
    }

    await player.seek(targetMs);
    print.debug(
      `User ${message.author.tag} seeked to ${formatTime(targetMs)} in guild ${message.guild.name}.`,
    );
    await message.reply(`seeked to **${formatTime(targetMs)}**!`);

    // Update the Now Playing embed with the exact target timestamp
    await sendOrUpdateNowPlaying(player, client, currentTrack, targetMs);
  },
};
