const { buildNowPlayingMessage } = require("../../helpers/nowPlayingEmbed");
const print = require("../../helpers/print");

module.exports = {
  name: "loop",
  alias: ["repeat"],
  description: "toggles or sets loop mode (off, track, or queue)",
  usage: "{cmdName} [off|track|queue]",
  cooldown: 1,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    if (!player || !player.queue.current) {
      print.debug(
        `User ${message.author.tag} tried to set loop mode in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing at the moment!");
    }

    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel || voiceChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${message.author.tag} tried to set loop mode in guild ${message.guild.name}, but they were not in the same voice channel.`,
      );
      return message.reply(
        "you must be in the same voice channel as me to control playback!",
      );
    }

    const modes = ["off", "track", "queue"];
    const input = args[1]?.toLowerCase();

    let nextMode;
    if (input && modes.includes(input)) {
      nextMode = input;
    } else if (input) {
      print.debug(
        `User ${message.author.tag} tried to set loop mode in guild ${message.guild.name}, but the input was invalid.`,
      );
      return message.reply(
        "invalid loop mode! choose `off`, `track`, or `queue`.",
      );
    } else {
      nextMode = modes[(modes.indexOf(player.repeatMode) + 1) % modes.length];
    }

    if (player.nowPlayingMessage && player.queue.current) {
      const updated = await buildNowPlayingMessage(
        player,
        player.queue.current,
        player.position,
      );
      print.debug(
        `User ${message.author.tag} updated the now playing message in guild ${message.guild.name}.`,
      );
      await player.nowPlayingMessage.edit(updated).catch(() => null);
    }

    await player.setRepeatMode(nextMode);
    print.debug(
      `User ${message.author.tag} set loop mode to ${nextMode} in guild ${message.guild.name}.`,
    );
    return message.reply(`loop mode set to **${nextMode}**!`);
  },
};
