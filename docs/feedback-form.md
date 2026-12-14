# Feedback form

A "Send feedback" link opens a dialog that posts to Formspree (`https://formspree.io/f/mqaywvpg`). Each page has one:
in the shared Contact block (`src/components/case/ContactBlock.tsx`), which closes every page, or in the footer's small
print on the pages that end without it (/contact, /privacy, a missing page). Each entry point asks its own question,
used as the dialog title (`src/content/feedback.ts`):

| Entry point | Question |
|---|---|
| Contact block (every page but the two below), footer of /contact, /privacy and a missing page | What was unclear, missing, or worth discussing? |
| Contact block on /aetherix | What would you need to see before trying this in a hotel? |
| Contact block on /rose | Did Rose's answers help you understand the work? What was missing? |

The Rose question feeds the "Value" signal of open question 01 in `docs/rose-case-study.md`. Code: `src/lib/feedback.ts` (logic) and `src/components/feedback/FeedbackDialog.tsx`
(dialog). What it sends is stated on `/privacy#feedback`.

## Where a message goes

- Real sends happen only when the page is served from `ivandemurard.com` or `www.ivandemurard.com`.
- Everywhere else (localhost, the Lovable preview, the journey tests) the send is simulated: the same success message,
  and the payload written to the browser console with `[feedback] simulated send`. Nothing reaches Formspree.
- The journeys intercept every request to `formspree.io` (`tests/journeys/helpers.ts`) and answer it locally;
  `tests/journeys/feedback.spec.ts` fails if the form calls Formspree from a test host, and
  `tests/journeys/feedback-production.spec.ts` checks the production payload without sending it.

## What travels with a message

`message`, masked in the browser before sending with `maskPii` (`supabase/functions/_shared/mask-pii.ts`, the masking
of Rose's stored questions): emails, phone numbers, postal addresses, links, card and bank numbers and IP addresses
become `[... masked]`. Names are not masked. A reader who quotes a link loses it; they can ask for a reply instead.
`email` and `keep_in_touch` only when "I'd like a reply" is ticked; the email is not masked. Then context and anti-spam
fields, with no personal content:

| Field | Value |
|---|---|
| `page` | the path the form was sent from |
| `referrer_host` | the referring site's host only, never the full URL |
| `site_version` | the build's version (scripts/site-version.ts): a short commit hash where the build can read git, else `build-<UTC time>`. Lovable builds have no git history, so production messages carry `build-<UTC time>` (see below) |
| `env` | `production`, `preview` or `local`, from the host |
| `_human_check` | the hidden field, empty for a person |
| `webdriver` | `navigator.webdriver` |
| `time_to_submit_ms` | from the form appearing to the send |

No name, user agent, theme, language or typing signal is sent, and no "likely human" verdict: the three anti-spam
fields are raw signals to read, not a classification.

## Client-side guards (no tracker)

- The hidden `_human_check` field: if filled, the form shows success and sends nothing. It is `inert` and
  `aria-hidden`, so it is out of the tab order and the accessibility tree.
- A send under 2 s after the form appeared is refused.
- At most 3 sends per browser session (`sessionStorage`, key `feedback_sends`).
- No name field. The email field appears only after "I'd like a reply"; it is then required and its format checked.
- Under it, a separate box, unticked by default, asks consent to keep the email in Ivan's contacts (`keep_in_touch`).
- The link is the dialog's trigger, so closing the dialog (Escape included) returns focus to it.

## Retention and legal basis

Reading and answering rest on legitimate interest; keeping an email in Ivan's contacts rests on consent. Reasoning:
`docs/privacy-legitimate-interest.md`. Ivan deletes each message from Formspree and from his inbox within 30 days, by
hand (the current Formspree plan has no API). Contacts whose `keep_in_touch` is true stay until the person asks to be
removed.

## Formspree dashboard settings

State checked by Ivan on 13 December 2026, form "Portfolio feedback":

- CAPTCHA: disabled. Turn it on only if spam arrives: the form posts JSON with `Accept: application/json`, and
  Formspree's CAPTCHA then needs a token the form does not send yet, so enabling it means a code change too.
- Formshield (Formspree's machine-learning spam filter): on. A message it flags may be missing from the inbox; check
  the Submissions tab.
- Domain restriction: not available on the current plan (the Rules tab is paid). Until then the limits are the site's
  own: real sends only from the production hosts, the hidden field, no send under 2 s, 3 sends per browser session.
  A script that posts to the endpoint directly is not stopped by these; Formshield is the only filter on that path.

## Checking site_version

Send one message from https://ivandemurard.com and read `site_version` in the Formspree Submissions tab.

- On the production site it reads `build-<UTC time>`, for example `build-2026-12-13T22:13Z`: Lovable builds without
  git history (checked on 13 December 2026), so the script falls back to the build time.
- To find the version: the site is published from `main` only, so the version is the last commit on `main` before that
  time (`git log -1 --before="2026-12-13T22:13Z" origin/main`). For example, the 22:13 build follows the merge of
  pull request #124 at 22:12, commit `ba2037d`. If a commit reached `main` between starting the publish in Lovable and
  the build, compare with the publish time shown in Lovable.
- A fixed `SITE_VERSION` variable in Lovable would not help: it would carry the same value for every build. The hash
  would only appear if Lovable passed the commit to the build, which has not been checked.
- A 7-character hash appears where the build can read git, for example a local `npm run build`.
