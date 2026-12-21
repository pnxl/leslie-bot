const print = require("./print");
const config = require("../../config.json");

const INACTIVITY_GRACEPERIOD =
  config.inactivityGracePeriodInMinutes * 60 * 1000;

function clearInactivityTimer(player) {
  if (player?.inactivityTimeout) {
    clearTimeout(player.inactivityTimeout);
    player.inactivityTimeout = null;
    print.debug(`Cleared inactivity timer for guild ${player.guildId}`);
  }
}

function startInactivityTimer(player, client, reasonText) {
  clearInactivityTimer(player);

  print.debug(
    `Starting inactivity timer for guild ${player.guildId} with reason: ${reasonText}`,
  );

  player.inactivityTimeout = setTimeout(async () => {
    const activePlayer = client.lavalink.getPlayer(player.guildId);
    if (!activePlayer) return;

    print.debug(
      `Disconnecting from guild ${player.guildId} due to ${config.inactivityGracePeriodInMinutes}m of inactivity.`,
    );

    const channel = client.channels.cache.get(activePlayer.textChannelId);
    if (channel) {
      await channel
        .send(
          `i left the voice channel because ${reasonText} for ${config.inactivityGracePeriodInMinutes} minutes. add more songs with \`${client.config.prefix}play\` to keep me around!`,
        )
        .catch(() => null);
    }

    await activePlayer.destroy();
  }, INACTIVITY_GRACEPERIOD);
}

module.exports = { clearInactivityTimer, startInactivityTimer };
