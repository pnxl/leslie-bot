/*
 * This file loads the events inside the /events/discord
 * folder, and then pushes it to the main bot file
 * for listening
 *
 * Copyright (c) Jason Fang 2025
 * Code is licensed under MIT
 */

// Import the required modules
const { readdirSync } = require("node:fs");
const print = require("../../helpers/print");

module.exports = async (client) => {
  // Define the path for commands folder and filter only .js files
  const evnFile = readdirSync("./src/events/lavalink").filter((file) =>
    file.endsWith(".js"),
  );

  // Create arrays for event counting
  let evnNode = 0;
  let evnLavalink = 0;

  for (const f of evnFile) {
    const loc = `../../events/lavalink/${f}`;
    const evn = require(loc);

    print.debug(`The Lavalink event \`${f}\` has been loaded successfully!`);

    if (evn.isNodeEvent) {
      // If the event only happens once
      client.lavalink.nodeManager.on(evn.name, (...args) =>
        evn.execute(...args, client),
      );
      evnNode++;
    } else {
      // If the event happens multiple times
      client.lavalink.on(evn.name, (...args) => evn.execute(...args, client));
      evnLavalink++;
    }
  }

  print.log(
    `Successfully loaded ${evnNode} node events and ${evnLavalink} Lavalink events.`,
  );
};
