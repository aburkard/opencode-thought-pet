import { describe, expect, it } from "vitest";
import { TraceCurator } from "../core/curator.js";
import {
  classifyCatalogModel,
  getRecommendedModelRefs,
  pickFastestVariant,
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
    variants: [{ id: "minimal" }, { id: "low" }, { id: "high" }],
  },
  {
    id: "gemini-flash-lite-latest",
    providerID: "google",
    name: "Gemini Flash-Lite Latest",
    status: "active",
    enabled: true,
    cost: [{ input: 0.3, output: 2.5 }],
    capabilities: { output: ["text"] },
  },
  {
    id: "gemini-3.6-flash",
    providerID: "google",
    name: "Gemini 3.6 Flash",
    status: "active",
    enabled: true,
    cost: [{ input: 0.75, output: 3.75 }],
    capabilities: { output: ["text"] },
    variants: [{ id: "minimal" }, { id: "low" }, { id: "high" }],
  },
  {
    id: "gemini-3.8-flash",
    providerID: "google",
    name: "Gemini 3.8 Flash",
    status: "active",
    enabled: true,
    cost: [{ input: 0.75, output: 3.75 }],
    capabilities: { output: ["text"] },
    variants: [{ id: "low" }, { id: "medium" }, { id: "high" }],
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
    id: "gpt-6-luna-fast",
    providerID: "openai",
    name: "GPT-6 Luna Fast",
    status: "active",
    enabled: true,
    cost: [],
    capabilities: { output: ["text"] },
    variants: [{ id: "none" }, { id: "low" }, { id: "high" }],
  },
  {
    id: "gpt-6-luna",
    providerID: "azure",
    name: "GPT-6 Luna",
    status: "active",
    enabled: true,
    cost: [{ input: 0.1, output: 0.5 }],
    capabilities: { output: ["text"] },
    variants: [{ id: "none" }, { id: "low" }],
  },
  {
    id: "haiku",
    providerID: "claude-agent",
    name: "Haiku 5.5",
    status: "active",
    enabled: true,
    cost: [],
    capabilities: { output: ["text"] },
    variants: [{ id: "low" }, { id: "high" }],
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

describe("curator model catalog ranking & provider grouping", () => {
  it("curates a tight Recommended shortlist and groups remaining models by provider with expensive models flagged last", () => {
    const ranked = rankCuratorModels(SAMPLE_CATALOG);

    // Tightly curated Recommended list: Flash Lite + 3.6 Flash (not duplicate flash-lite-latest or slow 3.8 Flash),
    // Luna Fast, Haiku, Azure Luna, Ollama — and free opencode models stay in OpenCode group when paid fast models exist!
    expect(ranked.recommended.map((m) => m.spec)).toEqual([
      "google/gemini-3.5-flash-lite",
      "google/gemini-3.6-flash",
      "openai/gpt-6-luna-fast",
      "azure/gpt-6-luna",
      "claude-agent/haiku",
      "ollama/qwen3.6:35b-mlx",
    ]);

    // Remaining models are grouped cleanly by provider in priority order.
    expect(ranked.byProvider.map((g) => g.providerID)).toEqual([
      "google",
      "openai",
      "claude-agent",
      "opencode",
    ]);

    // Inside Google group: non-expensive models (flash-lite-latest, slow 3.8 Flash) come BEFORE flagged expensive Neon!
    const googleGroup = ranked.byProvider.find((g) => g.providerID === "google")!;
    expect(googleGroup.models.map((m) => m.id)).toEqual([
      "gemini-flash-lite-latest",
      "gemini-3.8-flash",
      "gemini-4-neon",
    ]);
    expect(googleGroup.models[1]!.description).toContain("Slower (~4–5s");
    expect(googleGroup.models[2]!.tier).toBe("expensive");

    // Flagships land as expensive inside their provider groups.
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

  it("selects the lowest reasoning variant (none > minimal > low) for fast curation", () => {
    expect(
      pickFastestVariant({
        id: "gpt-6-luna-fast",
        providerID: "openai",
        name: "GPT-6 Luna Fast",
        variants: [{ id: "high" }, { id: "none" }, { id: "low" }],
      }),
    ).toBe("none");

    expect(
      pickFastestVariant({
        id: "gemini-3.6-flash",
        providerID: "google",
        name: "Gemini 3.6 Flash",
        variants: [{ id: "minimal" }, { id: "low" }],
      }),
    ).toBe("minimal");

    expect(
      pickFastestVariant({
        id: "gemini-3.8-flash",
        providerID: "google",
        name: "Gemini 3.8 Flash",
        variants: [{ id: "low" }, { id: "high" }],
      }),
    ).toBe("low");
  });

  it("handles non-Google-only and free-only users cleanly via Auto mode and dynamic fallbacks", () => {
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
        variants: [{ id: "low" }, { id: "high" }],
      },
    ];

    const dynamic = getRecommendedModelRefs(anthropicOnly);
    expect(dynamic).toEqual([{ providerID: "claude-agent", id: "haiku", variant: "low" }]);

    const curator = new TraceCurator();
    const autoCandidates = curator.resolveCandidates("", { dynamicFallbacks: dynamic });
    expect(autoCandidates[0]).toEqual({ providerID: "claude-agent", id: "haiku", variant: "low" });

    // Free-only user still gets 1 curated free model in Recommended.
    const freeOnly: CatalogModelLike[] = [
      {
        id: "muse-ember-1.1-free",
        providerID: "opencode",
        name: "Muse Ember 1.1 Free",
        enabled: true,
        cost: [{ input: 0, output: 0 }],
        capabilities: { output: ["text"] },
      },
      {
        id: "flint-v1.1-free",
        providerID: "opencode",
        name: "Flint 1.1 Free",
        enabled: true,
        cost: [{ input: 0, output: 0 }],
        capabilities: { output: ["text"] },
      },
    ];
    expect(rankCuratorModels(freeOnly).recommended).toHaveLength(1);

    // Expensive model is still blocked unless explicitly confirmed (`allowExpensive: true`).
    expect(
      curator.resolveCandidates("claude-agent/opus", { dynamicFallbacks: dynamic })[0],
    ).toEqual({ providerID: "claude-agent", id: "haiku", variant: "low" });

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
