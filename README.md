# Intentional Internet

Intentional Internet is a browser extension for Chrome and Edge that helps you use social media with more intention instead of falling into endless feeds and recommendations.

It blocks or hides recommendation-heavy surfaces on YouTube, Instagram, and Twitter/X, gives you a simple popup to toggle focus mode, and includes a dashboard for managing your preferences and reviewing basic stats.


## User Interface

<img width="1351" height="723" alt="image" src="https://github.com/user-attachments/assets/01b7a1a5-17c4-4960-922d-a48ec765194f" />

### Dashboard UI

<img width="1342" height="685" alt="image" src="https://github.com/user-attachments/assets/e80873e3-71f4-4664-80fc-7aadffdba00b" />

## What the extension does

- Blocks feeds, reels, recommendations, and other distraction-heavy content on supported platforms
- Lets you pause blocking temporarily with a bypass timer
- Supports per-platform toggles for YouTube, Instagram, and Twitter/X
- Stores your preferences locally in the browser
- Provides a small dashboard for configuration and usage stats

## Supported platforms

- YouTube
- Instagram
- Twitter/X

## Project structure

- manifest.json - browser extension manifest for MV3
- background.js - service worker logic for settings, bypass timers, and stats
- popup/ - popup UI for quick controls
- dashboard/ - full options page UI
- content/ - site-specific content scripts and CSS
- assets/ - extension icons and shared assets

## Setup on your computer

### 1. Prerequisites

Make sure you have:

- Google Chrome or Microsoft Edge
- Node.js and npm installed

You can verify them with:

```bash
node -v
npm -v
```

### 2. Install dependencies

Open a terminal in the project folder and run:

```bash
npm install
```

### 3. Load the extension in your browser

For Chrome:

1. Open chrome://extensions
2. Turn on Developer mode
3. Click Load unpacked
4. Select the project folder

For Edge:

1. Open edge://extensions
2. Turn on Developer mode
3. Click Load unpacked
4. Select the project folder

The extension should appear in your browser toolbar after loading.

### 4. Use it

- Click the extension icon to open the popup
- Turn focus mode on or off
- Use the dashboard to adjust settings for each platform
- Visit supported sites and the extension will apply the blocking behavior

## Optional: rebuild Tailwind styles

If you change the dashboard or popup styles and want to regenerate the CSS, run:

```bash
npx @tailwindcss/cli -i ./dashboard/input.css -o ./dashboard/tailwind.css --watch
```

This is optional for basic use, but useful during UI development.

## Notes

- The extension uses browser storage and runs locally on your machine
- It is designed for personal focus and self-control rather than as a general-purpose content moderation tool
