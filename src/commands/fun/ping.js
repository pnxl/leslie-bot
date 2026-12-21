/*
 * A basic test command, it only responds with "Pong!" when it is executed.
 *
 * Copyright (c) Jason Fang 2025
 * Code is licensed under MIT
 */

module.exports = {
  /*
   * Command      : ping
   * Aliases      :
   * Usage        : ping
   * Cooldown     : 0
   */

  name: "ping",
  alias: ["pong"],
  description: "Pong!",
  usage: "{cmdName}",
  cooldown: 0,
  async execute(client, message, args) {
    // Reply to the user with "Pong!"
    await message.reply("Pong!");
  },
};
