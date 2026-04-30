# Hogback Holdout - Kimi Continuation

This branch is a Codex continuation of the `kimi` branch. It is intentionally separate from:

- `codex/mainline`
- `claude/mainline`
- `kimi`

## Run In A Browser

From a fresh clone:

```powershell
git clone --branch codex/kimi-continuation https://github.com/PaulWallker/nwa-gameboi.git hogback-holdout-kimi-codex
cd hogback-holdout-kimi-codex
npm install
npm run dev
```

Open the Vite URL printed in the terminal, usually:

`http://localhost:5173/`

For LAN testing, use the network URL Vite prints, such as:

`http://192.168.x.x:5173/`

## Build

```powershell
npm run build
```

## Current Scope

- Retro 2.5D browser FPS prototype.
- Title, overworld, loading, mission, and results states.
- Procedural street generation.
- First-person movement and combat.
- Condo Cultist, E-Bike Enforcer, and Vendor Ghoul enemies.
- Objectives, score, HUD, gore, audio manager, and progression systems.

## Secret Safety

This prototype does not require API keys or environment variables.

Ignored local-only files include:

- `node_modules/`
- `dist/`
- `qa/`
- `.chrome-qa-*/`
- `.env`
- `.env.*`
- local logs

Do not commit local credentials, tokens, or private machine state.

