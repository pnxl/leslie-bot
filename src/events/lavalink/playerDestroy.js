const print = require("../../helpers/print");
const { clearInactivityTimer } = require("../../helpers/inactivityTimer");
const { sendOrUpdateNowPlaying } = require("../../helpers/nowPlayingEmbed");

module.exports = {
  name: "playerDestroy",
  isNodeEvent: false,
  async execute(player, reason, client) {
    clearInactivityTimer(player);

    if (player.emptyChannelTimeout) {
      clearTimeout(player.emptyChannelTimeout);
      player.emptyChannelTimeout = null;
    }

    if (player.nowPlayingMessage) {
      await player.nowPlayingMessage.edit({ components: [] }).catch(() => null);
      player.nowPlayingMessage = null;
    }

    print.debug(
      `Player destroyed in guild ${player.guildId} (reason: ${reason})`,
    );
  },
};
