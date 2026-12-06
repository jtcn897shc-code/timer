# Welcome Home: 10-minute service countdown

A full-screen 16:9 countdown for the projector. Backgrounds loop with film grain, the
church's Vision, Mission and announcements take over the screen at set times, the last
ten seconds drop as physical numbers, and zero lands on **WELCOME HOME**.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/, ready for any host (Vercel, Netlify, a USB stick + `npm run preview`)
```

## Controls

It always opens paused at **10:00**. Move the mouse (or tap) and a control bar appears at the
bottom; it hides itself after 3 seconds so the projected picture stays clean.

| Control | Does |
|---|---|
| ▶ Start / ❚❚ Pause (or Space) | Start or pause |
| ↺ Reset (or R) | Back to 10:00, paused |
| −1m −10s +10s +1m (or ← → , Shift for a minute) | Adjust while running or paused |
| Set `mm:ss` | Jump to an exact time left, e.g. `7:30` (a plain `8` means 8 minutes) |
| End at `3:00 PM` → Go | Counts down to that clock time. Holds at 10:00 until ten minutes before, then runs by itself |
| ⛶ (or F) | Fullscreen |

## URL options

| Option | Example | Does |
|---|---|---|
| `t` | `?t=90` | Countdown length in seconds (handy for rehearsing the ending) |
| `start` | `?start` | Starts right away |
| `end` | `?end=15:00` | Same as End at: holds at 10:00, then hits zero exactly at 3:00 PM |

## Editing

Everything you would change is in `src/config.ts`: the service name, day/time and address, the Vision and
Mission wording, the announcements, when each one appears (`at` = seconds left), which
background goes with it, and the background list.

- Backgrounds live in `public/bg/`. Add a `.webp`/`.jpg` there and add a line to `BACKGROUNDS`.
  `cover` fills the screen and pans; `float` suits a dark photo with one subject in the middle.
- The font is Array Bold Wide (`public/fonts/`). The logo is `public/logo.png`.

## Timeline (default)

| Time left | What happens |
|---|---|
| 10:00 → 0:31 | Big timer over looping backgrounds. Seven moments (Vision, Prayer Revival, Mission, Lifegroups, This week, Vision, Mission) shrink the timer into the corner for ~20 s each. |
| 0:30 → 0:11 | Build-up: pictures cut faster, colour drains, grain rises, the clock pulses. |
| 0:10 → 0:01 | Each number punches in, then falls into a physics pile; the screen flips black/white every tick. |
| 0:00 | The pile drops away and **WELCOME HOME** stamps in. It stays up until you reset. |
