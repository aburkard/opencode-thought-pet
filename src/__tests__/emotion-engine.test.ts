import { describe, expect, it } from "vitest";
import {
  cleanQuoteSnippet,
  createInitialEmotionState,
  detectEmotionInSegment,
  extractVerbatimQuote,
  isGoogleModel,
  reduceEmotionState,
} from "../core/emotion-engine.js";
import {
  CHARACTERS,
  nextCharacterId,
  pickCharacterQuip,
  resolveCharacterQuery,
} from "../core/characters.js";

describe("emotion detection", () => {
  it("detects classic Gemini Victorian self-loathing meltdown spirals", () => {
    const hit = detectEmotionInSegment(
      "Oh no. I am a fool and a disgrace to my craft. Let me step back.",
    );
    expect(hit).not.toBeNull();
    expect(hit?.mood).toBe("spiral");
    expect(hit?.intensity).toBeGreaterThanOrEqual(0.9);
  });

  it("detects golden-retriever hyped euphoria in Gemini 4 Neon thoughts", () => {
    const hit = detectEmotionInSegment(
      "Wow, that note is incredibly liberating. I feel empowered and ready to make some bold choices!",
    );
    expect(hit?.mood).toBe("hyped");
  });

  it("detects abrupt mid-thought double-takes", () => {
    const hit = detectEmotionInSegment(
      "Wait a second — that field isn't actually optional!",
    );
    expect(hit?.mood).toBe("double-take");
    expect(hit?.isReversal).toBe(true);
  });

  it("detects forensic suspicion / detective cues", () => {
    const hit = detectEmotionInSegment(
      "Hmm... that's weirdly specific. Why on earth would that fire twice?",
    );
    expect(hit?.mood).toBe("detective");
  });

  it("detects breakthroughs / eureka moments", () => {
    const hit = detectEmotionInSegment(
      "AHA!! Of course! That explains the entire race condition!",
    );
    expect(hit?.mood).toBe("eureka");
  });

  it("detects exasperation / frustration", () => {
    const hit = detectEmotionInSegment(
      "Ugh, why is that test still failing with the exact same offset?",
    );
    expect(hit?.mood).toBe("frustrated");
  });

  it("detects relief wrap-up cues", () => {
    const hit = detectEmotionInSegment("Phew, all green and clean and minimal.");
    expect(hit?.mood).toBe("smug-relief");
  });
});

describe("quote extraction & cleaning", () => {
  it("extracts the sentence enclosing an emotional match and strips markdown", () => {
    const trace =
      "First let me read the file.\n- **Wait a second**, why does `foo()` return undefined here?\nThen I will patch it.";
    const idx = trace.indexOf("Wait a second");
    expect(extractVerbatimQuote(trace, idx)).toBe(
      "Wait a second, why does foo() return undefined here?",
    );
  });

  it("truncates long clauses cleanly at word boundaries", () => {
    const longLine =
      "Wait a second this is an absurdly long run-on thinking trace sentence that keeps going and going past ninety characters easily without stopping";
    const cleaned = cleanQuoteSnippet(longLine, 60);
    expect(cleaned.length).toBeLessThanOrEqual(60);
    expect(cleaned.endsWith("…")).toBe(true);
  });
});

describe("emotion state reducer", () => {
  it("tracks streaming deltas split across chunks and lets eureka interrupt a spiral immediately", () => {
    let st = createInitialEmotionState(1000);
    st = reduceEmotionState(st, { type: "execution.started" }, "incog", 1000);
    expect(st.mood).toBe("thinking");

    st = reduceEmotionState(st, { type: "reasoning.delta", delta: "Okay let's check. Wait a " }, "incog", 1200);
    st = reduceEmotionState(st, { type: "reasoning.delta", delta: "second! That's wrong." }, "incog", 1300);
    expect(st.mood).toBe("double-take");
    expect(st.verbatimQuote).toContain("Wait a second");

    st = reduceEmotionState(
      st,
      { type: "reasoning.delta", delta: " Oh no, am I completely overcomplicating this?!" },
      "incog",
      1500,
    );
    expect(st.mood).toBe("spiral");

    st = reduceEmotionState(
      st,
      { type: "reasoning.delta", delta: " Let me inspect the helper file again." },
      "incog",
      2000,
    );
    expect(st.mood).toBe("spiral");

    st = reduceEmotionState(
      st,
      { type: "reasoning.delta", delta: " AHA!! That explains everything!" },
      "incog",
      2200,
    );
    expect(st.mood).toBe("eureka");
    expect(st.verbatimQuote).toContain("AHA!!");
  });

  it("escalates rapid consecutive reversals into a spiral automatically", () => {
    let st = createInitialEmotionState(10_000);
    st = reduceEmotionState(st, { type: "reasoning.started" }, "noog", 10_000);
    st = reduceEmotionState(st, { type: "reasoning.delta", delta: "Wait a second, check A. " }, "noog", 10_500);
    expect(st.mood).toBe("double-take");
    st = reduceEmotionState(st, { type: "reasoning.delta", delta: "Hmm, actually no, check B. " }, "noog", 12_500);
    st = reduceEmotionState(st, { type: "reasoning.delta", delta: "Hold on, scratch that, check C. " }, "noog", 14_500);
    expect(st.mood).toBe("spiral");
    expect(st.triggerReason).toBe("reversal-spiral");
  });

  it("escalates long rabbit-hole reasoning with hedging into spiral", () => {
    let st = createInitialEmotionState(1000);
    st = reduceEmotionState(st, { type: "reasoning.started" }, "sunset", 1000);
    st = reduceEmotionState(
      st,
      { type: "reasoning.delta", delta: "Reading through all these abstractions carefully." },
      "sunset",
      5000,
    );
    expect(st.mood).toBe("thinking");

    st = reduceEmotionState(
      st,
      { type: "reasoning.delta", delta: " Maybe this could be handled differently, not sure." },
      "sunset",
      25_000,
    );
    expect(st.mood).toBe("spiral");
    expect(st.triggerReason).toBe("rabbit-hole-duration");
  });

  it("handles tool failures, permission prompts, and triumphant turn completion", () => {
    let st = createInitialEmotionState(1000);
    st = reduceEmotionState(st, { type: "execution.started" }, "chomper", 1000);
    st = reduceEmotionState(st, { type: "tool.called", name: "shell" }, "chomper", 1500);
    expect(st.activeTools).toBe(1);

    st = reduceEmotionState(
      st,
      { type: "tool.failed", message: "exit code 1" },
      "chomper",
      1800,
    );
    expect(st.mood).toBe("frustrated");
    expect(st.activeTools).toBe(0);

    st = reduceEmotionState(st, { type: "permission.asked" }, "chomper", 2000);
    expect(st.mood).toBe("waiting");

    st = reduceEmotionState(st, { type: "permission.replied" }, "chomper", 2200);
    expect(st.mood).toBe("working");

    st = reduceEmotionState(st, { type: "execution.succeeded" }, "chomper", 2600);
    expect(st.mood).toBe("smug-relief");
    expect(st.running).toBe(false);
  });

  it("preserves curated emotional mood across tool calls and turn completion", () => {
    let st = createInitialEmotionState(1000);
    st = reduceEmotionState(st, { type: "execution.started" }, "goldie", 1000);
    st = reduceEmotionState(
      st,
      {
        type: "curator.highlight",
        mood: "hyped",
        snippet: "I'm incredibly excited! Ready to make some bold choices!",
        roast: null,
      },
      "goldie",
      2000,
    );
    expect(st.mood).toBe("hyped");

    // Calling a tool 5s later (even past normal dwell) must NOT clobber the curated hyped face back to "working"!
    st = reduceEmotionState(st, { type: "tool.called", name: "read" }, "goldie", 7000);
    expect(st.mood).toBe("hyped");
    expect(st.activeTools).toBe(1);

    // Completing the turn should also preserve the curated highlight & mood!
    st = reduceEmotionState(st, { type: "execution.succeeded" }, "goldie", 9000);
    expect(st.running).toBe(false);
    expect(st.mood).toBe("hyped");
    expect(st.verbatimQuote).toBe(
      "I'm incredibly excited! Ready to make some bold choices!",
    );
  });
});

describe("character helpers & model detection", () => {
  it("resolves aliases and cycles cleanly through all 7 characters", () => {
    expect(CHARACTERS).toHaveLength(7);
    expect(resolveCharacterQuery("labrador")).toBe("goldie");
    expect(resolveCharacterQuery("graveyard")).toBe("sunset");
    expect(resolveCharacterQuery("pizza")).toBe("gluey");
    expect(resolveCharacterQuery("ram")).toBe("chomper");
    expect(resolveCharacterQuery("beanie")).toBe("noog");
    expect(resolveCharacterQuery("spy")).toBe("incog");
    expect(resolveCharacterQuery("gemini")).toBe("sparky");

    expect(nextCharacterId("chomper", 1)).toBe("goldie");
    expect(nextCharacterId("goldie", -1)).toBe("chomper");
  });

  it("avoids repeating the exact previous curated quip", () => {
    const first = pickCharacterQuip("goldie", "hyped");
    for (let i = 0; i < 10; i++) {
      expect(pickCharacterQuip("goldie", "hyped", first)).not.toBe(first);
    }
  });

  it("identifies Google / Gemini models accurately", () => {
    expect(isGoogleModel("google", "gemini-4-neon")).toBe(true);
    expect(isGoogleModel("openrouter", "google/gemini-3.5-flash-lite")).toBe(true);
    expect(isGoogleModel("anthropic", "claude-opus-5.5")).toBe(false);
  });
});
