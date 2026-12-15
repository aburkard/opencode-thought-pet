import { describe, expect, it, vi } from "vitest";
import {
  TraceCurator,
  buildCuratorPrompt,
  findLastCompleteSentenceEnd,
  isCheapCuratorModel,
  parseCuratorResponse,
  parseModelRef,
  prepareExcerptWindow,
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
    expect(candidates[0]).toEqual({
      providerID: "google",
      id: "gemini-3.5-flash-lite",
      variant: "minimal",
    });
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
      variant: "minimal",
    });
  });

  it("recovers from OpenCode cold-boot 404 storms without blacklisting all models", async () => {
    const curator = new TraceCurator({
      coldBootRetryDelaysMs: [0, 0],
    });
    const notFoundErr = Object.assign(new Error("Model not found"), {
      _tag: "ModelNotFoundError",
    });

    // Both default candidates fail during cold boot, then retry succeeds once providers finish loading.
    const generateText = vi
      .fn()
      .mockRejectedValueOnce(notFoundErr)
      .mockRejectedValueOnce(notFoundErr)
      .mockResolvedValueOnce({
        text: '{"interesting":true,"mood":"hyped","snippet":"It feels like I\'ve struck gold."}',
      });

    const res = await curator.curate({
      generator: { generateText },
      excerpt: "I'm incredibly excited about this deep dive! It feels like I've struck gold.",
      charId: "goldie",
      mode: "verbatim",
      modelSpec: "google/gemini-3.5-flash-lite",
      isFinal: true,
    });

    expect(res.interesting).toBe(true);
    if (res.interesting) {
      expect(res.snippet).toBe("It feels like I've struck gold.");
    }
    // Primary model must NOT remain blacklisted after cold-boot recovery.
    expect(curator.resolveCandidates("google/gemini-3.5-flash-lite")[0]).toEqual({
      providerID: "google",
      id: "gemini-3.5-flash-lite",
    });
  });

  it("falls through on provider auth/502 errors and preserves long-trace openings", async () => {
    const curator = new TraceCurator({ coldBootRetryDelaysMs: [0] });
    const expiredErr = Object.assign(new Error("This API key has expired (502)"), {
      _tag: "ProviderRequestError",
    });

    const generateText = vi
      .fn()
      .mockRejectedValueOnce(expiredErr)
      .mockResolvedValueOnce({
        text: '{"interesting":true,"mood":"hyped","snippet":"I\'m incredibly excited! It feels like I\'ve struck gold!"}',
      });

    const longTrace =
      "I'm incredibly excited! It feels like I've struck gold! " +
      "Checking details across files. ".repeat(80) +
      "Finished checking.";

    const windowed = prepareExcerptWindow(longTrace);
    expect(windowed).toContain("It feels like I've struck gold!");
    expect(windowed).toContain("Finished checking.");

    const res = await curator.curate({
      generator: { generateText },
      excerpt: longTrace,
      charId: "goldie",
      mode: "verbatim",
      modelSpec: "opencode-go/gpt-6-luna",
      isFinal: true,
    });

    expect(res.interesting).toBe(true);
    expect(generateText).toHaveBeenCalledTimes(2);
    expect(generateText.mock.calls[1]?.[0].model).toEqual({
      providerID: "google",
      id: "gemini-3.5-flash-lite",
      variant: "minimal",
    });
  });

  it("accepts vivid complete sentences up to 285 chars without dropping them", () => {
    const trace =
      "I am thrilled to spot the exact moment the outgoing bundle executed its scope finalizer one last time in the logs as OpenCode successfully swapped it out for our new handoff bundle, confirming the transition sequence is operating precisely as engineered.";
    expect(verifyVerbatimSnippet(trace, trace)).toBe(trace);
  });

  it("adapts cadence and prompt guidance across selective, balanced, and lively frequencies", () => {
    let clock = 5000;
    const curator = new TraceCurator({ now: () => clock });

    // Lively scans shorter streaming chunks (75+ chars) while selective waits for 160+ chars.
    expect(curator.canScan(90, false, "lively")).toBe(true);
    expect(curator.canScan(90, false, "balanced")).toBe(false);
    expect(curator.canScan(90, false, "selective")).toBe(false);
    expect(curator.canScan(180, false, "selective")).toBe(true);

    const livelyPrompt = buildCuratorPrompt({
      excerpt: "Checking the retry handler.",
      charId: "goldie",
      mode: "verbatim",
      frequency: "lively",
    });
    const selectivePrompt = buildCuratorPrompt({
      excerpt: "Checking the retry handler.",
      charId: "goldie",
      mode: "verbatim",
      frequency: "selective",
    });
    expect(livelyPrompt).toContain("LIVELY PLAY-BY-PLAY MODE");
    expect(selectivePrompt).toContain("SELECTIVE MODE");
  });

  it("backs off briefly after a timeout without backing off on external cancel", async () => {
    let clock = 10_000;
    const curator = new TraceCurator({
      timeoutMs: 15,
      timeoutCooldownMs: 12_000,
      now: () => clock,
    });

    const slowGenerator = {
      generateText: vi.fn(
        ({ signal }: { signal?: AbortSignal }) =>
          new Promise<{ text: string }>((_, reject) => {
            signal?.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError")),
            );
          }),
      ),
    };

    const timedOutRes = await curator.curate({
      generator: slowGenerator,
      excerpt: "Whoa, that query plan completely exploded on the join!",
      charId: "goldie",
      mode: "verbatim",
      modelSpec: "azure/gpt-6-luna",
      isFinal: true,
    });
    expect(timedOutRes.interesting).toBe(false);
    expect(curator.canScan(200, true, "lively")).toBe(false);

    clock += 12_000;
    expect(curator.canScan(200, true, "lively")).toBe(true);

    const pending = curator.curate({
      generator: slowGenerator,
      excerpt: "Whoa, that query plan completely exploded on the join!",
      charId: "goldie",
      mode: "verbatim",
      modelSpec: "azure/gpt-6-luna",
      isFinal: true,
    });
    curator.cancel();
    await pending;
    expect(curator.canScan(200, true, "lively")).toBe(true);
  });
});
