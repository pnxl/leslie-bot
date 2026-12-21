const { Events } = require("discord.js");
const print = require("../../helpers/print");
const { clearInactivityTimer } = require("../../helpers/inactivityTimer");
const config = require("../../../config.json");
const { updateBotPresence } = require("../../helpers/presenceManager");
const { sendOrUpdateNowPlaying } = require("../../helpers/nowPlayingEmbed");

const EMPTY_CHANNEL_GRACEPERIOD =
  config.emptyChannelGracePeriodInMinutes * 60 * 1000; // 1 minute

function clearEmptyChannelTimer(player) {
  if (player?.emptyChannelTimeout) {
    clearTimeout(player.emptyChannelTimeout);
    player.emptyChannelTimeout = null;
    print.debug(`Cleared empty channel timer for guild ${player.guildId}`);
  }
}

async function refreshNowPlaying(player) {
  if (player.nowPlayingMessage && player.queue.current) {
    await sendOrUpdateNowPlaying(player, client);
  }
}

module.exports = {
  name: Events.VoiceStateUpdate,
  once: false,

  async execute(oldState, newState) {
    const client = oldState.client;
    const guild = oldState.guild;

    const player = client.lavalink.getPlayer(guild.id);
    if (!player || !player.voiceChannelId) return;

    const voiceChannel = guild.channels.cache.get(player.voiceChannelId);
    if (!voiceChannel) return;

    // 1. Someone joined or moved INTO the bot's voice channel -> cancel grace timer & auto-resume
    if (
      newState.channelId === player.voiceChannelId &&
      oldState.channelId !== player.voiceChannelId &&
      !newState.member?.user?.bot
    ) {
      if (player.emptyChannelTimeout) {
        clearEmptyChannelTimer(player);

        if (player.autoPausedEmpty && player.paused) {
          player.autoPausedEmpty = false;
          await player.resume();
          updateBotPresence(client);
          await refreshNowPlaying(player);
        }

        print.debug(
          `User rejoined voice channel in guild ${guild.id}; cancelled disconnect timer.`,
        );
      }
      return;
    }

    // 2. Someone left or moved OUT OF the bot's voice channel -> auto-pause & start 30s countdown
    if (
      oldState.channelId === player.voiceChannelId &&
      newState.channelId !== player.voiceChannelId
    ) {
      const humansRemaining = voiceChannel.members.filter(
        (m) => !m.user.bot,
      ).size;

      if (humansRemaining === 0 && !player.emptyChannelTimeout) {
        // Only auto-pause if a track is actively playing (not already manually paused)
        if (player.playing && !player.paused) {
          await player.pause();
          updateBotPresence(client);
          player.autoPausedEmpty = true;
          await refreshNowPlaying(player);
        }

        print.debug(
          `Voice channel empty in guild ${guild.id}; auto-paused and started ${config.emptyChannelGracePeriodInMinutes}m grace period.`,
        );

        player.emptyChannelTimeout = setTimeout(async () => {
          const activePlayer = client.lavalink.getPlayer(guild.id);
          if (!activePlayer) return;

          const currentChannel = guild.channels.cache.get(
            activePlayer.voiceChannelId,
          );
          const stillEmpty =
            !currentChannel ||
            currentChannel.members.filter((m) => !m.user.bot).size === 0;

          if (!stillEmpty) return;

          clearInactivityTimer(activePlayer);
          clearEmptyChannelTimer(activePlayer);

          const textChannel = client.channels.cache.get(
            activePlayer.textChannelId,
          );
          if (textChannel) {
            await textChannel
              .send("everyone left the voice channel, so i disconnected :(")
              .catch(() => null);
          }

          updateBotPresence(client);
          await activePlayer.destroy();
        }, EMPTY_CHANNEL_GRACEPERIOD);
      }
    }
  },
};
