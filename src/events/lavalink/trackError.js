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

    print.warn(
      `Track error for "${title}" in guild ${player.guildId}: ${errMsg} (${cause})`,
    );

    const channel = client.channels.cache.get(player.textChannelId);
    if (!channel) return;

    const lowerMsg = `${errMsg} ${cause}`.toLowerCase();
    let friendlyReason;

    if (lowerMsg.includes("429") || lowerMsg.includes("rate limit")) {
      friendlyReason = "rate-limited by the audio provider";
    } else if (
      lowerMsg.includes("sign in") ||
      lowerMsg.includes("requires login") ||
      lowerMsg.includes("age")
    ) {
      friendlyReason = "age-restricted or requires login";
    } else if (
      lowerMsg.includes("unavailable") ||
      lowerMsg.includes("copyright") ||
      lowerMsg.includes("geo")
    ) {
      friendlyReason = "unavailable or blocked in this region";
    } else if (lowerMsg.includes("all clients failed")) {
      friendlyReason = "no playable audio stream could be found";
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
