const print = require("../../helpers/print");

module.exports = {
  name: "queueEnd",
  isNodeEvent: false,
  async execute(player, track, payload, client) {
    // Strip the playback buttons from the final song's Now Playing embed
    if (player.nowPlayingMessage) {
      await player.nowPlayingMessage.edit({ components: [] }).catch(() => null);
      player.nowPlayingMessage = null;
    }

    print.debug(`Queue ended in guild ${player.guildId}`);

    const channel = client.channels.cache.get(player.textChannelId);
    if (channel) {
      await channel
        .send(
          `queue finished! add more songs with \`${client.config.prefix}play\`.`,
        )
        .catch(() => null);
    }
  },
};
