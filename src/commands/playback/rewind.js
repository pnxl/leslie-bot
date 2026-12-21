const { sendOrUpdateNowPlaying } = require("../../helpers/nowPlayingEmbed");
const {
  parseDurationOffsetToMs,
  formatTime,
} = require("../../helpers/timeParser");
const print = require("../../helpers/print");

module.exports = {
  name: "rewind",
  alias: ["rw", "back", "backward"],
  description:
    "rewinds the current song by a given duration (e.g. 15s, 2m, 1h)",
  usage: "{cmdName} <duration>",
  cooldown: 1,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    if (!player || !player.playing) {
      print.debug(
        `User ${message.author.tag} tried to rewind playback in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing at the moment!");
    }

    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel || voiceChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${message.author.tag} tried to rewind playback in guild ${message.guild.name}, but they were not in the same voice channel.`,
      );
      return message.reply(
        "you must be in the same voice channel as me to control playback!",
      );
    }

    const currentTrack = player.queue.current;
    if (currentTrack.info.isStream || !currentTrack.info.isSeekable) {
      print.debug(
        `User ${message.author.tag} tried to rewind in guild ${message.guild.name}, but the current track is a stream or not seekable.`,
      );
      return message.reply("this track doesn't support seeking!");
    }

    if (args.length < 2) {
      print.debug(
        `User ${message.author.tag} tried to rewind in guild ${message.guild.name}, but did not provide a duration.`,
      );
      return message.reply(
        "please specify how far to rewind! (e.g. `$rewind 15s`, `$rewind 1m`, `$rewind 1m30s`)",
      );
    }

    const offsetMs = parseDurationOffsetToMs(args.slice(1));
    if (!offsetMs) {
      print.debug(
        `User ${message.author.tag} tried to rewind in guild ${message.guild.name}, but provided an invalid duration: ${args
          .slice(1)
          .join(" ")}`,
      );
      return message.reply(
        "invalid duration! use formats like `15s`, `2m`, `1h`, or `1m30s`.",
      );
    }

    const targetMs = Math.max(0, player.position - offsetMs);

    await player.seek(targetMs);
    print.debug(
      `User ${message.author.tag} rewound in guild ${message.guild.name} to ${formatTime(targetMs)}.`,
    );
    await message.reply(`rewound to **${formatTime(targetMs)}**!`);
    await sendOrUpdateNowPlaying(player, client, currentTrack, targetMs);
  },
};
