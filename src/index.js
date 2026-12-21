/*
 * The main bot file, it handles events and logins to the
 * Discord API
 *
 * Copyright (c) Jason Fang 2025
 * Code is licensed under MIT
 */

// Import the required modules and load from .env file
const { Client, GatewayIntentBits, Collection } = require("discord.js");
const { LavalinkManager } = require("lavalink-client");
require("dotenv").config();

// Clear the console when started
console.clear();

// Create a new client and a collection for the commands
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
    leaveOnEmpty: true,
    leaveOnEnd: true,
    leaveOnStop: true,
    volume: 100,
  },
});

client.on("raw", (packet) => client.lavalink.sendRawData(packet));

// Create a new collection to store cooldowns for commands
client.cooldowns = new Collection();

// Call the command and event loader
require("./miscellaneous/loader/command")(client);
require("./miscellaneous/loader/discordEvent")(client);
require("./miscellaneous/loader/lavalinkEvent")(client);

// Finally, login to the Discord API
client.login(process.env.BOT_TOKEN);
