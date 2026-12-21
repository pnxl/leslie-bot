const { buildNowPlayingMessage } = require("../../helpers/nowPlayingEmbed");

module.exports = {
  name: "current",
  alias: ["nowplaying", "np", "song"],
  description: "shows the current playing song",
  usage: "{cmdName}",
  cooldown: 5,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    if (!player || !player.queue.current) {
      print.debug(
        `User ${message.author.tag} tried to view the current song in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing right now!");
    }

    const messagePayload = await buildNowPlayingMessage(
      player,
      player.queue.current,
      player.position,
    );

    return message.reply(messagePayload);
  },
};
