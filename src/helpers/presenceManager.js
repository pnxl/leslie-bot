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
  if (!client.lavalink?.useable) return null;

  const players = client.lavalink.players;
  if (!players || players.size === 0) return null;

  for (const player of players.values()) {
    if (player.playing && !player.paused && player.queue?.current) {
      return player.queue.current;
    }
  }

  return null;
}

function setRandomIdleStatus(client) {
  if (!client.user || IDLE_STATUSES.length === 0) return;

  let nextIndex = Math.floor(Math.random() * IDLE_STATUSES.length);
  if (IDLE_STATUSES.length > 1 && nextIndex === lastIdleIndex) {
    nextIndex = (nextIndex + 1) % IDLE_STATUSES.length;
  }
  lastIdleIndex = nextIndex;

  const chosen = IDLE_STATUSES[nextIndex];
  client.user.setPresence({
    status: client.lavalink?.useable ? "online" : "idle",
    activities: [{ name: chosen.name, type: chosen.type }],
  });
}

function updateBotPresence(client) {
  if (!client?.user) return;

  const isLavalinkUp = Boolean(client.lavalink?.useable);

  // 1. Lavalink is down -> yellow Idle status dot + pause activity rotation
  if (!isLavalinkUp) {
    if (cycleTimer) {
      clearInterval(cycleTimer);
      cycleTimer = null;
    }
    client.user.setPresence({
      status: "idle",
      activities: [
        { name: "audio server offline :(", type: ActivityType.Custom },
      ],
    });
    return;
  }

  // 2. Lavalink is up -> green Online status dot
  const activeTrack = getActiveTrack(client);

  if (activeTrack) {
    if (cycleTimer) {
      clearInterval(cycleTimer);
      cycleTimer = null;
    }

    const title = activeTrack.info.title || "music";
    // Discord caps activity names at 128 characters
    client.user.setPresence({
      status: "online",
      activities: [
        {
          name: `${title.slice(0, 120)} | ${config.prefix}help`,
          type: ActivityType.Listening,
        },
      ],
    });
  } else {
    if (!cycleTimer) {
      setRandomIdleStatus(client);
      cycleTimer = setInterval(() => {
        if (client.lavalink?.useable && !getActiveTrack(client)) {
          setRandomIdleStatus(client);
        }
      }, CYCLE_INTERVAL_MS);
    } else {
      client.user.setStatus("online");
    }
  }
}

module.exports = { updateBotPresence };
