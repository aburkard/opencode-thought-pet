# opencode-thought-pet

A desktop pet for [OpenCode](https://opencode.ai/) that watches your model's thinking traces in real time and pops up the funniest, most human moments as they happen.

Reasoning models like Gemini 4 Neon have hilarious inner monologues — gushing like an over-caffeinated golden retriever one second, spiraling into dramatic self-doubt the next. Thought Pet scans the live stream with a cheap fast model, stays quiet during routine file-reading, and surfaces the best lines in a comic word balloon with matching animated expressions.

![Thought Pet floating inside OpenCode Desktop](https://raw.githubusercontent.com/aburkard/opencode-thought-pet/main/assets/hero.png)

## Why it's fun

- **Real thinking-trace highlights, not canned spam:** A cheap background model scans completed thinking sentences and only speaks up when something is genuinely funny, thrilled, surprised, or dramatic — otherwise the pet stays quiet.
- **Won't burn through your credits:** Automatically picks from the fastest, cheapest models you already have configured in OpenCode (Flash Lite, Luna, Haiku, free models, or local Ollama) and warns before letting you select an expensive flagship model.
- **Make your own pet from a photo:** Run `/pet create` (or click **+ Create Custom Pet** in Settings) to open a fresh OpenCode session where you can drop in a picture of your dog, cat, or mascot. Save it and it appears live right away.
- **Stays out of your way (or floats over everything):** Drag it anywhere, click to poke, click any bubble to dismiss, right-click for compact flyout menus, or toggle **Float Above All Windows** (`/pet float`) to keep your pet floating transparently over every app on your screen while OpenCode works in the background.

## Meet the cast

![All 7 built-in Thought Pets plus custom pet creator](https://raw.githubusercontent.com/aburkard/opencode-thought-pet/main/assets/cast.png)

- **Goldie** — The viral "golden retriever of models" wearing a glowing Gemini collar tag.
- **Sparky** — Faceted Gemini Neon crystal sparkle with Clippy eyebrows.
- **Incog** — Chrome Incognito spy whose shades drop whenever the model panics, exposing a giant bloodshot Google surveillance eye.
- **Sunset** — Haunted Google Graveyard headstone slapped with a peeling `SUNSET Q3` sticker and a tiny Google Reader ghost.
- **Noog** — Burnt-out engineer in a cheerful 4-color propeller beanie wearing a crossed-out `DON'T BE EVIL` lanyard.
- **Gluey** — "Non-Toxic AI Glue" squeeze bottle with an `AI ✨` pin, a horrified glue-covered pizza slice, and a recommended daily rock.
- **Chomper** — Feral, fanged Chrome wheel devouring a 64GB RAM stick with a `99+` tab counter that hits `OOM` during spirals.

![Live mood expressions for Goldie and Incog](https://raw.githubusercontent.com/aburkard/opencode-thought-pet/main/assets/moods.png)

## Install

Add `opencode-thought-pet` to `plugins` in your `~/.config/opencode/opencode.jsonc`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["opencode-thought-pet"]
}
```

OpenCode picks it up automatically on save — no restart needed.

Or clone it directly into your local plugins folder (the built bundle is checked in, so no Node or build step is needed):

```bash
git clone https://github.com/aburkard/opencode-thought-pet ~/.config/opencode/plugins/opencode-thought-pet
```

## Using it

- **Right-click the pet** for quick flyout menus (Character, Speech mode, Bubble font, Size, Live Demo, Settings, Hide).
- **Slash commands:** `/pet` opens the picker, or jump straight to `/pet create`, `/pet model`, `/pet float`, `/pet lively`, `/pet demo`, `/pet <character>`, or `/pet hide`.
- **Settings → Thought Pet:** Preview every character across moods, pick a bubble font, choose your curator model from a searchable list with fast/cheap picks at the top, or open your custom pets folder (`~/.config/opencode/thought-pet/pets/`).

## Developing

```bash
npm install
npm run check
```
