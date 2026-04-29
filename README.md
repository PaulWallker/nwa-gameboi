# Backroads Vigilante

Claude prototype branch for the Northwest Arkansas-inspired browser game.

## Run

From a fresh clone of the Claude branch:

```powershell
git clone --branch claude/mainline https://github.com/PaulWallker/nwa-gameboi.git nwa-gameboi-claude
cd nwa-gameboi-claude
npm install
npm run dev
```

Then open the local Vite URL printed in the terminal, usually:

`http://localhost:5173/`

## Build

```powershell
npm run build
```

## Notes

- This branch is intentionally separate from `codex/mainline`.
- The game does not require API keys or environment variables.
- `node_modules`, `dist`, `.claude`, logs, and `.env` files are ignored so local tool state and secrets do not get pushed.

