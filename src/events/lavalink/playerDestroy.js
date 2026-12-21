const print = require("../../helpers/print");

module.exports = {
  name: "playerDestroy",
  isNodeEvent: false,
  async execute(player, reason, client) {
    if (player.nowPlayingMessage) {
      await player.nowPlayingMessage.edit({ components: [] }).catch(() => null);
      player.nowPlayingMessage = null;
    }

    print.debug(
      `Player destroyed in guild ${player.guildId} (reason: ${reason})`,
    );
  },
};
