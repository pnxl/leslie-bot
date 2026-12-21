const print = require("../../helpers/print.js");

module.exports = {
  name: "shuffle",
  alias: ["mix", "randomize", "randomise"],
  description: "shuffles the upcoming songs in the queue",
  usage: "{cmdName}",
  cooldown: 5,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);
    if (!player || !player.queue.current) {
      print.debug(
        `User ${message.author.tag} tried to shuffle the queue in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing at the moment!");
    }

    const voiceChannel = message.member?.voice?.channel;
    if (!voiceChannel || voiceChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${message.author.tag} tried to shuffle the queue in guild ${message.guild.name}, but they were not in the same voice channel.`,
      );
      return message.reply(
        "you must be in the same voice channel as me to control playback!",
      );
    }

    if (player.queue.tracks.length < 2) {
      print.debug(
        `User ${message.author.tag} tried to shuffle the queue in guild ${message.guild.name}, but there were less than 2 upcoming songs.`,
      );

      return message.reply(
        "i'll need at least 2 upcoming songs in the queue to shuffle!",
      );
    }

    await player.queue.shuffle();
    print.debug(
      `User ${message.author.tag} shuffled the queue in guild ${message.guild.name}.`,
    );
    return message.reply(
      `shuffled **${player.queue.tracks.length}** upcoming songs!`,
    );
  },
};
