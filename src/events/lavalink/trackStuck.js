const print = require("../../helpers/print");

module.exports = {
  name: "trackStuck",
  isNodeEvent: false,
  async execute(player, track, payload, client) {
    const title = track?.info?.title || "unknown track";
    const artist = track?.info?.author || "unknown artist";
    const thresholdMs = payload?.thresholdMs || 10000;

    print.warn(
      `Track stuck for "${title}" by "${artist}" in guild ${player.guildId} (threshold: ${thresholdMs}ms)`,
    );

    const channel = client.channels.cache.get(player.textChannelId);

    if (player.queue.tracks.length > 0) {
      if (channel) {
        await channel
          .send(
            `sorry, it seems like **${title}** by **${artist}** froze mid-playback. skipping to the next song...`,
          )
          .catch(() => null);
      }
      await player.skip().catch((err) => print.error(err));
    } else {
      if (channel) {
        await channel
          .send(
            `sorry, it seems like **${title}** by **${artist}** froze mid-playback and there are no more songs in the queue. stopping playback!`,
          )
          .catch(() => null);
      }
      await player.stopPlaying(true, false).catch(() => player.destroy());
    }
  },
};
