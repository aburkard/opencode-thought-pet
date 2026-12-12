import { Schema } from "effect";
import { Ipc } from "@opencode/plugin/gui";

const MoodSvgRecordSchema = Schema.Record(Schema.String, Schema.String);
const MoodQuipsRecordSchema = Schema.Record(
  Schema.String,
  Schema.Array(Schema.String),
);

export const CustomPetWireSchema = Schema.Struct({
  slug: Schema.String,
  id: Schema.String,
  name: Schema.String,
  shortName: Schema.String,
  tag: Schema.String,
  tagline: Schema.String,
  description: Schema.String,
  accentColor: Schema.String,
  persona: Schema.String,
  pokeLines: Schema.Array(Schema.String),
  quips: MoodQuipsRecordSchema,
  svgs: MoodSvgRecordSchema,
  updatedAt: Schema.Number,
});

export const CustomPetsStateSchema = Schema.Struct({
  petsDir: Schema.String,
  pets: Schema.Array(CustomPetWireSchema),
});

export type CustomPetsState = typeof CustomPetsStateSchema.Type;

export const CustomPetsIpc = Ipc.define({
  id: "thought-pet.custom-pets",
  state: CustomPetsStateSchema,
  methods: {
    ensureDir: {
      output: Schema.String,
    },
    refresh: {
      output: CustomPetsStateSchema,
    },
    deletePet: {
      input: Schema.String,
      output: Schema.Boolean,
    },
  },
});

export const FloatingBubbleWireSchema = Schema.Struct({
  kind: Schema.String,
  quote: Schema.NullOr(Schema.String),
  roast: Schema.NullOr(Schema.String),
  status: Schema.NullOr(Schema.String),
});

export const FloatingMenuCharSchema = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  tag: Schema.String,
});

export const FloatingMenuStateSchema = Schema.Struct({
  character: Schema.String,
  bubbleMode: Schema.String,
  traceFrequency: Schema.String,
  bubbleFont: Schema.String,
  size: Schema.String,
  liveAiQuips: Schema.Boolean,
  demoRunning: Schema.Boolean,
  characters: Schema.Array(FloatingMenuCharSchema),
});

export const FloatingPetSyncSchema = Schema.Struct({
  enabled: Schema.Boolean,
  svgHtml: Schema.String,
  accentColor: Schema.String,
  petPx: Schema.Number,
  name: Schema.String,
  mood: Schema.String,
  dim: Schema.Boolean,
  poked: Schema.Boolean,
  demoRunning: Schema.Boolean,
  eyeTracking: Schema.Boolean,
  bubbleFont: Schema.String,
  bubble: Schema.NullOr(FloatingBubbleWireSchema),
  posX: Schema.Number,
  posY: Schema.Number,
  menu: FloatingMenuStateSchema,
});

export type FloatingPetSync = typeof FloatingPetSyncSchema.Type;

export const FloatingPetActionSchema = Schema.Struct({
  type: Schema.String,
  value: Schema.optional(Schema.String),
  x: Schema.optional(Schema.Number),
  y: Schema.optional(Schema.Number),
});

export type FloatingPetAction = typeof FloatingPetActionSchema.Type;

export const FloatingPetIpc = Ipc.define({
  id: "thought-pet.floating-pet",
  methods: {
    sync: {
      input: FloatingPetSyncSchema,
      output: Schema.Boolean,
    },
    resetPosition: {
      output: Schema.Boolean,
    },
    hide: {
      output: Schema.Boolean,
    },
  },
  events: {
    action: FloatingPetActionSchema,
  },
});
