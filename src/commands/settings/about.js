const { EmbedBuilder } = require("discord.js");
const config = require("../../../config.json");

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
        `**/ˈlez.li/** • _noun_\n1. **a very good dog** belonging to a friend, and the third entry in my server's pet-named Discord bot lineup.\n2. **a rotating speaker unit** famous for giving Hammond organs and classic records their signature swirling sound.\n3. **a Discord music bot** supporting YouTube Music, Spotify, SoundCloud, interactive controls, audio filters, and radio autoplay.`,
      )
      .addFields(
        {
          name: "need help?",
          value: `send ${config.prefix}help to see a list of commands!`,
        },
        {
          name: "let me play music for you!",
          value: `[invite me to your server...](https://discord.com/oauth2/authorize?client_id=${process.env.CLIENT_ID}&permissions=281475248557072&integration_type=0&scope=bot)`,
        },
        {
          name: "take a look at my code...",
          value: `git repository: [pnxl/leslie-bot](https://github.com/pnxl/leslie-bot)`,
        },
      )
      .setFooter({
        text: `made with love by poonxal  •  barking on ${client.guilds.cache.size} servers`,
      });

    return message.reply({ embeds: [embed] });
  },
};
