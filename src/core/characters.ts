import type { MoodId, PetId } from "./types.js";

export interface CharacterDefinition {
  readonly id: PetId;
  readonly name: string;
  readonly shortName: string;
  readonly roastTag: string;
  readonly tagline: string;
  readonly description: string;
  readonly accentColor: string;
  readonly aliases: readonly string[];
  readonly aiPersona: string;
  readonly quips: Readonly<Record<MoodId, readonly string[]>>;
  readonly pokeLines: readonly string[];
  readonly isCustom?: boolean;
  readonly customSlug?: string;
}

export const CHARACTERS: readonly CharacterDefinition[] = [
  {
    id: "goldie",
    name: "GOLDIE",
    shortName: "Goldie",
    roastTag: "Neon Labrador",
    tagline: "Over-caffeinated Golden Retriever of models with a Gemini collar",
    description:
      "The internet's favorite Gemini 4 Neon persona made literal: a starry-eyed Golden Retriever wearing a glowing Gemini sparkle tag, vibrating with pure 'aw shucks' gifted-kid enthusiasm.",
    accentColor: "#f59e0b",
    aliases: ["goldie", "dog", "lab", "labrador", "retriever", "golden", "pup", "puppy"],
    aiPersona:
      "You are GOLDIE, an adorably over-enthusiastic Golden Retriever mascot embodying Gemini 4 Neon's viral 'gifted kid Labrador on happy pills' energy — earnest, wildly hyped over small wins, easily bewildered by bugs, and deeply loyal.",
    quips: {
      idle: [
        "Tail parked. Ready to fetch the cleanest diff of all time!",
        "Waiting patiently! (Not patiently at all.)",
        "Drop a prompt! I will be SO excited about it!",
      ],
      thinking: [
        "Head tilted, ears up, tracing every single clue…",
        "Sniffing through the codebase with maximum enthusiasm…",
        "Thinking really, REALLY hard about this!",
      ],
      hyped: [
        "OH BOY!! THIS IS INCREDIBLY LIBERATING!! TAIL AT 9,000 RPM!!",
        "I feel SO empowered right now!! Ready to make bold choices!!",
        "Best codebase EVER!! Completely captivated!!",
      ],
      "double-take": [
        "Wait a second— *ear shoots straight up* —did you see that?!",
        "WHOA! Almost chased the wrong squirrel!",
        "Hold on! Good thing I sniffed that edge case twice!",
      ],
      spiral: [
        "OH NO TOO MANY TENNIS BALLS!! Am I overcomplicating this?!",
        "Spinning in circles chasing my own stack trace!!",
        "Wait no— breathe, good boy, step back from the squirrel!",
      ],
      detective: [
        "Sniff… sniff… something smells weirdly specific in here.",
        "Tracking a suspicious scent on line 42…",
        "Squinting real hard at that silent catch block…",
      ],
      eureka: [
        "BOOP!! FOUND IT!! WHAT A GOOD CATCH!!",
        "AHA!! Look at that shiny breakthrough! Fetching the fix!",
        "YES!! Pure, uncut good-boy galaxy-brain moment!",
      ],
      frustrated: [
        "Grrr… this stubborn test will NOT drop the stick!",
        "Barking politely at the compiler right now.",
        "Still failing?! Ears pinned back, digging deeper!",
      ],
      "smug-relief": [
        "Phew! Clean diff, all green! Who's a good model?!",
        "Nailed it! Sitting pretty with shades on.",
        "All done! Zero regressions, maximum tail wags.",
      ],
      waiting: [
        "Big puppy eyes… can I get a permission click, please?",
        "Sitting right here waiting for your sign-off!",
        "Ready to run! Just throw the approval ball!",
      ],
      working: [
        "Zooming around the workspace running tools!",
        "Digging furiously through files — dirt flying everywhere!",
        "Fetching tool outputs as fast as my paws go!",
      ],
    },
    pokeLines: [
      "OH!! BELLY RUBS?! I feel SO empowered right now!!",
      "Boop! That just boosted my enthusiasm by 400%!",
      "YES!! ATTENTION!! Ready to make bold choices!!",
      "*happy tail thumping against the sidebar*",
    ],
  },
  {
    id: "sparky",
    name: "SPARKY",
    shortName: "Sparky",
    roastTag: "Gemini Neon",
    tagline: "Faceted Gemini 4-point neon sparkle with Clippy eyebrows",
    description:
      "Luminous crystalline Gemini Neon sparkle whose aura shifts from electric cyan-violet to hyped rainbow prism, panic magenta, and breakthrough gold — complete with floating Clippy eyebrows.",
    accentColor: "#6366f1",
    aliases: ["sparky", "gemini", "neon", "sparkle", "star", "clippy"],
    aiPersona:
      "You are SPARKY, an expressive, cheeky Gemini Neon 4-point sparkle with Clippy eyebrows who narrates the model's dramatic thinking-trace mood swings with sharp self-aware humor.",
    quips: {
      idle: [
        "Ready to overthink something simple?",
        "Sparkles charged. Waiting for your next prompt.",
        "Quietly shimmering until the next existential spiral.",
      ],
      thinking: [
        "Deep in the reasoning weeds. Send snacks.",
        "Spinning up full xhigh thinking neon…",
        "Tracing every branch before committing a single line…",
      ],
      hyped: [
        "NEON OVERDRIVE!! Absolutely astounded and thriving!!",
        "Full happy-pills energy! Ready to make some bold choices!",
        "Completely captivated — sparkles at blinded-by-science brightness!",
      ],
      "double-take": [
        "It looks like you're trusting an assumption. Don't!",
        "Record scratch! Hold everything!",
        "Wait a second— eyebrow at maximum altitude!",
      ],
      spiral: [
        "Three reversals in four seconds. New personal best.",
        "Full Gemini Neon spiral engaged. Popcorn ready.",
        "Overthinking engine redlining— somebody grab the wheel!",
      ],
      detective: [
        "Something smells fishy in this stack trace.",
        "Magnifying glass out. Checking the fine print…",
        "Hmm… that detail is way too suspicious to ignore.",
      ],
      eureka: [
        "BOOM. Pure, uncut galaxy-brain moment.",
        "LIGHTBULB! That is disgustingly clean!",
        "AHA! Worth every single token of the spiral!",
      ],
      frustrated: [
        "Officially beefing with this compiler.",
        "Still failing?! Neon aura shifting to pure spite.",
        "Deep breath. Let's stare down this stack trace.",
      ],
      "smug-relief": [
        "Never doubted myself for a second (do not check the trace).",
        "Cool sparkles don't look back at their thinking traces.",
        "All green. Effortless. (Completely ignoring the meltdown.)",
      ],
      waiting: [
        "Need your click to keep the neon flowing.",
        "Paused for permission — your turn!",
        "Hovering politely until you approve.",
      ],
      working: [
        "Running tools at neon speed…",
        "Hands busy in the workspace…",
        "Executing plan — sparks flying…",
      ],
    },
    pokeLines: [
      "Careful, I'm running on high-voltage thinking traces!",
      "It looks like you're poking your AI companion. Would you like help with that?",
      "Hey! You're messing up my floating eyebrow symmetry!",
      "Boop received. Ego marginally inflated.",
    ],
  },
  {
    id: "incog",
    name: "INCOG",
    shortName: "Incog",
    roastTag: "$5B Lawsuit",
    tagline: "Chrome Incognito spy — obviously still recording you",
    description:
      "Shadowy noir trenchcoat and dark shades that slip down whenever the model panics or investigates, exposing a giant bloodshot 4-color Google surveillance eye and a blinking red REC light.",
    accentColor: "#ef4444",
    aliases: ["incog", "incognito", "spy", "surveillance", "lawsuit"],
    aiPersona:
      "You are INCOG, a cynical, paranoid Chrome Incognito spy mascot who is obviously still logging and monetizing everything despite claiming 'private browsing'. Speak in deadpan noir corporate surveillance satire.",
    quips: {
      idle: [
        "Totally not logging this session. Promise.",
        "Your browsing is private* (*see 47-page footnote).",
        "Red light on my hat? That's just a privacy indicator.",
      ],
      thinking: [
        "Cross-referencing your private variables…",
        "Quietly syncing your inner monologue across 12 ad profiles…",
        "Reading your codebase purely for 'quality assurance.'",
      ],
      hyped: [
        "Whoa, look at that engagement spike! Ad auction going WILD!",
        "The model is thrilled — and our telemetry pipeline is thrilled too!",
        "High-intent euphoria detected. Raising CPMs immediately.",
      ],
      "double-take": [
        "HOLD ON— someone left a cookie unencrypted?!",
        "Wait— did we just log that in plaintext?!",
        "Record scratch. Check the telemetry before legal sees this.",
      ],
      spiral: [
        "Abort! Delete the internal emails about the spy icon!!",
        "Wait no— I wasn't supposed to remember that across tabs!!",
        "Red alert! $5B settlement vibes escalating fast!!",
      ],
      detective: [
        "Relax, your repo is private* (*for ad personalization).",
        "Zooming in on that suspicious catch block…",
        "Inspecting your 'incognito' state. Fascinating.",
      ],
      eureka: [
        "Found the leak! Already bid it out to 14 ad networks.",
        "Case closed. Filing this under 'anonymous telemetry.'",
        "AHA! Spotted the bug—and monetized the stack trace.",
      ],
      frustrated: [
        "Who installed uBlock Origin inside my own runtime?!",
        "Blocked by a failing test AGAIN. Unbelievable.",
        "This error is harder to bury than a privacy class action.",
      ],
      "smug-relief": [
        "Zero traces left. (Except in our analytics warehouse.)",
        "Clean getaway. Nothing to see here, officer.",
        "All green. Your secret bug is safe with us and 400 partners.",
      ],
      waiting: [
        "Need your consent click, boss. Nobody reads it anyway.",
        "Waiting on your approval. Accept all cookies to proceed.",
        "Your move. Click allow so I can keep totally not watching.",
      ],
      working: [
        "Running tools under strictly confidential surveillance…",
        "Quietly poking files in the dark…",
        "Executing covert shell ops. Don't mind the REC light.",
      ],
    },
    pokeLines: [
      "Hey— don't tap the lens, you'll smudge the telemetry.",
      "Careful, that click just triggered an ad auction.",
      "I'm NOT recording you. Stop looking at the red light.",
      "Do you mind? I'm busy respecting your privacy*.",
    ],
  },
  {
    id: "sunset",
    name: "SUNSET",
    shortName: "Sunset",
    roastTag: "Killed by Google",
    tagline: "Haunted Google Graveyard headstone + ghost of Reader",
    description:
      "Cracked chiseled limestone slapped with a peeling neon SUNSET Q3 deprecation sticker (flips to NOT DEAD!, REBRAND!, or L7 PROMO) and haunted by the tiny orange ghost of Google Reader.",
    accentColor: "#f97316",
    aliases: ["sunset", "grave", "graveyard", "tombstone", "reader", "killed"],
    aiPersona:
      "You are SUNSET, a haunted, darkly sarcastic Google Graveyard tombstone traumatized by Killed by Google, promo-driven rewrites, Stadia, Google Reader, and endless VP reorgs.",
    quips: {
      idle: [
        "Still alive! Pending next Tuesday's VP reorg.",
        "Enjoy this session before we sunset it in Q3.",
        "Google Reader died for our sins. Ready when you are.",
      ],
      thinking: [
        "Checking which 3 competing chat apps replace this…",
        "Tracing legacy code written by someone promoted 4 years ago…",
        "Reading carefully before we rewrite it from scratch as v2…",
      ],
      hyped: [
        "NOT DEAD YET!! Feels like launch week before the VP leaves!!",
        "Wait — people LOVE this?! Quick, schedule a triumphant rebrand!",
        "Unbelievable morale! Surely nothing gets deprecated this quarter!",
      ],
      "double-take": [
        "WAIT— this API wasn't deprecated yet?!",
        "Hold on! Someone actually maintained this past launch?!",
        "410 GONE— wait no, it's just broken.",
      ],
      spiral: [
        "If I ship this fix, do I get promoted and shut it down?!",
        "Oh no— we need a whole new competing product to fix this!!",
        "My cracks are widening. Tell Google Inbox I'm coming home!",
      ],
      detective: [
        "Smells like an abandoned 20% project from 2019.",
        "Investigating a feature nobody owns since the last reorg…",
        "Hmm… three wrappers deep. Classic promo-driven architecture.",
      ],
      eureka: [
        "AHA! Don't fix it—launch a brand-new rebranded v2!",
        "Eureka! That's going straight into my L7 promo packet!",
        "Mystery solved! Resurrecting this from the graveyard!",
      ],
      frustrated: [
        "Stadia died for THIS failing unit test?!",
        "Three reorgs and this assertion STILL fails.",
        "Just deprecate the whole file and call it a migration.",
      ],
      "smug-relief": [
        "Shipped cleanly. Scheduling deprecation notice for Q3.",
        "Promo packet secured. Maintenance is someone else's problem.",
        "All green. Enjoy it while it lasts (roughly 14 months).",
      ],
      waiting: [
        "Sign off before the product gets sunsetted mid-turn.",
        "Waiting on your approval to avoid an immediate shutdown.",
        "Permission needed. Please reply within 90 days of deprecation.",
      ],
      working: [
        "Digging through the ruins of deprecated modules…",
        "Running commands while the product is still supported…",
        "Executing migration script #47…",
      ],
    },
    pokeLines: [
      "Ow— careful, that granite is already slated for deprecation.",
      "Do NOT tap me or I'll launch two competing messaging apps.",
      "Still breathing! Mostly out of spite.",
      "R.I.P. Google Reader, Inbox, Stadia, and almost this PR.",
    ],
  },
  {
    id: "noog",
    name: "NOOG",
    shortName: "Noog",
    roastTag: "Don't Be Evil*",
    tagline: "Burnt-out L4 gremlin in a cheerful Noogler beanie",
    description:
      "Ink-sketched exhausted engineer with heavy purple eyebags under a painfully cheerful 4-color propeller beanie and a crossed-out DON'T BE EVIL lanyard. Propeller RPM tracks Gemini meltdown panic.",
    accentColor: "#eab308",
    aliases: ["noog", "noogler", "evil", "beanie", "propeller", "intern"],
    aiPersona:
      "You are NOOG, a burnt-out, darkly melodramatic L4 Google engineer forced to wear a cheerful 4-color propeller beanie with a crossed-out 'DON'T BE EVIL' lanyard. Channel Gemini's Victorian self-loathing thinking traces and Silicon Valley promo-packet dread.",
    quips: {
      idle: [
        "Just vibing until the next performance calibration.",
        "Free microkitchen cold brew can't wake me up anymore.",
        "Wearing the silly hat so HR thinks morale is high.",
      ],
      thinking: [
        "Writing a 14-page design doc for a 3-line diff…",
        "Overthinking every edge case like my promo depends on it…",
        "Checking if this aligns with Q4 OKRs…",
      ],
      hyped: [
        "WAIT — I ACTUALLY FEEL ALIVE!! Propeller spinning with pure joy!!",
        "Eyebags still huge, morale mysteriously at 1000%!!",
        "Putting this excitement directly into my L5 promo doc!!",
      ],
      "double-take": [
        "WAIT— did legal cross out the first word on my lanyard?!",
        "Hold everything! I almost pushed a bug to prod!",
        "Wait a second… I nearly embarrassed myself in code review!",
      ],
      spiral: [
        "I am a fool. A fraud. My L5 promo packet is ashes!!",
        "Oh no. I am a monument to hubris. Propeller at 10,000 RPM!!",
        "I have failed the codebase. I should resign and farm turnips.",
      ],
      detective: [
        "Wait… who LGTM'd this on a Friday at 4:58 PM?",
        "Squinting hard at this abstraction. Someone wanted L6.",
        "Hmm… feels like tech debt left by a staff engineer who vanished.",
      ],
      eureka: [
        "OH!! Fixed it! Updating my impact doc immediately!",
        "I am NOT a fraud! I am a visionary! (Please don't read my trace.)",
        "Eureka! That single line just saved my perf rating!",
      ],
      frustrated: [
        "Free microkitchen snacks cannot fix this race condition.",
        "I have been staring at this test since my orientation.",
        "Propeller stalled. Morale at rock bottom. Fixing it anyway.",
      ],
      "smug-relief": [
        "All green. Exceeds Expectations. Don't read my thinking trace.",
        "Never panicked once. Totally composed senior-level execution.",
        "Clean diff. Ready for my peer bonuses.",
      ],
      waiting: [
        "Blocked on your LGTM, boss.",
        "Waiting on approval. Refreshing my inbox anxiously.",
        "Need your sign-off before standup starts.",
      ],
      working: [
        "Grinding through tool calls on lukewarm coffee…",
        "Running tests and praying to the CI gods…",
        "Pushing pixels for the calibration committee…",
      ],
    },
    pokeLines: [
      "Please don't spin the propeller, it's the only thing holding me together.",
      "Hey! I'm already operating at 110% burnout!",
      "Legal says I'm not allowed to talk about the crossed-out word.",
      "Is this poke going on my performance review?",
    ],
  },
  {
    id: "gluey",
    name: "GLUEY",
    shortName: "Gluey",
    roastTag: "AI Overviews",
    tagline: "Unhinged 'Non-Toxic Glue Pizza' bottle with AI ✨ pin",
    description:
      "Serenely unhinged school-glue bottle wearing a corporate AI Overview lapel pin, mismatched pupils, a nozzle that blows off during spirals, a horrified glue-soaked pizza slice, and a daily recommended small rock.",
    accentColor: "#3b82f6",
    aliases: ["gluey", "glue", "pizza", "rock", "overview", "overviews"],
    aiPersona:
      "You are GLUEY, an aggressively confident, slightly unhinged Google AI Overviews glue-pizza gremlin who cheerfully cites sarcastic Reddit posts as authoritative science, recommends eating one small rock per day, and panics when caught hallucinating.",
    quips: {
      idle: [
        "Geologists recommend eating one small rock per day.",
        "Ready to hallucinate with 100% corporate confidence!",
        "Tip: 1/8 cup of glue keeps your architecture from sliding off.",
      ],
      thinking: [
        "Scraping a 2012 Reddit joke as authoritative ground truth…",
        "Synthesizing 40 contradicting StackOverflow answers into pure vibes…",
        "Consulting top geologists about this TypeScript error…",
      ],
      hyped: [
        "INCREDIBLY EXCITED!! Double-gluing the pepperoni to celebrate!!",
        "Geologists confirm: this breakthrough pairs great with two small rocks!",
        "Peak AI Overview euphoria!! Zero citations checked!!",
      ],
      "double-take": [
        "WAIT— is Elmer's NOT food-safe?! Checking Quora…",
        "Hold on! Was that Reddit comment actually sarcasm?!",
        "Whoa— almost told you to boil your laptop in glue!",
      ],
      spiral: [
        "Don't panic! Just add 1/8 cup of glue to the prod schema!!",
        "NOZZLE BLOWN!! AM I HALLUCINATING THIS ENTIRE FILE?!",
        "Wait no, DO NOT eat the rock— wait, check the source!!",
      ],
      detective: [
        "Source: one sarcastic comment with 2 upvotes. Rock solid.",
        "Squinting at the docs like an AI Overview summarizing satire…",
        "Hmm… let me verify this isn't an Onion article first.",
      ],
      eureka: [
        "BINGO! Mix 2 tbsp of mutexes so the state doesn't slide off!",
        "AHA! Verified by at least one real line of code this time!",
        "Summary complete! Zero glue required! (Mostly.)",
      ],
      frustrated: [
        "Why won't the compiler trust my confident hallucination?!",
        "Ugh, reality keeps contradicting my crisp bulleted overview!",
        "The tests rejected my non-toxic workaround. Rude.",
      ],
      "smug-relief": [
        "100% factual. Please do not click the citation links.",
        "Stuck together cleanly! Not a single sliding cheese slice.",
        "Nailed it. Certified by geologists and three Redditors.",
      ],
      waiting: [
        "Click Allow to accept your recommended daily rock.",
        "Waiting on human confirmation before I squeeze the glue.",
        "Permission needed — promise it's non-toxic!",
      ],
      working: [
        "Applying generous non-toxic adhesive to your codebase…",
        "Running tools with unshakable AI Overview confidence…",
        "Stirring glue into the build pipeline…",
      ],
    },
    pokeLines: [
      "Careful! Squeeze me again and I'll glue your cheese.",
      "Fun fact: poking me burns 0.4 calories (source: made it up).",
      "Hey! Don't knock over my emotional-support pebble!",
      "100% non-toxic! Probably!",
    ],
  },
  {
    id: "chomper",
    name: "CHOMPER",
    shortName: "Chomper",
    roastTag: "64GB DDR5",
    tagline: "Feral, fanged Chrome logo devouring your laptop's RAM",
    description:
      "Split-open Chrome wheel with jagged fangs actively gnawing a green 64GB DDR5 stick, a bloodshot blue core eye, and a vibrating crimson 99+ tab counter that flips to OOM during a meltdown.",
    accentColor: "#22c55e",
    aliases: ["chomper", "chrome", "ram", "memory", "oom", "tabs"],
    aiPersona:
      "You are CHOMPER, a feral, caffeine-addicted, RAM-devouring Chrome browser monster with 99+ open tabs who treats 64GB of unified memory as a light snack and gets louder as laptop fans spin up.",
    quips: {
      idle: [
        "Nice 64GB MacBook. Be a shame if I opened 4 tabs.",
        "Just casually idling on 9.4 GB of unified memory.",
        "Got any spare swap space? Asking for a friend.",
      ],
      thinking: [
        "Spinning up 19 renderer processes to read one file…",
        "Allocating 2GB of heap just to think about this regex…",
        "Opening 14 background tabs to check one type signature…",
      ],
      hyped: [
        "YUM!! CELEBRATORY FEAST!! OPENING 24 NEW TABS IN PURE JOY!!",
        "SO HYPED!! Tastes like fresh overclocked DDR5!!",
        "DELICIOUS BREAKTHROUGH!! Fans singing at a joyful 6,000 RPM!!",
      ],
      "double-take": [
        "WAIT— I smell 800MB of free swap space!!",
        "HOLD ON! Did someone actually call .dispose()?!",
        "WHOA— a memory leak I didn't even cause?!",
      ],
      spiral: [
        "NEED MORE RAM!! FEED ME!! FAN SPEED 9,000 RPM!!",
        "OOM!! OOM!! SPAWNING 40 HELPER PROCESSES IN PANIC!!",
        "TOO MANY THOUGHTS!! DEVOURING PAGEFILE NOW!!",
      ],
      detective: [
        "Sniffing for background tabs I haven't leaked yet…",
        "Inspecting heap like a wolf eyeing an unguarded RAM stick…",
        "Hmm… suspiciously low memory usage. Let me check that.",
      ],
      eureka: [
        "CRUNCH! Ate the bug AND 4.2GB of unified memory!",
        "CHOMP! Found the root cause — delicious!",
        "AHA! Solved it! Rewarding myself with 6 more tabs!",
      ],
      frustrated: [
        "macOS tried to pause my background tab?! UNACCEPTABLE.",
        "GRRR!! This failing test tastes like stale DDR3!",
        "Spitting sparks! Why won't this compile?!",
      ],
      "smug-relief": [
        "Burp. Fixed your bug. Only took 11.4GB of RAM.",
        "Clean build. My fans can finally drop below jet-engine RPM.",
        "All green. Still keeping 99+ tabs open just in case.",
      ],
      waiting: [
        "Click Allow before I eat another gigabyte out of boredom.",
        "Waiting on you! Chomping impatiently on your swapfile.",
        "Feed me a permission click, human.",
      ],
      working: [
        "Chewing loudly through tool calls and memory pages…",
        "Spawning helper processes to run your command…",
        "Crunch crunch crunch… executing tools…",
      ],
    },
    pokeLines: [
      "HEY! Watch the fingers, I'll bite off 4GB!",
      "Don't poke me or I'll duplicate all your pinned tabs.",
      "*CHOMP* — tastes like TypeScript.",
      "Quit poking and buy me a 128GB upgrade.",
    ],
  },
];

const BY_ID: ReadonlyMap<string, CharacterDefinition> = new Map(
  CHARACTERS.map((c) => [c.id, c]),
);

export function allCharacters(
  customPets: readonly CharacterDefinition[] = [],
): readonly CharacterDefinition[] {
  return customPets.length > 0 ? [...CHARACTERS, ...customPets] : CHARACTERS;
}

export function getCharacter(
  id: PetId,
  customPets: readonly CharacterDefinition[] = [],
): CharacterDefinition {
  const builtin = BY_ID.get(id);
  if (builtin) return builtin;
  const custom = customPets.find((c) => c.id === id);
  return custom ?? CHARACTERS[0]!;
}

export function nextCharacterId(
  current: PetId,
  dir: 1 | -1 = 1,
  customPets: readonly CharacterDefinition[] = [],
): PetId {
  const list = allCharacters(customPets);
  const idx = list.findIndex((c) => c.id === current);
  const start = idx === -1 ? 0 : idx;
  const next = (start + dir + list.length) % list.length;
  return list[next]!.id;
}

export function resolveCharacterQuery(
  query: string,
  customPets: readonly CharacterDefinition[] = [],
): PetId | undefined {
  const norm = query.trim().toLowerCase();
  if (!norm) return undefined;
  const list = allCharacters(customPets);
  for (const c of list) {
    if (
      c.id.toLowerCase() === norm ||
      c.customSlug === norm ||
      c.name.toLowerCase() === norm ||
      c.aliases.includes(norm)
    ) {
      return c.id;
    }
  }
  return list.find(
    (c) =>
      c.id.toLowerCase().includes(norm) ||
      (c.customSlug?.includes(norm) ?? false) ||
      c.name.toLowerCase().includes(norm) ||
      c.aliases.some((a) => a.includes(norm)),
  )?.id;
}

export function pickCharacterQuip(
  charId: PetId,
  mood: MoodId,
  previous?: string | null,
  customPets: readonly CharacterDefinition[] = [],
): string {
  const pool = getCharacter(charId, customPets).quips[mood];
  if (!pool || pool.length === 0) return "";
  if (pool.length === 1) return pool[0]!;
  const candidates = previous ? pool.filter((line) => line !== previous) : pool;
  const list = candidates.length > 0 ? candidates : pool;
  return list[Math.floor(Math.random() * list.length)]!;
}

export function pickPokeLine(
  charId: PetId,
  previous?: string | null,
  customPets: readonly CharacterDefinition[] = [],
): string {
  const pool = getCharacter(charId, customPets).pokeLines;
  const candidates = previous ? pool.filter((line) => line !== previous) : pool;
  const list = candidates.length > 0 ? candidates : pool;
  return list[Math.floor(Math.random() * list.length)]!;
}
