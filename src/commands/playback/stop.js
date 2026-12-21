module.exports = {
  name: "stop",
  alias: ["disconnect", "dc"],
  description:
    "stops the current song and disconnects the bot from the voice channel",
  usage: "{cmdName}",
  cooldown: 0,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    if (!player) {
      return message.reply("i am not connected to a voice channel!");
    }

    await player.destroy();
    return message.reply("stopped playback and left the channel! 👋");
  },
};
