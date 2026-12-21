module.exports = {
  name: "play",
  alias: ["p"],
  description: "plays a song or playlist",
  usage: "{cmdName} <query>",
  cooldown: 0,

  async execute(client, message, args) {
    if (args.length < 2)
      return message.reply("please provide a song name/url or playlist link!");

    const query = args.slice(1).join(" ");
    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel)
      return message.reply("you need to be in a voice channel to play music!");

    await message.channel.sendTyping();

    const player = client.lavalink.createPlayer({
      guildId: message.guild.id,
      voiceChannelId: voiceChannel.id,
      textChannelId: message.channel.id,
      selfDeaf: true,
    });

    if (!player.connected) await player.connect();

    const res = await player.search({ query }, message.author);

    if (!res.tracks.length)
      return message.reply("i couldn't find any results for your query!");

    if (res.loadType === "playlist") {
      player.queue.add(res.tracks);
      await message.reply(
        `i've added **${res.tracks.length}** songs from **${res.playlist?.name || "the playlist"}** to the queue!`,
      );
    } else {
      player.queue.add(res.tracks[0]);
      await message.reply(
        `i've added **${res.tracks[0].info.title}** by **${res.tracks[0].info.author}** to the queue!`,
      );
    }

    if (!player.playing) await player.play();
  },
};
