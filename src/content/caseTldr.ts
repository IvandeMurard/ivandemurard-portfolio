/**
 * The TL;DR at the top of each case study (Aetherix keeps its own, in aetherixCase.ts). Four cards: the problem, the
 * bet, today, and what is still open; Sonor, stopped in 2022, ends on "Looking back". Texts approved by Ivan,
 * 12 Dec 2026. The last card is the tinted one.
 */
export type TldrCard = readonly [title: string, text: string];

export const CASE_TLDR: Record<"lore" | "tacet" | "anima" | "compass" | "sonor", readonly TldrCard[]> = {
  lore: [
    ["The problem", "When a senior technician retires, what they never wrote down leaves with them. Existing tools search manuals and procedures; none capture the rest."],
    ["The bet", "Capture that knowledge by voice after each job, and give it back to a junior on the shop floor. Lore completes the procedure and never contradicts it."],
    ["Today", "A prototype on synthetic procedures and mock aircraft data. Every change runs 64 cases, and one safety miss blocks the merge."],
    ["Still open", "No real technicians, documents or aircraft yet. No authentication, and no monitoring in production: if the model degrades, nothing would notice before a user did."],
  ],
  tacet: [
    ["The problem", "Hotel pricing and operations run on past bookings. A strike, street works or a heatwave around the building is not in that data."],
    ["The bet", "Read the street, the weather and events, work out their effect on each room, and publish pricing rules for a revenue manager to approve."],
    ["Today", "Built, with an MCP server that Aetherix reads directly. In maintenance mode since July 2026."],
    ["Still open", "Paused to focus on Aetherix, which has more potential and meets a more pressing operational need. Not yet tested in the field or on real bookings."],
  ],
  anima: [
    ["The problem", "Hotels have amnesia. What they know about a guest sits in one person's head or in scattered tools; a guest asked for a quiet room three stays running and had to ask again on the fourth."],
    ["The bet", "Keep only what guests chose to share, with consent per purpose, and let it expire, so teams can prepare the stay without watching anyone."],
    ["Today", "A synthetic proof of concept, replayed on 28 fictional guests and 11 events. No real guest."],
    ["Still open", "Deployment stays frozen until the data-protection impact assessment clears. Nothing has run on a real stay."],
  ],
  compass: [
    ["The problem", "An entrepreneur chooses a shopfront on one visit and a hunch. Listings describe the unit; nothing describes the street."],
    ["The bet", "Join three public sources at the address (the APUR shopfront census, BODACC legal notices, INSEE Sirene) and give every figure its source, licence and date."],
    ["Today", "The corpus of 85,418 units and its MCP server are live. The web demo runs on a frozen sample of the 17th arrondissement."],
    ["Still open", "Earlier census records stay withheld until their licence clears. The demo on the live corpus is in progress, and the AI layer is still a design."],
  ],
  sonor: [
    ["The problem", "Cities hold open noise data but few tools to act on it: map exposure, choose interventions, justify a policy."],
    ["The bet", "A SaaS that turns that data into maps and recommendations for city teams, with a loop between the city and its residents."],
    ["Today", "Stopped in 2022. Four co-founders took it from discovery to an MVP, with €20k in grants and talks with several cities; no contract."],
    ["Looking back", "Each city asked for something different, and we answered every need. One use case, delivered and repeated, would have had a better chance. I cannot prove it."],
  ],
};
