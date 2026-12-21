const { Events } = require("discord.js");
const { updateBotPresence } = require("../../helpers/presenceManager");
const gradient = require("gradient-string");
const chalk = require("chalk");

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute(client) {
    console.log(
      chalk.bold(
        gradient.pastel(
          "\nThe bot is ready! Logged in as " + client.user.tag + ".\n",
        ),
      ),
    );
    client.lavalink.init({
      id: client.user.id,
      username: client.user.username,
    });
    updateBotPresence(client);
  },
};
