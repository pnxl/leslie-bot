const { sendOrUpdateNowPlaying } = require("../../helpers/nowPlayingEmbed");
const print = require("../../helpers/print");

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

    await sendOrUpdateNowPlaying(player, client);
  },
};
