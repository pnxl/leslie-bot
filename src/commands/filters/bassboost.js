const print = require("../../helpers/print");

const LEVELS = {
  off: 0,
  low: 0.15,
  medium: 0.3,
  high: 0.5,
};

module.exports = {
  name: "bassboost",
  alias: ["bb", "bass"],
  description: "toggles or sets bass boost level (off, low, medium, high)",
  usage: "{cmdName} [off|low|medium|high]",
  cooldown: 5,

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

    const input = args[1]?.toLowerCase();

    // If no level provided, toggle between "medium" and "off"
    let targetLevel;
    if (!input) {
      targetLevel = player.activeBassBoost ? "off" : "medium";
    } else if (input in LEVELS) {
      targetLevel = input;
    } else {
      print.debug(
        `User ${message.author.tag} tried to set bass boost to an invalid level: ${input}`,
      );
      return message.reply(
        "invalid bass boost level! choose `off`, `low`, `medium`, or `high`.",
      );
    }

    const gain = LEVELS[targetLevel];
    await player.filterManager.setEQ(
      Array.from({ length: 6 }, (_, band) => ({
        band,
        gain: targetLevel === "off" ? 0 : gain - band * (gain / 8),
      })),
    );

    player.activeBassBoost = targetLevel !== "off";

    print.debug(
      `User ${message.author.tag} set bass boost to ${targetLevel} in guild ${message.guild.name}.`,
    );
    return message.reply(
      targetLevel === "off"
        ? "turned **off** bass boost!"
        : `is this bassy enough for you? i've set bass boost to **${targetLevel}**.`,
    );
  },
};
