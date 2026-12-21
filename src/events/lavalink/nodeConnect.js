const print = require("../../helpers/print");
const { updateBotPresence } = require("../../helpers/presenceManager");

module.exports = {
  name: "connect",
  isNodeEvent: true,
  execute(node, client) {
    print.log(`Connected to Lavalink node: \`${node.options.id}\`!`);
    updateBotPresence(client);
  },
};
