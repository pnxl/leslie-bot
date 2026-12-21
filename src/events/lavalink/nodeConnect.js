const print = require("../../helpers/print");

module.exports = {
  name: "connect",
  isNodeEvent: true,
  execute(node) {
    print.log(`Connected to Lavalink node: \`${node.options.id}\`!`);
  },
};
