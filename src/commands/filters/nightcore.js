const print = require("../../helpers/print");

module.exports = {
  name: "nightcore",
  alias: ["nc"],
  description: "toggles the nightcore audio filter",
  usage: "{cmdName}",
  cooldown: 2,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    if (!player || !player.playing) {
      print.debug(
        `User ${message.author.tag} tried to apply nightcore filters to playback in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing at the moment!");
    }

    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel || voiceChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${message.author.tag} tried to apply nightcore filters to playback in guild ${message.guild.name}, but they were not in the same voice channel.`,
      );
      return message.reply(
        "you must be in the same voice channel as me to control playback!",
      );
    }

    const enable = !player.activeNightcore;

    if (enable) {
      await player.filterManager.setTimescale({
        speed: 1.25,
        pitch: 1.25,
        rate: 1.0,
      });
      player.activeNightcore = true;
      player.activeVaporwave = false;
      print.debug(
        `User ${message.author.tag} enabled nightcore filter in guild ${message.guild.name}.`,
      );
      return message.reply(
        "back to the 2010s we go—enabled **nightcore** mode!",
      );
    } else {
      await player.filterManager.setTimescale({
        speed: 1.0,
        pitch: 1.0,
        rate: 1.0,
      });
      player.activeNightcore = false;
      print.debug(
        `User ${message.author.tag} disabled nightcore filter in guild ${message.guild.name}.`,
      );
      return message.reply(
        "...but we're not in the 2010s anymore—disabled **nightcore** mode!",
      );
    }
  },
};
