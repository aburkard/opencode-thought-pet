import { describe, expect, it } from "vitest";
import {
  buildCustomCharacterDefinition,
  isCustomCharacterId,
  isValidPetSlug,
  parseCustomSlug,
  parsePetManifest,
  sanitizeCustomSvg,
  toCustomCharacterId,
} from "../core/custom-pets.js";
import { getCharacter, nextCharacterId, resolveCharacterQuery } from "../core/characters.js";

describe("custom pet slugs & manifests", () => {
  it("validates safe folder slugs and blocks path traversal", () => {
    expect(isValidPetSlug("biscuit")).toBe(true);
    expect(isValidPetSlug("clippy-98")).toBe(true);
    expect(isValidPetSlug("../etc")).toBe(false);
    expect(isValidPetSlug("a/b")).toBe(false);
    expect(isValidPetSlug("UpperCase")).toBe(false);
    expect(isValidPetSlug("-leading-dash")).toBe(false);

    expect(toCustomCharacterId("biscuit")).toBe("custom:biscuit");
    expect(isCustomCharacterId("custom:biscuit")).toBe(true);
    expect(isCustomCharacterId("custom:../bad")).toBe(false);
    expect(parseCustomSlug("custom:biscuit")).toBe("biscuit");
    expect(parseCustomSlug("goldie")).toBeNull();
  });

  it("parses valid pet.json manifests, applies defaults, and requires idle.svg", () => {
    const validSvg = `<svg viewBox="0 0 140 140"><circle cx="70" cy="70" r="30"/></svg>`;
    expect(parsePetManifest("biscuit", null, {})).toBeNull();

    const minimal = parsePetManifest("my-dog", null, { idle: validSvg }, 123);
    expect(minimal?.name).toBe("My Dog");
    expect(minimal?.id).toBe("custom:my-dog");
    expect(minimal?.accentColor).toBe("#f97316");

    const full = parsePetManifest(
      "biscuit",
      JSON.stringify({
        name: "BISCUIT",
        shortName: "Biscuit",
        tag: "Good Boy",
        accentColor: "#22c55e",
        pokeLines: ["Woof!"],
        quips: { hyped: ["TREATS!!"] },
      }),
      { idle: validSvg, hyped: validSvg },
      456,
    );
    expect(full?.name).toBe("BISCUIT");
    expect(full?.accentColor).toBe("#22c55e");

    const def = buildCustomCharacterDefinition(full!);
    expect(def.isCustom).toBe(true);
    expect(def.quips.hyped).toEqual(["TREATS!!"]);
    expect(def.quips.spiral.length).toBeGreaterThan(0);

    expect(getCharacter("custom:biscuit", [def]).name).toBe("BISCUIT");
    expect(resolveCharacterQuery("biscuit", [def])).toBe("custom:biscuit");
    expect(nextCharacterId("chomper", 1, [def])).toBe("custom:biscuit");
    expect(nextCharacterId("custom:biscuit", 1, [def])).toBe("goldie");
  });
});

describe("custom SVG sanitizer", () => {
  it("strips scripts, foreignObject, event handlers, and remote URLs while preserving local gradients and eye tracking", () => {
    const hostile = `
      <?xml version="1.0"?>
      <svg width="500" height="500" viewBox="0 0 140 140" onload="alert(1)">
        <defs>
          <linearGradient id="fur"><stop offset="0%" stop-color="#fbbf24"/></linearGradient>
        </defs>
        <script>alert("xss")</script>
        <foreignObject width="100" height="100"><div>bad</div></foreignObject>
        <a href="javascript:alert(1)"><circle cx="70" cy="70" r="40" fill="url(#fur)" onclick="evil()"/></a>
        <image href="https://evil.example/tracker.png" width="10" height="10"/>
        <circle class="tp-pupil" data-cx="60" data-cy="65" cx="60" cy="65" r="4" fill="#000"/>
      </svg>
    `;

    const clean = sanitizeCustomSvg(hostile, "u1", { mood: "hyped", poked: false });
    expect(clean).not.toBeNull();
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("foreignObject");
    expect(clean).not.toContain("onload");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("javascript:");
    expect(clean).not.toContain("https://evil.example");
    // Gradient ID is namespaced and its url(#...) reference updated identically.
    expect(clean).toContain('id="tpc-u1-fur"');
    expect(clean).toContain('fill="url(#tpc-u1-fur)"');
    // Eye-tracking hook preserved & content wrapped in .tp-body for CSS animations!
    expect(clean).toContain('class="tp-pupil"');
    expect(clean).toContain('<g class="tp-body">');
    expect(clean).toContain('data-mood="hyped"');
  });

  it("keeps an explicit .tp-body wrapper intact without double-wrapping", () => {
    const svg = `<svg viewBox="0 0 140 140"><ellipse cx="70" cy="128" rx="30" ry="5"/><g class="tp-body"><circle cx="70" cy="70" r="30"/></g></svg>`;
    const clean = sanitizeCustomSvg(svg, "u2", { mood: "idle" });
    expect(clean?.match(/tp-body/g)?.length).toBe(1);
  });
});
