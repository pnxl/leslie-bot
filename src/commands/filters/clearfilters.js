const print = require("../../helpers/print");

module.exports = {
  name: "clearfilters",
  alias: ["cf", "resetfilters", "nofilter"],
  description: "removes all active audio filters",
  usage: "{cmdName}",
  cooldown: 2,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    if (!player || !player.playing) {
      print.debug(
        `User ${message.author.tag} tried to apply bass boost filters to playback in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing at the moment!");
    }

    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel || voiceChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${message.author.tag} tried to apply bass boost filters to playback in guild ${message.guild.name}, but they were not in the same voice channel.`,
      );
      return message.reply(
        "you must be in the same voice channel as me to control playback!",
      );
    }

    await player.filterManager.resetFilters();
    player.activeBassBoost = false;
    player.activeNightcore = false;
    player.activeVaporwave = false;

    print.debug(
      `User ${message.author.tag} cleared all active audio filters in guild ${message.guild.name}.`,
    );
    return message.reply("cleared all active audio filters!");
  },
};
