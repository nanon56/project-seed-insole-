# Seed insole app: interactive prototype

A mobile-first, clickable prototype of the companion app for the Seed smart insole, designed for active adults aged 60–70 (Green Zone). Plain HTML, CSS and JavaScript modules: no build step and no dependencies.

## Run it

```bash
cd app
python3 -m http.server 8000      # any static server works
# open http://localhost:8000 on your phone or in a browser at phone width
```

Opening `index.html` straight from the file system won't work, because browsers block JavaScript modules on `file://`.

Tests for the data logic: `node --test app/tests/summary.test.mjs`

## What's in it

| Screen | What it does |
|---|---|
| Onboarding | Welcome, how it works, name (required) plus optional birth year and height, activity preferences and step goal, pairing and a 5-second standing calibration |
| Today | Greeting, insole status, steps vs goal, walking time and brisk minutes, left/right balance, one plain-language insight, the next suggested activity, this week's goal days |
| Insights | Today / 7 days / 4 weeks. Steps chart with goal line, walking rhythm (steps per minute), left/right foot pressure map with a zone table, left-share trend, step timing (marked Experimental), "How your insoles measure" |
| Plan | 3 activities picked from the last 7 days of data, each with duration, effort, steps, and the reason it was picked. Start a guided session with timer and live step count, or mark as done. Results feed back into Today and History |
| History | Week-by-week navigation, totals and averages, this week vs last week chart, 8-week goal-day matrix, day-by-day list with day details, a suggested next step |
| Insoles | Left and right status, battery, last sync, Sync now, troubleshooting checklist with a failed-then-successful reconnect, pairing, recalibration, settings, and demo controls to switch between connected, disconnected and low-battery states |
| Profile | Name, goals (steppers), activity preferences, notifications, privacy (what is and isn't collected, research sharing, doctor sharing marked "Coming later"), membership, theme, restart prototype |

States covered: loading (first sync), empty (no steps yet today, weeks before recording began), disconnected, low battery, reconnect failure, form validation error, success.

## Structure

```
app/
  index.html            local entry point
  artifact.html         same app, shell for the hosted preview
  styles/tokens.css     design tokens: color (light and dark), type, radius, touch size
  styles/app.css        components: cards, stacked metric cards, buttons, chips, sheets, charts
  src/data/mock.js      sample user, device and 8 weeks of daily records
  src/data/api.js       the only data entry point. Replace with BLE/back-end calls
  src/lib/summary.js    pure functions: weekly summaries, changes, plain-word labels
  src/model.js          derived values shared by screens, incl. how today's plan is picked
  src/ui.js             icons, buttons, pills, toggles, sheets and SVG charts
  src/screens/*.js      one file per screen
  src/app.js            routing (#today, #insights …), actions, timers
```

## Design system in brief

- **Look**: taken from the Xmethod reference shot: sage-paper background, stone and soft teal/lilac cards, stacked rounded cards with one large number each, two-tone headlines, hatched columns and a dot-matrix calendar. The brief asked for deep navy, so the text "black" is a navy-black (#0F1A1F).
- **Type**: Hanken Grotesk. Body is 17px; nothing is smaller than 14px. Hero numbers are 56px.
- **Touch**: every control is at least 44–48px.
- **Color never stands alone**: status pills always pair an icon with words. Changes are written out ("Up 7% on the week before"). Charts use texture plus labels. Left and right feet use teal and violet, and that pair was checked for color-blind separation.
- **Dark mode**: full token set. It follows the phone setting, or can be switched in Profile.

## Assumptions

- **Hardware**: per the team's build list, each insole has an ESP32, 4 FSR pressure sensors (heel, outer midfoot, ball, big toe) and an MPU6050 motion sensor. The app only shows what that hardware can reasonably measure: steps, walking time, cadence, brisk minutes (cadence ≥ ~100), left/right load share and pressure by zone.
- **Experimental**: step-timing consistency is labeled Experimental and uses placeholder thresholds.
- **Left out on purpose**: fall-risk scores, walking speed, diagnoses and heart rate.
- **Sample data**: all numbers are generated. The same 8 weeks appear on every load, and today's figures follow the clock.
- **Placeholders**: membership details, the support phone number, battery life (about 5 days) and the privacy and encryption statements describe how the product is intended to work. None of them are confirmed.
- **Hospital sharing**: shown only as "Coming later". No hospital is named, because no partnership is confirmed.
- **Language**: English only for now.

## Needs real hardware or a back end

- Bluetooth pairing, reconnecting and syncing (all simulated with timers now)
- Calibration logic for the pressure sensors (currently a 5-second countdown)
- Turning raw sensor streams into steps, cadence, load share and step timing, then validating them against lab equipment
- A battery reading (depends on the charging circuit)
- Accounts, cloud storage, encryption, export and deletion
- Notifications
- Using the "How did it feel?" answers to adjust suggestions
