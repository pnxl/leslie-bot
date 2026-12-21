const print = require("../../helpers/print");

module.exports = {
  name: "trackError",
  isNodeEvent: false,
  execute(player, track, payload, client) {
    const channel = client.channels.cache.get(player.textChannelId);
    if (channel) {
      channel.send(
        `i couldn't play **${track.info.title}** because it encountered an error and could not be played!`,
      );
    }
    print.error(
      `Track ${track.info.title} in guild ${player.guildId} encountered an error: ${JSON.stringify(payload)}`,
    );
  },
};
