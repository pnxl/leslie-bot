const { buildNowPlayingMessage } = require("../../helpers/nowPlayingEmbed");
const print = require("../../helpers/print");
const { clearInactivityTimer } = require("../../helpers/inactivityTimer");

module.exports = {
  name: "trackStart",
  isNodeEvent: false,
  async execute(player, track, payload, client) {
    clearInactivityTimer(player);

    const channel = client.channels.cache.get(player.textChannelId);
    if (!channel) return;

    // Remove buttons from the previous track's Now Playing message
    if (player.nowPlayingMessage) {
      await player.nowPlayingMessage.edit({ components: [] }).catch(() => null);
    }

    const messagePayload = await buildNowPlayingMessage(player, track, 0);
    const sentMessage = await channel.send(messagePayload);

    // Store reference so play.js and queueEnd can update it later
    player.nowPlayingMessage = sentMessage;

    print.debug(
      `Now playing ${track.info.title} by ${track.info.author} in guild ${player.guildId}`,
    );
  },
};
