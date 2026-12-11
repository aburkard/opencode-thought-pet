import { describe, expect, it } from "vitest";
import { TraceCurator } from "../core/curator.js";
import {
  classifyCatalogModel,
  getRecommendedModelRefs,
  rankCuratorModels,
  type CatalogModelLike,
} from "../core/models.js";

const SAMPLE_CATALOG: readonly CatalogModelLike[] = [
  {
    id: "gemini-4-neon",
    providerID: "google",
    name: "Gemini 4 Neon",
    status: "active",
    enabled: true,
    cost: [{ input: 3, output: 15 }],
    capabilities: { output: ["text"] },
  },
  {
    id: "gemini-3.5-flash-lite",
    providerID: "google",
    name: "Gemini 3.5 Flash Lite",
    status: "active",
    enabled: true,
    cost: [{ input: 0.3, output: 2.5 }],
    capabilities: { output: ["text"] },
  },
  {
    id: "gemini-3.8-flash",
    providerID: "google",
    name: "Gemini 3.8 Flash",
    status: "active",
    enabled: true,
    cost: [{ input: 0.75, output: 3.75 }],
    capabilities: { output: ["text"] },
  },
  {
    id: "gpt-6.3-astra",
    providerID: "openai",
    name: "GPT-6.3 Astra",
    status: "active",
    enabled: true,
    cost: [],
    capabilities: { output: ["text"] },
  },
  {
    id: "gpt-6-luna",
    providerID: "azure",
    name: "GPT-6 Luna",
    status: "active",
    enabled: true,
    cost: [{ input: 0.1, output: 0.5 }],
    capabilities: { output: ["text"] },
  },
  {
    id: "haiku",
    providerID: "claude-agent",
    name: "Haiku 5.5",
    status: "active",
    enabled: true,
    cost: [],
    capabilities: { output: ["text"] },
  },
  {
    id: "opus",
    providerID: "claude-agent",
    name: "Opus 5.5",
    status: "active",
    enabled: true,
    cost: [],
    capabilities: { output: ["text"] },
  },
  {
    id: "muse-ember-1.1-free",
    providerID: "opencode",
    name: "Muse Ember 1.1 Free",
    status: "active",
    enabled: true,
    cost: [{ input: 0, output: 0 }],
    capabilities: { output: ["text"] },
  },
  {
    id: "qwen3.6:35b-mlx",
    providerID: "ollama",
    name: "qwen3.6:35b-mlx",
    status: "active",
    enabled: true,
    cost: [],
    capabilities: { output: ["text"] },
  },
  {
    id: "gemini-2.5-flash-lite",
    providerID: "google",
    name: "Gemini 2.5 Flash Lite",
    status: "active",
    enabled: true,
    cost: [{ input: 0.1, output: 0.4 }],
    capabilities: { output: ["text"] },
  },
  {
    id: "disabled-model",
    providerID: "google",
    name: "Disabled",
    status: "active",
    enabled: false,
    cost: [{ input: 0, output: 0 }],
    capabilities: { output: ["text"] },
  },
];

describe("curator model catalog ranking", () => {
  it("groups fast cheap models under Recommended, flags expensive models, and drops deprecated/disabled entries", () => {
    const ranked = rankCuratorModels(SAMPLE_CATALOG);

    // Recommended has Flash Lite, Luna, Haiku, Ollama, Free — sorted best-first!
    expect(ranked.recommended.map((m) => m.spec)).toEqual([
      "google/gemini-3.5-flash-lite",
      "azure/gpt-6-luna",
      "claude-agent/haiku",
      "ollama/qwen3.6:35b-mlx",
      "opencode/muse-ember-1.1-free",
    ]);

    // Slow gemini-3.8-flash is NOT in Recommended (kept in Other).
    expect(ranked.other.map((m) => m.spec)).toContain("google/gemini-3.8-flash");

    // Flagships (including subscription-backed Astra & Opus with empty cost arrays) land in Expensive!
    expect(ranked.expensive.map((m) => m.spec)).toEqual(
      expect.arrayContaining([
        "google/gemini-4-neon",
        "openai/gpt-6.3-astra",
        "claude-agent/opus",
      ]),
    );

    // Deprecated 2.5-flash-lite and disabled models are omitted completely.
    expect(ranked.all.some((m) => m.id === "gemini-2.5-flash-lite")).toBe(false);
    expect(ranked.all.some((m) => m.id === "disabled-model")).toBe(false);
  });

  it("handles non-Google-only users via Auto mode and dynamic fallbacks", () => {
    const anthropicOnly: CatalogModelLike[] = [
      {
        id: "opus",
        providerID: "claude-agent",
        name: "Opus 5.5",
        enabled: true,
        capabilities: { output: ["text"] },
      },
      {
        id: "haiku",
        providerID: "claude-agent",
        name: "Haiku 5.5",
        enabled: true,
        capabilities: { output: ["text"] },
      },
    ];

    const dynamic = getRecommendedModelRefs(anthropicOnly);
    expect(dynamic).toEqual([{ providerID: "claude-agent", id: "haiku" }]);

    const curator = new TraceCurator();
    const autoCandidates = curator.resolveCandidates("", { dynamicFallbacks: dynamic });
    expect(autoCandidates[0]).toEqual({ providerID: "claude-agent", id: "haiku" });

    // Expensive model is still blocked unless explicitly confirmed (`allowExpensive: true`).
    expect(
      curator.resolveCandidates("claude-agent/opus", { dynamicFallbacks: dynamic })[0],
    ).toEqual({ providerID: "claude-agent", id: "haiku" });

    expect(
      curator.resolveCandidates("claude-agent/opus", {
        dynamicFallbacks: dynamic,
        allowExpensive: true,
      })[0],
    ).toEqual({ providerID: "claude-agent", id: "opus" });
  });

  it("excludes non-text models cleanly", () => {
    expect(
      classifyCatalogModel({
        id: "imagen-4",
        providerID: "google",
        name: "Imagen 4",
        enabled: true,
        capabilities: { output: ["image"] },
      }),
    ).toBeNull();
  });
});
