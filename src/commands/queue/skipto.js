const print = require("../../helpers/print");

module.exports = {
  name: "skipto",
  alias: ["st", "jump"],
  description: "jumps directly to a specific song number in the queue",
  usage: "{cmdName} <position>",
  cooldown: 1,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);
    if (!player || !player.playing) {
      print.debug(
        `User ${message.author.tag} tried to skip songs in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing at the moment!");
    }

    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel || voiceChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${message.author.tag} tried to skip songs in guild ${message.guild.name}, but they were not in the same voice channel.`,
      );
      return message.reply(
        "you must be in the same voice channel as me to control playback!",
      );
    }

    const totalTracks = player.queue.tracks.length;
    if (totalTracks === 0) {
      print.debug(
        `User ${message.author.tag} tried to skip to a track in guild ${message.guild.name}, but there were no upcoming songs in the queue.`,
      );
      return message.reply(
        "there are no upcoming songs in the queue to skip to!",
      );
    }

    const position = parseInt(args[1], 10);
    if (Number.isNaN(position) || position < 1 || position > totalTracks) {
      print.debug(
        `User ${message.author.tag} tried to skip to a track in guild ${message.guild.name}, but provided an invalid position: ${args[1]}`,
      );
      return message.reply(
        `please provide a valid track number between **1** and **${totalTracks}**!`,
      );
    }

    const targetTitle =
      player.queue.tracks[position - 1]?.info?.title || "unknown track";

    const targetArtist =
      player.queue.tracks[position - 1]?.info?.author || "unknown artist";

    print.debug(
      `User ${message.author.tag} skipped to track "${targetTitle}" by ${targetArtist} at position ${position} in guild ${message.guild.name}.`,
    );

    await player.skip(position);
    return message.reply(
      `skipped to **${position}. ${targetTitle} – ${targetArtist}**!`,
    );
  },
};
