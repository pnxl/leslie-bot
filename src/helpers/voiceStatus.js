const { Routes } = require("discord.js");
const print = require("./print");

async function setVoiceStatus(client, voiceChannelId, statusText) {
  if (!client || !voiceChannelId) return;

  // Discord limits voice channel status to 500 characters
  const trimmed = statusText ? statusText.slice(0, 500) : "";

  try {
    print.debug(
      `Updating voice status for channel ${voiceChannelId} to "${trimmed}"`,
    );
    await client.rest.put(`${Routes.channel(voiceChannelId)}/voice-status`, {
      body: { status: trimmed },
    });
  } catch (err) {
    print.debug(
      `Could not update voice status for channel ${voiceChannelId}: ${err.message}`,
    );
  }
}

module.exports = { setVoiceStatus };
