const { sendOrUpdateNowPlaying } = require("../../helpers/nowPlayingEmbed");
const print = require("../../helpers/print");
const { clearInactivityTimer } = require("../../helpers/inactivityTimer");

module.exports = {
  name: "trackStart",
  isNodeEvent: false,
  async execute(player, track, payload, client) {
    clearInactivityTimer(player);

    await sendOrUpdateNowPlaying(player, client, track, 0);

    print.debug(
      `Now playing ${track.info.title} by ${track.info.author} from ${track.info.sourceName} in guild ${player.guildId}`,
    );
  },
};
