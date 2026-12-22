# Tone Scope

A phone-first web app that listens to a singer and shows whether each note is on pitch, sharp or flat. The full plan is in [PRD.md](PRD.md), a copy of the [online PRD](https://claude.ai/artifact/387RhtdtxXkxvuyV7FE7SE).

Version 1 is built: the tuner, range check, scales and modes, warm-ups, note quiz, medals and backup. Still to come: hosting, final voice recordings and the two-week trial.

## Run it

```
npm install
npm run dev        # on this computer
npm run dev:phone  # on a phone on the same Wi-Fi
npm test
npm run build      # the finished site is in dist/
```

Phones only allow mic access over HTTPS, so `dev:phone` uses a self-signed certificate. Open the `https://` Network address it prints, and accept the browser's certificate warning once. If the page doesn't load, allow Node.js through Windows Firewall on private networks.

The built site is static files with relative addresses, so any HTTPS host can serve `dist/` from any folder. It needs a connection to open: there is no offline mode.

## How it fits together

- `public/capture-worklet.js` collects mic samples on the audio thread.
- `src/pitch/` finds the pitch, steadies it and judges it.
- `src/audio/studio.ts` is the one place the app listens and plays. It ignores the mic while the app is sounding, so the app never judges itself.
- `src/music/`, `src/practice/`, `src/progress/` hold the rules: scales, timing and scoring, medals, streaks and saving. These have no screens, so the tests cover them directly.
- `src/tuner/`, `src/scales/`, `src/warmups/`, `src/quiz/`, `src/medals/`, `src/range/`, `src/settings/`, `src/install/` are the screens.

Progress is saved in the browser (`localStorage`, key `tone-scope:progress`). There is no server and no tracking.

## Changing content

- Warm-up exercises and routines: `src/warmups/exercises.ts`
- Quiz levels: `src/quiz/levels.ts`
- Medals: `src/progress/medals.ts`
- Modes and their one-line descriptions: `src/music/scales.ts`

The lip trill and siren examples in `public/sounds/voice/` are placeholders. To replace one, save your recording under the same name and set its length in `CLIP_SECONDS`. Sources and licences are in [public/sounds/CREDITS.txt](public/sounds/CREDITS.txt).
