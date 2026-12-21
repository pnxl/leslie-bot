const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");
const { getAverageColor } = require("fast-average-color-node");
const print = require("./print");

function formatTime(ms) {
  if (!ms || ms < 0) return "00:00";
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function createProgressBar(current, total, size = 25) {
  if (!total || total <= 0) return "`🔴 LIVE`";

  const percentage = Math.min(Math.max(current / total, 0), 1);
  const filled = Math.round(size * percentage);
  const empty = size - filled;

  // Use a non-breaking space (\u00A0) so Discord doesn't collapse empty spaces
  const bar = "=".repeat(filled) + "\u00A0".repeat(empty);
  return `${formatTime(current)} \`[${bar}]\` ${formatTime(total)}`;
}

function buildPlayerControls(player) {
  const isPaused = player?.paused ?? false;
  const repeatMode = player?.repeatMode ?? "off";
  const isAutoplay = player?.autoplay ?? false;
  const hasNextTrack = (player?.queue?.tracks?.length ?? 0) > 0;

  const pauseResumeBtn = new ButtonBuilder()
    .setCustomId("music_pause_resume")
    .setEmoji(isPaused ? "1584562252441452666" : "1584561688718352475")
    .setStyle(isPaused ? ButtonStyle.Success : ButtonStyle.Secondary);

  const skipBtn = new ButtonBuilder()
    .setCustomId("music_skip")
    .setEmoji("1584562289045143642")
    .setStyle(ButtonStyle.Secondary);

  const stopBtn = new ButtonBuilder()
    .setCustomId("music_stop")
    .setEmoji("1584562581618557070")
    .setStyle(ButtonStyle.Danger);

  const loopBtn = new ButtonBuilder()
    .setCustomId("music_loop")
    .setEmoji(
      repeatMode !== "off"
        ? repeatMode === "track"
          ? "1584562981705097246"
          : "1584562602103799950"
        : "1584562592494395484",
    )
    .setStyle(
      repeatMode !== "off" ? ButtonStyle.Primary : ButtonStyle.Secondary,
    );

  const radioBtn = new ButtonBuilder()
    .setCustomId("music_radio")
    .setEmoji(isAutoplay ? "1584612353578770524" : "1584612356510716045")
    .setStyle(isAutoplay ? ButtonStyle.Success : ButtonStyle.Secondary);

  const queueBtn = new ButtonBuilder()
    .setCustomId("music_queue")
    .setEmoji("1584613909753495612")
    .setStyle(ButtonStyle.Secondary);

  const buttons = [pauseResumeBtn];

  if (hasNextTrack) {
    buttons.push(skipBtn);
  }
  buttons.push(stopBtn, loopBtn, radioBtn, queueBtn);

  return new ActionRowBuilder().addComponents(buttons);
}

async function buildNowPlayingMessage(player, track, currentPosition = 0) {
  const { title, author, duration, artworkUrl, uri, isStream } = track.info;
  const requester = track.requester;

  const progressText = isStream
    ? "`🔴 LIVE`"
    : createProgressBar(currentPosition, duration, 22);

  const embed = new EmbedBuilder()
    .setAuthor({ name: "now playing..." })
    .setTitle(`${title} – ${author}`)
    .setDescription(progressText)
    .setTimestamp();

  if (uri) embed.setURL(uri);

  if (artworkUrl) {
    embed.setThumbnail(artworkUrl);
    try {
      const colour = await getAverageColor(artworkUrl);
      embed.setColor(colour.hex);
    } catch (error) {
      print.error(error);
      embed.setColor(0xfcfc80);
    }
  } else {
    embed.setColor(0xfcfc80);
  }

  if (requester) {
    embed.setFooter({
      text: `requested by ${requester.displayName || requester.username}`,
      iconURL:
        typeof requester.displayAvatarURL === "function"
          ? requester.displayAvatarURL()
          : undefined,
    });
  }

  const row = buildPlayerControls(player);

  return { embeds: [embed], components: [row] };
}

async function sendOrUpdateNowPlaying(
  player,
  client,
  track = player.queue.current,
  position = player.position,
) {
  if (!player || !track) return null;

  const channel = client.channels.cache.get(player.textChannelId);
  if (!channel) return null;

  const messagePayload = await buildNowPlayingMessage(player, track, position);
  const existingMsg = player.nowPlayingMessage;

  // 1. If an embed exists and is still the latest message in the channel, edit it in place
  if (existingMsg && channel.lastMessageId === existingMsg.id) {
    try {
      const edited = await existingMsg.edit(messagePayload);
      player.nowPlayingMessage = edited;
      print.debug(`Updated now playing message in guild ${player.guildId}`);
      return edited;
    } catch {
      // Fallback to sending a new message if the old one was deleted
    }
  }

  // 2. Otherwise, delete the old embed (if it still exists) and send a new one at the bottom
  if (existingMsg) {
    await existingMsg.delete().catch(() => null);
    player.nowPlayingMessage = null;
    print.debug(`Deleted old now playing message in guild ${player.guildId}`);
  }

  const sentMessage = await channel.send(messagePayload).catch(() => null);
  print.debug(`Sent new now playing message in guild ${player.guildId}`);
  player.nowPlayingMessage = sentMessage;
  return sentMessage;
}

module.exports = { buildNowPlayingMessage, sendOrUpdateNowPlaying };
