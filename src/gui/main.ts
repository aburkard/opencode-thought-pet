import type { Plugin } from "@opencode/plugin/gui";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import {
  MAX_CUSTOM_PETS,
  MAX_SVG_BYTES,
  isValidPetSlug,
  parsePetManifest,
  type CustomPetPack,
} from "../core/custom-pets.js";
import { MOOD_IDS, type MoodId } from "../core/types.js";
import {
  CustomPetsIpc,
  FloatingPetIpc,
  type CustomPetsState,
} from "./contract.js";
import { createFloatingPetController } from "./floating-window.js";

function resolvePetsDir(): string {
  const xdg = process.env.XDG_CONFIG_HOME?.trim();
  const base = xdg && xdg.length > 0 ? xdg : path.join(os.homedir(), ".config");
  return path.join(base, "opencode", "thought-pet", "pets");
}

function readCustomPetsSync(petsDir: string): CustomPetsState {
  if (!fs.existsSync(petsDir)) {
    return { petsDir, pets: [] };
  }

  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(petsDir, { withFileTypes: true });
  } catch {
    return { petsDir, pets: [] };
  }

  const packs: CustomPetPack[] = [];
  for (const entry of entries) {
    if (packs.length >= MAX_CUSTOM_PETS) break;
    if (!entry.isDirectory()) continue;
    const slug = entry.name;
    if (!isValidPetSlug(slug)) continue;

    const folder = path.join(petsDir, slug);
    const svgs: Partial<Record<MoodId, string>> = {};
    let latestMtime = 0;

    for (const mood of MOOD_IDS) {
      const svgPath = path.join(folder, `${mood}.svg`);
      try {
        const stat = fs.statSync(svgPath);
        if (!stat.isFile() || stat.size > MAX_SVG_BYTES) continue;
        svgs[mood] = fs.readFileSync(svgPath, "utf8");
        if (stat.mtimeMs > latestMtime) latestMtime = stat.mtimeMs;
      } catch {
        // Mood SVG is optional (except idle.svg, checked by parsePetManifest).
      }
    }

    if (!svgs.idle) continue;

    let rawJson: string | null = null;
    const manifestPath = path.join(folder, "pet.json");
    try {
      const stat = fs.statSync(manifestPath);
      if (stat.isFile() && stat.size <= 64 * 1024) {
        rawJson = fs.readFileSync(manifestPath, "utf8");
        if (stat.mtimeMs > latestMtime) latestMtime = stat.mtimeMs;
      }
    } catch {
      // Optional manifest.
    }

    const pack = parsePetManifest(slug, rawJson, svgs, latestMtime || Date.now());
    if (pack) packs.push(pack);
  }

  packs.sort((a, b) => a.name.localeCompare(b.name));

  return {
    petsDir,
    pets: packs.map((p) => ({
      slug: p.slug,
      id: p.id,
      name: p.name,
      shortName: p.shortName,
      tag: p.tag,
      tagline: p.tagline,
      description: p.description,
      accentColor: p.accentColor,
      persona: p.persona,
      pokeLines: [...p.pokeLines],
      quips: Object.fromEntries(
        Object.entries(p.quips).map(([k, v]) => [k, v ? [...v] : []]),
      ),
      svgs: Object.fromEntries(
        Object.entries(p.svgs).filter((pair): pair is [string, string] => typeof pair[1] === "string"),
      ),
      updatedAt: p.updatedAt,
    })),
  };
}

export const main: Plugin.MainSetup = (ctx) => {
  const petsDir = resolvePetsDir();
  let snapshot: CustomPetsState = readCustomPetsSync(petsDir);
  let rootWatcher: fs.FSWatcher | null = null;
  const subWatchers = new Map<string, fs.FSWatcher>();
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;

  const closeSubWatchers = () => {
    for (const w of subWatchers.values()) {
      try {
        w.close();
      } catch {
        // ignore
      }
    }
    subWatchers.clear();
  };

  const syncWatchers = () => {
    if (!fs.existsSync(petsDir)) return;

    if (!rootWatcher) {
      try {
        rootWatcher = fs.watch(petsDir, () => scheduleReload());
      } catch {
        rootWatcher = null;
      }
    }

    const activeSlugs = new Set<string>();
    try {
      for (const entry of fs.readdirSync(petsDir, { withFileTypes: true })) {
        if (!entry.isDirectory() || !isValidPetSlug(entry.name)) continue;
        activeSlugs.add(entry.name);
        if (subWatchers.has(entry.name)) continue;
        try {
          const w = fs.watch(path.join(petsDir, entry.name), () => scheduleReload());
          subWatchers.set(entry.name, w);
        } catch {
          // ignore unreadable dir
        }
      }
    } catch {
      // ignore
    }

    for (const [slug, w] of subWatchers) {
      if (!activeSlugs.has(slug)) {
        try {
          w.close();
        } catch {
          // ignore
        }
        subWatchers.delete(slug);
      }
    }
  };

  let provider: { changed(): void; dispose(): void } | null = null;

  const reloadNow = () => {
    snapshot = readCustomPetsSync(petsDir);
    syncWatchers();
    provider?.changed();
    return snapshot;
  };

  const scheduleReload = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      debounceTimer = undefined;
      reloadNow();
    }, 240);
  };

  provider = ctx.provide(CustomPetsIpc, {
    state: () => snapshot,
    ensureDir: () => {
      fs.mkdirSync(petsDir, { recursive: true });
      syncWatchers();
      return petsDir;
    },
    refresh: () => reloadNow(),
    deletePet: (slug) => {
      if (!isValidPetSlug(slug)) return false;
      const target = path.join(petsDir, slug);
      const resolvedRoot = path.resolve(petsDir);
      const resolvedTarget = path.resolve(target);
      if (!resolvedTarget.startsWith(resolvedRoot + path.sep)) return false;
      if (!fs.existsSync(resolvedTarget)) return false;
      try {
        const w = subWatchers.get(slug);
        if (w) {
          w.close();
          subWatchers.delete(slug);
        }
        fs.rmSync(resolvedTarget, { recursive: true, force: true });
        reloadNow();
        return true;
      } catch {
        return false;
      }
    },
  });

  syncWatchers();

  let floatProvider: {
    emit(name: "action", data: { readonly type: string; readonly value?: string; readonly x?: number; readonly y?: number }, window?: number): void;
    dispose(): void;
  } | null = null;

  const floating = createFloatingPetController({
    onAction: (action, targetWindowId) => {
      floatProvider?.emit("action", action, targetWindowId);
    },
    focusOwnerWindow: (windowId) => {
      const target =
        (windowId !== null ? ctx.windows.get(windowId) : undefined) ??
        ctx.windows.focused() ??
        ctx.windows.list()[0];
      if (!target || target.isDestroyed()) return;
      try {
        if (target.isMinimized()) target.restore();
        target.show();
        target.focus();
      } catch {
        // ignore
      }
    },
    log: (level, message, data) => {
      ctx.log.write(level, message, data);
    },
  });

  floatProvider = ctx.provide(FloatingPetIpc, {
    sync: (input, caller) => floating.sync(input, caller.window),
    resetPosition: () => floating.resetPosition(),
    hide: () => floating.hide(),
  });

  const stopWinClose = ctx.windows.on("close", () => {
    // If all OpenCode desktop windows are closing, close the floating pet too so it never lingers.
    setTimeout(() => {
      const alive = ctx.windows.list().filter((w) => !w.isDestroyed());
      if (alive.length === 0) {
        floating.hide();
      }
    }, 100);
  });

  return () => {
    stopWinClose();
    floating.dispose();
    floatProvider?.dispose();
    if (debounceTimer) clearTimeout(debounceTimer);
    try {
      rootWatcher?.close();
    } catch {
      // ignore
    }
    rootWatcher = null;
    closeSubWatchers();
    provider?.dispose();
  };
};
