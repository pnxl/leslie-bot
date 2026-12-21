const print = require("../../helpers/print");
const { updateBotPresence } = require("../../helpers/presenceManager");

module.exports = {
  name: "disconnect",
  isNodeEvent: true,
  execute(node, reason, client) {
    print.warn(
      `Disconnected from Lavalink node: \`${node.options.id}\`!`,
      `Reason: ${reason}`,
    );
    for (const player of client.lavalink.players.values()) {
      player.destroy().catch(() => null);
    }
    updateBotPresence(client);
  },
};
