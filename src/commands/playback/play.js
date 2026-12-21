const { buildNowPlayingMessage } = require("../../helpers/nowPlayingEmbed");
const print = require("../../helpers/print");

module.exports = {
  name: "play",
  alias: ["p"],
  description: "plays a song or playlist",
  usage: "{cmdName} <query>",
  cooldown: 1,

  async execute(client, message, args) {
    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel)
      return message.reply("you need to be in a voice channel to play music!");

    // Resume if there is an existing player and it is paused
    if (args.length < 2) {
      const existingPlayer = client.lavalink.getPlayer(message.guild.id);
      if (existingPlayer && existingPlayer.paused) {
        if (existingPlayer.voiceChannelId !== voiceChannel.id) {
          print.debug(
            `User ${message.author.tag} tried to resume playback in a different voice channel.`,
          );
          return message.reply(
            "you need to be in the same voice channel as me to resume playback!",
          );
        }

        clearInactivityTimer(existingPlayer);

        await existingPlayer.resume();

        if (existingPlayer.nowPlayingMessage && existingPlayer.queue.current) {
          const updated = await buildNowPlayingMessage(
            existingPlayer,
            existingPlayer.queue.current,
            existingPlayer.position,
          );
          await existingPlayer.nowPlayingMessage
            .edit(updated)
            .catch(() => null);
        }

        print.debug(
          `User ${message.author.tag} resumed playback in guild ${message.guild.name}.`,
        );

        return message.reply(
          `resumed playback!\n-# (requested by ${message.author.displayName})`,
        );
      }

      print.debug(
        `User ${message.author.tag} tried to play a song in guild ${message.guild.name}.`,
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

    const res = await player.search({ query }, message.author);

    if (!res.tracks.length) {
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
      const updated = await buildNowPlayingMessage(
        player,
        player.queue.current,
        player.position,
      );
      await player.nowPlayingMessage.edit(updated).catch(() => null);
      print.debug(
        `User ${message.author.tag} updated the now playing message in guild ${message.guild.name}.`,
      );
    }
  },
};
