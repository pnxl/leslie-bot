/*
 * Print helper for beautiful console logging. print.debug
 * only shows if you have `verbose = true` on config!
 *
 * Copyright (c) Jason Fang 2025
 * Code is licensed under MIT
 */

// Import the required modules and load from .env file
const chalk = require("chalk");
const config = require("../../config.json");

module.exports = class print {
  static client = null;

  static setClient(client) {
    this.client = client;
  }

  static logToDiscord(message) {
    if (!config.logChannelId || !this.client?.isReady()) return;

    const channel = this.client.channels.cache.get(config.logChannelId);
    if (!channel?.isTextBased()) return;

    channel
      .send(message.slice(0, 2000), { allowedMentions: { parse: [] } })
      .catch((error) => console.error("Failed to send log to Discord:", error));
  }

  static debug(str) {
    if (config.verbose === true) {
      console.log(chalk.dim(`[DBG] ${str}`));
      this.logToDiscord(`[DBG] ${str}`);
    }
  }
  static info(str) {
    console.log(`[${chalk.blue("INF")}] ${chalk.dim(str)}`);
    this.logToDiscord(`[INF] ${str}`);
  }
  static log(str) {
    console.log(`[${chalk.cyan("LOG")}] ${str}`);
    this.logToDiscord(`[LOG] ${str}`);
  }
  static warn(str) {
    console.log(`${chalk.black.bgYellow("[WRN]")} ${chalk.yellow(str)}`);
    this.logToDiscord(`[WRN] ${str}`);
  }
  static error(str) {
    console.log(`${chalk.black.bgRed("[ERR]")} ${chalk.red(str)}`);
    this.logToDiscord(`[ERR] ${str}`);
  }
};
