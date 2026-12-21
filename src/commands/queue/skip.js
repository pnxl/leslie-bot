const { sendOrUpdateNowPlaying } = require("../../helpers/nowPlayingEmbed");
const print = require("../../helpers/print");

module.exports = {
  name: "skip",
  alias: ["s", "next"],
  description: "skips the current song (or multiple songs)",
  usage: "{cmdName} [amount]",
  cooldown: 1,

  async execute(client, message, args) {
    const amount = parseInt(args[1]) || 1;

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

    if (amount < 1) {
      print.debug(
        `User ${message.author.tag} tried to skip ${amount} songs in guild ${message.guild.name}, but the amount was invalid.`,
      );
      return message.reply("please provide a valid amount of songs to skip!");
    }

    if (amount > player.queue.size) {
      print.debug(
        `User ${message.author.tag} tried to skip ${amount} songs in guild ${message.guild.name}, but there are only ${player.queue.size} songs in the queue.`,
      );
      return message.reply(
        `there are only **${player.queue.size}** songs in the queue!`,
      );
    }

    if (player.queue.tracks.length === 0) {
      print.debug(
        `User ${message.author.tag} tried to skip songs in guild ${message.guild.name}, but the queue was empty.`,
      );
      await player.destroy();
      return await message.reply(
        `skipped the last song in the queue!\n-# (requested by ${message.author.displayName})`,
      );
    } else {
      if (amount > 1) {
        await message.channel.send(
          `skipped **${amount}** songs!\n-# (requested by ${message.author.displayName})`,
        );
      } else {
        await message.channel.send(
          `skipped **${player.queue.current.info.title}** by **${player.queue.current.info.author}**!\n-# (requested by ${message.author.displayName})`,
        );
      }

      await sendOrUpdateNowPlaying(player, client);

      print.debug(
        `User ${message.author.tag} skipped ${amount} song(s) in guild ${message.guild.name}.`,
      );
      await player.skip(amount);
    }
  },
};
