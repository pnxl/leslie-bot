const { Client, GatewayIntentBits, Collection } = require("discord.js");
const { LavalinkManager } = require("lavalink-client");
const print = require("./helpers/print");
require("dotenv").config();

console.clear();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
});
client.commands = new Collection();

require("./helpers/print").setClient(client);

// Init lavalink on client
client.lavalink = new LavalinkManager({
  nodes: [
    {
      authorization: process.env.LAVALINK_PASSWORD || "youshallnotpass",
      host: process.env.LAVALINK_HOST || "127.0.0.1",
      port: parseInt(process.env.LAVALINK_PORT) || 2333,
      id: "main",
    },
  ],
  sendToShard: (guildId, payload) => {
    const guild = client.guilds.cache.get(guildId);
    if (guild) guild.shard.send(payload);
  },
  autoSkip: true,
  client: {
    id: process.env.CLIENT_ID,
    username: "yuki",
  },
  playerOptions: {
    defaultSearchPlatform: "ytmsearch",
  },
});

client.on("raw", (packet) => client.lavalink.sendRawData(packet));

client.on("error", (err) => {
  print.error("Discord Client Error:", err);
});

client.cooldowns = new Collection();

require("./miscellaneous/loader/command")(client);
require("./miscellaneous/loader/discordEvent")(client);
require("./miscellaneous/loader/lavalinkEvent")(client);

client.login(process.env.BOT_TOKEN);
