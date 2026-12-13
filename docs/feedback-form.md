# Feedback form

The footer link "Help improve the portfolio, leave a feedback" opens a dialog that posts to Formspree
(`https://formspree.io/f/mqaywvpg`). Code: `src/lib/feedback.ts` (logic) and `src/components/feedback/FeedbackDialog.tsx`
(dialog). What it sends is stated on `/privacy#feedback`.

## Where a message goes

- Real sends happen only when the page is served from `ivandemurard.com` or `www.ivandemurard.com`.
- Everywhere else (localhost, the Lovable preview, the journey tests) the send is simulated: the same success message,
  and the payload written to the browser console with `[feedback] simulated send`. Nothing reaches Formspree.
- The journeys intercept every request to `formspree.io` (`tests/journeys/helpers.ts`) and answer it locally;
  `tests/journeys/feedback.spec.ts` fails if the form calls Formspree from a test host, and
  `tests/journeys/feedback-production.spec.ts` checks the production payload without sending it.

## What travels with a message

`message`, then `name` and `email` only if given (with `keep_in_touch`, the consent box, only when an email is given), and `page`, `lang`, `theme`, `ua`, `_human_check` (the hidden field,
empty for a person). Qualification fields, with no personal content:

| Field | Value |
|---|---|
| `env` | `production`, `preview` or `local`, from the host |
| `site_version` | the build's version (scripts/site-version.ts): a short commit hash where the build can read git, else `build-<UTC time>`. Lovable builds have no git history, so production messages carry `build-<UTC time>` (see below) |
| `webdriver` | `navigator.webdriver` |
| `time_to_submit_ms` | from the form appearing to the send |
| `interacted` | true after at least one key press or pointer move inside the form |
| `referrer_host` | the referring site's host only, never the full URL |
| `client_kind` | `likely automated` if `webdriver` is true, or under 3 s with no interaction; `likely human` with interaction and more than 3 s; otherwise `unknown` |

## Client-side guards (no tracker)

- The hidden `_human_check` field: if filled, the form shows success and sends nothing.
- A send under 2 s after the form appeared is refused.
- At most 3 sends per browser session (`sessionStorage`, key `feedback_sends`).
- The email is optional ("Leave your email if you'd like a reply"); if filled, its format is checked.
- A separate box, unticked by default and usable only once an email is typed, asks consent to keep the email in Ivan's
  contacts (`keep_in_touch`).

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
