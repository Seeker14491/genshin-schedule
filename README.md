[![License](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/Seeker14491/genshin-schedule/blob/master/LICENSE)

# Genshin Schedule

Track Resin in Genshin Impact and Vitality in Silver Palace. Switch games using the link on either home page.

## Features

- Sync data across devices
- Independent Resin and Vitality reminders through the same Discord bot
- Mobile friendly
- Keyboard shortcuts
- Dark mode

![home](images/home.png)

## Local preview

With Bash 4.3+ and Node.js 22.17+ installed, run `./dev.sh` from the repository root. It installs missing web dependencies and starts the app and fake API together.

Open [Silver Palace](http://localhost:5173/silver-palace/home) or [Genshin Impact](http://localhost:5173/genshin/home). You can continue without signing in or use a test account. The fake API keeps account data in memory and never sends Discord messages. Press Ctrl+C to stop both servers.

## Building from source

This website consists of two subprojects: [web](web) and [sync](sync)

- `web` frontend serving the website, written in TypeScript with SvelteKit
- `sync` backend handling API requests and Discord notifications, written in C# with ASP.NET Core

Navigate to the respective subproject directories for detailed build instructions.

## Deployment

The provided Dockerfiles ([web](web/Dockerfile) and [sync](sync/Dockerfile)) build production images. Both use the repository root as their build context, which is what [captain-definition-web](captain-definition-web) and [captain-definition-sync](captain-definition-sync) configure for [CapRover](https://caprover.com/).

To build both images locally, run [build.sh](build.sh). It reads build arguments such as `PUBLIC_API_URL` from `.env` if it exists.

| Image  | Port | Notes                                                                                                                         |
| ------ | ---- | ----------------------------------------------------------------------------------------------------------------------------- |
| `web`  | 3000 | Static files served by nginx. See [web environment variables](web/README.md#environment-variables).                           |
| `sync` | 80   | Needs PostgreSQL. See [sync configuration](sync/README.md#configuration). Prometheus metrics are served on port 9802. |
