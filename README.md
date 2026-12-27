# Game Club — Telegram Mini App

React/Vite prototype with long backgammon, short backgammon, and Durak screens.

## Run locally

```bash
npm ci
npm start
```

Copy `.env.example` to `.env`, fill in the server-only values below, then start with `npm start`. Never commit `.env`. The Express server builds the frontend and runs the API.

## Deploy to Vercel

Import this GitHub repository in Vercel. The Vercel project settings are configured in `vercel.json`:

- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`

After deployment, use the generated HTTPS domain as the Mini App URL in BotFather.

## Telegram login and shared rooms

1. Create a Supabase project and run `supabase/schema.sql` in its SQL Editor.
2. In Vercel project settings, add these server-only environment variables:
   - `TELEGRAM_BOT_TOKEN` — token from BotFather (never expose it in frontend variables).
   - `SUPABASE_URL` — the project URL.
   - `SUPABASE_SERVICE_ROLE_KEY` — the server-side service-role key; do not use a `VITE_` prefix.
3. Redeploy. Open the Mini App from Telegram; Telegram's signed launch data is verified by the API before a profile or room request is accepted.

Rooms are listed and refreshed every five seconds. Room stakes are non-transferable virtual points only; this project does not deposit, escrow, transfer, or pay out money. The current multiplayer work covers Telegram identity and room creation/joining. Game rules, synchronized moves, and settlement are not implemented yet.
