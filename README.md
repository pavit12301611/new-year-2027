# New Year 2027

A small TypeScript + Vite site for New Year 2027:

- **Countdown to midnight IST**, then a **2026 → 2027 transition** (particles explode, regroup into the new year, fireworks).
- **Surprises**: a fortune cookie, a confetti cannon, a `2027` key combo, and a seven-tap secret on the big year.
- **Wish card maker**: draws a 1080 × 1350 card on canvas, downloads it as PNG, or shares it on WhatsApp.
- **Anonymous secret message**: written to a Supabase table that accepts inserts only (no reads from the browser).
- Instagram: https://www.instagram.com/pavitsingh1611

## Structure

```
index.html          markup and sections
src/
  main.ts           boot: wires everything, decides countdown vs. post-midnight state
  config.ts         target time, Instagram URL, Supabase URL and publishable key
  styles.css        all styling
  sky.ts            twinkling starfield + shooting stars
  fx.ts             shared effects canvas (fireworks, confetti, updaters)
  loop.ts           single rAF loop that only runs while effects are active
  transition.ts     the 2026 → 2027 moment
  countdown.ts      countdown boxes and midnight trigger
  surprises.ts      fortune, confetti cannon, key combo, seven-tap secret
  wishcard.ts       wish card canvas drawing + download / share
  secret.ts         anonymous message submit to Supabase
  util.ts           small helpers and toast
public/favicon.svg
```

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the built site
```

## Secret messages (Supabase)

The table `public.secret_messages` has RLS enabled and a single policy that allows anonymous
inserts (`message` 1–500 characters). Visitors cannot read rows. To read the messages, open the
project in the Supabase dashboard (SQL editor) and run:

```sql
select message, created_at from public.secret_messages order by created_at desc;
```

## Deploy (Vercel)

The site is a static Vite build. Vercel detects Vite automatically: build command `npm run build`,
output directory `dist`.
