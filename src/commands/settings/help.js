const { EmbedBuilder } = require("discord.js");
const config = require("../../../config.json");

module.exports = {
  name: "help",
  alias: [],
  description: "shows all commands or info about a specific command",
  usage: "{cmdName} [command]",
  cooldown: 0,
  async execute(client, message, args) {
    if (args.length > 1) {
      const embed = new EmbedBuilder().setColor(0xb880fc);

      const cmdName = args[1].toLowerCase();
      const cmd =
        message.client.commands.get(cmdName) ||
        message.client.commands.find(
          (cmd) => cmd.alias && cmd.alias.includes(cmdName),
        );

      if (!cmd) {
        return message.reply({
          content: `that command does not exist! 🐕‍🦺`,
        });
      }

      embed.setTitle(`${config.prefix}${cmd.name}`);
      embed.setDescription(
        cmd.description || "this command doesn't have a description!",
      );
      embed.addFields(
        {
          name: "usage",
          value: config.prefix + cmd.usage.replace(/{cmdName}/g, cmd.name),
        },
        {
          name: "aliases",
          value: cmd.alias.length
            ? cmd.alias.join(", ")
            : "this command has no aliases",
        },
        { name: "cooldown", value: `${cmd.cooldown || 0} seconds` },
      );

      message.reply({
        embeds: [embed],
      });
    } else {
      const embed = new EmbedBuilder()
        .setColor(0xfcfc80)
        .setTitle("all commands");

      // Get commands from collection
      for (const key of message.client.commands) {
        const cmd = key[1];

        if (cmd.folder === "admin") {
          continue;
        } else {
          embed.addFields({
            name: `${config.prefix}${cmd.usage.replace(
              /{cmdName}/g,
              cmd.name,
            )} `,
            value: cmd.description,
          });
        }
      }

      message.reply({
        embeds: [embed],
      });
    }
  },
};
