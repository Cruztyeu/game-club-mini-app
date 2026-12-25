# Game Club — Telegram Mini App

React/Vite prototype with long backgammon, short backgammon, and Durak screens.

## Run locally

```bash
npm ci
npm run dev
```

The local Express API can be started with `npm start` after building. The game screens do not require the API.

## Deploy to Vercel

Import this GitHub repository in Vercel. The Vercel project settings are configured in `vercel.json`:

- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`

After deployment, use the generated HTTPS domain as the Mini App URL in BotFather.
