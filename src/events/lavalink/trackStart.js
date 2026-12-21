const print = require("../../helpers/print");
const { sendOrUpdateNowPlaying } = require("../../helpers/nowPlayingEmbed");
const { clearInactivityTimer } = require("../../helpers/inactivityTimer");
const { setVoiceStatus } = require("../../helpers/voiceStatus");
const { updateBotPresence } = require("../../helpers/presenceManager");

module.exports = {
  name: "trackStart",
  isNodeEvent: false,
  async execute(player, track, payload, client) {
    clearInactivityTimer(player);

    // Track song history so autoplay avoids repeats
    if (!player.playedIdentifiers) {
      player.playedIdentifiers = new Set();
    }
    if (track?.info?.identifier) {
      player.playedIdentifiers.add(track.info.identifier);
    }

    await setVoiceStatus(
      client,
      player.voiceChannelId,
      `<:leslie_listening:1584617672841367712> ${track.info.title} – ${track.info.author}`,
    );

    await sendOrUpdateNowPlaying(player, client, track, 0);

    updateBotPresence(client);

    print.debug(
      `Now playing ${track.info.title} by ${track.info.author} from ${track.info.sourceName} in guild ${player.guildId}`,
    );
  },
};
