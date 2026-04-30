# Hogback Holdout Agent Notes

## Branch

Current branch purpose:

`codex/kimi-continuation`

This branch starts from `origin/kimi` and is where Codex continues work based on Kimi's implementation. Keep it separate from `codex/mainline`, `claude/mainline`, and `kimi`.

## Project Rules

- Keep work inside `I:\Codex\HogbackHoldout` for this checkout.
- Do not commit generated folders, browser QA profiles, logs, `.env` files, or local credentials.
- Keep the project runnable from a fresh clone with `npm install` and `npm run dev`.
- Preserve the browser-first TypeScript/Vite/Three.js direction.
- Keep game targets fictional and satirical.

## Verification Before Push

- Run `npm run build`.
- Check `git status --short`.
- Scan tracked files for obvious secrets before pushing public branches.

