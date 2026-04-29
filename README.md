# Hogback Holdout

Browser prototype for a retro 2.5D satirical FPS about reclaiming a fictional Northwest Arkansas-inspired town from cartoon metro creep.

## Run

From a fresh clone of the Codex branch:

```powershell
git clone --branch codex/mainline https://github.com/PaulWallker/nwa-gameboi.git hogback-holdout-codex
cd hogback-holdout-codex
npm install
npm run dev
```

From the existing local working folder:

```powershell
cd I:\Codex\HogbackHoldout
npm install
npm run dev
```

Open:

- Local: `http://localhost:5173/`
- LAN: use the network URL printed by Vite, for example `http://192.168.x.x:5173/`

## Current Prototype

- Mario-style overworld with one playable mission node and one unlockable follow-up node.
- Deterministic first-person street mission.
- Mouse-look and WASD movement.
- Three weapons:
  - `1` Yard Sale Six-Shooter
  - `2` Leaf Blower Of Judgment
  - `3` Cast-Iron Skillet
- Three enemy archetypes:
  - Condo Cultist
  - E-Bike Enforcer
  - Vendor Ghoul
- Objectives:
  - Repair Marnie's diner sign with `E`
  - Destroy three leasing kiosks
  - Clear the trail crossing
  - Survive the finale wave
- Reclaim meter, Metro pressure, victory/failure, results screen, and overworld unlock.

## Test Routes

- Overworld: `http://localhost:5173/`
- Direct mission smoke test: `http://localhost:5173/?mission=1`

## Notes

All project files should stay under `I:\Codex\HogbackHoldout`.

The game does not require API keys or environment variables. Keep any future local credentials in `.env` files; those are ignored by Git.
