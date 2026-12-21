function parseDurationOffsetToMs(args) {
  if (!args || args.length === 0) return null;

  const raw = args.join("").trim().toLowerCase();

  // Plain number without unit defaults to seconds (e.g., "15" -> 15000ms)
  if (/^\d+$/.test(raw)) {
    return parseInt(raw, 10) * 1000;
  }

  // Match combinations like "1h", "2m", "30s", "1m30s", "1h2m10s"
  const tokenRegex =
    /(\d+)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes|s|sec|secs|second|seconds)/g;
  let totalMs = 0;
  let matchedLength = 0;
  let match;

  while ((match = tokenRegex.exec(raw)) !== null) {
    matchedLength += match[0].length;
    const value = parseInt(match[1], 10);
    const unit = match[2];

    if (unit.startsWith("h")) {
      totalMs += value * 3600 * 1000;
    } else if (unit.startsWith("m")) {
      totalMs += value * 60 * 1000;
    } else {
      totalMs += value * 1000;
    }
  }

  // Reject invalid strings with leftover unrecognized characters
  if (matchedLength !== raw.length || totalMs <= 0) return null;

  return totalMs;
}

function formatTime(ms) {
  const safeMs = Math.max(0, ms || 0);
  const totalSeconds = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

module.exports = { parseDurationOffsetToMs, formatTime };
