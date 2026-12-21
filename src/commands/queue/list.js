const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
} = require("discord.js");

const print = require("../../helpers/print");

const TRACKS_PER_PAGE = 10;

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

function buildQueuePage(player, page = 0) {
  const current = player.queue.current;
  const tracks = player.queue.tracks || [];
  const totalPages = Math.max(1, Math.ceil(tracks.length / TRACKS_PER_PAGE));
  const safePage = Math.min(Math.max(page, 0), totalPages - 1);

  const start = safePage * TRACKS_PER_PAGE;
  const end = start + TRACKS_PER_PAGE;
  const pageTracks = tracks.slice(start, end);

  // Calculate total remaining queue duration (excluding livestreams)
  const totalDurationMs =
    (current?.info?.isStream ? 0 : current?.info?.duration || 0) +
    tracks.reduce(
      (acc, t) => acc + (t.info?.isStream ? 0 : t.info?.duration || 0),
      0,
    );

  const nowPlayingDuration = current.info.isStream
    ? "LIVE"
    : formatTime(current.info.duration);

  const nowPlayingLine = current.info.uri
    ? `[${current.info.title} – ${current.info.author}](${current.info.uri}) [${nowPlayingDuration}]`
    : `${current.info.title} – ${current.info.author}  [${nowPlayingDuration}]`;

  let description = `**now playing:**\n${nowPlayingLine}\n`;

  if (tracks.length === 0) {
    description += "*no upcoming songs in the queue!*";
  } else {
    const listLines = pageTracks.map((track, idx) => {
      const position = start + idx + 1;
      const dur = track.info.isStream
        ? "LIVE"
        : formatTime(track.info.duration);
      const titlePart = track.info.uri
        ? `${track.info.title}`
        : track.info.title;

      return `${position}. ${track.info.uri ? `[${titlePart} – ${track.info.author}](${track.info.uri})` : `${titlePart} – ${track.info.author}`} [${dur}]`;
    });

    description += `**up next:**\n${listLines.join("\n")}`;
  }

  const embed = new EmbedBuilder()
    .setAuthor({ name: `queue • ${tracks.length} upcoming` })
    .setDescription(description)
    .setColor(0xfcfc80)
    .setFooter({
      text: `page ${safePage + 1}/${totalPages}  •  total duration: ${formatTime(totalDurationMs)}  •  loop: ${player.repeatMode}`,
    });

  if (totalPages <= 1) {
    return { embeds: [embed], components: [], totalPages };
  }

  const prevBtn = new ButtonBuilder()
    .setCustomId("queue_prev")
    .setEmoji("1584593992396578973")
    .setStyle(ButtonStyle.Secondary)
    .setDisabled(safePage === 0);

  const nextBtn = new ButtonBuilder()
    .setCustomId("queue_next")
    .setEmoji("1584593989640781824")
    .setStyle(ButtonStyle.Secondary)
    .setDisabled(safePage >= totalPages - 1);

  const row = new ActionRowBuilder().addComponents(prevBtn, nextBtn);

  return { embeds: [embed], components: [row], totalPages };
}

module.exports = {
  name: "queue",
  alias: ["q", "list", "playlist"],
  description: "shows the current queue with pagination",
  usage: "{cmdName} [page]",
  cooldown: 5,
  buildQueuePage,
  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);

    if (!player || !player.queue.current) {
      return message.reply("there is nothing playing at the moment!");
    }

    // Allow jumping straight to a page number (e.g., $queue 2)
    const requestedPage = args[1] ? parseInt(args[1], 10) - 1 : 0;
    let currentPage = Number.isNaN(requestedPage)
      ? 0
      : Math.max(0, requestedPage);

    const initialPayload = buildQueuePage(player, currentPage);
    const queueMsg = await message.channel.send({
      embeds: initialPayload.embeds,
      components: initialPayload.components,
    });

    if (initialPayload.totalPages <= 1) return;

    const collector = queueMsg.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 60_000, // Buttons stay active for 60 seconds
    });

    collector.on("collect", async (interaction) => {
      if (interaction.user.id !== message.author.id) {
        return interaction.reply({
          content: "run `$queue` yourself to flip through pages!",
          ephemeral: true,
        });
      }

      const activePlayer = client.lavalink.getPlayer(message.guild.id);
      if (!activePlayer || !activePlayer.queue.current) {
        collector.stop();
        return interaction.update({
          content: "the queue has ended!",
          embeds: [],
          components: [],
        });
      }

      if (interaction.customId === "queue_prev") {
        currentPage = Math.max(0, currentPage - 1);
      } else if (interaction.customId === "queue_next") {
        currentPage += 1;
      }

      const updatedPayload = buildQueuePage(activePlayer, currentPage);
      await interaction.update({
        embeds: updatedPayload.embeds,
        components: updatedPayload.components,
      });
    });

    collector.on("end", async () => {
      await queueMsg.edit({ components: [] }).catch(() => null);
    });
  },
};
