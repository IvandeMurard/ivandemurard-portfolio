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
| `site_version` | short commit hash of the build: `SITE_VERSION` at build time, else `git rev-parse`, else read from `.git/` by hand, else `build-<UTC time>` when the host builds without git history (scripts/site-version.ts) |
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

Send one message from https://ivandemurard.com and read `site_version` in the Formspree Submissions tab. A 7-character
hash is the build's commit. A `build-` value means the host had no git history; set `SITE_VERSION` in its build
environment to get the commit.
