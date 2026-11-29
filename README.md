# project-seed-insole

A smart insole for active adults aged 60 to 70, with a companion app that turns walking data into plain-language insights and activity suggestions.

This repository holds the clickable prototype of the companion app, working name **Seed**, in [`app/`](app/).

**[Open the clickable prototype](https://claude.ai/artifact/LFAk6Lwe7swgeZAXM8hbHS)**. It is designed for a phone screen.

## Run it

Needs Node 20 or newer.

```bash
cd app
npm install
npm run dev        # http://localhost:5173, also reachable from a phone on the same Wi-Fi
npm test           # checks the Movement Score logic
npm run build      # static build in app/dist, works from any folder or static host
```

The app is designed for phones. On a computer it shows as a phone-width column. In Chrome, open DevTools and pick a phone size for the best view.

## What is in the prototype

| Area | Screens |
| --- | --- |
| Setup | Welcome with English and Thai, what Seed does, profile with validation, interests and step goal, privacy choices, pairing both insoles, calibration walk |
| Today | Movement Score with its four parts, steps ring, walking time, active minutes, left–right share, today's insight or a walking-change warning, recommended activity |
| Walking change | After a sport (basketball in the demo), compares today's walking with the usual week: weight on each foot, heel load, step evenness, rhythm. Asks how the leg feels. A sore or painful answer puts today's plan on hold and suggests seeing a doctor or physiotherapist, with a report to send. No diagnosis |
| Movement Score | Score out of 100, zone (green zone 70+, building up 50–69, needs a boost below 50), each part with its weight and a button to raise the weakest one, four-week trend, how the score works |
| Insights | A grid of rings for steps, walking time, walking rhythm, left–right balance, foot pressure at 4 points per foot, foot posture, step evenness and distance, each with a two-word status. Each has a detail page with a 7-day chart, what it means and what helps |
| Activities | Link to History, today's plan built from the weakest score part, library of 7 activities, detail with reason, steps and safety note, guided timer, done screen with score and goal update |
| History (from Activities) | Day (steps by hour), week (tap a day, this week against last week, what changed, next-week suggestion), month (weekly averages, score trend, goal progress) |
| Insoles (tab) | Both insoles split into four areas (toe, ball, outer arch, heel), each shaded by how much weight it takes on an average step or, with live readings on, right now, then each insole's connection, battery and sync time, sensor screen with all 10 sensors and simulated live readings, sensor check, connection help, pairing, insole settings |
| Me | Profile, goals, privacy and sharing, share a 4-week report, notifications, membership, language, appearance, prototype controls |

The five main journeys all click through: first-time setup, understanding a metric, doing a recommended activity, fixing a disconnected insole, and reviewing the week.

**States.** Loading while syncing, first day without enough data, walking changed after basketball, sync failed with retry, right insole disconnected (balance and pressure pause with a reason, the score re-weights), and right insole battery low. Switch between them in **Me > Prototype controls**.

**Language.** English and Thai for the whole app. Switch on the welcome screen or in **Me > Language**.

**Appearance.** Light by default. The app always opens in light mode. Dark mode swaps the colourway (navy ground, light text) and turns on only when chosen in **Me > Appearance**.

## Design system

Defined once as CSS custom properties at the top of [`app/src/styles.css`](app/src/styles.css), with reusable components in [`app/src/components/ui.jsx`](app/src/components/ui.jsx).

- **Colour:** navy ink `#14263B` for text, teal `#0B7A71` only for the main button, progress, links and focus, a grey-green ground `#F4F5F3` and white cards. Status colours (connected, needs attention, not connected) always come with an icon and words. Every text pair passes WCAG AA. Dark mode redefines the same tokens.
- **Type:** Figtree for Latin text, Noto Sans Thai for Thai. Body 17px, nothing a user needs to read below 13px, screen titles 30px, key numbers 44px with tabular figures.
- **Shape and touch:** one card style (24px radius, 1px line, no shadow), one button pair (filled teal main action, outlined secondary), 54px buttons, every tap target 44px or more.
- **Data labels:** every number is tagged Measured, Estimated or Experimental.
- **Motion:** small hover and press feedback, the goal ring filling, and a loading shimmer. All of it turns off with the phone's reduce motion setting.

Design direction came from the UI/UX Pro Max and tasteskill rules in `.claude/skills/`.

## Code layout

```
app/src/
  data/mock.js       mock user, 28 days of walking data, device, activities, membership
  data/score.js      Movement Score logic (and score.test.js)
  metrics.js         how each insight is read from the data
  content.js         labels, today's plan, date helpers
  store.jsx          app state, navigation, language, theme (saved in the browser)
  i18n/th.js         Thai text, keyed by the English text
  components/        icons and shared UI
  screens/           one file per area
```

Mock data is kept apart from the screens. To connect real insoles, replace the exports in `data/mock.js` with data from the sync service in the same shape. The screens should not need to change.

## Assumptions and limits

- **Hardware:** two insoles, each with 4 pressure sensors (heel, outer arch, ball, toe) and 1 motion sensor on an ESP32, as in the team's circuit plan. Battery level assumes the board reports it.
- **Movement Score:** the four parts and their weights (activity 35%, walking steadiness 25%, left–right balance 20%, foot posture 20%) and the zone cut-offs are product assumptions. They need validation with real sensor data before launch. The score is labelled Beta and as a wellness guide, not a medical assessment.
- **No diagnoses:** the app shows movement patterns only. It names no condition and gives no fall-risk score. When a pattern lasts weeks, it suggests mentioning it to a doctor and offers a report the user sends themselves. No hospital is named because no partnership is confirmed.
- **Estimated and experimental metrics:** step evenness and foot posture are estimates from step timing and pressure. Distance has no GPS and is marked Experimental.
- **Simulated:** Bluetooth pairing, reconnecting, sensor check, live readings and the session timer run on timers. "Today" is fixed to Sunday 29 November 2026.
- **To confirm with the team:** the app name, the 7,000-step default goal, real membership terms and price, a support contact, battery life and the charging method.

### Needs real hardware integration

Bluetooth pairing and reconnecting, live sensor readings, sync, battery level, firmware version and updates, the sensor self-check, "find my insole", calibration, step detection and every computed metric.
