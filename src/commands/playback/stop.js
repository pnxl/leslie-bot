const print = require("../../helpers/print");
const { setVoiceStatus } = require("../../helpers/voiceStatus");

module.exports = {
  name: "stop",
  alias: ["disconnect", "dc", "leave"],
  description: "stops playback and disconnects the bot from the voice channel",
  usage: "{cmdName}",
  cooldown: 1,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    if (!player) {
      print.debug(
        `User ${message.author.tag} tried to stop playback in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing at the moment!");
    }

    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel || voiceChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${message.author.tag} tried to stop playback in guild ${message.guild.name}, but they were not in the same voice channel.`,
      );
      return message.reply(
        "you must be in the same voice channel as me to control playback!",
      );
    }

    setVoiceStatus(client, player.voiceChannelId, "");
    await player.destroy();
    print.debug(
      `User ${message.author.tag} stopped playback and disconnected the bot from the voice channel in guild ${message.guild.name}.`,
    );
    return message.reply(
      `i've stopped playback and left the channel—see you later! 👋\n-# (requested by ${message.author.displayName})`,
    );
  },
};
