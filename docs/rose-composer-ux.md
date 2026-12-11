# Rose's composer: UX analysis

Status: analysis written on 11 Dec 2026 at Ivan's request. R1 to R5 are built (branch `feat/rose-composer-well`), with Ivan's two corrections: a softer Dusk focus border, and the legal line on one line. Wording and visuals go through board R and `docs/style.md`. Measures come from Chromium (1280 px desktop, iPhone 13), Day and Dusk, on `/cv`, from the build of `main` at `cf3111c`.

Ivan's brief: the block where the visitor writes is not clear; strengthen its affordance and keep it elegant. Decisions already taken: on mobile, the keyboard's microphone plus a hint; on Windows and Mac, a microphone symbol in the dock (same as iOS); then tests.

## 1. What the visitor sees today

The open dock is three stacked bands of equal weight: the header (Rose, the close controls), the chips, then the field. Each band is separated by the same 1 px rule. The field band holds bare text ("Ask Rose anything") on the card, a faded send button, and right under it the legal line ("Questions are stored for 90 days · Privacy · Page notes: on").

The resting bar is different: the whole card is the field (icon, placeholder, send, Ctrl+K). That pattern is familiar (a search bar) and reads better than the open dock.

## 2. Diagnosis

| # | Problem | Evidence | Why it matters |
|---|---|---|---|
| D1 | **The open field has no shape of its own.** | `bg-transparent`, no border. The only boundary is a 1 px top rule, identical to the two rules above it. | Nothing says "write here": the field reads as one more band of content. A text field needs a visible boundary to be recognised as one (Norman's signifiers; WCAG 1.4.11 asks 3:1 for what identifies a control). |
| D2 | **The placeholder looks like written text.** | Day: placeholder `#33353D`, 12.2:1 on the card; typed text `#171816`, 17.8:1. Between the two: 1.46:1. Dusk: 8.8:1 and 15.2:1. | A placeholder this dark reads as a label or as text already typed. Visitors can hesitate, or think the field is already filled (NN/g, on placeholders in form fields). |
| D3 | **No focus state.** | `focus:outline-none`, no replacement: only the caret changes. Same on the resting bar. | The visitor cannot see that the field is active, above all on a large screen. Risk on WCAG 2.4.7 (focus visible). |
| D4 | **The field and the legal line blend.** | Same font, same size (14 px desktop, 16 px mobile) and close colours, a few pixels apart. | The legal line reads as part of the field, and the field as part of a paragraph. |
| D5 | **The faded send button is the only signifier left.** | Disabled at 40 % opacity while the field is empty. | Without D1, a ghost button in an empty band does not say where to type. |
| D6 | **Nowhere to put the microphone.** | The band has no inner frame; an icon added there would float. | Ivan's desktop decision needs a home that keeps the field calm. |

What works and stays: the resting bar's shape, the growing field (PR #95), Enter to send, the chips, the 16 px font on mobile (no iOS zoom on focus).

## 3. Recommendation: a "well" for the field

One change carries most of the gain: give the open field its own rounded frame inside the card, the way iOS Messages and the main chat apps do, in the site's own materials.

| # | Change | Values (prototype) | Measure |
|---|---|---|---|
| R1 | **The well.** The field and its buttons sit in a rounded frame inside the bottom band; the top rule of the band goes. | Radius 18 px; background `surface-container-low`; 1 px border `outline-variant` at full strength; 12 px side margins. | Border on the card: Day 5.3:1, Dusk 4.1:1 on the well (D1 met, past 3:1). Background alone is 1.1:1: the border does the work, the tint only softens. |
| R2 | **A real placeholder.** | Day `outline` (`#4E505F`); Dusk `on-surface-variant` at 85 %. | Day 7.3:1 on the well, 2.2:1 away from the ink (was 1.46). Dusk 6.2:1, ink 13.9:1. Readable, and clearly not typed text. |
| R3 | **Focus.** The well's border takes the accent. | Day: `secondary` border plus a 2 px halo at 10 %. Dusk: `secondary` at 70 %, no halo (Ivan: full strength was too bright). | Border on the well: Day 7.8:1, Dusk 5.6:1. Same treatment, lighter, on the resting bar: a 2 px accent line at the bottom. |
| R4 | **The legal line steps back, on one line.** | 13 px (the site's floor; 12 px is not allowed), `outline` colour in Day, 8 px under the well. | The field stops competing with it (D4). One line on desktop. On phones it needs 353 px and has 246 to 316 px: see section 6. |
| R5 | **Buttons inside the well, at the bottom right.** | `align-items: flex-end`: when the field grows, the buttons stay on the last line, as on iOS. | Send keeps its size (36 px, above the 24 px target minimum). |
| R6 | **The microphone (desktop only).** Inside the well, left of send, an outline microphone like iOS, same size and stroke as the send arrow, never filled at rest. | Shown only where the browser can dictate (Chrome, Edge; Safari after tests). Hidden on mobile and Firefox. While listening, it turns to the accent and the well's border follows. | Step 2b of `docs/rose-dictation.md`; its privacy and test conditions apply. |
| R7 | **Mobile hint**, once the dock opens: a short line under the well pointing to the keyboard's microphone, then gone after the first message. | Wording for board R. | Ivan's decision 1. |

Kept as is: the resting bar's shape (it is already a field), the chips, the header.

## 4. Elegance, checked

- One new shape, no new colour: every value is an existing token (`surface-container-low`, `outline-variant`, `outline`, `secondary`, `on-surface-variant`).
- No shadow inside the card; the only movement is the border colour on focus (150 ms, none under reduced motion).
- Ivan reviewed the prototype: the Dusk focus border was too bright (now 70 %, no halo), the gap under the well is now 8 px.

## 5. Order and tests

1. R1 to R5 together, Day and Dusk, desktop and mobile. Tests: border and placeholder contrast in both moods, focus visible on both fields, buttons at the bottom when the field grows, no change to Enter or IME behaviour.
2. R7, the mobile hint, once its wording is set.
3. R6, the desktop microphone (step 2b), after R1: fake `SpeechRecognition` in tests, hidden where unsupported, never sends by itself, `/privacy` updated if audio leaves the device.
4. Real-device tests with the 10 validated questions (`docs/rose-dictation-eval.md`).

## 6. Open: the legal line on one line, on phones

Measured at 13 px in Chromium: "Questions are stored for 90 days · Privacy · Page notes: on" needs 353 px. The line has 246 px at 320 px wide, 301 px at 375, 316 px at 390 (iPhone 13), 356 px at 430. It fits on desktop and on the largest phones only. The text before "Privacy" is the official short form (`src/content/roseDataContract.ts`) and is never retyped, and 13 px is the floor, so one of these has to give:

1. **Move "Page notes: on" out of the line on phones**, into the dock's header next to the fold button. The line then needs 249 px: it fits from 375 px wide, and at 320 px with 16 px side padding instead of 20.
2. **A shorter label on phones**, "Notes: on": the line needs about 323 px; it fits from 390 px wide only.
3. **Keep two lines on phones.**

Recommendation: 1. It is the only option that fits on every common phone without touching the data wording.
