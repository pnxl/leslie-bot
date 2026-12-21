const print = require("../../helpers/print");

module.exports = {
  name: "move",
  alias: ["mv"],
  description: "moves a song from one position to another in the queue",
  usage: "{cmdName} <from> <to>",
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
    if (totalTracks < 2) {
      print.debug(
        `User ${message.author.tag} tried to reorder the queue in guild ${message.guild.name}, but there were less than 2 upcoming songs.`,
      );
      return message.reply(
        "i need at least 2 upcoming songs in the queue to reorder!",
      );
    }

    const fromPos = parseInt(args[1], 10);
    const toPos = parseInt(args[2], 10);

    if (
      Number.isNaN(fromPos) ||
      Number.isNaN(toPos) ||
      fromPos < 1 ||
      fromPos > totalTracks ||
      toPos < 1 ||
      toPos > totalTracks
    ) {
      print.debug(
        `User ${message.author.tag} tried to move a track in guild ${message.guild.name}, but provided invalid positions: from=${args[1]}, to=${args[2]}`,
      );
      return message.reply(
        `please provide two valid track numbers between **1** and **${totalTracks}**! (e.g. \`$move 4 1\`)`,
      );
    }

    if (fromPos === toPos) {
      print.debug(
        `User ${message.author.tag} tried to move a track in guild ${message.guild.name}, but the from and to positions were the same: ${fromPos}`,
      );
      return message.reply(`that song is already at position **${toPos}**!`);
    }

    const fromIndex = fromPos - 1;
    const toIndex = toPos - 1;

    const [movedTrack] = player.queue.tracks.splice(fromIndex, 1);
    player.queue.tracks.splice(toIndex, 0, movedTrack);
    await player.queue.utils.save();

    const title = movedTrack?.info?.title || "unknown track";
    print.debug(
      `User ${message.author.tag} moved track "${title}" from position ${fromPos} to ${toPos} in guild ${message.guild.name}.`,
    );
    return message.reply(
      `moved **${title}** from **#${fromPos}** to **#${toPos}**!`,
    );
  },
};
