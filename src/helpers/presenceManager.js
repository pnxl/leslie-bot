const { ActivityType } = require("discord.js");
const config = require("../../config.json");

// Define your idle/default statuses here
const IDLE_STATUSES = [
  { name: `lo-fi beats | ${config.prefix}help`, type: ActivityType.Listening },
  { name: `your queue | ${config.prefix}help`, type: ActivityType.Watching },
  {
    name: `what's playing? | ${config.prefix}help`,
    type: ActivityType.Playing,
  },
  {
    name: `Yandere Mommy Keeps You in Her Cage ASMR | ${config.prefix}help`,
    type: ActivityType.Listening,
  },
  {
    name: `10 Hours of Dog Barking Sounds | ${config.prefix}help`,
    type: ActivityType.Listening,
  },
];

const CYCLE_INTERVAL_MS = config.idleStatusRotationSpeedInMinutes * 60 * 1000;
let cycleTimer = null;
let lastIdleIndex = -1;

function getActiveTrack(client) {
  const players = client.lavalink?.players;
  if (!players || players.size === 0) return null;

  // Find the first guild currently playing (not paused)
  for (const player of players.values()) {
    if (player.playing && !player.paused && player.queue?.current) {
      return player.queue.current;
    }
  }

  return null;
}

function setRandomIdleStatus(client) {
  if (!client.user || IDLE_STATUSES.length === 0) return;

  // Pick a random status (avoiding repeating the exact same one twice in a row)
  let nextIndex = Math.floor(Math.random() * IDLE_STATUSES.length);
  if (IDLE_STATUSES.length > 1 && nextIndex === lastIdleIndex) {
    nextIndex = (nextIndex + 1) % IDLE_STATUSES.length;
  }
  lastIdleIndex = nextIndex;

  const chosen = IDLE_STATUSES[nextIndex];
  client.user.setActivity(chosen.name, { type: chosen.type });
}

function updateBotPresence(client) {
  if (!client?.user) return;

  const activeTrack = getActiveTrack(client);

  if (activeTrack) {
    // Stop idle rotation while actively playing music
    if (cycleTimer) {
      clearInterval(cycleTimer);
      cycleTimer = null;
    }

    const title = activeTrack.info.title || "music";
    // Discord caps activity names at 128 characters
    client.user.setActivity(`${title.slice(0, 120)} | ${config.prefix}help`, {
      type: ActivityType.Listening,
    });
  } else {
    // Nothing playing across any server -> start/continue idle rotation
    if (!cycleTimer) {
      setRandomIdleStatus(client);
      cycleTimer = setInterval(() => {
        // Double-check before overwriting in case playback started
        if (!getActiveTrack(client)) {
          setRandomIdleStatus(client);
        }
      }, CYCLE_INTERVAL_MS);
    }
  }
}

module.exports = { updateBotPresence };
