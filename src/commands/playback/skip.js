module.exports = {
  name: "skip",
  alias: ["s", "next"],
  description: "skips the current song (or multiple songs)",
  usage: "{cmdName} [amount]",
  cooldown: 0,

  async execute(client, message, args) {
    const amount = parseInt(args[1]) || 1;

    const player = client.lavalink.getPlayer(message.guild.id);
    if (!player || !player.playing) {
      return message.reply("there is nothing playing at the moment!");
    }

    if (amount < 1) {
      return message.reply("please provide a valid amount of songs to skip!");
    }

    if (amount > player.queue.size) {
      return message.reply(
        `there are only **${player.queue.size}** songs in the queue!`,
      );
    }

    player.skip(amount);
    await message.reply(`skipped **${amount}** song(s)!`);
  },
};
