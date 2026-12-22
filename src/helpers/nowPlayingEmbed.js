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

  const lyricsBtn = new ButtonBuilder()
    .setCustomId("music_lyrics")
    .setEmoji("1584641779838226523")
    .setStyle(ButtonStyle.Secondary);

  const radioBtn = new ButtonBuilder()
    .setCustomId("music_radio")
    .setEmoji(isAutoplay ? "1584612353578770524" : "1584612356510716045")
    .setStyle(isAutoplay ? ButtonStyle.Success : ButtonStyle.Secondary);

  const queueBtn = new ButtonBuilder()
    .setCustomId("music_queue")
    .setEmoji("1584613909753495612")
    .setStyle(ButtonStyle.Secondary);

  // buttons are split into two rows to avoid Discord's 5-button-per-row limit
  // core playback controls
  const playbackButtons = [pauseResumeBtn];
  if (hasNextTrack) {
    playbackButtons.push(skipBtn);
  }
  playbackButtons.push(stopBtn, loopBtn);

  // radio, queue, and other optional buttons
  const modeButtons = [lyricsBtn, radioBtn, queueBtn];

  return [
    new ActionRowBuilder().addComponents(playbackButtons),
    new ActionRowBuilder().addComponents(modeButtons),
  ];
}

async function getSafeAverageColor(url, timeoutMs = 1500) {
  if (!url) return 0x44454c;

  // Normalize YouTube .webp thumbnail URLs to .jpg so sharp/fast-average-color supports them
  const cleanUrl = url.replace(
    /\/vi_webp\/([^/]+)\/[^/]+\.webp.*/,
    "/vi/$1/hqdefault.jpg",
  );

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(cleanUrl, { signal: controller.signal });
    if (!res.ok) return 0x44454c;

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) return 0x44454c;

    const buffer = Buffer.from(await res.arrayBuffer());
    const colour = await getAverageColor(buffer);
    return colour.hex;
  } catch (err) {
    print.debug(`Skipped thumbnail color extraction: ${err.message}`);
    return 0x44454c;
  } finally {
    clearTimeout(timer);
  }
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
    .setColor(track._embedColor || 0x44454c)
    .setTimestamp();

  if (uri) embed.setURL(uri);
  if (artworkUrl) embed.setThumbnail(artworkUrl);

  if (requester) {
    embed.setFooter({
      text: `requested by ${requester.displayName || requester.username}`,
      iconURL:
        typeof requester.displayAvatarURL === "function"
          ? requester.displayAvatarURL()
          : undefined,
    });
  }

  const rows = buildPlayerControls(player);

  return { embeds: [embed], components: rows };
}

async function sendOrUpdateNowPlaying(
  player,
  client,
  track = player.queue.current,
  position = player.position,
) {
  if (!player || !track) return null;

  let channel = client.channels.cache.get(player.textChannelId);
  if (!channel && player.textChannelId) {
    channel = await client.channels.fetch(player.textChannelId).catch((err) => {
      print.error(
        `Failed to fetch text channel ${player.textChannelId} in guild ${player.guildId}:`,
        err,
      );
      return null;
    });
  }

  if (!channel) {
    print.debug(
      `Text channel ${player.textChannelId} not found in guild ${player.guildId}`,
    );
    return null;
  }

  const messagePayload = await buildNowPlayingMessage(player, track, position);
  const existingMsg = player.nowPlayingMessage;

  // 1. Edit in place if it is still the latest message in the channel
  if (existingMsg && channel.lastMessageId === existingMsg.id) {
    try {
      const edited = await existingMsg.edit(messagePayload);
      player.nowPlayingMessage = edited;
      print.debug(`Updated now playing message in guild ${player.guildId}`);
      return edited;
    } catch (err) {
      print.debug(
        `Could not edit existing now playing message in guild ${player.guildId}: ${err.message}`,
      );
    }
  }

  // 2. Delete old embed if present
  if (existingMsg) {
    await existingMsg.delete().catch((err) => {
      print.debug(
        `Could not delete old now playing message in guild ${player.guildId}: ${err.message}`,
      );
      return null;
    });
    player.nowPlayingMessage = null;
  }

  // 3. Send immediately without waiting for thumbnail color extraction
  const sentMessage = await channel.send(messagePayload).catch((err) => {
    print.error(
      `Failed to send now playing message in guild ${player.guildId}:`,
      err,
    );
    return null;
  });

  if (!sentMessage) return null;

  print.debug(`Sent new now playing message in guild ${player.guildId}`);
  player.nowPlayingMessage = sentMessage;

  // 4. Extract dominant color in the background and update the embed once ready
  if (track.info.artworkUrl && !track._embedColor) {
    getSafeAverageColor(track.info.artworkUrl).then(async (hexColor) => {
      track._embedColor = hexColor;
      if (
        hexColor !== 0x44454c &&
        player.nowPlayingMessage?.id === sentMessage.id
      ) {
        const updatedPayload = await buildNowPlayingMessage(
          player,
          track,
          player.position,
        );
        await sentMessage.edit(updatedPayload).catch(() => null);
        print.debug(
          `Updated now playing embed color to ${hexColor} in guild ${player.guildId}`,
        );
      }
    });
  }

  return sentMessage;
}

module.exports = { buildNowPlayingMessage, sendOrUpdateNowPlaying };
