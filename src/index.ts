import { Plugin, type Skill } from "@opencode/plugin";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL_ID = "create-thought-pet";

function loadBundledSkill(): { readonly path: string; readonly content: string } | null {
  try {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const skillPath = path.resolve(here, "..", "skills", SKILL_ID, "SKILL.md");
    const content = fs.readFileSync(skillPath, "utf8");
    return { path: skillPath, content };
  } catch {
    return null;
  }
}

export default Plugin.define({
  id: "thought-pet",
  async setup(ctx) {
    const bundled = loadBundledSkill();
    if (!bundled) return;

    const reg = await ctx.skill.transform((editor) => {
      if (editor.get(SKILL_ID)) return;
      editor.add({
        id: SKILL_ID as Skill.ID,
        name: SKILL_ID as Skill.Name,
        description:
          "Design and create a custom animated SVG pet for the OpenCode Thought Pet plugin (including from user photos or reference images) and install it live.",
        autoinvoke: true,
        path: bundled.path as Skill.Info["path"],
        content: bundled.content,
      });
    });

    return () => reg.dispose();
  },
});
