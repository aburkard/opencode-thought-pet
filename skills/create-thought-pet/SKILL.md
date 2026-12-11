---
name: create-thought-pet
description: Design and build a custom animated SVG pet for the OpenCode Thought Pet plugin (including from user photos, drawings, or reference images) and install it live into ~/.config/opencode/thought-pet/pets/.
---

# Create a Custom Thought Pet

Design a charming, expressive, multi-mood SVG desktop companion for the **OpenCode Thought Pet** plugin and save it directly into the live-watched custom pets folder so it appears in OpenCode Desktop immediately.

## Step 1: Gather the concept (and any reference image)

- If the user attached a photo or image (e.g., their dog, cat, mascot, logo, or sketch), study it closely and capture the unmistakable details: silhouette, coat/color markings, ear shape, accessories (bandana, glasses, hat, collar), and personality.
- If the user hasn't described what they want yet, ask briefly what character they have in mind — and remind them they can drag in a photo or paste an image right into chat.
- Keep the brief concise (1–2 quick questions max if anything important is missing, like name or vibe).

> Model note: If you are running on a fast lightweight model and want top-tier illustrated SVG art, mention briefly that Claude Opus 5.5 or Fable 5.2 shine at detailed SVGs, or proceed directly with the current model if the user prefers.

## Step 2: Folder & file format

Save the pet inside:

```text
~/.config/opencode/thought-pet/pets/<slug>/
```

(If `XDG_CONFIG_HOME` is set, use `$XDG_CONFIG_HOME/opencode/thought-pet/pets/<slug>/`.)

`<slug>` must be lowercase letters, numbers, and hyphens only (e.g., `biscuit`, `office-goblin`, `clippy-98`).

### `pet.json`

```json
{
  "name": "BISCUIT",
  "shortName": "Biscuit",
  "tag": "Good Boy",
  "tagline": "Chaotic golden doodle in a red bandana",
  "description": "Based on Biscuit's photo — floppy cream ears, red bandana, maximum enthusiasm.",
  "accentColor": "#f97316",
  "persona": "You are Biscuit, a chaotic, treat-motivated golden doodle watching the coding session.",
  "pokeLines": [
    "Woof! Careful with the bandana!",
    "Boop accepted. Treats owed: 3."
  ],
  "quips": {
    "hyped": ["BEST DAY EVER!!"],
    "spiral": ["OH NO WHERE DID THE TENNIS BALL GO?!"],
    "eureka": ["FOUND IT!! GOOD BOY MOMENT!!"]
  }
}
```

Only `name` is required; any missing quip or mood falls back gracefully to smart defaults.

### Mood SVG files

Required:
- `idle.svg`

Recommended full emotional set (Thought Pet falls back to `idle.svg` for any mood file you omit, while still applying that mood's bounce/jitter/tilt animations):
- `hyped.svg` — thrilled, starry-eyed, beaming excitement
- `eureka.svg` — lightbulb breakthrough / delighted discovery
- `double-take.svg` — startled pivot, raised eyebrow/ear, bold `!`
- `spiral.svg` — overwhelmed panic, dizzy spiral eyes, sweat drop, scribble cloud
- `detective.svg` — suspicious squint, magnifying glass / sleuthing
- `frustrated.svg` — furrowed brow, gritted teeth, anger vein / steam
- `smug-relief.svg` — cool sunglasses or proud relaxed smirk
- `waiting.svg` — eager expectant look asking for user input
- `thinking.svg` — curious head-tilt / focused gaze
- `working.svg` — busy tinkering / coding glasses / active motion

For fast iteration, you can draft `idle.svg` first (or a core 6 moods: `idle`, `hyped`, `eureka`, `double-take`, `spiral`, `smug-relief`), preview with the user, and expand to all 11 once they love the character design.

## Step 3: SVG craft & animation standards

Make every SVG look genuinely hand-illustrated, charismatic, and crisp at **both 88px floating-pet size and 150px showcase size**:

- **Canvas**: `viewBox="0 0 140 140"`, omit fixed pixel `width`/`height` attributes (so it scales smoothly). Keep artwork cleanly inside `x: 10..130, y: 10..124` with a subtle ground shadow ellipse around `cy="128"`.
- **Contrast on dark AND light themes**: Use rich cel-shaded `<linearGradient>` / `<radialGradient>` fills, soft specular highlights, and crisp dark ink outlines (`#0d1017`, `stroke-width="2.2"` to `2.8"`, `stroke-linecap="round"`, `stroke-linejoin="round"`). Avoid thin hairline strokes that vanish at 88px.
- **Self-contained & safe**: No `<script>`, no `<foreignObject>`, no inline `on*` handlers, no external `http://`/`https://` URLs. (The plugin sanitizes SVGs and automatically namespaces all gradient/clip `id`s per instance.)
- **Wrap main animated body in `<g class="tp-body">...</g>`** (keep the ground shadow outside `.tp-body` so the shadow stays grounded while the character hops!).
- **Automatic live cursor eye-tracking**: On gaze moods (`idle`, `thinking`, `working`, `detective`, `double-take`, `waiting`), give each movable pupil circle `class="tp-pupil" data-cx="<baseX>" data-cy="<baseY>"` (or wrap a multi-part iris in `<g class="tp-pupil-group" data-cx="<cx>" data-cy="<cy>">`).
- **Built-in CSS animation classes you can attach directly to SVG elements**:
  - `.tp-wag` / `.tp-wag-fast` (tail wag)
  - `.tp-ear-perk` (lively ear twitch)
  - `.tp-spark` (twinkling stars/sparkles)
  - `.tp-heart-float` (floating hearts/sparkles)
  - `.tp-sweat` (falling sweat drop)
  - `.tp-spiral-pupil` (spinning dizzy spiral eyes)
  - `.tp-twitch` (manic pupil twitch)
  - `.tp-flash` (radiant flash ring)
  - `.tp-aura` (soft glow pulse)
  - `.tp-ghost-float` (floating companion prop)
  - `.tp-drip` (oozing drop)

## Step 4: Visually inspect before finishing

1. Write a tiny temporary `preview.html` inside `~/.config/opencode/thought-pet/pets/<slug>/preview.html` rendering all created SVGs side by side on **both dark (`#14161e`) and light (`#eef0f4`)** backgrounds at both `88px` and `140px`.
2. Open `preview.html` in the browser and inspect screenshots to catch clipped edges, overlapping props, low-contrast features, or muddy silhouettes — fix anything rough before declaring done!
3. Delete `preview.html` (or leave it only if the user asks) once verified.
4. Tell the user their pet is **already live** in Thought Pet — they can switch to it immediately with `/pet <slug>`, right-clicking the pet, or opening **Settings → Thought Pet**. Ask if they want any tweaks to the look, colors, or extra moods!
