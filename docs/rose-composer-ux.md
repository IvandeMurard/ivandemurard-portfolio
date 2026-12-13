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

## 6. The legal line on one line, on phones

Measured at 13 px in Chromium: "Questions are stored for 90 days · Privacy · Page notes: on" needs 353 px; the line had 246 px at 320 px wide, 301 px at 375, 316 px at 390 (iPhone 13). The text before "Privacy" is the official short form (`src/content/roseDataContract.ts`) and 13 px is the floor.

Decided by Ivan, 11 Dec 2026: a shorter label on phones. Below `md`, the button reads "Notes: on"; "Page" stays for screen readers, so the accessible name is "Page notes: on" everywhere and contains the visible label. The side padding goes from 20 to 16 px on phones. Result, measured: one line from 390 px wide (iPhone 13 and up); two lines at 375 and 320 px. From `md` up, unchanged.

## 7. R6 and R7, built (11 Dec 2026)

- **R7, mobile:** on a touch screen the open field's placeholder reads "Ask, or use your keyboard's mic". No microphone button on phones.
- **R6, computer:** a microphone and a FR / EN switch in the well, left of send, in `src/components/rose/useDictation.ts`. **On-device only** (`processLocally`): the button shows only where the browser offers on-device recognition (Chrome 139 and later); there is no cloud fallback, so the site never sends or receives audio. Safari and Firefox show no button. Whether the language is available is asked on the first click, not on every opening: in this session's headless Chromium that check crashed the tab, so a visitor who never dictates never runs it. While listening: final words in ink, words still being recognised faded, real time; screen readers hear final words only; Escape or a second click stops; the record is lowered, then restored; send is disabled; nothing is sent by itself.
- `/privacy` has a Dictation section; `ROSE_CAPABILITIES` and Rose's context say what dictation does. The new context reaches the live Rose only with a `rose-chat` redeploy.
- Not verified: real recognition on a real Chrome or Edge (CI and this session cannot run it). That is the first thing the device tests check.

## 8. On a computer, the resting dock is the composer (12 Dec 2026)

Ivan's observation after #96: the well showed on phones but not on a computer, because the resting bar stayed a one-line bar and the well only appeared once the dock was open. His reference: userose.ai, where the resting dock already is the composer, with suggestions that follow the section being read. Taken from it: the composer at rest, the chapter's starters, an arrow on each, a "–" to minimise. Not taken: the sparkle, the blue, dropping the legal line.

- **Where:** a computer only (`min-width: 768px`, `hover: hover`, `pointer: fine`). Phones keep the one-line bar and the tap that opens the full dock (#95).
- **What:** the two starters of the chapter being read (or of the page), each ending with →; the field in its well, with the compass (opens the dock), the microphone and send; the legal line. "Book a call" and the Listen starter stay in the open dock, so the composer keeps to one row of starters on most pages. The FR / EN switch and the Ctrl+K hint also stay with the open dock and the minimised bar.
- **Minimise:** "–" folds it to the one-line bar for this tab (sessionStorage `rose_minimised`); focus goes to the restore button ("Show Rose's suggestions", ⌃). Minimised, the bar does not show starters on focus. Restore brings the composer back with focus in the field.
- **Continuity:** opening the dock (Ctrl+K, the compass, a starter, Enter) keeps the same field, its text and its focus; folding the dock returns to the composer.
- **Height, measured at 1440 px:** 144 px with one row of starters, 184 px with two (long starters), against 78 px for the bar. The page reserves the measured height under its last line, as before.
- **Not done here:** starters for the Field Notes, /architecture and /cv chapters (steps 3 and 4), and the case tints on the dock (step 5).

## 9. Keep the conversation, and Book a call during it (12 Dec 2026)

From userose.ai's menu (New conversation, Copy transcript) and its persistent "Book a demo". Decided by Ivan: copy as Markdown, a quiet Book a call; the side panel goes on the list (section 10).

- **Menu ≡** in the open dock's header, once a conversation exists: "Copy conversation", "Download as Markdown", then "New conversation", which replaces "Clear". Escape closes the menu only.
- **The Markdown** (`src/components/rose/roseTranscript.ts`): a title, then "Rose, Ivan's contextual agent · page address · date" (Ivan's wording, from the /rose summary), then "Rose's answers are written by an AI model" with the /privacy address, since the file is read away from the site; then each turn ("You", "Rose") with Rose's formatting kept. Site links become absolute. Left out: the site commands (lights, record), tool calls, and calendar links that the booking card replaces. Built in the browser: nothing is stored or sent, so /privacy does not change. File name `rose-conversation-YYYY-MM-DD.md`.
- **New conversation** asks first, on its own row under the header ("Start a new conversation? This one will be cleared."), focus on Cancel. On a phone the header has no room for it.
- **Book a call**, a quiet underlined link just above the field, once the starters are gone (from the first question on). Its click logs the same `booking_clicked` event as the chip and the booking line (`booking_source: "chip"`): a separate source needs a `rose-event` deploy.

## 10. On the list: the open dock as a side panel

On screens of 1280 px and more, the open conversation as a full-height panel on the right, so the page Rose cites stays readable beside it. To weigh before building: the right-hand rails of the case pages, the page's bottom reserve, focus and the Listen player. Worth it if conversations are often long (questions per session in Rose's events).

Header on phones (decided by Ivan, 12 Dec 2026): with a conversation and its menu, "Ivan's contextual agent" needs 203 px and had 168 at 390 px. The "⌄" button is hidden below `md`: on a phone "×" does the same (it folds the dock, the conversation and the draft stay) and the handle folds on a swipe. Result: one line from 390 px wide, two at 375 and 320 px. From `md` up, unchanged.

## 11. How starters are written (decided by Ivan, 12 Dec 2026)

- **Short and plain.** At most 36 characters, in words a visitor knows before reading the page. The page's own vocabulary (grader, baseline, threshold, MCP, headless...) stays out of the label; the message sent to Rose may be more precise. `src/test/roseStarterRules.test.ts` holds both rules for every starter on the site.
- **From the page's text.** Each section starter comes from that section. Nothing the page does not say.
- **Top of a page.** One why-question that carries the page's claim, and one that applies it to the visitor's own case. Never a question the top of the page already answers: a status, a summary, the takeaways.
- **Two per section.** Utility sections (FAQ, sources, contact, education, "Apply this") keep the page's top starters. So does a section too short to ever be the one in view.
- **No repeats** of a page's own "Ask Rose" block.
- **"You" means Rose.** A starter never says "you" for Ivan.

## 12. The dock follows a figure's steps (12 Dec 2026)

Ivan's reference: userose.ai, where each step of a figure (its tabs) carries its own two questions. First use: the reliability pyramid of the evaluation note, now a stack of plates read from the top of the page down as it scrolls (`LayerStack`), each layer in its own colour.

- **Rule:** the section in view is the last element above the upper third of the viewport among `main h2[id]`, `[data-rose-section]` (a figure step: its id, with `data-rose-heading` for the placeholder) and `[data-rose-section-end]` (after the figure, back to the h2 it sits in). The list is read on every pick, so a figure may swap its markup after load.
- **Ids are real anchors** (`#pyramid-base`, `#pyramid-layer-1` ...), since Rose may link to the section in view.
- **Starters:** two per layer, under the starter rules of §11, keyed with `layerStepId()` (`src/content/layerSteps.ts`).
- **Pinned only** from 1024 px wide and 720 px tall, with motion allowed. Elsewhere every layer is open in a list, so nothing is shown only to people who scroll. The pinned stage keeps its content above the dock (`--rose-dock-reserve`).
- **No dashes, no signal colours:** a dashed line means Synthetic PoC on this site, and green, amber and red carry a status. The layer colours (`--stack-0` to `--stack-5`) avoid both; plates already read fade, plates ahead wait in grey.

## 13. The dock at a case opening (decided by Ivan, 12 Dec 2026)

A case study opens on one deep panel: the hero, the TL;DR and the product beside them (Aetherix first; then Rose, Lore and Tacet). On a computer the panel ends above the dock.

- **At least 860 px tall.** The composer keeps the chapter's two starters. The panel is sized on the dock as it stands at the opening.
- **750 to 859 px tall (most laptops).** While the opening fills the upper half of the window, the composer at rest shows the field only, without starters. They come back once the opening has scrolled up, or when the visitor puts focus in the field. The panel tightens its spacing to fit.
- **Under 750 px tall.** The panel keeps its natural height and the dock overlaps it, as everywhere else.
- **The panel never resizes under the reader.** It is sized on the dock as it stood at the opening (`--rose-dock-opening`), so the starters' return, or a later chapter's two rows of starters, never move the page.
- **Four openings, one component.** Aetherix, Rose, Lore and Tacet open this way, each panel in its own deep colour, derived from the case's tint (umber, burnt copper, steel, sage). The TL;DR is `CaseOpeningTldr`, and each card may carry one question for Rose (`CARD_PROMPTS`, under the rules of section 11).
- **What sits beside the TL;DR.** Aetherix: its WhatsApp demo. Rose: her dock demo. Lore and Tacet: nothing (Ivan, 12 Dec 2026); their four cards run in one row on a wide screen.
- **Held, or a floor.** Aetherix's panel is held to the height above the dock, because its demo fills the column. Lore's and Tacet's take it as a minimum, and grow rather than cut their text. Rose's keeps its natural height: on /rose the dock waits for the hero's dock demo to scroll away, so there is nothing to end above.
- **Listen, under the title.** A page with a recorded summary shows its Listen row in the opening, compact, with its transcript, under the title and its subtitle and before the TL;DR (Ivan, 12 Dec 2026). Among the case studies only /rose has one. A summary for another case needs Ivan's text first, then a recording.
- **The card's question, as a button.** On a computer, the question icon sits in a tinted round button (gold border and fill) so it reads as something to press; on a phone, the same tinted circle leads the question. The icon stays `forum` (Ivan, 12 Dec 2026).
- **Card titles, plain.** No icon box before a card's title: the title names the card (Ivan, 12 Dec 2026). At night, Rose's dock demo takes the cards' translucent surface rather than the navy it had.

- **The transcript, readable and following the voice.** Open, the transcript is set in the sans at 15 px (the site's reading serif had taken it over), in short paragraphs, with **Hide** at the top right of its header, next to "Listen summary" (Ivan, 12 Dec 2026). Rose's text is one block in the source: it is broken on screen before the sentences listed in `src/content/listenParagraphs.ts`, so the validated text, its hash, the audio, the mirrors and MCP stay word for word the same. While the voice reads, the paragraph being read stays in full ink and the others soften; each paragraph's start time sits in the margin, from the recorded take's word timings, and a click on the time or the paragraph plays from there. The paragraph being read is lit (a light tint and a mark at its left edge) and the others step back further (Ivan, 13 Dec 2026). The published host ignores HTTP Range requests for the mp3, which leaves the file unseekable (Chrome sends any jump back to 0:00): when a jump is refused, the player reads the already downloaded take again as a local file and jumps there. This holds for every jump: a paragraph, the waveform, the 10-second steps.

- **The end of /rose: Contact, then the footer.** The Ask Rose block before Contact is gone, the passage into Contact is shorter, and /rose has the site footer like every other page (Ivan, 12 Dec 2026). Every surface of the data contract (FAQ, Trust, /privacy, Rose's own knowledge, the copy decks) now says "Emails, phone numbers and addresses are masked before storage." (Ivan, 12 Dec 2026); card numbers and IBANs are still masked by the code, the copy just no longer lists them.

- **While Rose reads, the field stays.** The player is a strip at the top of the dock (pause, title, time, ⌃ for the full player), and the starters and the field stay under it, at rest, minimised and open (Ivan, 13 Dec 2026). Before, the player took the field's place at rest and only an "Ask" button led back to Rose, which read as no way to ask her anything. On a phone at a case opening, the dock keeps its strip and field while she reads rather than folding to the round button.

## 14. The dock on a phone, and the field's affordance (decided by Ivan, 12 Dec 2026)

The work done for the computer applies on a phone, in a form made for a phone rather than copied from the computer.

- **The field in its well.** At rest a phone shows the same well as the computer, one line high, so the dock reads as a place to type before anyone taps it. A tap still opens the full dock with the keyboard up.
- **Starters when the reader is still.** The chapter's two starters appear in one row, which scrolls sideways, once the page has not moved for 1.2 s. They fold away as soon as it scrolls again. A phone screen is too short to keep them up while reading. At a case opening, see section 15.
- **The chapter's name.** The placeholder reads "Ask about" and the chapter's name ("Ask Rose about" on a computer), to leave room before the ellipsis.
- **Affordance, on both.** The well has a firmer border in `--outline`, a slight inset shadow, a text cursor over all of it, and a darker border on hover. A click anywhere in the well, outside its buttons, puts the caret in the field. The placeholder keeps `--outline`: darker, it would read too close to typed text (tests/journeys/rose-composer.spec.ts asks 1.8:1 between them).

## 15. A phone at a case opening: Rose as a round button (decided by Ivan, 12 Dec 2026)

On a phone the opening's TL;DR fills the first screen, and the dock at rest, even one line high, covers its last card.

- While the opening still reaches below the middle of the screen, the dock at rest is a round button, 56 px, at the bottom right, with Rose's mark. A dot marks a conversation in progress.
- A tap opens the full dock with the keyboard up, the same as a tap on the field.
- The well comes back once the opening has scrolled up. It stays if the reader has typed something, or if focus is in the dock.
- Phones only, under 768 px: a tablet keeps the well.

## 16. Ask Rose about a selected passage (decided by Ivan, 13 Dec 2026)

A website cannot add an entry to the browser's own context menu, and replacing that menu would take copy, translate and accessibility tools away from the reader. So Rose appears next to the selection instead, and the native menu stays as it is.

Inspiration: Grok's Bot ("point at anything on your screen"). It opens with a shortcut, puts a small field under the selection, and shows the question with the source's mark. Grok reads the whole window. Rose receives only the selected passage, the page address and the section. Nothing here may suggest she sees more.

- On a computer only (the dock's `isDesktop`: 768 px and up, a fine pointer). On a phone the system's selection menu is left alone.
- Selecting text in the page's main content shows a small bar above it: Rose's mark, **Ask Rose**, then **Explain** and **Rephrase** as one-click shortcuts. It goes below the selection when the selection sits under the sticky header. Never in a field, the dock, or a part marked `data-rose-no-select`.
- **Ask Rose** turns the bar into a field under the passage ("Ask about this passage"), with the caret in it. The passage keeps a light mark while the field is open (CSS Custom Highlight, where the browser has it). Enter sends; the answer comes in the dock, with its history. Escape, a click elsewhere or another page closes the field without sending.
- **Cmd/Ctrl+K** with a passage selected opens the same field. Without a selection it opens the dock as before. This is also the keyboard path.
- **Explain** and **Rephrase** send at once: `Explain this passage from the page: "…"` or `Rephrase this passage in plain words: "…"`.
- What is sent: the typed question first, then `About this passage from the page: "…"` on its own line. A drag that stops inside a word takes the whole word. The passage is cut at 500 characters, at a word, with an ellipsis.
- The visitor's bubble shows the question, then "Passage: …" with the first 60 characters. A click opens the full passage. The text sent and stored is unchanged.
- Data contract: the passage is part of the question, so it is stored and masked like any typed question (/privacy, "Asking about a passage"). It is logged as a `question` event: no new event kind, so no change to rose-event or rose-chat.
- Hidden while Rose is paused or answering. Escape on the bar closes it and keeps the selection. The bar keeps the selection while it is pressed.
- No "Visualise": the Sketch format is at status Design, not Built.
- Measure: questions that contain "About this passage from the page", or start with "Explain this passage" or "Rephrase this passage", in the interaction records.
