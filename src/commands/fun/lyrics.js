const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
} = require("discord.js");
const emojis = require("../../../emojis.json");
const print = require("../../helpers/print");

// Clean common YouTube/Spotify title noise so LRCLIB matches accurately
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function cleanTrackTitle(rawTitle, author = "") {
  let cleaned = rawTitle
    .replace(
      /\s*[\(\[](?:official\s*)?(?:music\s*)?(?:video|audio|lyric[s]?|visualizer|mv|hd|4k|live|remix|feat\.?[^\)\]]*|ft\.?[^\)\]]*)[\)\]]/gi,
      "",
    )
    .replace(/\s+(?:feat\.?|ft\.?)\s+.+$/i, "")
    .trim();

  if (author) {
    // Strip "- Topic" from YouTube auto-generated channel names before matching
    const cleanAuthor = author.replace(/\s*-\s*Topic$/i, "").trim();
    const escapedAuthor = escapeRegex(cleanAuthor);

    // Strip leading "Artist - Title" or "Artist – Title"
    cleaned = cleaned.replace(
      new RegExp(`^${escapedAuthor}\\s*[-–—:|]\\s*`, "i"),
      "",
    );

    // Strip trailing "Title - Artist" or "Title – Artist"
    cleaned = cleaned.replace(
      new RegExp(`\\s*[-–—:|]\\s*${escapedAuthor}$`, "i"),
      "",
    );
  }

  return cleaned.trim();
}

// Parse LRC string "[mm:ss.xx] line" into [{ timeMs, text }]
function parseSyncedLyrics(lrcText) {
  if (!lrcText) return [];
  const lines = [];
  const regex = /^\[(\d{2}):(\d{2})\.(\d{2,3})\]\s*(.*)$/;

  for (const rawLine of lrcText.split("\n")) {
    const match = rawLine.trim().match(regex);
    if (!match) continue;

    const minutes = parseInt(match[1], 10);
    const seconds = parseInt(match[2], 10);
    const msPart = match[3].padEnd(3, "0");
    const timeMs = minutes * 60_000 + seconds * 1000 + parseInt(msPart, 10);
    const text = match[4].trim() || "♪";

    lines.push({ timeMs, text });
  }

  return lines.sort((a, b) => a.timeMs - b.timeMs);
}

// Find the active lyric index for a given playback position
function getActiveLineIndex(parsedLines, positionMs) {
  // Add ~400ms lookahead to compensate for Discord message edit latency
  const effectivePos = positionMs + 400;
  let activeIdx = 0;

  for (let i = 0; i < parsedLines.length; i++) {
    if (parsedLines[i].timeMs <= effectivePos) {
      activeIdx = i;
    } else {
      break;
    }
  }
  return activeIdx;
}

// Render a rolling window around the active lyric line
function formatLiveWindow(
  parsedLines,
  activeIdx,
  windowBefore = 2,
  windowAfter = 4,
) {
  const start = Math.max(0, activeIdx - windowBefore);
  const end = Math.min(parsedLines.length, activeIdx + windowAfter + 1);

  return parsedLines
    .slice(start, end)
    .map((line, idx) => {
      const actualIdx = start + idx;
      if (actualIdx === activeIdx) {
        return `**▶ ${line.text}**`;
      }
      return `-# ${line.text}`;
    })
    .join("\n");
}

// Split plain lyrics into clean pages by line breaks without cutting words in half
function paginateLyrics(lyricsText, maxChars = 1800) {
  const lines = lyricsText.split("\n");
  const pages = [];
  let current = "";

  for (const line of lines) {
    if ((current + "\n" + line).length > maxChars && current.length > 0) {
      pages.push(current.trim());
      current = line;
    } else {
      current = current ? `${current}\n${line}` : line;
    }
  }

  if (current.trim()) {
    pages.push(current.trim());
  }

  return pages.length > 0 ? pages : ["no lyrics are available :("];
}

async function fetchLyricsFromLrclib({ title, author, durationMs, rawQuery }) {
  const headers = {
    "User-Agent": "LeslieBot/1.0 (Discord Music Bot)",
    Accept: "application/json",
  };

  // 1. Try exact/best match first when we have track metadata
  if (title && author) {
    const exactUrl = new URL("https://lrclib.net");
    exactUrl.pathname = "/api/get";
    exactUrl.searchParams.set("track_name", title);
    exactUrl.searchParams.set("artist_name", author);
    if (durationMs && durationMs > 0) {
      exactUrl.searchParams.set(
        "duration",
        String(Math.round(durationMs / 1000)),
      );
    }

    const exactRes = await fetch(exactUrl, { headers });
    const exactType = exactRes.headers.get("content-type") || "";

    if (exactRes.ok && exactType.includes("application/json")) {
      const data = await exactRes.json();
      if (data?.plainLyrics || data?.syncedLyrics || data?.instrumental) {
        return data;
      }
    }
  }

  // 2. Fallback to fuzzy search
  const searchQuery = rawQuery || `${title} ${author}`.trim();
  const searchUrl = new URL("https://lrclib.net");
  searchUrl.pathname = "/api/search";
  searchUrl.searchParams.set("q", searchQuery);

  const searchRes = await fetch(searchUrl, { headers });
  const searchType = searchRes.headers.get("content-type") || "";

  if (!searchRes.ok || !searchType.includes("application/json")) return null;

  const results = await searchRes.json();
  if (!Array.isArray(results) || results.length === 0) return null;

  const withLyrics = results.filter(
    (r) =>
      (r.plainLyrics && r.plainLyrics.trim().length > 0) ||
      (r.syncedLyrics && r.syncedLyrics.trim().length > 0),
  );

  // Prefer a match with synced lyrics and clean trackName when available
  const cleanSyncedMatch = withLyrics.find(
    (r) =>
      r.syncedLyrics &&
      r.artistName &&
      !r.trackName.toLowerCase().includes(r.artistName.toLowerCase()),
  );

  const cleanMatch = withLyrics.find(
    (r) =>
      r.artistName &&
      !r.trackName.toLowerCase().includes(r.artistName.toLowerCase()),
  );

  return cleanSyncedMatch || cleanMatch || withLyrics[0] || results[0];
}

module.exports = {
  name: "lyrics",
  aliases: ["ly", "lyric"],
  description: "show lyrics for the current song or a searched track",
  usage: "{cmdName} [song | live]",
  cleanTrackTitle,
  paginateLyrics,
  fetchLyricsFromLrclib,
  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    const rawArg = args.slice(1).join(" ").trim();
    const wantsLive = rawArg.toLowerCase() === "live";
    const customQuery = wantsLive ? "" : rawArg;

    if (!customQuery && (!player || !player.queue.current)) {
      print.debug(
        `User ${message.author.tag} tried to fetch lyrics in guild ${message.guild.name}, but there was nothing playing and no query was provided.`,
      );
      return message.reply(
        "there is nothing playing at the moment—pass a song name like `$lyrics <song>`!",
      );
    }

    const currentTrack = player?.queue?.current;
    const trackIdentifier = currentTrack?.info?.identifier;
    const cleanedTitle = currentTrack
      ? cleanTrackTitle(currentTrack.info.title, currentTrack.info.author)
      : "";
    const cleanedAuthor = currentTrack
      ? currentTrack.info.author.replace(/\s*-\s*Topic$/i, "").trim()
      : "";

    const searchPayload = customQuery
      ? { rawQuery: customQuery }
      : {
          title: cleanedTitle,
          author: cleanedAuthor,
          durationMs: currentTrack.info.duration,
          rawQuery: `${cleanedTitle} ${cleanedAuthor}`,
        };

    try {
      const match = await fetchLyricsFromLrclib(searchPayload);

      if (!match) {
        print.debug(
          `User ${message.author.tag} tried to fetch lyrics in guild ${message.guild.name}, but no lyrics were found for query: ${customQuery || currentTrack.info.title}`,
        );
        return message.reply(
          `i couldn't find any lyrics for **${customQuery || `${currentTrack.info.title} by ${currentTrack.info.author}`}**!`,
        );
      }

      const displayTitle = cleanTrackTitle(match.trackName, match.artistName);

      if (match.instrumental) {
        const instEmbed = new EmbedBuilder()
          .setAuthor({ name: "lyrics viewer" })
          .setTitle(`${displayTitle} – ${match.artistName}`)
          .setDescription("*this track is an instrumental*")
          .setColor(currentTrack?._embedColor || 0xfcfc80);

        return message.reply({ embeds: [instEmbed] });
      }

      const parsedSynced = parseSyncedLyrics(match.syncedLyrics);
      const canLiveSync =
        !customQuery &&
        Boolean(player && trackIdentifier) &&
        parsedSynced.length > 0;

      // Fallback plain lyrics (strip timestamps if LRCLIB only provided syncedLyrics)
      const plainText =
        match.plainLyrics || parsedSynced.map((line) => line.text).join("\n");

      if (!plainText) {
        print.debug(
          `User ${message.author.tag} tried to fetch lyrics in guild ${message.guild.name}, but no plain lyrics were available for query: ${customQuery || currentTrack.info.title}`,
        );
        return message.reply(
          `i couldn't find any plain lyrics for **${displayTitle}** by **${match.artistName}** :(`,
        );
      }

      const pages = paginateLyrics(plainText, 1800);
      let currentPage = 0;
      let isLiveMode = wantsLive && canLiveSync;
      let liveInterval = null;
      let lastRenderedLine = -1;

      const stopLiveSync = () => {
        if (liveInterval) {
          clearInterval(liveInterval);
          liveInterval = null;
        }
        isLiveMode = false;
        lastRenderedLine = -1;
      };

      const buildStaticEmbed = (pageIdx) => {
        const embed = new EmbedBuilder()
          .setAuthor({ name: "lyrics viewer" })
          .setTitle(`${displayTitle} – ${match.artistName}`)
          .setDescription(pages[pageIdx])
          .setColor(currentTrack?._embedColor || 0xfcfc80)
          .setFooter({
            text:
              pages.length > 1
                ? `page ${pageIdx + 1}/${pages.length}  •  source: lrclib`
                : "source: lrclib",
          });

        if (!customQuery && currentTrack?.info?.artworkUrl) {
          embed.setThumbnail(currentTrack.info.artworkUrl);
        }

        return embed;
      };

      const buildLiveEmbed = (activeIdx, endedReason = null) => {
        const embed = new EmbedBuilder()
          .setAuthor({
            name: "lyrics viewer",
          })
          .setTitle(`${displayTitle} – ${match.artistName}`)
          .setDescription(formatLiveWindow(parsedSynced, activeIdx))
          .setColor(currentTrack?._embedColor || 0xfcfc80)
          .setFooter({
            text: endedReason
              ? `${endedReason}  •  source: lrclib`
              : "source: lrclib",
          });
        if (currentTrack?.info?.artworkUrl) {
          embed.setThumbnail(currentTrack.info.artworkUrl);
        }
        return embed;
      };
      const buildControls = (pageIdx) => {
        const buttons = [];
        if (!isLiveMode && pages.length > 1) {
          buttons.push(
            new ButtonBuilder()
              .setCustomId("lyrics_prev")
              .setEmoji(emojis.prevpage)
              .setStyle(ButtonStyle.Secondary)
              .setDisabled(pageIdx === 0),
            new ButtonBuilder()
              .setCustomId("lyrics_next")
              .setEmoji(emojis.nextpage)
              .setStyle(ButtonStyle.Secondary)
              .setDisabled(pageIdx >= pages.length - 1),
          );
        }
        if (canLiveSync) {
          buttons.push(
            new ButtonBuilder()
              .setCustomId("lyrics_toggle_live")
              .setLabel(isLiveMode ? "stop following" : "follow song")
              .setStyle(isLiveMode ? ButtonStyle.Danger : ButtonStyle.Success),
          );
        }
        return buttons.length > 0
          ? [new ActionRowBuilder().addComponents(buttons)]
          : [];
      };
      const initialIdx = isLiveMode
        ? getActiveLineIndex(parsedSynced, player.position)
        : 0;
      if (isLiveMode) lastRenderedLine = initialIdx;
      const sentMsg = await message.reply({
        embeds: [
          isLiveMode
            ? buildLiveEmbed(initialIdx)
            : buildStaticEmbed(currentPage),
        ],
        components: buildControls(currentPage),
      });
      let collector = null;
      const startLiveSync = () => {
        stopLiveSync();
        isLiveMode = true;
        liveInterval = setInterval(async () => {
          const activePlayer = client.lavalink.getPlayer(message.guild.id);
          // Stop automatically if playback stopped or switched to another song
          if (
            !activePlayer ||
            activePlayer.queue?.current?.info?.identifier !== trackIdentifier
          ) {
            const finalIdx =
              lastRenderedLine >= 0
                ? lastRenderedLine
                : parsedSynced.length - 1;
            stopLiveSync();
            if (collector) collector.stop("track_changed");
            await sentMsg
              .edit({
                embeds: [buildLiveEmbed(finalIdx, "song ended")],
                components: [],
              })
              .catch(() => null);
            return;
          }
          if (activePlayer.paused) return;
          const activeIdx = getActiveLineIndex(
            parsedSynced,
            activePlayer.position,
          );
          // Only call Discord API when the active lyric line changes
          if (activeIdx === lastRenderedLine) return;
          lastRenderedLine = activeIdx;
          await sentMsg
            .edit({
              embeds: [buildLiveEmbed(activeIdx)],
              components: buildControls(currentPage),
            })
            .catch(() => {
              // Message was deleted by a user -> clean up interval
              stopLiveSync();
              if (collector) collector.stop("message_deleted");
            });
        }, 1800);
      };
      if (isLiveMode) {
        startLiveSync();
      }
      // Only attach a collector if there are pagination or live sync buttons
      if (pages.length <= 1 && !canLiveSync) return;
      collector = sentMsg.createMessageComponentCollector({
        componentType: ComponentType.Button,
        time: 300_000, // 5 minutes
      });
      collector.on("collect", async (btnInt) => {
        if (btnInt.user.id !== message.author.id) {
          return btnInt
            .reply({
              content: "run \`$lyrics\` yourself to control this viewer!",
              ephemeral: true,
            })
            .catch(() => null);
        }
        if (btnInt.customId === "lyrics_prev") {
          currentPage = Math.max(0, currentPage - 1);
          return btnInt
            .update({
              embeds: [buildStaticEmbed(currentPage)],
              components: buildControls(currentPage),
            })
            .catch(() => null);
        }
        if (btnInt.customId === "lyrics_next") {
          currentPage = Math.min(pages.length - 1, currentPage + 1);
          return btnInt
            .update({
              embeds: [buildStaticEmbed(currentPage)],
              components: buildControls(currentPage),
            })
            .catch(() => null);
        }
        if (btnInt.customId === "lyrics_toggle_live") {
          if (isLiveMode) {
            stopLiveSync();
            return btnInt
              .update({
                embeds: [buildStaticEmbed(currentPage)],
                components: buildControls(currentPage),
              })
              .catch(() => null);
          } else {
            const activePlayer = client.lavalink.getPlayer(message.guild.id);
            if (
              !activePlayer ||
              activePlayer.queue?.current?.info?.identifier !== trackIdentifier
            ) {
              return btnInt
                .reply({
                  content: "that song is no longer playing!",
                  ephemeral: true,
                })
                .catch(() => null);
            }
            const idx = getActiveLineIndex(parsedSynced, activePlayer.position);
            startLiveSync();
            lastRenderedLine = idx;
            return btnInt
              .update({
                embeds: [buildLiveEmbed(idx)],
                components: buildControls(currentPage),
              })
              .catch(() => null);
          }
        }
      });
      collector.on("end", async (_collected, reason) => {
        stopLiveSync();
        if (reason !== "track_changed" && reason !== "message_deleted") {
          await sentMsg.edit({ components: [] }).catch(() => null);
        }
      });
    } catch (error) {
      print.error(`Error fetching lyrics: ${error.stack || error}`);
      return message.reply("something went wrong while fetching lyrics!");
    }
  },
};
