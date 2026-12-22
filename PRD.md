# Tone Scope PRD

Dec 22, 2026 · Flux Real

> Copy of the [online PRD](https://claude.ai/artifact/387RhtdtxXkxvuyV7FE7SE), saved on Dec 22, 2026. Changes made online don't appear here automatically.

## Summary

Tone Scope is a phone-first web app that listens to a beginner singer through the mic and shows, as they sing, whether each note is on pitch, sharp or flat.

Version 1 has four parts, all fed by the same pitch detector:

- **Tuner:** live feedback on any note, in plain words.
- **Scales and modes:** guided singing of the major scale, the minor scale and all seven modes.
- **Warm-ups:** short vocal routines that stay inside the singer’s own range.
- **Note quiz:** a ten-level ear-training game. It starts with tapping the answer and grows into singing it back.

Medals reward tasks in all four parts. The app runs in the browser with no account, and the singer’s audio never leaves their device.

## Users and problem

The first user is a beginner who sings alone at home, on a phone with its built-in mic, and knows little or no music theory. They often can’t tell whether they are on pitch. A tuner made for instruments shows a note name and a jumping needle, but not what to do about it.

| What the singer wants to know | How Tone Scope answers |
| --- | --- |
| Am I on the note? | Says on pitch, sharp (too high) or flat (too low), and which way to move |
| What should a scale sound like? | Plays it, draws it, then listens while they sing it |
| How do I warm up safely? | Runs a timed routine in keys that fit their voice |
| Am I getting better? | Shows best scores, quiz levels and medals |

These needs are assumptions until real beginners have tried the app.

## Goals

Version 1 succeeds if a beginner trusts the reading, understands it without help, and comes back to practise. The app sends no usage data, so the last three goals are measured in a two-week trial with five beginners. All targets are proposals.

| Goal | Target |
| --- | --- |
| The reading is right | Within 5 cents on steady test tones from 80 to 1,050 Hz |
| It feels live | Under 150 ms from sound to screen on a phone |
| It is clear on first use | 4 of 5 testers can say whether they were sharp or flat within a minute of opening the app |
| It helps | 4 of 5 testers score higher on the major scale in week two than on day one |
| They return | 3 of 5 testers practise on at least four days in the two weeks |

A cent is one hundredth of a semitone, and a semitone is the step from one piano key to the next.

**Not goals for version 1:** singing along to songs, judging tone or breath technique, detecting chords or several voices at once, and native phone apps.

## Scope

Version 1 covers all four parts at a depth a beginner can finish. Anything that needs a server waits.

| Area | In version 1 | Later |
| --- | --- | --- |
| Tuner | Live reading, pitch trail, target note, range check | Recording and playback, pitch history |
| Scales | Major, natural minor and all seven modes, in any key that fits the voice | Harmonic and melodic minor, pentatonic, blues |
| Warm-ups | Eight exercises in three routines | Build your own routine |
| Quiz | Ten levels, tap then sing | Intervals, chords, timed rounds, daily challenge |
| Medals | Eleven medals, most with bronze, silver and gold | Shareable cards, leaderboards |
| Platform | Phone browsers first, installable to the home screen, with a backup file for progress. Laptops show the same layout | Accounts and sync, native apps |

All four parts are open from the first visit. Only quiz levels unlock in order.

## Live pitch tuner

The singer opens the app, taps Start, sings, and reads one clear message about their pitch.

| What the app hears | What the screen says |
| --- | --- |
| Within 25 cents of the note | On pitch |
| More than 25 cents above | Sharp: a little high, ease down |
| More than 25 cents below | Flat: a little low, lift up |
| A different note from the chosen target | Too high or too low, and by how many notes |
| Silence or no clear pitch | Sing or hum a note |

Requirements:

- **Two ways to use it.** Free singing names the nearest note. Target practice plays a note the singer picks, then judges only against that one.
- **Pitch trail.** A scrolling line shows the last eight seconds against the note lines, so slides and wobbles are visible.
- **Steady reading.** The display smooths natural vibrato and doesn’t flicker between two neighbouring notes.
- **Tolerance setting.** Relaxed is 25 cents and the default. Standard is 15 and Strict is 10.
- **Never colour alone.** Every state also has a word and an arrow, so colour-blind singers get the same feedback.
- **Mic problems explained.** If access is blocked or no mic is found, the app says how to fix it and still offers the parts that work without one.

### Range check

On first use, a one-minute check finds the lowest and highest notes the singer can hold comfortably. Every scale, warm-up and sung quiz answer then stays inside that range. Singers can skip it by choosing a low voice (A2 to E4) or a high voice (A3 to E5), and can redo it at any time.

## Scales and modes trainer

Each scale is taught in three steps, and each step gives less help than the one before:

1. **Listen.** The app plays the scale while the pitch guide lights up each note and its step number.
2. **Echo.** The app plays one note, stops, and listens while the singer matches it.
3. **Solo.** The app plays only the first note, and the singer sings the whole scale up and down.

The pitch guide is a ladder of note lines with a band around each target. The singer’s voice draws a live line across it, so they can see which notes drift. Afterwards the app shows how many of the 15 notes were on pitch and names the ones that ran sharp or flat.

### The seven modes

Modes are taught as a small change to a scale the singer already knows. The major scale is the Ionian mode and the natural minor scale is the Aeolian mode, so those two come first.

| Order | Mode | What changes | Notes from C |
| --- | --- | --- | --- |
| 1 | Ionian (major) | The starting point | C D E F G A B |
| 2 | Aeolian (natural minor) | Major with a lower 3rd, 6th and 7th | C D E♭ F G A♭ B♭ |
| 3 | Mixolydian | Major with a lower 7th | C D E F G A B♭ |
| 4 | Dorian | Minor with a higher 6th | C D E♭ F G A B♭ |
| 5 | Lydian | Major with a higher 4th | C D E F♯ G A B |
| 6 | Phrygian | Minor with a lower 2nd | C D♭ E♭ F G A♭ B♭ |
| 7 | Locrian | Minor with a lower 2nd and 5th | C D♭ E♭ F G♭ A♭ B♭ |

Requirements:

- **Compare button.** Plays the mode next to its parent major or minor scale and highlights the notes that differ.
- **Keys that fit.** The app offers keys whose full octave sits inside the singer’s range. Other keys are offered as the first five notes only.
- **Speed.** Slow, medium and fast, starting on slow.
- **Headphones option.** With headphones on, the guide can play under the singer’s voice in the Echo step. Without them it stays silent while the mic listens, so the app never scores its own sound.
- **Note names.** Letters by default, with do-re-mi as a setting.

## Vocal warm-ups

Warm-ups are guided routines that move from gentle to demanding. Only exercises with clear target notes are scored, because warming up should feel low pressure.

| Exercise | What the singer does | Pitch feedback |
| --- | --- | --- |
| Breathing | Breathes in for 4 counts, hisses out for 8 | None |
| Humming | Hums one comfortable note | Shown |
| Lip trills | Buzzes the lips up and down five notes | Shown |
| Sirens | Glides from low to high and back on “oo” | Shown |
| Five-note scale | Sings steps 1-2-3-4-5-4-3-2-1 on “mah” | Scored |
| Vowel change | Holds one note through ee, eh, ah, oh, oo | Scored |
| Arpeggio | Sings steps 1-3-5-8-5-3-1 on “nah” | Scored |
| Cool-down | Hums gently downwards | Shown |

The three routines:

- **Quick, 3 minutes:** humming, lip trills, five-note scale.
- **Everyday, 7 minutes:** breathing, humming, lip trills, sirens, five-note scale, vowel change.
- **Full, 12 minutes:** all eight.

Requirements:

- Each scored exercise repeats one semitone higher each time, then comes back down. It stays two semitones inside the range limits.
- Every exercise opens with a short example and one line on how it should feel. Lip trills and sirens use a recorded human voice, starting with freely licensed clips from the web as placeholders. Breathing uses an on-screen count, and the rest use piano notes.
- Singers can pause, repeat or skip at any point, and a skipped exercise costs nothing.
- A reminder to stop if anything hurts or feels strained appears before the first routine and stays in the help screen.

## Note quiz

The app plays a note and the player names it on an on-screen piano. Naming a note with nothing to compare it to takes perfect pitch, which few people have. Early levels therefore play a known C first, and later levels take that help away.

Each level changes one thing from the level before:

| Level | Notes in play | Reference C is played | Answer |
| --- | --- | --- | --- |
| 1 | C, E, G | Before every question | Tap |
| 2 | C, D, E, F, G | Before every question | Tap |
| 3 | All 7 white keys | Before every question | Tap |
| 4 | All 7 white keys | Every third question | Tap |
| 5 | All 7 white keys | Every third question | Tap, then sing |
| 6 | White keys plus F♯ and B♭ | Every third question | Tap, then sing |
| 7 | All 12 notes | Every third question | Tap, then sing |
| 8 | All 12 notes | Once, at the start | Tap, then sing |
| 9 | All 12 notes, two octaves | Once, at the start | Tap, then sing |
| 10 | All 12 notes, two octaves | Never | Tap, then sing |

Level 10 can still be won without perfect pitch, because each revealed answer becomes the reference for the next question.

Rules:

- A round is ten questions, and naming eight correctly unlocks the next level.
- Each note can be replayed once. In the two-octave levels only the note name counts, not the octave.
- After a wrong answer, the app plays the chosen note and the right note back to back, so the player hears the difference.
- To sing an answer, the player holds the note on pitch for one second. Any octave counts.
- Sung answers earn bonus points and medals but never block a level. Players without a mic can still finish the game.
- There is no timer and there are no lives. A failed round can be retried straight away.

## Medals and progress

Medals reward practice in all four parts, so a singer who dislikes quizzes still has plenty to earn. First Note is a single medal. The other ten come in bronze, silver and gold.

| Medal | Task | Bronze | Silver | Gold |
| --- | --- | --- | --- | --- |
| First Note | Hold any note on pitch for 2 seconds | Awarded once |  |  |
| Steady Voice | Hold one note on pitch | 4 seconds | 7 seconds | 10 seconds |
| Major Scale | Sing it solo, notes on pitch out of 15 | 10 | 12 | 14 |
| Minor Scale | Sing it solo, notes on pitch out of 15 | 10 | 12 | 14 |
| Mode Explorer | Sing different modes solo with at least 10 of 15 on pitch | 3 modes | 5 modes | 7 modes |
| Key Traveller | Sing the major scale solo in different keys | 2 keys | 4 keys | 6 keys |
| Warmed Up | Finish warm-up routines | 1 | 10 | 30 |
| Daily Singer | Practise on days in a row | 3 days | 7 days | 30 days |
| Good Ear | Pass quiz levels | Level 3 | Level 7 | Level 10 |
| Perfect Round | Name 10 of 10 notes in one round | Any level | Level 4 or above | Level 8 or above |
| Sing It Back | Sing quiz answers on pitch | 10 notes | 50 notes | 100 notes |

Rules:

- A new medal appears the moment it is earned, with a short animation that can be skipped. The app follows the device’s reduced-motion setting.
- The medal shelf shows locked medals too, each with its task and the progress so far.
- A day counts towards the streak after one finished routine, scale or quiz round.
- One missed day a week doesn’t break a streak, because voices need rest.
- Medals are never taken away.

## Look and feel

Tone Scope feels like a calm studio: quiet colours, plenty of space, and one clear thing to look at while singing. Every screen is designed for a phone held upright, with the main button in reach of a thumb.

Playfulness is kept to the quiz and the medals, where brighter colour, sound and short animations celebrate progress. The tuner, scales and warm-ups stay still apart from the live pitch line, so nothing distracts from the voice.

## Technical approach

Tone Scope is a static website. Listening, scoring and saving all happen in the browser, so there is no server to build or pay for.

One pitch detector feeds every part of the app (drawn as a diagram in the online PRD):

1. **Microphone:** raw sound, with browser clean-up switched off.
2. **Pitch detector:** finds the sung frequency many times a second.
3. **Note judge:** compares it with the target note and the tolerance, and sends the result to the screen in use.
4. **What the singer uses:** tuner, scales and modes, warm-ups, note quiz.
5. **Tone player:** plays guide notes, quiz notes and examples. Silent while listening, unless headphones are on.
6. **Progress store:** voice range, best scores, quiz levels and medals, kept in the browser on this device.

The detector and judge are built once and shared, so a fix to accuracy improves all four parts.

| Part | Proposed choice | Why |
| --- | --- | --- |
| App | React, TypeScript and Vite | Quick to start and builds to static files |
| Pitch detection | [pitchy](https://github.com/ianprime0509/pitchy), an open-source library | Returns the pitch plus a clarity score from 0 to 1, so breaths and noise can be ignored |
| Audio processing | [AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet) | Runs on a separate audio thread, so drawing doesn’t delay listening |
| Mic settings | [Echo cancellation, noise suppression and auto gain](https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackConstraints) requested off | They are designed for speech and can distort a held note |
| Sounds | Recorded piano notes, plus voice clips for lip trills and sirens | Piano is familiar and easy to match, and trills and sirens are hard to explain without a voice |
| Pitch trail | Canvas | Draws a moving line smoothly on phones |

### Browser limits that shape the design

- **Secure pages only.** Mic access [needs HTTPS](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia), although localhost works during development.
- **Sound starts with a tap.** Browsers [hold audio until the user acts](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices), so every session opens with a Start button.
- **Safari can erase progress.** It [deletes a site’s saved data](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/) after seven days of Safari use without a visit, according to a 2020 WebKit post. Apps added to the home screen keep their own count. Version 1 therefore prompts iPhone users to install it, and lets anyone save and restore a backup file.

### Privacy

Audio is analysed in memory and is never recorded, stored or sent. The app says so before it asks for the mic.

## Milestones

The pitch detector comes first, because every other part depends on it being right. Each stage ends with something a person can use.

| Stage | What gets built | Done when |
| --- | --- | --- |
| 1. Tuner | Mic input, detector, judge, live reading, pitch trail | Accuracy and speed targets are met on one iPhone and one Android phone |
| 2. Scales | Range check, tone player, pitch guide, all seven modes | A tester completes Listen, Echo and Solo on the major scale without help |
| 3. Warm-ups | Eight exercises, three routines | The project owner has approved the exercises, and a tester finishes the Everyday routine with every note inside their range |
| 4. Quiz and medals | Ten levels, eleven medals, progress store, backup file | Levels unlock, medals appear, and progress survives closing the browser |
| 5. Trial | Fixes, install prompt, two-week trial with five beginners | The goals have been measured and the version 2 list is agreed |

## Risks and open questions

The biggest risk is a wrong reading: a beginner who is told they are flat when they aren’t will stop trusting the app.

| Risk | What we do about it |
| --- | --- |
| The detector hears the right note in the wrong octave | Use the singer’s range to reject unlikely octaves, and test with low and high voices |
| Cheap mics or noisy rooms give shaky readings | Ignore sound below a clarity threshold, and say when the room is too noisy |
| The mic picks up the app’s own notes | Stay silent while listening unless headphones are on |
| Beginners get discouraged | Relaxed tolerance by default, no lives or timers, kind wording |
| A warm-up strains someone’s voice | Stay inside the range check. The project owner, a musician, reviews every exercise for strain before the trial |

Open questions:

- [ ] Where will the app be hosted? Testing on phones needs an HTTPS address.
- [ ] Who records the final lip trill and siren clips that replace the placeholders?
