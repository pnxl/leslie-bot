const print = require("../../helpers/print");

module.exports = {
  name: "trackError",
  isNodeEvent: false,
  async execute(player, track, payload, client) {
    const title = track?.info?.title || "unknown track";
    const artist = track?.info?.author || "unknown artist";
    const exception = payload?.exception || {};
    const errMsg = exception.message || "unknown playback error";
    const cause = exception.cause || "";
    const fullErrorText = `${errMsg} ${cause}`.toLowerCase();

    print.warn(
      `Track error for "${title}" in guild ${player.guildId}: ${errMsg} (${cause})`,
    );

    const channel = client.channels.cache.get(player.textChannelId);

    if (
      !track?.isFallbackRetry &&
      (fullErrorText.includes("all clients failed") ||
        fullErrorText.includes("sign in to confirm") ||
        fullErrorText.includes("requires login"))
    ) {
      try {
        const searchQuery = `${title} ${author}`.trim();
        const fallbackRes = await player.search(
          { query: searchQuery, source: "scsearch" },
          track.requester,
        );

        if (fallbackRes?.tracks?.length > 0) {
          const fallbackTrack = fallbackRes.tracks[0];
          fallbackTrack.isFallbackRetry = true; // Prevent infinite retry loops

          // Insert at index 0 (front of queue) so autoSkip plays it immediately
          await player.queue.add(fallbackTrack, 0);

          if (channel) {
            await channel
              .send(
                `youtube blocked me while i was trying to play **${title}** by **${artist}**—but i found a backup stream on soundcloud; playing that instead!`,
              )
              .catch(() => null);
          }
          return;
        }
      } catch (fallbackErr) {
        print.error(
          `SoundCloud fallback failed for "${title}": ${fallbackErr}`,
        );
      }
    }

    if (!channel) return;

    let friendlyReason = "youtube blocked or couldn't load this track";

    if (fullErrorText.includes("429") || fullErrorText.includes("rate limit")) {
      friendlyReason = "rate-limited by the audio provider";
    } else if (
      fullErrorText.includes("sign in") ||
      fullErrorText.includes("requires login") ||
      fullErrorText.includes("age")
    ) {
      friendlyReason =
        "youtube flagged this track as age-restricted or requires login";
    } else if (
      fullErrorText.includes("unavailable") ||
      fullErrorText.includes("copyright") ||
      fullErrorText.includes("geo")
    ) {
      friendlyReason = "unavailable or blocked in this region";
    } else if (fullErrorText.includes("all clients failed")) {
      friendlyReason =
        "youtube couldn't load a playable audio stream (and no backup was found)";
    } else {
      friendlyReason = errMsg;
    }

    const skippingNote =
      player.queue.tracks.length > 0 ? " skipping to the next song..." : "";

    await channel
      .send(
        `sorry, i couldn't play **${title}** by **${artist}** (${friendlyReason}).${skippingNote}`,
      )
      .catch(() => null);
  },
};
