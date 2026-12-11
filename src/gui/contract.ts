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
