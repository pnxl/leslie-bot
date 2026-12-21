const { sendOrUpdateNowPlaying } = require("../../helpers/nowPlayingEmbed");
const print = require("../../helpers/print");

module.exports = {
  name: "add",
  alias: ["a"],
  description: "adds a song or playlist to the queue",
  usage: "{cmdName} <query>",
  cooldown: 1,

  async execute(client, message, args) {
    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel)
      return message.reply("you need to be in a voice channel to play music!");

    // Resume if there is an existing player and it is paused
    if (args.length < 2) {
      print.debug(
        `User ${message.author.tag} tried to add a song in guild ${message.guild.name}.`,
      );
      return message.reply("please provide a song name/url or playlist link!");
    }

    const query = args.slice(1).join(" ");

    await message.channel.sendTyping();

    const player = client.lavalink.createPlayer({
      guildId: message.guild.id,
      voiceChannelId: voiceChannel.id,
      textChannelId: message.channel.id,
      selfDeaf: true,
    });

    if (!player.connected) await player.connect();

    const searchQuery = query.startsWith("http")
      ? { query }
      : { query, source: "ytmsearch" };

    const res = await player.search(searchQuery, message.author);

    // 1. Handle Lavalink load errors (rate limits, private playlists, unavailable tracks)
    if (res.loadType === "error") {
      const cause = res.exception?.cause || "";
      const errMsg = res.exception?.message || "unknown error";

      print.warn(
        `Failed to load query "${query}" in guild ${message.guild.name}: ${errMsg} (${cause})`,
      );

      // Clean up the empty player if nothing is playing yet
      if (
        !player.playing &&
        !player.paused &&
        player.queue.tracks.length === 0
      ) {
        await player.destroy();
      }

      if (cause.includes("429") || errMsg.includes("429")) {
        return message.reply(
          "spotify is rate-limiting requests right now—please wait a few minutes and try again!",
        );
      }

      if (cause.includes("404") || errMsg.toLowerCase().includes("private")) {
        return message.reply(
          "i couldn't access that playlist or track—make sure it's set to **public**!",
        );
      }

      return message.reply(
        `something went wrong while loading that track: \`${errMsg}\``,
      );
    }

    // 2. Handle genuine empty search results
    if (!res.tracks || res.tracks.length === 0) {
      print.debug(
        `User ${message.author.tag} tried to play a song in guild ${message.guild.name}, but no results were found for query: ${query}`,
      );
      return message.reply("i couldn't find any results for your query!");
    }

    const wasAlreadyActive = player.playing || player.paused;

    if (res.loadType === "playlist") {
      player.queue.add(res.tracks);
      print.debug(
        `User ${message.author.tag} added a playlist to the queue in guild ${message.guild.name}: ${res.playlist.name}`,
      );
      await message.reply(
        `i've added **${res.tracks.length}** songs from **${res.playlist?.name || "the playlist"}** to the queue!\n-# (requested by ${message.author.displayName})`,
      );
    } else {
      player.queue.add(res.tracks[0]);
      print.debug(
        `User ${message.author.tag} added a song to the queue in guild ${message.guild.name}: ${res.tracks[0].info.title}`,
      );
      await message.reply(
        `i've added **${res.tracks[0].info.title}** by **${res.tracks[0].info.author}** to the queue!\n-# (requested by ${message.author.displayName})`,
      );
    }

    if (!wasAlreadyActive) {
      print.debug(
        `User ${message.author.tag} started playback in guild ${message.guild.name}.`,
      );
      await player.play();
    } else if (player.nowPlayingMessage && player.queue.current) {
      await sendOrUpdateNowPlaying(player, client);
    }
  },
};
