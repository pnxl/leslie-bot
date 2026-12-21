const print = require("../../helpers/print");
const config = require("../../../config.json");
const { startInactivityTimer } = require("../../helpers/inactivityTimer");
const { setVoiceStatus } = require("../../helpers/voiceStatus");
const { updateBotPresence } = require("../../helpers/presenceManager");

module.exports = {
  name: "queueEnd",
  isNodeEvent: false,
  async execute(player, track, payload, client) {
    // 1. Handle Autoplay if enabled and we have a reference track
    if (player.autoplay && track?.info) {
      try {
        const played = player.playedIdentifiers || new Set();
        const isYouTube =
          track.info.sourceName === "youtube" ||
          track.info.sourceName === "ytmusic";

        let candidates = [];

        // Try YouTube's Mix/Radio playlist first for YouTube tracks
        if (isYouTube && track.info.identifier) {
          const mixUrl = `https://youtube.com{track.info.identifier}&list=RD${track.info.identifier}`;
          const mixRes = await player
            .search({ query: mixUrl }, client.user)
            .catch(() => null);

          if (mixRes?.tracks?.length) {
            candidates = mixRes.tracks;
          }
        }

        // Fallback: search by artist + title on YouTube Music / SoundCloud
        if (candidates.length === 0) {
          const fallbackQuery =
            `${track.info.author} ${track.info.title}`.trim();
          const searchRes = await player
            .search({ query: fallbackQuery, source: "ytmsearch" }, client.user)
            .catch(() => null);

          if (searchRes?.tracks?.length) {
            candidates = searchRes.tracks;
          }
        }

        // Filter out already-played songs
        const unplayed = candidates.filter(
          (t) => t?.info?.identifier && !played.has(t.info.identifier),
        );

        if (unplayed.length > 0) {
          // Pick randomly from the top 5 recommendations for natural variety
          const pool = unplayed.slice(0, 5);
          const nextTrack = pool[Math.floor(Math.random() * pool.length)];

          player.queue.add(nextTrack);
          await player.play();

          print.debug(
            `Autoplay queued "${nextTrack.info.title}" in guild ${player.guildId}`,
          );
          return;
        }
      } catch (err) {
        print.error(`Autoplay failed in guild ${player.guildId}: ${err}`);
      }
    }

    // 2. Normal Queue End cleanup when autoplay is off (or found no tracks)
    if (player.nowPlayingMessage) {
      await player.nowPlayingMessage.edit({ components: [] }).catch(() => null);
      player.nowPlayingMessage = null;
    }

    print.debug(`Queue ended in guild ${player.guildId}`);

    await setVoiceStatus(client, player.voiceChannelId, "");

    startInactivityTimer(player, client, "the queue was empty");

    const channel = client.channels.cache.get(player.textChannelId);
    if (channel) {
      await channel
        .send(`queue finished! add more songs with \`${config.prefix}play\`.`)
        .catch(() => null);
    }

    updateBotPresence(client);
  },
};
