const print = require("../../helpers/print.js");
const { sendOrUpdateNowPlaying } = require("../../helpers/nowPlayingEmbed");

module.exports = {
  name: "clear",
  alias: ["cls", "clr", "empty"],
  description: "clears the entire queue",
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

    const count = player.queue.tracks.length;
    if (count === 0) {
      print.debug(
        `User ${message.author.tag} tried to clear the queue in guild ${message.guild.name}, but the queue was already empty.`,
      );
      return message.reply("the upcoming queue is already empty!");
    }

    // Clear all upcoming tracks without stopping the current song
    player.queue.tracks.splice(0, count);
    await player.queue.utils.save();

    print.debug(
      `User ${message.author.tag} cleared the queue in guild ${message.guild.name}, removing ${count} upcoming songs.`,
    );
    await message.reply(`cleared **${count}** upcoming songs from the queue!`);
    await sendOrUpdateNowPlaying(player, client);
  },
};
