const print = require("../../helpers/print");
const { EmbedBuilder } = require("discord.js");

module.exports = {
  name: "about",
  alias: ["info"],
  description: "shows information about the bot",
  usage: "{cmdName}",
  cooldown: 5,

  async execute(client, message, args) {
    const embed = new EmbedBuilder()
      .setColor(0xfcfc80)
      .setTitle("leslie — a Discord music bot")
      .setThumbnail(client.user.displayAvatarURL({ size: 512 }))
      .setDescription(
        `**/ˈlez.li/** • _noun_\n1. **a very good dog** belonging to a friend, and the third entry in my server's pet-named Discord bot lineup.\n2. **a rotating speaker unit** famous for giving Hammond organs and classic records their signature swirling sound.\n3. **a Discord music bot** powered by Discord.js v14 and Lavalink v4—supporting YouTube Music, Spotify, SoundCloud, interactive controls, audio filters, and radio autoplay.`,
      )
      .setFooter({
        text: `made with love by poonxal  •  barking on ${client.guilds.cache.size} servers`,
      });

    return message.reply({ embeds: [embed] });
  },
};
