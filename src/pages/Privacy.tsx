import { SiteLayout } from "@/components/layout/SiteLayout";
import { Seo } from "@/components/Seo";

const H2 = ({ id, children }: { id: string; children: React.ReactNode }) => (
  <h2 id={id} className="font-headline text-2xl text-heading mt-12 mb-4">{children}</h2>
);
const P = ({ children }: { children: React.ReactNode }) => (
  <p className="text-on-surface leading-relaxed mb-4">{children}</p>
);

const Privacy = () => (
  <SiteLayout title="Privacy" contact={false}>
    <Seo
      title="Privacy"
      description="What this site records about visits and conversations with Rose, what booking a call transmits, and for how long records are kept."
      path="/privacy"
    />
    <div className="pt-40 md:pt-48 pb-32 px-6 md:px-12 max-w-2xl mx-auto">
      <p className="font-mono uppercase tracking-[0.12em] text-kicker text-secondary mb-6">Privacy</p>
      <h1 className="font-headline text-4xl md:text-5xl text-heading mb-10">What this site keeps</h1>

      <H2 id="rose">Talking to Rose</H2>
      <P>
        The messages you send Rose are processed by an AI model to write each answer. The conversation is not
        saved as a transcript by this site's server.
      </P>
      <P>
        So Rose can follow you from page to page, the conversation is kept in this browser tab's session storage, not in
        a cookie and not on a server. Your conversation stays in this tab for 60 minutes, or until you reload the page.
        The 60 minutes run from your last message, and the Clear button erases it at once. Your browser normally
        discards session storage when the tab closes, though some browsers restore it with the tab. Clearing the conversation does not remove copies the AI provider may keep to process
        requests, or the interaction records described below.
      </P>
      <P>
        Each question carries the address of the page you asked it on, and keeps it in the conversation in this tab.
        That way Rose can relate a later question to the pages where you asked before. Rose does not receive the pages
        you read without asking.
      </P>

      <H2 id="listen">Listen</H2>
      <P>
        For now, Rose's answers are not read aloud: Listen reads only the page summaries, and sends no answer
        to ElevenLabs. Page summaries are recorded once and served as files.
      </P>
      <P>
        When answers are read aloud, Listen sends Rose's answer, with contact details masked, to ElevenLabs, which
        keeps it under its standard retention. Only the text of the answer is sent: not your question, your session
        number or your IP address. To pay once for the same answer, the masked text and its audio are also kept for
        about 90 days, then deleted, in a private store of this site. The site records that a reading started
        or finished, and whether it was a page summary or an answer, never the text. When a recording is
        unavailable, your browser reads the summary with its own voice; that voice belongs to your browser or device,
        and its own terms apply.
      </P>

      <H2 id="dictation">Dictation</H2>
      <P>
        On a computer, Rose shows a microphone only where your browser can recognise speech on your device, and asks it
        to do so there. The site never receives your voice: it receives only the text you choose to send, which is
        then handled like a typed question. Your browser asks for microphone access the first time, and may download
        its speech model once. On a phone, dictation is your keyboard's own, and its terms apply.
      </P>

      <H2 id="selection">Asking about a passage</H2>
      <P>
        On a computer, selecting text in a page shows a small bar: Ask Rose opens a field under the passage for your
        own question, while Explain and Rephrase ask at once.
        Nothing is sent until you send a question or click Explain or Rephrase.
        Then the passage, up to 500 characters, is sent inside your question and handled like a typed question.
        Your browser's own menu is unchanged, and on a phone the bar does not appear.
      </P>

      <H2 id="events">Interaction records</H2>
      <P>
        The site records interaction events: that Rose was opened, which suggestion was chosen, the questions you
        type or ask about a passage you select, and whether a call was proposed or the booking link opened, with the page and section you were
        reading. It also records request completion or failure, clearing the conversation, and clicks on known
        portfolio references inside Rose. These additional events contain no question or answer text, and reference
        destinations exclude query strings. No IP address, browser fingerprint, device details, or account is stored
        in these interaction records. A random, tab-scoped session number links Rose events across pages, separately
        from general site link-click records. A reference click is not proof that its destination was read.
      </P>
      <P>
        Questions are stored, then purged after 90 days. Emails, phone numbers and addresses are
        masked before storage. Links and IP addresses are masked too. Masking works by pattern, so names are not
        masked and unusual formats may slip through: please avoid typing personal details you do not want recorded.
      </P>

      <H2 id="retention">Retention and access</H2>
      <P>
        Records are read only by Ivan through a private, signed-in view, so Ivan can see how visitors use Rose, which
        topics they ask about and where her answers fail. They are deleted automatically after 90 days. Closing,
        reloading or clearing the chat does not delete records already saved.
      </P>
      <P>
        The site also records clicks on its project, contact, social and navigation links: the link, the page it was on,
        the address of the site that brought you here as your browser reports it, and a tab session number that is
        separate from Rose's one. These link-click records are deleted automatically after 90 days too.
      </P>

      <H2 id="feedback">Feedback form</H2>
      <P>
        The Send feedback link, in the Contact block at the end of each page or in the footer, opens a form that
        sends your message to Formspree with the page, the referring site's domain, the site version, and
        three anti-spam signals: whether the browser reports automation, how long the form was open before sending,
        and a hidden field people leave empty. It sends no name, browser, theme or language. Before the message
        leaves your browser, emails, phone numbers, postal addresses, links, card and bank numbers, and IP
        addresses written in it are masked, the same way as the questions Rose stores. Masking works by pattern, so
        an unusual format can slip through and names are not masked. Your email is sent only if you tick I'd like a
        reply, and it is not masked. Formspree keeps submissions under its own rules.
        Formspree, a US company, hosts submissions with Amazon Web Services in the United States, so your message
        is processed outside the European Union. Formspree states that it relies on the European Commission's
        standard contractual clauses for these transfers.
      </P>
      <P>
        Ivan receives each message by email and deletes it, from Formspree and from his inbox, within 30 days. Your
        email is used to reply to your message. If you also tick the box to stay in touch, Ivan keeps your email in
        his contacts until you ask him to remove them, by writing to hello@ivandemurard.com. The form keeps
        a count of messages sent in this tab's session storage, so a session can send three at most.
      </P>

      <H2 id="booking">Booking a call</H2>
      <P>
        Clicking a booking link, whether the Book a call suggestion or a card Rose proposes, opens Cal.com directly.
        Your conversation, a summary of it, or any chat text is not sent with that click, not added to the link, and
        not emailed. The site only records that the link was opened.
      </P>
      <P>
        Opening the link is not a booking. A meeting exists only once you schedule it on Cal.com, where you choose
        what to share. This site does not receive confirmations from Cal.com.
      </P>

      <H2 id="embeds">Embedded content</H2>
      <P>
        The Sonor page shows a walkthrough video hosted by Loom and the 2020 prototype hosted by Figma. Each loads
        only when you press its button, and Loom or Figma may then set its own cookies under its own terms. Fonts
        and icons are served by this site itself.
      </P>

      <H2 id="providers">Who handles the data</H2>
      <P>
        Ivan de Murard runs this site and decides how its records are used. The site, its functions and its records
        are hosted by Lovable (Lovable Cloud), which states that the database is in Frankfurt, Germany. Listen uses
        ElevenLabs, booking uses Cal.com, and the feedback form uses Formspree, as described above.
      </P>
      <P>
        Rose's answers are written by Google's Gemini model, through Google's paid API. On that service Google does
        not use questions or answers to improve its products, and keeps them for a limited period to detect abuse.
        Lovable's AI gateway, which reaches the same model, is kept as a backup. The model runs on the providers'
        infrastructure around the world, so your questions can be processed outside the European Union. For these
        transfers Google relies on the EU-US Data Privacy Framework and on the European Commission's standard
        contractual clauses.
      </P>
      <P>
        Answering your questions, keeping interaction records and keeping link-click records all rest on Ivan's
        legitimate interest: offering a guide to this portfolio, understanding how the site and Rose are used, and
        seeing where Rose fails. The limits described on this page keep that interest in balance with yours: masking,
        no IP address, a random tab session number, and deletion after 90 days. The reasoning is written up in the
        site's public repository, in docs/privacy-legitimate-interest.md. Reading and answering feedback rests on the
        same interest. Keeping your email in Ivan's contacts rests on your consent, given with the box in the form,
        and you can withdraw it at any time.
      </P>

      <H2 id="rights">Your rights</H2>
      <P>
        You can ask to access, correct or delete records about you, or object to their use, by writing to
        hello@ivandemurard.com. Records carry no name and only a random tab session number, so to find yours Ivan
        needs details such as the question you asked and roughly when. Requests are answered within one month. You
        can also complain to the CNIL, the French data protection authority, at cnil.fr.
      </P>
    </div>
  </SiteLayout>
);

export default Privacy;
