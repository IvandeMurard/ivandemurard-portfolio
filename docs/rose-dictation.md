# Rose dictation: action plan

Status of this document: plan written on 11 Dec 2026 with Ivan, before any code. Nothing here is built. Product wording, when it comes, goes through `docs/style.md`; this file is the plan and the go / no-go rules.

## Principles (Ivan, 11 Dec 2026)

- **No paid service.** No speech-to-text provider billed per minute. The existing free tools come first.
- **Nothing leaves the device silently.** If audio leaves the device, `/privacy` says where before release.
- **A dictated message is never sent by itself.** The visitor reads it, then presses Enter or the send button.
- **No typewriter effect.** Text appears in real time, the iOS way: interim text faded, final text in ink.
- **Same rule as Listen.** A step ships only if it meets its criteria on real devices; otherwise there is no button.

## What already exists, for free

| Platform | Built-in dictation | Works in Rose's field today |
|---|---|---|
| iPhone, iPad | Keyboard microphone (iOS dictation) | Yes, untested on the site |
| Android | Keyboard microphone (Gboard and others) | Yes, untested on the site |
| macOS | System dictation (Fn / Globe key twice, or the shortcut set in Settings) | Yes, untested on the site |
| Windows 11 | Voice typing, Win+H | Yes, untested on the site |
| Chrome, Edge (desktop) | Web Speech API (`SpeechRecognition`), usable by a site | Needs a button (step 2b) |
| Safari (desktop) | Web Speech API (`webkitSpeechRecognition`, relies on Siri) | Needs a button (step 2b) |
| Firefox | Web Speech recognition arriving, not dependable yet | No button |

Language: the Web Speech API does **not** detect the language; it must be set before listening. Automatic language detection exists only in server services (for example ElevenLabs Scribe), which are paid and so out of scope.

## Step 0: decide and prepare the evaluation (half a day)

- **No new data collection.** Rose's events store no device, browser or user agent, by design. The need on Windows is judged by real-device tests, not by adding tracking.
- **Criteria, written before any code:**
  1. Text starts to appear less than one second after the visitor starts speaking.
  2. No accidental send, on any platform.
  3. The site's proper nouns come out right: Aetherix, Sonor, DomusVi, Rose, MCP, Lore, Anima, Compass, Tacet.
  4. French and English both work.
- **Test set:** 10 questions, 5 in French and 5 in English, each with at least one proper noun. The same set is read on every device. To be written and validated by Ivan.

## Step 1: welcome the system dictation (mobile and Mac, about 1 day)

1. **The field grows.** The open dock's textarea grows with a long dictated sentence, up to a maximum height, then scrolls.
2. **Field settings.** Keep autocorrect and sentence capitalisation on; never add attributes that disable native dictation. Enter never sends while an IME or dictation is composing (done in PR #93).
3. **The record during dictation.** The microphone picks up the header record. The site is not always told when system dictation starts, so the reliable option on mobile is to lower the record while Rose's field has focus, and restore it on blur. To be tested before it is kept.
4. **Discoverability, with restraint.** On mobile and Mac, the placeholder can read "Ask Rose anything, or dictate". No fake microphone button: the keyboard owns the microphone.

## Step 2: Windows

### 2a. The built-in tool first (half a day)

- A discreet hint on Windows, on hover or focus of Rose's field: "Dictate with Win+H". Free, no audio handled by the site.

### 2b. A microphone button, only if 2a is not enough (2 to 3 days)

Decided after the step 4 tests, not before.

- **Shown only where it works:** Chrome and Edge on desktop (and Safari if the tests allow). Never on Firefox, never on mobile.
- **Language:** the browser's language by default, with a FR / EN switch next to the microphone.
- **Privacy:** request on-device recognition when the browser offers it (`processLocally`, experimental, Chrome 139 and later). Otherwise the audio goes to Google (Chrome) or Microsoft (Edge): `/privacy` says so before release.
- **Behaviour:** microphone permission requested on click only; a visible "listening" state; Escape or a second click stops; a plain line if permission is refused; the record is lowered while listening.
- **No paid fallback.** If the browser cannot dictate, there is no button.

## Step 3: the iOS-style display (about 1 day, with 2b)

- Interim text in a faded colour inside the field, final text in ink. Real time, no typewriter.
- Reduced motion: no transition, only the colour change. Contrast of the faded colour at least 4.5:1 in Day and Dusk.
- Screen readers hear the final text only, not every correction.
- Design: board R.
- Applies to the step 2b button only. System dictation (steps 1 and 2a) draws its own text and cannot be restyled.

## Step 4: tests

### Automated

- A fake `SpeechRecognition` in unit and Playwright tests: states idle, listening, interim, final, error, permission refused.
- The button hidden where the API is missing.
- No automatic send, in every state.
- The record lowered, then restored.
- Keyboard use (Escape, focus), reduced motion.

### On real devices (CI cannot run real recognition)

iPhone, Android, Mac Safari, Mac Chrome, Windows Edge, Windows Chrome. On each: read the 10 questions; note errors on proper nouns, the delay before text appears, and any accidental send; once with the record playing.

### Go / no-go

A step ships only if it meets the step 0 criteria on its devices. Otherwise it stays off, as Listen under answers does (`docs/rose-listen.md`, section 10).

## What else has to move with it

- **`/privacy`**, if audio ever leaves the device (step 2b without on-device recognition). Dictated text is a question like any other: stored, masked and purged after 90 days, as typed text is.
- **No dictation counter.** Whether a question was typed or dictated is not recorded.
- **Truth across surfaces.** If dictation becomes something Rose offers, update `ROSE_CAPABILITIES` (`src/content/roseHistory.ts`), Rose's context (`supabase/functions/_shared/rose-context.ts`), the case study and `docs/rose-case-study-copy-v2.md`, with the rule that Built means the code runs, not that anyone uses it.
- **Accessibility** of the listening state and the language switch: names, roles, focus, contrast.

## Recommended order

1. Step 0 (criteria and the 10 questions, validated by Ivan).
2. Step 1 and step 2a together: small, free, no audio handled by the site.
3. Step 4 on real devices.
4. Step 2b and step 3 only if the tests show a real gap on Windows.

## Sources

- [MDN, `SpeechRecognition.processLocally`](https://developer.mozilla.org/docs/Web/API/SpeechRecognition/processLocally) (experimental, on-device recognition).
- [MDN, Using the Web Speech API](https://developer.mozilla.org/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API).
- [ElevenLabs, JavaScript Scribe SDK](https://elevenlabs.io/docs/eleven-api/resources/libraries/javascript-scribe) (automatic language detection; paid, out of scope).
