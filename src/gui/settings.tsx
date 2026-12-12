import { usePlugin } from "@opencode/plugin/gui";
import { For, Show, createMemo, createSignal } from "solid-js";
import { allCharacters, type CharacterDefinition } from "../core/characters.js";
import type { CustomPetPack } from "../core/custom-pets.js";
import type {
  BubbleFont,
  BubbleMode,
  MoodId,
  PetSize,
  TraceFrequency,
} from "../core/types.js";
import type { definition } from "./definition.js";
import { PetSprite } from "./sprites.js";
import type { EmotionTracker } from "./tracker.js";

const AUDITION_MOODS: readonly { readonly id: MoodId; readonly label: string }[] = [
  { id: "idle", label: "Idle" },
  { id: "thinking", label: "Thinking" },
  { id: "hyped", label: "Thrilled!" },
  { id: "eureka", label: "Eureka!" },
  { id: "double-take", label: "Double-Take" },
  { id: "spiral", label: "Spiraling" },
  { id: "detective", label: "Investigating" },
  { id: "frustrated", label: "Frustrated" },
  { id: "smug-relief", label: "Relieved" },
  { id: "waiting", label: "Needs Input" },
];

export interface ThoughtPetSettingsProps {
  readonly tracker: EmotionTracker;
  readonly customDefs: () => readonly CharacterDefinition[];
  readonly customPacks: () => ReadonlyMap<string, CustomPetPack>;
  readonly currentModelSummary: () => {
    readonly label: string;
    readonly detail: string;
    readonly isExpensive: boolean;
  };
  readonly onPickModel: () => void;
  readonly onCreateCustomPet: () => void;
  readonly onOpenPetsFolder: () => void;
  readonly onDeleteCustomPet: (slug: string, name: string) => void;
  readonly onResetPosition: () => void;
  readonly isDesktop: boolean;
}

export function ThoughtPetSettings(props: ThoughtPetSettingsProps) {
  const ctx = usePlugin<typeof definition>();
  const ui = ctx.ui;
  const prefs = () => ctx.stores.prefs.value;
  const [auditionMood, setAuditionMood] = createSignal<MoodId>("hyped");
  const castList = createMemo(() => allCharacters(props.customDefs()));

  return (
    <ui.SettingsLayout
      title={ctx.t("plugin.title")}
      description={ctx.t("plugin.description")}
    >
      <ui.SettingsSection title={ctx.t("settings.section.cast")}>
        <div class="tp-audition-bar" role="group" aria-label="Preview mood">
          <For each={AUDITION_MOODS}>
            {(m) => (
              <button
                type="button"
                class="tp-mood-chip"
                data-active={auditionMood() === m.id ? "true" : "false"}
                onClick={() => setAuditionMood(m.id)}
              >
                {m.label}
              </button>
            )}
          </For>
        </div>

        <div class="tp-gallery">
          <For each={castList()}>
            {(c) => (
              <div
                role="button"
                tabIndex={0}
                class="tp-card"
                data-active={prefs().character === c.id ? "true" : "false"}
                style={{ "--tp-accent": c.accentColor }}
                onClick={() =>
                  ctx.stores.prefs.update((draft) => {
                    draft.character = c.id;
                    draft.enabled = true;
                  })
                }
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    ctx.stores.prefs.update((draft) => {
                      draft.character = c.id;
                      draft.enabled = true;
                    });
                  }
                }}
              >
                <div class="tp-card-head">
                  <span class="tp-card-name">{c.name}</span>
                  <div class="tp-card-actions">
                    <span class="tp-card-tag">{c.roastTag}</span>
                    <Show when={c.isCustom && c.customSlug}>
                      {(slug) => (
                        <button
                          type="button"
                          class="tp-card-del"
                          title={`Delete custom pet ${c.name}`}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            props.onDeleteCustomPet(slug(), c.name);
                          }}
                        >
                          ×
                        </button>
                      )}
                    </Show>
                  </div>
                </div>
                <div class="tp-card-stage">
                  <PetSprite
                    character={c.id}
                    mood={auditionMood()}
                    customPack={props.customPacks().get(c.id)}
                  />
                </div>
                <div class="tp-card-quip">
                  &ldquo;{c.quips[auditionMood()][0]}&rdquo;
                </div>
                <div class="tp-card-desc">{c.tagline}</div>
              </div>
            )}
          </For>

          <button
            type="button"
            class="tp-card tp-card-create"
            onClick={() => props.onCreateCustomPet()}
          >
            <div class="tp-card-create-plus">+</div>
            <div class="tp-card-name">Create Custom Pet</div>
            <div class="tp-card-desc">
              Opens a fresh session where you can describe a character or drop in a reference photo.
            </div>
          </button>
        </div>
      </ui.SettingsSection>

      <ui.SettingsSection title={ctx.t("settings.section.custom")}>
        <ui.SettingsRow
          id="createCustom"
          title={ctx.t("settings.createCustom.title")}
          description={ctx.t("settings.createCustom.description")}
        >
          <ui.Button onClick={() => props.onCreateCustomPet()}>
            Create Custom Pet…
          </ui.Button>
        </ui.SettingsRow>

        <ui.SettingsRow
          id="openFolder"
          title={ctx.t("settings.openFolder.title")}
          description={ctx.t("settings.openFolder.description")}
        >
          <ui.Button onClick={() => props.onOpenPetsFolder()}>
            Open Folder
          </ui.Button>
        </ui.SettingsRow>
      </ui.SettingsSection>

      <ui.SettingsSection title={ctx.t("settings.section.speech")}>
        <ui.SettingsRow
          id="bubbleMode"
          title={ctx.t("settings.bubbleMode.title")}
          description={ctx.t("settings.bubbleMode.description")}
        >
          <ui.Select<BubbleMode>
            label={ctx.t("settings.bubbleMode.title")}
            value={prefs().bubbleMode}
            options={[
              { value: "verbatim", label: "Trace Highlights (Real Snippets)" },
              { value: "hybrid", label: "Highlight + Character Roast" },
              { value: "roast", label: "Character Roasts Only" },
              { value: "off", label: "Off (Face Only)" },
            ]}
            onChange={(value) =>
              ctx.stores.prefs.update((draft) => {
                draft.bubbleMode = value;
              })
            }
          />
        </ui.SettingsRow>

        <ui.SettingsRow
          id="traceFrequency"
          title={ctx.t("settings.traceFrequency.title")}
          description={ctx.t("settings.traceFrequency.description")}
        >
          <ui.Select<TraceFrequency>
            label={ctx.t("settings.traceFrequency.title")}
            value={prefs().traceFrequency ?? "balanced"}
            options={[
              { value: "selective", label: "Selective (Big Moments Only)" },
              { value: "balanced", label: "Balanced (Default)" },
              { value: "lively", label: "Lively (Show Most Thoughts)" },
            ]}
            onChange={(value) =>
              ctx.stores.prefs.update((draft) => {
                draft.traceFrequency = value;
              })
            }
          />
        </ui.SettingsRow>

        <ui.SettingsRow
          id="bubbleFont"
          title={ctx.t("settings.bubbleFont.title")}
          description={ctx.t("settings.bubbleFont.description")}
        >
          <ui.Select<BubbleFont>
            label={ctx.t("settings.bubbleFont.title")}
            value={prefs().bubbleFont ?? "comic"}
            options={[
              { value: "comic", label: "Comic Bubble (Chalkboard SE)" },
              { value: "rounded", label: "Friendly Rounded (SF Rounded)" },
              { value: "typewriter", label: "Noir Typewriter" },
              { value: "pixel", label: "Retro Mono" },
              { value: "system", label: "App Default" },
            ]}
            onChange={(value) =>
              ctx.stores.prefs.update((draft) => {
                draft.bubbleFont = value;
              })
            }
          />
        </ui.SettingsRow>

        <ui.SettingsRow
          id="liveAiQuips"
          title={ctx.t("settings.liveAiQuips.title")}
          description={ctx.t("settings.liveAiQuips.description")}
        >
          <ui.Switch
            label={ctx.t("settings.liveAiQuips.title")}
            hideLabel
            checked={prefs().liveAiQuips}
            onChange={(checked) =>
              ctx.stores.prefs.update((draft) => {
                draft.liveAiQuips = checked;
              })
            }
          />
        </ui.SettingsRow>

        <ui.SettingsRow
          id="commentaryModel"
          title={ctx.t("settings.commentaryModel.title")}
          description={ctx.t("settings.commentaryModel.description")}
        >
          <div class="tp-model-picker-row">
            <div class="tp-model-pill" data-expensive={props.currentModelSummary().isExpensive ? "true" : "false"}>
              <span class="tp-model-name">{props.currentModelSummary().label}</span>
              <span class="tp-model-detail">{props.currentModelSummary().detail}</span>
            </div>
            <ui.Button onClick={() => props.onPickModel()}>
              Choose Model…
            </ui.Button>
          </div>
        </ui.SettingsRow>
      </ui.SettingsSection>

      <ui.SettingsSection title={ctx.t("settings.section.behavior")}>
        <ui.SettingsRow
          id="enabled"
          title={ctx.t("settings.enabled.title")}
          description={ctx.t("settings.enabled.description")}
        >
          <ui.Switch
            label={ctx.t("settings.enabled.title")}
            hideLabel
            checked={prefs().enabled}
            onChange={(checked) =>
              ctx.stores.prefs.update((draft) => {
                draft.enabled = checked;
              })
            }
          />
        </ui.SettingsRow>

        <Show when={props.isDesktop}>
          <ui.SettingsRow
            id="floatAboveWindows"
            title={ctx.t("settings.floatAboveWindows.title")}
            description={ctx.t("settings.floatAboveWindows.description")}
          >
            <ui.Switch
              label={ctx.t("settings.floatAboveWindows.title")}
              hideLabel
              checked={Boolean(prefs().floatAboveWindows)}
              onChange={(checked) =>
                ctx.stores.prefs.update((draft) => {
                  draft.floatAboveWindows = checked;
                  if (checked) draft.enabled = true;
                })
              }
            />
          </ui.SettingsRow>
        </Show>

        <ui.SettingsRow
          id="size"
          title={ctx.t("settings.size.title")}
          description={ctx.t("settings.size.description")}
        >
          <ui.Select<PetSize>
            label={ctx.t("settings.size.title")}
            value={prefs().size}
            options={[
              { value: "compact", label: "Compact (68px)" },
              { value: "normal", label: "Normal (88px)" },
              { value: "large", label: "Large (112px)" },
            ]}
            onChange={(value) =>
              ctx.stores.prefs.update((draft) => {
                draft.size = value;
              })
            }
          />
        </ui.SettingsRow>

        <ui.SettingsRow
          id="eyeTracking"
          title={ctx.t("settings.eyeTracking.title")}
          description={ctx.t("settings.eyeTracking.description")}
        >
          <ui.Switch
            label={ctx.t("settings.eyeTracking.title")}
            hideLabel
            checked={prefs().eyeTracking}
            onChange={(checked) =>
              ctx.stores.prefs.update((draft) => {
                draft.eyeTracking = checked;
              })
            }
          />
        </ui.SettingsRow>

        <ui.SettingsRow
          id="googleOnly"
          title={ctx.t("settings.googleOnly.title")}
          description={ctx.t("settings.googleOnly.description")}
        >
          <ui.Switch
            label={ctx.t("settings.googleOnly.title")}
            hideLabel
            checked={prefs().googleOnly}
            onChange={(checked) =>
              ctx.stores.prefs.update((draft) => {
                draft.googleOnly = checked;
              })
            }
          />
        </ui.SettingsRow>

        <ui.SettingsRow
          id="fadeWhenIdle"
          title={ctx.t("settings.fadeWhenIdle.title")}
          description={ctx.t("settings.fadeWhenIdle.description")}
        >
          <ui.Switch
            label={ctx.t("settings.fadeWhenIdle.title")}
            hideLabel
            checked={prefs().fadeWhenIdle}
            onChange={(checked) =>
              ctx.stores.prefs.update((draft) => {
                draft.fadeWhenIdle = checked;
              })
            }
          />
        </ui.SettingsRow>

        <ui.SettingsRow
          id="titlebar"
          title={ctx.t("settings.titlebar.title")}
          description={ctx.t("settings.titlebar.description")}
        >
          <ui.Switch
            label={ctx.t("settings.titlebar.title")}
            hideLabel
            checked={prefs().showTitlebarButton}
            onChange={(checked) =>
              ctx.stores.prefs.update((draft) => {
                draft.showTitlebarButton = checked;
              })
            }
          />
        </ui.SettingsRow>

        <ui.SettingsRow
          id="position"
          title={ctx.t("settings.position.title")}
          description={ctx.t("settings.position.description")}
        >
          <ui.Button onClick={() => props.onResetPosition()}>
            Reset Position
          </ui.Button>
        </ui.SettingsRow>

        <ui.SettingsRow
          id="demo"
          title={ctx.t("settings.demo.title")}
          description={ctx.t("settings.demo.description")}
        >
          <ui.Button
            onClick={() => {
              ctx.stores.prefs.update((draft) => {
                draft.enabled = true;
              });
              if (props.tracker.demoRunning()) props.tracker.stopDemo();
              else props.tracker.startDemo();
            }}
          >
            {props.tracker.demoRunning() ? "Stop Demo" : "Play Live Demo"}
          </ui.Button>
        </ui.SettingsRow>
      </ui.SettingsSection>
    </ui.SettingsLayout>
  );
}
