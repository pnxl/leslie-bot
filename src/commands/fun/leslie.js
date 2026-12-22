const print = require("../../helpers/print");

const SPEEDS = {
  off: 0,
  slow: 0.15, // Classic Leslie "Chorale" gentle swirl
  fast: 0.8, // Classic Leslie "Tremolo" rapid spin
};

module.exports = {
  name: "leslie",
  alias: [""],
  description:
    "toggles the signature Leslie rotating speaker filter (off, slow, fast)",
  usage: "{cmdName} [off|slow|fast]",
  cooldown: 2,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    if (!player || !player.playing) {
      print.debug(
        `User ${message.author.tag} tried to apply Leslie filters to playback in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing at the moment!");
    }

    const voiceChannel = message.member?.voice?.channel;

    const input = args[1]?.toLowerCase();

    let targetMode;
    if (!input) {
      targetMode = player.activeLeslie ? "off" : "slow";
    } else if (input in SPEEDS) {
      targetMode = input;
    } else {
      print.debug(
        `User ${message.author.tag} tried to apply Leslie filters to playback in guild ${message.guild.name}, but provided an invalid speed.`,
      );
      return message.reply(
        "invalid speed! choose `off`, `slow` (chorale), or `fast` (tremolo).",
      );
    }

    const rotationHz = SPEEDS[targetMode];
    await player.filterManager.setRotation({ rotationHz });
    player.activeLeslie = targetMode !== "off";

    if (targetMode === "off") {
      print.debug(
        `User ${message.author.tag} stopped the Leslie speaker rotation in guild ${message.guild.name}.`,
      );
      return message.reply("stopped the **leslie** speaker rotation!");
    }

    const label = targetMode === "fast" ? "fast (tremolo)" : "slow (chorale)";
    print.debug(
      `User ${message.author.tag} set the Leslie speaker rotation to ${label} in guild ${message.guild.name}.`,
    );
    return message.reply(
      `spinning up the **leslie** speaker—set to **${label}**!`,
    );
  },
};
