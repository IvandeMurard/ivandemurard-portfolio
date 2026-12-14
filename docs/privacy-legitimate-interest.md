# Legitimate interest assessment

Site: ivandemurard.com. Controller: Ivan de Murard, hello@ivandemurard.com.
Written on 13 December 2026. Review it whenever a processing below changes, and at least once a year.

This note records why the processing described on [/privacy](https://ivandemurard.com/privacy) rests on Ivan's legitimate
interest (GDPR article 6(1)(f)), using the three usual tests: purpose, necessity, balance. It is a working
document, not legal advice. Requests from visitors (access, deletion, objection) are handled under Ivan's legal
obligation to answer them (article 6(1)(c)).

## 1. What is processed

| Processing | Data | Where | Kept |
|---|---|---|---|
| Answering a question | The question; the page address, title and section; the addresses of pages where earlier questions were asked in the same conversation; a selected passage when the visitor asks about one; earlier turns of the conversation, sent back from the visitor's tab; the random tab session number, used to verify the signatures of earlier answers | `rose-chat` function, then Google's Gemini model through Google's paid API. Lovable's AI gateway reaches the same model as a backup | Not stored by the site. Google keeps paid-API requests for a limited period to detect abuse and does not use them to improve its products |
| Interaction records (`rose_events`) | Kind of event, page address and section, the question text with contact details masked by pattern, whether a suggestion was used, a random tab session number. No IP address, no device details | Lovable Cloud database (Frankfurt, as stated by Lovable) | Deleted after 90 days by a nightly job |
| Link-click records (`link_clicks`) | Link label and address, kind of link, page, the referring site as the browser reports it, a separate random tab session number | Same database | Deleted after 90 days by a nightly job (migration 0015) |
| Listen caps (`rose_listen_usage`) | Tab session number, number of characters read, whether the audio came from the cache | Same database | Deleted after 7 days |
| Feedback form | The message, with contact details masked by pattern in the browser (the same masking as `rose_events`); the email, unmasked, only if the visitor asks for a reply; the page, the referring site's domain and the site version; anti-spam signals (`navigator.webdriver`, time before sending, the hidden field). No name, user agent, theme or language | Formspree, then an email copy in Ivan's inbox. A send counter in the tab's session storage | Deleted by Ivan, by hand, from Formspree and the inbox within 30 days |

## 2. Purpose test: is the interest legitimate?

- Offering visitors a guide that answers questions about the portfolio, with the page they are reading as context.
- Understanding how the site and Rose are used: which topics come up, which answers fail, which links are followed.
- Keeping costs and abuse under control (event and Listen caps).
- Receiving feedback on the portfolio, answering it, and telling a person's message from automated spam (feedback
  form).

These are ordinary interests of a site owner, stated to visitors, and they serve visitors too: answers that fail
can only be fixed if they are seen.

## 3. Necessity test: is the processing needed for that purpose?

- An answer cannot be written without sending the question and its context to a language model.
- Seeing where Rose fails needs the question text: counts alone do not show what was asked. Masking removes contact
  details before storage; names are not masked, which the privacy page says.
- A tab session number is the least identifying way to group the events of one visit. It is random, lives in the
  tab's session storage, and is not linked to a name, an account, an IP address or a device fingerprint.
- 90 days covers several releases of Rose, long enough to compare answers before and after a change.
- Feedback form: the message is the feedback itself, masked like Rose's questions; the email is asked only when the
  visitor ticks "I'd like a reply", and only serves that reply; no name is asked. The anti-spam signals carry no content and let Ivan set spam aside without a tracker or a CAPTCHA. 30 days is enough
  to read and answer a message.

Less intrusive options considered: aggregated counters only (rejected: they cannot show failed answers); asking for
consent before any record (rejected for now: most visitors would not answer, and the records would no longer show how
Rose is used; the privacy page and the dock footer state the records instead).

## 4. Balance test: do the visitor's interests override?

In favour of the visitor:
- The visitor is told where it matters: the dock footer reads "Questions are stored for 90 days" with a link to
  /privacy, and /privacy describes each record.
- Using Rose is optional. Reading the site sends no question and no answer.
- Records carry no name, no IP address and no device details, and are read only by Ivan through a signed-in view.
- No advertising, no profiling, no sale or sharing beyond the providers named on /privacy.
- Short retention, enforced by scheduled jobs in the database. Feedback is the exception: its 30 days rest on Ivan
  deleting messages by hand, because the current Formspree plan offers no automatic deletion.

Risks that remain:
- A visitor can type personal details that the pattern masking misses, such as a name. Mitigation: the privacy page
  asks visitors not to, and the text is deleted after 90 days.
- The model runs on the providers' infrastructure around the world, so questions can be processed outside the EU.
  Google relies on the EU-US Data Privacy Framework and standard contractual clauses for these transfers.
- Feedback messages are processed by Formspree in the United States, under standard contractual clauses that Ivan
  still has to confirm in a signed or accepted agreement (section 5).
- The tab session number of Rose is created when the dock appears on a page, before the visitor uses Rose. It is sent
  only with a Rose or Listen request. Creating it on first use would be stricter (open item).

Conclusion: the interest is legitimate, the processing is limited to what it needs, and the safeguards keep the impact
on visitors low. Legitimate interest is retained for the five processings above.

## 5. Processing on another basis

Keeping a visitor's email in Ivan's contacts, to stay in touch after answering, rests on consent
(article 6(1)(a)): a separate box in the feedback form, unticked by default, sent as `keep_in_touch`. Without it the
email serves only the reply and is deleted with the message. Consent is withdrawn by writing to
hello@ivandemurard.com; the contact is then removed.

Transfer outside the EU (feedback form). Formspree, Inc. (San Antonio, Texas) hosts submissions with Amazon Web
Services in the United States. It is not an active Data Privacy Framework participant: its EU-U.S. listing reads
"Inactive - Withdrawal" since 26 April 2022 (dataprivacyframework.gov, participant 7240). Its security page states that
it relies on the European Commission's standard contractual clauses as a data processor (formspree.io/security). Both
read through search results on 14 December 2026, not on the pages themselves. Open item for Ivan: find or request
Formspree's data processing agreement that carries these clauses, and keep a copy.

## 6. Objection and other rights

A visitor can object, or ask for access or deletion, by writing to hello@ivandemurard.com. Records carry no name, so
Ivan finds them from what the visitor gives (the question asked and roughly when) and deletes the matching rows. The
answer is sent within one month. Visitors can also complain to the CNIL.
