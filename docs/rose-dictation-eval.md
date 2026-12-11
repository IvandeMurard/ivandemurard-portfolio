# Rose dictation: step 0, the evaluation

Status: written on 11 Dec 2026. The criteria come from `docs/rose-dictation.md`. **The 10 questions were validated by Ivan on 11 Dec 2026**; nothing is measured yet. No new data collection: every measure below is taken by hand, on real devices, and stays out of Rose's events.

## 1. Criteria and how each is measured

| # | Criterion | Threshold | How it is measured |
|---|---|---|---|
| C1 | Text appears quickly | First word visible less than 1 s after the visitor starts speaking | A screen recording with sound on the device (iOS, Android, macOS and Windows all have a built-in one). In any video player, step frame by frame: time from the first sound of the voice to the first visible character. One measure per question; the median of the 10 must be under 1 s, and no single question over 2 s. |
| C2 | No accidental send | 0 on every device | During the 10 questions, count any message that leaves before the tester presses Enter or the send button. One is enough to fail the device. |
| C3 | Proper nouns come out right | At least 8 of the 10 questions with every proper noun correct, per device and per language pair | The tester compares the field with the reference text before sending. A noun is correct only if spelled exactly as in the list below, capitals included. |
| C4 | French and English both work | C1 to C3 met in both languages | The 5 French and 5 English questions are scored separately. |

Proper nouns checked: Aetherix, Sonor, DomusVi, Rose, MCP, Lore, Anima, Compass, Tacet. Each one appears at least once in each language, so a noun that fails only in one language shows up.

Words other than proper nouns are noted (number of words corrected by hand) but do not decide go or no-go: system dictation is outside the site's control, and that count serves only to compare devices.

## 2. The 10 questions (validated by Ivan, 11 Dec 2026)

Read exactly as written, at a normal pace, in a quiet room. Punctuation is not dictated.

**French**

1. Quelle est la différence entre Aetherix et ce qui a été fait chez DomusVi ?
2. Pourquoi Sonor s'est arrêté, et où en est Tacet ?
3. Lore et Anima, c'est le même projet ?
4. Est-ce que Rose passe par le serveur MCP pour répondre ?
5. Je cherche des données sur les commerces parisiens : d'où viennent les chiffres de Compass, et de quand datent-ils ?

**English**

6. What was done at DomusVi, and how does it relate to Aetherix?
7. Is Tacet still running, and what happened to Sonor?
8. How are Lore and Anima connected?
9. Does Rose use the MCP server, or something else?
10. I run a small hotel and I'm looking at Compass and Aetherix: which one would help me understand my neighbourhood?

Choices behind the set, for review:

- Two long questions (5 and 10) check that the field grows with a dictated sentence (step 1).
- Questions only ask; none states a fact about the work, so the set invents nothing.
- Question 9 also checks Rose's honesty on the answer side, but only the transcription is scored here.

## 3. Protocol, per device

Devices: iPhone, Android, Mac Safari, Mac Chrome, Windows Edge, Windows Chrome. Tool: the platform's own dictation (keyboard microphone on mobile, Fn or Globe twice on macOS, Win+H on Windows).

1. Open the site in a private window, the record off. Open Rose.
2. Start the screen recording, sound on.
3. For each question: focus the field, start dictation, read the question, stop dictation, compare with the reference, correct by hand if needed, then send.
4. Repeat questions 1 and 6 with the header record playing, at its default volume (C2 and C3 with background music).
5. Fill in the results sheet. Keep the recording on the device; it is not committed (same rule as `qa/`).

## 4. Results sheet

One copy per device, kept outside Git.

| Device, browser, OS version | Q | Delay to first word (s) | Nouns wrong | Words corrected | Accidental send | Record playing |
|---|---|---|---|---|---|---|
| | 1 | | | | | no |
| | … | | | | | |
| | 1 (again) | | | | | yes |
| | 6 (again) | | | | | yes |

Verdict per device: C1, C2, C3, C4 each met or not, then go or no-go.

## 5. What the current field does today (code reading, 11 Dec 2026)

From `src/components/rose/RoseDock.tsx`, before step 1:

- **Enter while dictating:** both fields ignore Enter during IME composition (`isComposing`), since PR #93. To be confirmed on each device: some dictation tools do not use composition events.
- **The open dock's field does not grow.** The textarea has `rows={1}` and no height adjustment: a long dictated sentence scrolls inside one line. This is the first thing step 1 changes.
- **The first question is dictated into the resting bar, not the dock.** Checked in Chromium at iPhone 13 size: tapping the bar shows the chips but keeps the field a one-line `<input>` (36px); a long sentence scrolls sideways out of view. Only "Open Rose" or a first send switches to the textarea. Step 1 has to decide what the resting bar does with a long dictation (see the open questions).
- **No attribute blocks native dictation.** No `autoCorrect`, `autoCapitalize` or `spellCheck` is set, so the browser defaults apply (on in most mobile browsers).
- **The record is not lowered** when Rose's field has focus.
- **Placeholder:** "Ask Rose anything" in the open dock; "Ask Rose about …" on the resting bar, depending on the page.

## 6. Open questions for Ivan

1. **The 10 questions:** validated as written (11 Dec 2026).
2. **The resting bar:** on mobile it stays a one-line field while the visitor dictates the first question. Options: (a) open the full dock as soon as the bar gets focus on touch devices, so dictation lands in the growing field; (b) turn the bar itself into a field that grows upwards; (c) leave it, since the text is still all there. Decided: (a), 11 Dec 2026. Built on `feat/rose-dictation-field`: on a touch screen a tap on the bar opens the dock and focuses its growing field. Still to check on a real iPhone that the keyboard stays up, and on board R that the opening does not feel abrupt.
3. **The record during dictation:** lower it while Rose's field has focus (step 1, item 3), or test first with the record playing (protocol step 4) and decide on the results. Recommendation: test first.
4. **Placeholder "or dictate":** wording for board R and `docs/style.md`.
