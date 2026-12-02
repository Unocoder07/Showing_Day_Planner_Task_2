# Showing Day

A phone-friendly planner for GTA realtors. Pick a city, see the next 7 days, and save a showing with the forecast that was true when you booked it.

**Name:** [Your full name]
**Email:** [your email]

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The forecast works without Supabase. Saving showings and the weather cache need the database.

```bash
npm test
```

Tests cover the slot score, day ranking, Toronto past-slot rules, the 3-hour cache window, and form validation.

## Database

In Supabase, run `supabase/schema.sql`. Put `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` and in the Vercel project. Do not use `NEXT_PUBLIC_` for either value. Row level security is on and there is no policy for the public anon key. The browser never receives the service role key.

## What makes a slot good or bad

Daytime only: 10 AM–12 PM, 12–2 PM, 2–4 PM, and 4–6 PM, America/Toronto.

Each slot starts at 100. Rain, snow, and thunderstorms take the largest cut (capped, with storms pushed lower). A comfortable showing is about 12–22°C with light wind. Colder or hotter hours, strong wind, and heavy cloud score lower because visitors and listing photos suffer. A dry cloudy day can still be a good showing.

| Score | Label |
| --- | --- |
| 85–100 | Excellent |
| 70–84 | Good |
| 50–69 | Fair |
| 30–49 | Poor |
| 0–29 | Bad |

Days are ranked by their best remaining slot. A saved showing is flagged when the score drops by 20 or more, or when a fair-or-better booking falls below 50.

## Caching

The browser asks our server for a saved forecast first. A row younger than 3 hours is reused, so Open-Meteo is not called on every page load. If the row is missing, older than 3 hours, or you tap Refresh, the browser calls Open-Meteo and the server stores the new payload. That is also why blocking `api.open-meteo.com` in the browser shows the failure state on a first visit or a refresh. If an older row exists, it stays on screen with a warning. If both fail, the page explains the problem and does not go blank.

## Assumptions

- Default city is Toronto. Coordinates are one point per city, not the property.
- The 7 days include today. Slots that have already ended are not recommended.
- No login. Anyone with the link can save a showing. That matches the brief.
- Not built: maps, reminders, cities outside the six, or times outside 10 AM–6 PM.

## Deploy and submit

Deploy the Next.js app on Vercel with the two environment variables. Keep it live for at least a week.

- Live URL: [fill in after deploy]
- GitHub: [repository link]
- Video (5–10 min, camera on): [link]

## AI tools

Built with Cursor. The UI skill first suggested a glassmorphism marketing page and a teal palette. That fights a phone tool for agents, and the brighter gold failed normal-text contrast, so the screen is a plain white layout with gold reserved for the button (`#8A5A00` on white) and a decorative bar.
