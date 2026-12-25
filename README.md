# Leslie — a Discord music bot

**/ˈlez.li/** • _noun_

1. **a very good dog** belonging to a friend, and the third entry in my server's pet-named Discord bot lineup.
2. **a rotating speaker unit** famous for giving Hammond organs and classic records their signature swirling sound.
3. **a Discord music bot** powered by Discord.js v14 and Lavalink v4—supporting YouTube Music, Spotify, SoundCloud, interactive controls, audio filters, and radio autoplay.

---

## Features

- Play songs and playlist from YouTube, Spotify (via LavaSrc), and SoundCloud, with automatic fallback to alternative platforms if a track is blocked or age-restricted
- An interactive now playing embed, with:
  - Dynamic album-art color extraction and progress bar
  - Single-embed management, that automatically edits in place when at the bottom of the channel or reposts cleanly below new messages
  - Interactive buttons for **Pause/Resume**, **Skip**, **Stop**, **Loop**, **Radio Mode**, and an ephemeral paginated **Queue** viewer
- Displays the currently playing song in the voice channel status
- Configurable empty channel grace period with auto-pause when everyone leaves, with auto-resume when someone returns
- Configurable inactivity timeout when the queue ends or playback remains paused for too long, then auto-disconnects from the voice channel
- Radio mode where it autoplays related tracks from YouTube mixes or YouTube Music when the queue finishes.
- Real-time Lavalink EQ and timescale presets (`$bassboost`, `$nightcore`, `$vaporwave`, `$clearfilters`).

## Setup and Installation

### Prerequisites

- Node.js v18 or higher
- A [spotify-tokener](https://github.com/topi314/spotify-tokener) instance running on your server
- A Lavalink instance running on your server
- A Discord Bot Token with Message Content Intent and Server Members/Voice States enabled in the [Discord Developer Portal](https://discord.com)

### Configuring your Lavalink Server

Set up a Lavalink server according to the [official Lavalink documentation](https://lavalink.dev/getting-started/docker.html).

```yml
plugins:
  lavasrc:
    providers:
      - "ytmsearch:%QUERY%"
      - "scsearch:%QUERY%"
    sources:
      spotify: true
    spotify:
      preferAnonymousToken: true
      customTokenEndpoint: "" # Your self-hosted spotify-tokener instance
      countryCode: "" # Your 2-letter country code for Spotify searches (e.g. "US", "GB", "JP")
      playlistLoadLimit: 6
  youtube:
    enabled: true
    remoteCipher:
      url: "https://cipher.kikkia.dev/" # Or your self-hosted yt-cipher URL
      userAgent: "leslie"
    allowSearch: true
    allowDirectVideoIds: true
    allowDirectPlaylistIds: true
    clients:
      - MUSIC
      - TVHTML5_SIMPLY
      - TV
      - ANDROID_VR
      - WEB
      - WEBEMBEDDED
    oauth:
      enabled: true
      refreshToken: "" # Your YouTube OAuth refresh token, obtainable when you log in to your Lavalink instance
lavalink:
  plugins:
    - dependency: "dev.lavalink.youtube:youtube-plugin:1.18.2" # Check GitHub for the latest version
      snapshot: false
    - dependency: "com.github.topi314.lavasrc:lavasrc-plugin:4.8.3"
      snapshot: false
  server:
    password: "youshallnotpass" # Change this to a strong password, and make sure it's set in your bot's .env file
    sources:
      youtube: false
      # ... settings for other sources
    filters:
      volume: true
      equalizer: true
      karaoke: true
      timescale: true
      tremolo: true
      vibrato: true
      distortion: true
      rotation: true
      channelMix: true
      lowPass: true
  # ... everything else
```

### Running the Bot

1.  **Creating a new application in the Discord Developer Portal**
    - Go to the [Discord Developer Portal](https://discord.com/developers/applications) and click **New Application**.
    - Give your application a name (e.g., "Leslie") and click **Create**.
    - Navigate to the **Bot** tab and click **Add Bot**, then confirm by clicking **Yes, do it!**.
    - Under the **Token** section, click **Copy** to copy your bot token. You'll need this for your `.env` file.
    - Under the **OAuth2** tab, select **URL Generator**, choose the `bot` scope, and select the following permissions:
      - Send Messages
      - Embed Links
      - Attach Files
      - Use External Emojis
      - Read Message History
      - Connect
      - Speak
      - Set Voice Channel Status
    - Under the **Emojis** tab, upload emojis for the bot's now playing embed, you'll want to take note of the emoji IDs. Unfortunately, I can't provide mine due to licensing restrictions, but you can find free-to-use emojis on [Discord Emoji](https://discordemoji.com/) or [Emoji.gg](https://emoji.gg/).
    - Copy the generated URL and open it in your browser to invite your bot to your server.

2.  **Clone the repository and install dependencies**

    ```bash
    git clone https://github.com/pnxl/leslie-bot.git
    cd leslie-bot
    npm install
    ```

3.  **Populating environment variables**

    Create a `.env` file in the project root:

    ```env
    BOT_TOKEN=your_discord_bot_token
    CLIENT_ID=your_discord_client_id
    LAVALINK_PASSWORD=youshallnotpass
    LAVALINK_HOST=127.0.0.1
    LAVALINK_PORT=2333
    ```

4.  **Providing settings for the bot**

    Create a `config.json` file in the project root:

    ```json
    {
      "name": "leslie",
      "verbose": true,
      "logChannelId": "some_channel_id",
      "prefix": "$",
      "ownerId": "your_discord_user_id",
      "repository": "https://github.com/pnxl/leslie-bot",
      "inactivityGracePeriodInMinutes": 15,
      "emptyChannelGracePeriodInMinutes": 1,
      "idleStatuses": "set in src/helpers/presenceManager.js",
      "idleStatusRotationSpeedInMinutes": 5
    }
    ```

5.  **Providing emojis for the bot**

    Create an `emojis.json` file in the project root:

    ```json
    {
      "forward": "forward_emoji_id",
      "listening": "listening_emoji_id",
      "loopoff": "loopoff_emoji_id",
      "loopon": "loopon_emoji_id",
      "looptrack": "looptack_emoji_id",
      "lyrics": "lyrics_emoji_id",
      "nextpage": "nextpage_emoji_id",
      "pause": "pause_emoji_id",
      "prevpage": "prevpage_emoji_id",
      "queue": "queue_emoji_id",
      "radiooff": "radiooff_emoji_id",
      "radioon": "radioon_emoji_id",
      "resume": "resume_emoji_id",
      "stop": "stop_emoji_id"
    }
    ```

6.  **Starting Leslie**

    ```bash
    node src/index.js
    ```

    or start it with `pm2` for automatic restarts on crashes or server reboots

    ```bash
    npm run start
    ```

## Roadmap

- [ ] Persistent PostgreSQL storage for play history, user favorites, and server preferences.
- [ ] Opt-in monthly and all-time listening summaries, top tracks/artists, total hours in voice channels, and server-wide listener rankings.
- [ ] A `❤️` button on the Now Playing embed to save tracks to personal or server-wide playlists with one-click playback.
- [ ] Per-user and per-server settings with customizable default volume, DJ role restrictions, default autoplay, fair-share queue interleaving, and privacy toggles.

## License

Licensed under the MIT license. See the file `LICENSE` for more information.
