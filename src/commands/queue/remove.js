const print = require("../../helpers/print.js");

module.exports = {
  name: "remove",
  alias: ["rm", "delete", "del"],
  description: "removes a song from the queue",
  usage: "{cmdName} <position>",
  cooldown: 1,

  async execute(client, message, args) {
    const player = client.lavalink.getPlayer(message.guild.id);
    if (!player || !player.queue.current) {
      print.debug(
        `User ${message.author.tag} tried to shuffle the queue in guild ${message.guild.name}, but there was nothing playing.`,
      );
      return message.reply("there is nothing playing at the moment!");
    }

    const voiceChannel = message.member?.voice?.channel;
    if (!voiceChannel || voiceChannel.id !== player.voiceChannelId) {
      print.debug(
        `User ${message.author.tag} tried to shuffle the queue in guild ${message.guild.name}, but they were not in the same voice channel.`,
      );
      return message.reply(
        "you must be in the same voice channel as me to control playback!",
      );
    }

    const totalTracks = player.queue.tracks.length;
    if (totalTracks === 0) {
      print.debug(
        `User ${message.author.tag} tried to remove a track from the queue in guild ${message.guild.name}, but there were no tracks in the queue.`,
      );
      return message.reply(
        "there are no upcoming songs in the queue to remove!",
      );
    }

    const position = parseInt(args[1], 10);
    if (Number.isNaN(position) || position < 1 || position > totalTracks) {
      print.debug(
        `User ${message.author.tag} tried to remove a track from the queue in guild ${message.guild.name}, but provided an invalid position: ${args[1]}`,
      );
      return message.reply(
        `please provide a valid track number between **1** and **${totalTracks}**!`,
      );
    }

    const index = position - 1;
    const removedTitle =
      player.queue.tracks[index]?.info?.title || "unknown track";
    const removedArtist =
      player.queue.tracks[index]?.info?.author || "unknown artist";

    await player.queue.remove(index);
    print.debug(
      `User ${message.author.tag} removed track "${removedTitle}" by ${removedArtist} from the queue in guild ${message.guild.name}.`,
    );
    await message.reply(
      `removed **${removedTitle}** by **${removedArtist}** from the queue!`,
    );

    // Refresh Now Playing embed (hides Skip button if queue is now empty)
    if (player.queue.tracks.length === 0) {
      await sendOrUpdateNowPlaying(player, client);
    }
  },
};
