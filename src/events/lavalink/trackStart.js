const print = require("../../helpers/print");

module.exports = {
  name: "trackStart",
  isNodeEvent: false,
  execute(player, track, payload, client) {
    const channel = client.channels.cache.get(player.textChannelId);
    if (channel) {
      channel.send(`now playing: **${track.info.title}**`);
      print.debug(`Now playing ${track.info.title} in guild ${player.guildId}`);
    }
  },
};
