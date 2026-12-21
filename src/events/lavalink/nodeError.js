const print = require("../../helpers/print");
const { updateBotPresence } = require("../../helpers/presenceManager");

module.exports = {
  name: "error",
  isNodeEvent: true,
  execute(node, error, client) {
    print.error(
      `Error in Lavalink node: \`${node.options.id}\`!`,
      `Error: ${error.message}`,
    );
    updateBotPresence(client);
  },
};
