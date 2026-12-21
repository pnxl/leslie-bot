const print = require("../../helpers/print");

module.exports = {
  name: "radio",
  alias: ["autoplay", "ap"],
  description: "toggles radio mode to queue related songs automatically",
  usage: "{cmdName}",
  cooldown: 5,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    if (!player || !player.playing) {
      print.debug(
        `User ${message.author.tag} tried to enable radio to playback in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing at the moment!");
    }

    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel || voiceChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${message.author.tag} tried to enable radio to playback in guild ${message.guild.name}, but they were not in the same voice channel.`,
      );
      return message.reply(
        "you must be in the same voice channel as me to control playback!",
      );
    }

    player.autoplay = !player.autoplay;

    message.reply(
      player.autoplay
        ? "enabled **radio** mode—i'll keep playing related songs when the queue ends!"
        : "disabled **radio** mode!",
    );

    await sendOrUpdateNowPlaying(player, client);
  },
};
