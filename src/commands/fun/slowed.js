const print = require("../../helpers/print");

module.exports = {
  name: "slowed",
  alias: ["vaporwave", "vw"],
  description: "toggles the slowed/vaporwave audio filter",
  usage: "{cmdName}",
  cooldown: 2,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    if (!player || !player.playing) {
      print.debug(
        `User ${message.author.tag} tried to apply slowed/vaporwave filters to playback in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing at the moment!");
    }

    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel || voiceChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${message.author.tag} tried to apply slowed/vaporwave filters to playback in guild ${message.guild.name}, but they were not in the same voice channel.`,
      );
      return message.reply(
        "you must be in the same voice channel as me to control playback!",
      );
    }

    const enable = !player.activeVaporwave;

    if (enable) {
      await player.filterManager.setTimescale({
        speed: 0.85,
        pitch: 0.85,
        rate: 1.0,
      });
      player.activeVaporwave = true;
      player.activeNightcore = false;
      print.debug(
        `User ${message.author.tag} enabled slowed/vaporwave filter in guild ${message.guild.name}.`,
      );
      return message.reply(
        "oh yeah, let's get slowed down—enabled **vaporwave** filter!",
      );
    } else {
      await player.filterManager.setTimescale({
        speed: 1.0,
        pitch: 1.0,
        rate: 1.0,
      });
      player.activeVaporwave = false;
      print.debug(
        `User ${message.author.tag} disabled slowed/vaporwave filter in guild ${message.guild.name}.`,
      );
      return message.reply(
        "tiktok slowed audios weren't that good anyways—disabled **vaporwave** filter!",
      );
    }
  },
};
