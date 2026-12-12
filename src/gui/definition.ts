import { Schema } from "effect";
import { Plugin, Store } from "@opencode/plugin/gui";
import {
  BUBBLE_FONTS,
  BUBBLE_MODES,
  DEFAULT_PREFS,
  PET_SIZES,
  TRACE_FREQUENCIES,
} from "../core/types.js";
import petIcon from "./icons/pet.svg?raw";

export const definition = Plugin.define({
  icons: {
    pet: petIcon,
  },
  stores: {
    prefs: Store.global(
      Schema.Struct({
        prefsVersion: Schema.Number,
        enabled: Schema.Boolean,
        character: Schema.String,
        bubbleMode: Schema.Literals([...BUBBLE_MODES]),
        traceFrequency: Schema.optional(Schema.Literals([...TRACE_FREQUENCIES])),
        bubbleFont: Schema.optional(Schema.Literals([...BUBBLE_FONTS])),
        liveAiQuips: Schema.Boolean,
        commentaryModel: Schema.String,
        allowExpensiveCurator: Schema.optional(Schema.Boolean),
        size: Schema.Literals([...PET_SIZES]),
        eyeTracking: Schema.Boolean,
        googleOnly: Schema.Boolean,
        fadeWhenIdle: Schema.Boolean,
        showTitlebarButton: Schema.Boolean,
        floatAboveWindows: Schema.optional(Schema.Boolean),
        posX: Schema.Number,
        posY: Schema.Number,
        floatX: Schema.optional(Schema.Number),
        floatY: Schema.optional(Schema.Number),
      }),
      DEFAULT_PREFS,
    ),
  },
  i18n: {
    en: {
      "plugin.title": "Thought Pet",
      "plugin.description":
        "Satirical Google-lore and custom SVG desktop companion that surfaces the funniest real moments from reasoning-model thinking traces.",
      "group.title": "Thought Pet",
      "command.pet": "Thought Pet: Pick Character or Action…",
      "command.pet.desc":
        "Control Thought Pet (/pet goldie|sparky|incog|sunset|noog|gluey|chomper|<custom>|create|trace|hybrid|roast|quiet|demo|show|hide|settings)",
      "command.create": "Thought Pet: Create Custom Pet…",
      "command.model": "Thought Pet: Choose Curator Model…",
      "command.float": "Thought Pet: Toggle Float Above Windows",
      "command.toggle": "Toggle Thought Pet Visibility",
      "command.cycleChar": "Next Thought Pet Character",
      "command.cycleBubble": "Cycle Thought Pet Speech Mode",
      "command.demo": "Run Thought Pet Demo",
      "command.settings": "Open Thought Pet Settings",
      "picker.title": "Choose a Thought Pet",
      "picker.placeholder":
        "Search characters (Goldie, Sparky, Incog, Sunset, Noog, Gluey, Chomper, custom…)",
      "settings.section.cast": "Cast & Live Mood Audition",
      "settings.section.custom": "Custom Pets",
      "settings.section.speech": "Trace Curation & Speech Bubble",
      "settings.section.behavior": "Display & Behavior",
      "settings.createCustom.title": "Create a custom SVG pet",
      "settings.createCustom.description":
        "Opens a fresh session ready for your description or reference photo (like your dog, logo, or mascot) and hot-loads the finished pet automatically.",
      "settings.openFolder.title": "Open custom pets folder",
      "settings.openFolder.description":
        "Reveal ~/.config/opencode/thought-pet/pets in your file manager to inspect, edit, or share custom pet folders.",
      "settings.enabled.title": "Show floating desktop pet",
      "settings.enabled.description":
        "Floats a draggable companion over OpenCode Desktop that reacts in real time to streaming thinking traces.",
      "settings.floatAboveWindows.title": "Float above other windows",
      "settings.floatAboveWindows.description":
        "Detaches your Thought Pet into an always-on-top transparent overlay visible over every app and workspace, even when OpenCode is in the background.",
      "settings.bubbleMode.title": "Speech bubble mode",
      "settings.bubbleMode.description":
        "Trace Highlights surfaces verbatim snippets picked out of the thinking trace (stays quiet when the trace is boring).",
      "settings.traceFrequency.title": "Trace highlight frequency",
      "settings.traceFrequency.description":
        "Controls how eager the curator is to pop up speech bubbles: Selective (only big moments), Balanced (default), or Lively (show most thoughts).",
      "settings.bubbleFont.title": "Speech bubble font",
      "settings.bubbleFont.description":
        "Choose a playful comic word-balloon font, soft rounded lettering, noir typewriter, retro mono, or OpenCode's default UI font.",
      "settings.liveAiQuips.title": "LLM trace curator",
      "settings.liveAiQuips.description":
        "Streams thinking-trace chunks through a fast cheap model to pick out the actually interesting verbatim snippets (and stay silent on dry file-reading). When off, falls back to local regex triggers.",
      "settings.commentaryModel.title": "Curator model",
      "settings.commentaryModel.description":
        "Pick from your configured OpenCode models. Fast, cheap models are listed first under Recommended to avoid accidental high spend.",
      "settings.size.title": "Pet size",
      "settings.size.description": "Controls the rendered size of the floating character.",
      "settings.eyeTracking.title": "Cursor eye tracking",
      "settings.eyeTracking.description":
        "Eyes subtly track your mouse pointer while idle, thinking, or investigating.",
      "settings.googleOnly.title": "Only show on Google / Gemini sessions",
      "settings.googleOnly.description":
        "Automatically hides the floating pet when a session is running a non-Google model.",
      "settings.fadeWhenIdle.title": "Softly dim when idle",
      "settings.fadeWhenIdle.description":
        "Reduces pet opacity slightly during quiet idle stretches so it stays out of your way until thinking begins.",
      "settings.titlebar.title": "Titlebar quick-switcher pill",
      "settings.titlebar.description":
        "Shows a compact pill in the titlebar / sidebar footer to pick characters or toggle visibility.",
      "settings.position.title": "Reset floating position",
      "settings.position.description":
        "Returns the pet to the bottom-right corner if you dragged it somewhere awkward.",
      "settings.demo.title": "Preview live demo",
      "settings.demo.description":
        "Streams a simulated thinking-trace sequence through the floating pet.",
    },
  },
});
