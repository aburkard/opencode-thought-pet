import {
  Command,
  Plugin,
  SettingsPage,
  Slot,
  Style,
  TitlebarItem,
} from "@opencode/plugin/gui";
import { createEffect, createMemo, createSignal, onCleanup } from "solid-js";
import {
  CHARACTERS,
  allCharacters,
  getCharacter,
  nextCharacterId,
  resolveCharacterQuery,
  type CharacterDefinition,
} from "./core/characters.js";
import {
  buildCustomCharacterDefinition,
  type CustomPetPack,
} from "./core/custom-pets.js";
import {
  rankCuratorModels,
  type CatalogModelLike,
} from "./core/models.js";
import {
  BUBBLE_FONTS,
  BUBBLE_MODES,
  MOOD_IDS,
  PET_SIZES,
  TRACE_FREQUENCIES,
  type BubbleFont,
  type BubbleMode,
  type MoodId,
  type PetId,
  type PetSize,
  type TraceFrequency,
} from "./core/types.js";
import { CustomPetsIpc, FloatingPetIpc } from "./gui/contract.js";
import { definition } from "./gui/definition.js";
import { main } from "./gui/main.js";
import { PetOverlay } from "./gui/overlay.js";
import { ThoughtPetSettings } from "./gui/settings.js";
import stylesCss from "./gui/styles.css?inline";
import { createEmotionTracker } from "./gui/tracker.js";

const CREATOR_STARTER_PROMPT = [
  "Use the create-thought-pet skill to design a custom Thought Pet for me.",
  "(Feel free to drop in a photo or reference image too!)",
  "",
  "Here's what I want: ",
].join("\n");

const AUTO_MODEL_VALUE = "__auto__";

export default Plugin.define({
  ...definition,
  main,
  setup(ctx) {
    const prefs = () => ctx.stores.prefs.value;
    const isDesktop = ctx.app.platform === "desktop";
    const petsIpc = isDesktop ? ctx.main(CustomPetsIpc) : undefined;
    const floatingIpc = isDesktop ? ctx.main(FloatingPetIpc) : undefined;

    const getActiveServer = () =>
      ctx.sessions.current()?.server ??
      ctx.servers
        .list()
        .map((id) => ctx.servers.get(id))
        .find((s) => s?.builtin) ??
      ctx.servers
        .list()
        .map((id) => ctx.servers.get(id))
        .find((s) => Boolean(s));

    // Sync configured models & provider display names from the user's active OpenCode server.
    const syncedServers = new Set<string>();
    createEffect(() => {
      const server = getActiveServer();
      const loc = ctx.sessions.current()?.location;
      if (!server) return;
      const key = `${server.id}\n${loc?.directory ?? ""}`;
      if (syncedServers.has(key)) return;
      const existing = server.data.location.model.list(loc);
      const existingProviders = server.data.location.provider.list(loc);
      if (!existing || existing.length === 0 || !existingProviders || existingProviders.length === 0) {
        syncedServers.add(key);
        void Promise.all([
          server.data.location.model.sync(loc),
          server.data.location.provider.sync(loc),
        ]).catch(() => {
          syncedServers.delete(key);
        });
      }
    });

    const configuredModels = createMemo<readonly CatalogModelLike[]>(() => {
      const server = getActiveServer();
      if (!server) return [];
      const loc = ctx.sessions.current()?.location;
      return (
        server.data.location.model.list(loc) ??
        server.data.location.model.list() ??
        []
      );
    });

    const providerNames = createMemo<ReadonlyMap<string, string>>(() => {
      const server = getActiveServer();
      const map = new Map<string, string>();
      if (!server) return map;
      const loc = ctx.sessions.current()?.location;
      const list =
        server.data.location.provider.list(loc) ??
        server.data.location.provider.list() ??
        [];
      for (const p of list) {
        if (p.id && p.name) map.set(p.id, p.name);
      }
      return map;
    });

    const rankedModels = createMemo(() => {
      if (!prefs().enabled) {
        return { recommended: [], byProvider: [], other: [], expensive: [], all: [] };
      }
      return rankCuratorModels(configuredModels(), providerNames());
    });
    const recommendedRefs = createMemo(() =>
      rankedModels().recommended.slice(0, 5).map((m) =>
        m.fastVariant
          ? { providerID: m.providerID, id: m.id, variant: m.fastVariant }
          : { providerID: m.providerID, id: m.id },
      ),
    );
    const variantLookup = (providerID: string, id: string): string | undefined => {
      const spec = `${providerID}/${id}`;
      return rankedModels().all.find((m) => m.spec === spec)?.fastVariant;
    };

    const currentModelSummary = createMemo(() => {
      const spec = prefs().commentaryModel.trim();
      const catalog = rankedModels();
      if (!spec || spec.toLowerCase() === "auto") {
        const top = catalog.recommended[0];
        return {
          label: "Auto (Fast & Cheap)",
          detail: top ? `Using ${top.name} · ${top.priceLabel}` : "Uses fastest cheap model",
          isExpensive: false,
        };
      }
      const found = catalog.all.find((m) => m.spec === spec);
      if (found) {
        return {
          label: found.name,
          detail:
            found.tier === "expensive"
              ? `⚠ Expensive · ${found.providerName} · ${found.priceLabel}`
              : `${found.providerName} · ${found.priceLabel}`,
          isExpensive: found.tier === "expensive",
        };
      }
      return {
        label: spec,
        detail: "Custom model spec",
        isExpensive: Boolean(prefs().allowExpensiveCurator),
      };
    });

    const openModelPicker = async () => {
      const server = getActiveServer();
      const loc = ctx.sessions.current()?.location;
      if (server && configuredModels().length === 0) {
        await Promise.all([
          server.data.location.model.sync(loc),
          server.data.location.provider.sync(loc),
        ]).catch(() => {});
      }

      const catalog = prefs().enabled
        ? rankedModels()
        : rankCuratorModels(configuredModels(), providerNames());
      const topRec = catalog.recommended[0];
      const currentSpec = prefs().commentaryModel.trim();
      const currentVal =
        !currentSpec || currentSpec.toLowerCase() === "auto"
          ? AUTO_MODEL_VALUE
          : currentSpec;

      const options: Array<{
        title: string;
        description: string;
        group: string;
        value: string;
      }> = [
        {
          title: "Auto — Best Fast & Cheap Model",
          description: topRec
            ? `Automatically uses ${topRec.name} (${topRec.providerName} · ${topRec.priceLabel})`
            : "Automatically picks the fastest cheap model configured in OpenCode",
          group: "Recommended (Fast & Cheap)",
          value: AUTO_MODEL_VALUE,
        },
        ...catalog.recommended.map((m) => ({
          title: m.name,
          description: m.description,
          group: "Recommended (Fast & Cheap)",
          value: m.spec,
        })),
        ...catalog.byProvider.flatMap((group) =>
          group.models.map((m) => ({
            title: m.tier === "expensive" ? `⚠ ${m.name}` : m.name,
            description: m.description,
            group: group.providerName,
            value: m.spec,
          })),
        ),
      ];

      const picked = await ctx.dialogs.select<string>({
        title: "Choose Thought Pet Curator Model",
        placeholder: "Search models or providers (flash-lite, 3.6, luna, haiku, google…)",
        current: currentVal,
        options,
      });

      if (picked === undefined) return;

      if (picked === AUTO_MODEL_VALUE) {
        ctx.stores.prefs.update((draft) => {
          draft.commentaryModel = "";
          draft.allowExpensiveCurator = false;
        });
        ctx.toast.show({
          title: topRec
            ? `Curator model: Auto (${topRec.name})`
            : "Curator model: Auto (best cheap model)",
          duration: 2200,
        });
        return;
      }

      const entry = catalog.all.find((m) => m.spec === picked);
      if (entry?.tier === "expensive") {
        const confirmed = await ctx.dialogs.confirm({
          title: `Use ${entry.name} for background trace curation?`,
          description: `${entry.name} (${entry.priceLabel}) is a heavyweight/flagship model. Thought Pet scans thinking traces every few seconds, so using an expensive model here will cost noticeably more and feel slower than a fast model like Flash Lite or Luna.`,
          confirm: "Use Anyway",
        });
        if (!confirmed) return;

        ctx.stores.prefs.update((draft) => {
          draft.commentaryModel = entry.spec;
          draft.allowExpensiveCurator = true;
        });
        ctx.toast.show({
          title: `Curator model: ${entry.name} (expensive override)`,
          duration: 2600,
        });
        return;
      }

      ctx.stores.prefs.update((draft) => {
        draft.commentaryModel = picked;
        draft.allowExpensiveCurator = false;
      });
      ctx.toast.show({
        title: `Curator model: ${entry?.name ?? picked}`,
        duration: 2200,
      });
    };

    // Decode live custom pet packs pushed by main's folder watcher.
    const customPackList = createMemo<readonly CustomPetPack[]>(() => {
      const wire = petsIpc?.state();
      if (!wire) return [];
      return wire.pets.map((p) => {
        const svgs: Partial<Record<MoodId, string>> = {};
        const quips: Partial<Record<MoodId, readonly string[]>> = {};
        for (const m of MOOD_IDS) {
          if (typeof p.svgs[m] === "string") svgs[m] = p.svgs[m];
          if (Array.isArray(p.quips[m]) && p.quips[m]!.length > 0) quips[m] = p.quips[m];
        }
        return {
          slug: p.slug,
          id: p.id,
          name: p.name,
          shortName: p.shortName,
          tag: p.tag,
          tagline: p.tagline,
          description: p.description,
          accentColor: p.accentColor,
          persona: p.persona,
          pokeLines: p.pokeLines,
          quips,
          svgs,
          updatedAt: p.updatedAt,
        };
      });
    });

    const customPacks = createMemo(() => {
      const map = new Map<string, CustomPetPack>();
      for (const pack of customPackList()) map.set(pack.id, pack);
      return map;
    });

    const customDefs = createMemo<readonly CharacterDefinition[]>(() =>
      customPackList().map(buildCustomCharacterDefinition),
    );

    const tracker = createEmotionTracker(ctx, customDefs, recommendedRefs, variantLookup);

    const [pendingCreatorSession, setPendingCreatorSession] = createSignal<string | null>(null);
    let pendingTimer: ReturnType<typeof setTimeout> | undefined;

    createEffect(() => {
      const targetId = pendingCreatorSession();
      if (!targetId) return;
      const current = ctx.sessions.current();
      const screen = ctx.screen.current();
      if (!current || current.id !== targetId || !screen) return;

      screen.composer.setText(CREATOR_STARTER_PROMPT);
      screen.composer.focus();
      setPendingCreatorSession(null);
      clearTimeout(pendingTimer);
    });

    onCleanup(() => clearTimeout(pendingTimer));

    const launchCreateCustomPet = async () => {
      const activeSession = ctx.sessions.current();
      const server = getActiveServer();

      if (!server) {
        ctx.toast.show({
          variant: "error",
          title: "No OpenCode server available to open a pet-creator session.",
        });
        return;
      }

      let targetDir = activeSession?.location?.directory ?? activeSession?.directory;
      if (petsIpc) {
        try {
          targetDir = await petsIpc.ensureDir({ signal: ctx.signal });
        } catch {
          // Fall back to active session directory if main IPC isn't ready.
        }
      }

      try {
        const created = server.data.session.create({
          title: "Create Custom Thought Pet",
          location: targetDir ? { directory: targetDir } : undefined,
        });
        await created.request;
        if (ctx.signal.aborted) return;

        clearTimeout(pendingTimer);
        setPendingCreatorSession(created.id);
        pendingTimer = setTimeout(() => setPendingCreatorSession(null), 12_000);

        ctx.tabs.open({ server: server.id, id: created.id }, { focus: true });
      } catch {
        ctx.toast.show({
          variant: "error",
          title: "Could not open a new session. Ask any chat to use the create-thought-pet skill.",
        });
      }
    };

    const openPetsFolder = () => {
      if (!petsIpc || !ctx.desktop) return;
      void petsIpc
        .ensureDir({ signal: ctx.signal })
        .then((dir) => ctx.desktop?.reveal(dir))
        .catch(() => {});
    };

    const deleteCustomPet = async (slug: string, name: string) => {
      if (!petsIpc) return;
      const confirmed = await ctx.dialogs.confirm({
        title: `Delete custom pet "${name}"?`,
        description: `This removes the folder "${slug}" from your custom Thought Pets directory.`,
        confirm: "Delete",
      });
      if (!confirmed) return;

      const ok = await petsIpc.deletePet(slug, { signal: ctx.signal }).catch(() => false);
      if (ok) {
        if (prefs().character === `custom:${slug}`) {
          ctx.stores.prefs.update((draft) => {
            draft.character = "goldie";
          });
        }
        ctx.toast.show({ title: `Deleted custom pet "${name}"`, duration: 2200 });
      }
    };

    const setCharacter = (id: PetId, notify = true) => {
      ctx.stores.prefs.update((draft) => {
        draft.character = id;
        draft.enabled = true;
      });
      if (!notify) return;
      const c = getCharacter(id, customDefs());
      ctx.toast.show({
        title: `Thought Pet: ${c.name} (${c.roastTag})`,
        duration: 2200,
      });
    };

    const setBubbleMode = (mode: BubbleMode) => {
      ctx.stores.prefs.update((draft) => {
        draft.bubbleMode = mode;
      });
      ctx.toast.show({
        title: `Thought Pet speech: ${mode}`,
        duration: 2000,
      });
    };

    const setTraceFrequency = (freq: TraceFrequency) => {
      ctx.stores.prefs.update((draft) => {
        draft.traceFrequency = freq;
      });
      const label =
        freq === "lively"
          ? "Lively (show most thoughts)"
          : freq === "selective"
            ? "Selective (big moments only)"
            : "Balanced";
      ctx.toast.show({
        title: `Thought Pet frequency: ${label}`,
        duration: 2200,
      });
    };

    const toggleFloatAboveWindows = () => {
      if (!isDesktop) {
        ctx.toast.show({
          variant: "error",
          title: "Floating above other windows requires OpenCode Desktop.",
        });
        return;
      }
      const next = !prefs().floatAboveWindows;
      ctx.stores.prefs.update((draft) => {
        draft.floatAboveWindows = next;
        if (next) draft.enabled = true;
      });
      ctx.toast.show({
        title: next
          ? "Thought Pet floating above all windows"
          : "Thought Pet docked back inside OpenCode",
        duration: 2200,
      });
    };

    const resetPosition = () => {
      ctx.stores.prefs.update((draft) => {
        draft.posX = -1;
        draft.posY = -1;
        draft.floatX = -1;
        draft.floatY = -1;
      });
      void floatingIpc?.resetPosition({ signal: ctx.signal }).catch(() => {});
      ctx.toast.show({ title: "Thought Pet position reset", duration: 1800 });
    };

    if (floatingIpc) {
      const stopFloatActions = floatingIpc.on("action", (action) => {
        if (action.type === "move" && typeof action.x === "number" && typeof action.y === "number") {
          ctx.stores.prefs.update((draft) => {
            draft.floatX = action.x;
            draft.floatY = action.y;
          });
        } else if (action.type === "setCharacter" && action.value) {
          setCharacter(action.value as PetId, false);
        } else if (
          action.type === "setBubbleMode" &&
          action.value &&
          (BUBBLE_MODES as readonly string[]).includes(action.value)
        ) {
          ctx.stores.prefs.update((draft) => {
            draft.bubbleMode = action.value as BubbleMode;
          });
        } else if (
          action.type === "setTraceFrequency" &&
          action.value &&
          (TRACE_FREQUENCIES as readonly string[]).includes(action.value)
        ) {
          ctx.stores.prefs.update((draft) => {
            draft.traceFrequency = action.value as TraceFrequency;
          });
        } else if (
          action.type === "setBubbleFont" &&
          action.value &&
          (BUBBLE_FONTS as readonly string[]).includes(action.value)
        ) {
          ctx.stores.prefs.update((draft) => {
            draft.bubbleFont = action.value as BubbleFont;
          });
        } else if (
          action.type === "setSize" &&
          action.value &&
          (PET_SIZES as readonly string[]).includes(action.value)
        ) {
          ctx.stores.prefs.update((draft) => {
            draft.size = action.value as PetSize;
          });
        } else if (action.type === "toggleFloat") {
          toggleFloatAboveWindows();
        } else if (action.type === "toggleDemo") {
          ctx.stores.prefs.update((draft) => {
            draft.enabled = true;
          });
          if (tracker.demoRunning()) tracker.stopDemo();
          else tracker.startDemo();
        } else if (action.type === "pickModel") {
          void openModelPicker();
        } else if (action.type === "createCustom") {
          void launchCreateCustomPet();
        } else if (action.type === "openSettings") {
          ctx.layout.settings("thought-pet");
        } else if (action.type === "resetPosition") {
          resetPosition();
        } else if (action.type === "hide") {
          ctx.stores.prefs.update((draft) => {
            draft.enabled = false;
          });
        }
      });
      onCleanup(stopFloatActions);
    }

    const openPicker = async () => {
      const cast = allCharacters(customDefs());
      const picked = await ctx.dialogs.select<PetId | "__hide__" | "__create__">({
        title: ctx.t("picker.title"),
        placeholder: ctx.t("picker.placeholder"),
        current: prefs().enabled ? getCharacter(prefs().character, customDefs()).id : "__hide__",
        options: [
          ...cast.map((c) => ({
            title: `${c.name} — ${c.roastTag}`,
            description: c.tagline,
            group: c.isCustom
              ? "Custom Pets"
              : c.id === "goldie" || c.id === "sparky"
                ? "Gemini Neon Vibes"
                : "Unapproved by Google PR",
            value: c.id as PetId | "__hide__" | "__create__",
          })),
          {
            title: "+ Create Custom Pet…",
            description:
              "Open a fresh session to design a custom SVG pet from text or a reference photo.",
            group: "Custom Pets",
            value: "__create__" as const,
          },
          {
            title: "Hide Thought Pet",
            description: "Dismiss the floating companion until you turn it back on.",
            group: "Visibility",
            value: "__hide__" as const,
          },
        ],
      });
      if (picked === undefined) return;
      if (picked === "__create__") {
        void launchCreateCustomPet();
        return;
      }
      if (picked === "__hide__") {
        ctx.stores.prefs.update((draft) => {
          draft.enabled = false;
        });
        ctx.toast.show({ title: "Thought Pet hidden", duration: 1800 });
        return;
      }
      setCharacter(picked);
    };

    ctx.add(Style, stylesCss);

    ctx.add(Slot, {
      at: "window.bottom",
      order: 110,
      render: () => (
        <PetOverlay
          ctx={ctx}
          tracker={tracker}
          customDefs={customDefs}
          customPacks={customPacks}
          floatingIpc={floatingIpc}
          isDesktop={isDesktop}
          onCreateCustomPet={() => void launchCreateCustomPet()}
          onPickModel={() => void openModelPicker()}
          onToggleFloat={toggleFloatAboveWindows}
        />
      ),
    });

    ctx.add(TitlebarItem, (): TitlebarItem | undefined => {
      if (!prefs().showTitlebarButton) return undefined;
      const c = getCharacter(prefs().character, customDefs());
      return {
        id: "thought-pet",
        icon: ctx.icons.pet,
        label: prefs().enabled ? c.shortName : "Pet",
        title: prefs().enabled
          ? `Thought Pet: ${c.name} (click to switch)`
          : "Show Thought Pet",
        run: () => void openPicker(),
      };
    });

    ctx.add(SettingsPage, {
      id: "thought-pet",
      icon: ctx.icons.pet,
      get title() {
        return ctx.t("plugin.title");
      },
      get entries() {
        return [
          {
            id: "thought-pet",
            title: ctx.t("plugin.title"),
            description: ctx.t("plugin.description"),
            keywords:
              "pet companion gemini thinking trace goldie sparky incog sunset noog gluey chomper custom svg",
          },
          {
            id: "createCustom",
            title: ctx.t("settings.createCustom.title"),
            description: ctx.t("settings.createCustom.description"),
            keywords: "custom pet svg create photo image dog draw design",
          },
          {
            id: "bubbleMode",
            title: ctx.t("settings.bubbleMode.title"),
            description: ctx.t("settings.bubbleMode.description"),
            keywords: "speech bubble verbatim roast hybrid commentary quiet font",
          },
          {
            id: "traceFrequency",
            title: ctx.t("settings.traceFrequency.title"),
            description: ctx.t("settings.traceFrequency.description"),
            keywords: "frequency lively chatty selective balanced aggressive traces",
          },
          {
            id: "commentaryModel",
            title: ctx.t("settings.commentaryModel.title"),
            description: ctx.t("settings.commentaryModel.description"),
            keywords: "model curator flash lite luna haiku cheap recommended",
          },
          {
            id: "googleOnly",
            title: ctx.t("settings.googleOnly.title"),
            description: ctx.t("settings.googleOnly.description"),
            keywords: "google gemini model filter",
          },
          {
            id: "floatAboveWindows",
            title: ctx.t("settings.floatAboveWindows.title"),
            description: ctx.t("settings.floatAboveWindows.description"),
            keywords: "float always on top above windows overlay desktop pin",
          },
        ];
      },
      render: () => (
        <ThoughtPetSettings
          tracker={tracker}
          customDefs={customDefs}
          customPacks={customPacks}
          currentModelSummary={currentModelSummary}
          onPickModel={() => void openModelPicker()}
          onCreateCustomPet={() => void launchCreateCustomPet()}
          onOpenPetsFolder={openPetsFolder}
          onDeleteCustomPet={(slug, name) => void deleteCustomPet(slug, name)}
          onResetPosition={resetPosition}
          isDesktop={isDesktop}
        />
      ),
    });

    ctx.add(
      Command,
      (): Command => ({
        id: "pet",
        title: ctx.t("command.pet"),
        description: ctx.t("command.pet.desc"),
        keywords:
          "pet buddy companion gemini thinking trace goldie sparky incog sunset noog gluey chomper custom create model",
        group: ctx.t("group.title"),
        featured: true,
        slash: { name: "pet", arguments: true },
        run: (input?: string) => {
          const arg = input?.trim().toLowerCase() ?? "";
          if (!arg) {
            void openPicker();
            return;
          }
          if (arg === "create" || arg === "new" || arg === "custom") {
            void launchCreateCustomPet();
            return;
          }
          if (arg === "model" || arg === "models" || arg === "curator") {
            void openModelPicker();
            return;
          }
          if (arg === "folder" || arg === "dir") {
            openPetsFolder();
            return;
          }
          if (arg === "hide" || arg === "off") {
            ctx.stores.prefs.update((d) => {
              d.enabled = false;
            });
            ctx.toast.show({ title: "Thought Pet hidden", duration: 1800 });
            return;
          }
          if (arg === "show" || arg === "on") {
            ctx.stores.prefs.update((d) => {
              d.enabled = true;
            });
            ctx.toast.show({
              title: `Thought Pet: ${getCharacter(prefs().character, customDefs()).name}`,
              duration: 1800,
            });
            return;
          }
          if (arg === "demo" || arg === "meltdown") {
            ctx.stores.prefs.update((d) => {
              d.enabled = true;
            });
            if (tracker.demoRunning()) tracker.stopDemo();
            else tracker.startDemo();
            return;
          }
          if (arg === "settings") {
            ctx.layout.settings("thought-pet");
            return;
          }
          if (arg === "reset") {
            resetPosition();
            return;
          }
          if (arg === "float" || arg === "ontop" || arg === "pin" || arg === "desktop") {
            toggleFloatAboveWindows();
            return;
          }
          if (arg === "roast" || arg === "roasts" || arg === "quips") {
            setBubbleMode("roast");
            return;
          }
          if (
            arg === "verbatim" ||
            arg === "trace" ||
            arg === "quotes" ||
            arg === "highlights" ||
            arg === "snippets"
          ) {
            setBubbleMode("verbatim");
            return;
          }
          if (arg === "hybrid" || arg === "both") {
            setBubbleMode("hybrid");
            return;
          }
          if (arg === "quiet" || arg === "mute" || arg === "nobubble") {
            setBubbleMode("off");
            return;
          }
          if (arg === "lively" || arg === "chatty" || arg === "aggressive" || arg === "more") {
            setTraceFrequency("lively");
            return;
          }
          if (arg === "balanced" || arg === "normal") {
            setTraceFrequency("balanced");
            return;
          }
          if (arg === "selective" || arg === "chill" || arg === "less") {
            setTraceFrequency("selective");
            return;
          }
          const matched = resolveCharacterQuery(arg, customDefs());
          if (matched) {
            setCharacter(matched);
            return;
          }
          ctx.toast.show({
            variant: "error",
            title: `Unknown /pet option "${arg}". Try: goldie, sparky, incog, sunset, noog, gluey, chomper, create, model, trace, hybrid, roast, demo, hide.`,
          });
        },
      }),
    );

    ctx.add(
      Command,
      (): Command => ({
        id: "create-custom",
        title: ctx.t("command.create"),
        keywords: "create custom pet svg photo image draw design thought pet",
        group: ctx.t("group.title"),
        run: () => void launchCreateCustomPet(),
      }),
    );

    ctx.add(
      Command,
      (): Command => ({
        id: "choose-model",
        title: ctx.t("command.model"),
        keywords: "curator model picker flash lite luna haiku cheap thought pet",
        group: ctx.t("group.title"),
        run: () => void openModelPicker(),
      }),
    );

    ctx.add(
      Command,
      (): Command => ({
        id: "toggle-float",
        title: ctx.t("command.float"),
        keywords: "float always on top overlay desktop windows pin thought pet",
        group: ctx.t("group.title"),
        run: () => toggleFloatAboveWindows(),
      }),
    );

    ctx.add(
      Command,
      (): Command => ({
        id: "toggle",
        title: ctx.t("command.toggle"),
        keywords: "toggle show hide thought pet floating",
        group: ctx.t("group.title"),
        run: () => {
          const next = !prefs().enabled;
          ctx.stores.prefs.update((d) => {
            d.enabled = next;
          });
          ctx.toast.show({
            title: next
              ? `Thought Pet shown (${getCharacter(prefs().character, customDefs()).name})`
              : "Thought Pet hidden",
            duration: 1800,
          });
        },
      }),
    );

    ctx.add(
      Command,
      (): Command => ({
        id: "next-character",
        title: ctx.t("command.cycleChar"),
        keywords: "next cycle switch character thought pet",
        group: ctx.t("group.title"),
        run: () => setCharacter(nextCharacterId(prefs().character, 1, customDefs())),
      }),
    );

    ctx.add(
      Command,
      (): Command => ({
        id: "cycle-bubble",
        title: ctx.t("command.cycleBubble"),
        keywords: "speech bubble mode verbatim roast hybrid thought pet",
        group: ctx.t("group.title"),
        run: () => {
          const idx = BUBBLE_MODES.indexOf(prefs().bubbleMode);
          const next = BUBBLE_MODES[(idx + 1) % BUBBLE_MODES.length]!;
          setBubbleMode(next);
        },
      }),
    );

    ctx.add(
      Command,
      (): Command => ({
        id: "demo",
        title: ctx.t("command.demo"),
        keywords: "demo meltdown preview test thought pet",
        group: ctx.t("group.title"),
        run: () => {
          ctx.stores.prefs.update((d) => {
            d.enabled = true;
          });
          if (tracker.demoRunning()) tracker.stopDemo();
          else tracker.startDemo();
        },
      }),
    );

    ctx.add(
      Command,
      (): Command => ({
        id: "settings",
        title: ctx.t("command.settings"),
        keywords: "settings preferences gallery thought pet",
        group: ctx.t("group.title"),
        run: () => ctx.layout.settings("thought-pet"),
      }),
    );

    for (const c of CHARACTERS) {
      ctx.add(
        Command,
        (): Command => ({
          id: `use-${c.id}`,
          title: `Thought Pet: ${c.name} (${c.roastTag})`,
          description: c.tagline,
          keywords: `pet character ${c.aliases.join(" ")}`,
          group: ctx.t("group.title"),
          run: () => setCharacter(c.id),
        }),
      );
    }
  },
});
