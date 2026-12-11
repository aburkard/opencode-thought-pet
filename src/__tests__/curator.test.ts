import { describe, expect, it, vi } from "vitest";
import {
  TraceCurator,
  buildCuratorPrompt,
  findLastCompleteSentenceEnd,
  isCheapCuratorModel,
  parseCuratorResponse,
  parseModelRef,
  verifyVerbatimSnippet,
} from "../core/curator.js";

describe("curator parsing, sentence boundaries & verbatim verification", () => {
  it("enforces the cheap-model guardrail and rejects flagship / reasoning models", () => {
    expect(isCheapCuratorModel({ providerID: "google", id: "gemini-3.5-flash-lite" })).toBe(true);
    expect(isCheapCuratorModel({ providerID: "google", id: "gemini-flash-lite-latest" })).toBe(true);
    expect(isCheapCuratorModel({ providerID: "google", id: "gemini-3.6-flash" })).toBe(true);
    expect(isCheapCuratorModel({ providerID: "anthropic", id: "claude-haiku-5.5" })).toBe(true);
    expect(isCheapCuratorModel({ providerID: "openai", id: "gpt-5-mini" })).toBe(true);

    expect(isCheapCuratorModel({ providerID: "google", id: "gemini-4-neon" })).toBe(false);
    expect(isCheapCuratorModel({ providerID: "google", id: "gemini-3.1-pro-preview" })).toBe(false);
    expect(isCheapCuratorModel({ providerID: "anthropic", id: "claude-opus-5.5" })).toBe(false);
    expect(isCheapCuratorModel({ providerID: "anthropic", id: "claude-fable-5-2" })).toBe(false);
    expect(isCheapCuratorModel({ providerID: "openai", id: "gpt-6.2-astra" })).toBe(false);

    const curator = new TraceCurator();
    const candidates = curator.resolveCandidates("google/gemini-4-neon");
    expect(candidates.every((c) => isCheapCuratorModel(c))).toBe(true);
    expect(candidates[0]).toEqual({ providerID: "google", id: "gemini-3.5-flash-lite" });
  });

  it("parses provider/model refs cleanly", () => {
    expect(parseModelRef("google/gemini-3.5-flash-lite")).toEqual({
      providerID: "google",
      id: "gemini-3.5-flash-lite",
    });
    expect(parseModelRef("")).toBeNull();
    expect(parseModelRef("no-slash")).toBeNull();
  });

  it("finds complete sentence boundaries while skipping decimals and unfinished streaming tails", () => {
    const partial =
      "I'm incredibly excited! Shrinking our image from 2.55 GB down to a remarkably lean";
    const cut = findLastCompleteSentenceEnd(partial);
    expect(partial.slice(0, cut)).toBe("I'm incredibly excited!");

    const complete =
      "I am absolutely astounded by this latest breakthrough on the build cache, shrinking our Docker image from 2.55 GB down to a remarkably lean 410 MB. Next step";
    const cut2 = findLastCompleteSentenceEnd(complete);
    expect(complete.slice(0, cut2)).toBe(
      "I am absolutely astounded by this latest breakthrough on the build cache, shrinking our Docker image from 2.55 GB down to a remarkably lean 410 MB.",
    );
  });

  it("snaps truncated mid-sentence LLM quotes forward to the actual sentence ending so punchlines never end in ...", () => {
    const trace =
      "I am absolutely astounded by this latest breakthrough on the build cache, successfully shrinking our container image from 2.55 GB down to a remarkably lean 380 MB. Next I will check the logs.";
    const snapped = verifyVerbatimSnippet(
      "I am absolutely astounded by this latest breakthrough on the build cache, successfully shrinking our container image from 2.55 GB down to a remarkably lean...",
      trace,
    );
    expect(snapped).toBe(
      "I am absolutely astounded by this latest breakthrough on the build cache, successfully shrinking our container image from 2.55 GB down to a remarkably lean 380 MB.",
    );
  });

  it("rejects awkward lowercase participial fragments and fabricated paraphrases", () => {
    const trace =
      "After inspecting the worker loop and realizing that matching cache_key against active_entry already prevents re-attempting failed jobs, I will leave it unchanged.";
    expect(
      verifyVerbatimSnippet(
        "realizing that matching cache_key against active_entry already prevents re-attempting failed jobs",
        trace,
      ),
    ).toBeNull();

    expect(
      verifyVerbatimSnippet(
        "Whoa, this codebase is totally wild and broken!",
        "Let me check package.json and verify dependencies.",
      ),
    ).toBeNull();
  });

  it("parses valid interesting JSON responses (including hyped mood and fenced JSON)", () => {
    const trace =
      "Wow, that note is incredibly liberating. That trust in my creative judgment is incredibly motivating, and I'm ready to make some bold choices!";
    expect(parseCuratorResponse('{"interesting":false}', trace)).toEqual({
      interesting: false,
    });

    const parsed = parseCuratorResponse(
      '```json\n{"interesting":true,"mood":"hyped","snippet":"That trust in my creative judgment is incredibly motivating, and I\'m ready to make some bold choices!"}\n```',
      trace,
    );
    expect(parsed).toEqual({
      interesting: true,
      mood: "hyped",
      snippet:
        "That trust in my creative judgment is incredibly motivating, and I'm ready to make some bold choices!",
      roast: null,
    });
  });

  it("builds prompts that include previously shown quotes and only request roasts in hybrid/roast modes", () => {
    const verbatimPrompt = buildCuratorPrompt({
      excerpt: "I'm incredibly excited!",
      charId: "goldie",
      mode: "verbatim",
      alreadyShown: ["Wait a second!"],
    });
    expect(verbatimPrompt).toContain("Already shown earlier");
    expect(verbatimPrompt).not.toContain('"roast"');

    const hybridPrompt = buildCuratorPrompt({
      excerpt: "I'm incredibly excited!",
      charId: "goldie",
      mode: "hybrid",
    });
    expect(hybridPrompt).toContain('"roast"');
    expect(hybridPrompt).toContain("GOLDIE");
  });
});

describe("TraceCurator", () => {
  it("throttles streaming scans, always allows final reasoning.ended scans, and falls back to safe fast models on 404", async () => {
    let clock = 10_000;
    const curator = new TraceCurator({
      minIntervalMs: 3000,
      minStreamChars: 100,
      minEndChars: 30,
      now: () => clock,
    });

    const generateText = vi.fn().mockResolvedValue({
      text: '{"interesting":true,"mood":"spiral","snippet":"Oh no, I completely broke the subscriber lifecycle on hot reload!"}',
    });

    const shortStream = await curator.curate({
      generator: { generateText },
      excerpt: "Short thought chunk here.",
      charId: "goldie",
      mode: "verbatim",
      modelSpec: "google/gemini-3.5-flash-lite",
      isFinal: false,
    });
    expect(shortStream.interesting).toBe(false);
    expect(generateText).not.toHaveBeenCalled();

    const longTrace =
      "Let me trace the plugin reload path carefully. Oh no, I completely broke the subscriber lifecycle on hot reload! Let me verify how cleanup fires.";
    const streamRes = await curator.curate({
      generator: { generateText },
      excerpt: longTrace,
      charId: "goldie",
      mode: "verbatim",
      modelSpec: "google/gemini-3.5-flash-lite",
      isFinal: false,
    });
    expect(streamRes.interesting).toBe(true);
    if (streamRes.interesting) {
      expect(streamRes.mood).toBe("spiral");
      expect(streamRes.snippet).toBe(
        "Oh no, I completely broke the subscriber lifecycle on hot reload!",
      );
    }
    expect(generateText).toHaveBeenCalledTimes(1);

    clock += 1000;
    const skippedStream = await curator.curate({
      generator: { generateText },
      excerpt: longTrace,
      charId: "goldie",
      mode: "verbatim",
      modelSpec: "google/gemini-3.5-flash-lite",
      isFinal: false,
    });
    expect(skippedStream.interesting).toBe(false);
    expect(generateText).toHaveBeenCalledTimes(1);

    const shortFinal = await curator.curate({
      generator: {
        generateText: vi.fn().mockResolvedValue({
          text: '{"interesting":true,"mood":"double-take","snippet":"Whoa, did they really just say that?!"}',
        }),
      },
      excerpt: "Whoa, did they really just say that?! Let me play along.",
      charId: "goldie",
      mode: "verbatim",
      modelSpec: "google/gemini-3.5-flash-lite",
      isFinal: true,
    });
    expect(shortFinal.interesting).toBe(true);

    clock += 5000;
    const fallbackGen = vi
      .fn()
      .mockRejectedValueOnce(new Error("Model not found: google/gemini-3.8-flash"))
      .mockResolvedValueOnce({
        text: '{"interesting":true,"mood":"eureka","snippet":"AHA!! That single line fixed everything!"}',
      });

    const recovered = await curator.curate({
      generator: { generateText: fallbackGen },
      excerpt: "AHA!! That single line fixed everything! Let's ship it.",
      charId: "sunset",
      mode: "verbatim",
      modelSpec: "google/gemini-3.8-flash",
      isFinal: true,
    });
    expect(recovered.interesting).toBe(true);
    expect(fallbackGen).toHaveBeenCalledTimes(2);
    expect(fallbackGen.mock.calls[1]?.[0].model).toEqual({
      providerID: "google",
      id: "gemini-3.5-flash-lite",
    });
  });
});
