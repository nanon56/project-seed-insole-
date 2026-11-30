# Simulated usability run

A bot that runs the five tasks from the usability test plan (slide 05/06) on the real prototype in `app/`,
as 25 personas from the target group, and fills the results table (slide 06/06).

**This is a simulated pre-test, not feedback from people.** Use it to find and fix design problems before
the 25 real sessions, and keep real results in the table for the submission.

## How it works

- Personas B01–B25: Thai adults aged 60–70, active at least once a week (walking, golf, swimming, yoga, racket sports…),
  daily smartphone users. Each has a reading speed, a tap speed and how carefully they read a screen. Seeded, so reruns match.
- Every tap is a real click in the prototype (Playwright, iPhone-sized screen).
- At each step the bot picks a button by information scent: buttons whose words match the task pull it,
  primary buttons stand out, buttons below the fold need a scroll. A wrong pick is clicked for real, counted as an error,
  then the bot goes back.
- The moderator rule from the plan: after 60 s stuck on a step, help is given (`~`). Over 300 s, the task is not done (`✗`).
- Time is modelled from reading the visible words and tapping, not wall-clock time.
- SEQ and SUS are **modelled** from success, errors and time. Nobody answered a questionnaire.

## Run it

```bash
cd app && npm ci && npx vite --port 5179 &   # the prototype
node ../usability-bot/run.cjs                # writes usability-bot/out/results.{json,csv}
cd ../usability-bot && python3 build_slides.py && node capture.cjs   # slides: .pptx and .png
```

`TESTERS=3` runs a quick subset. `APP_URL` points at another copy of the app.

## Limits

- It tests whether a task can be found and done, not whether people understand or trust what they see.
- Answers to T2 and T3 are read from the screen, so they are always right once the screen is reached.
- English only. Buttons that leave the test (sample data, pair later, reset, stop) are never tapped.
