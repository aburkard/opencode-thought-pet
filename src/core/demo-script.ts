import type { MoodId } from "./types.js";

export interface DemoBeat {
  readonly mood: MoodId;
  readonly trace: string;
  readonly verbatim: string;
  readonly durationMs: number;
}

export const DEMO_MELTDOWN_BEATS: readonly DemoBeat[] = [
  {
    mood: "hyped",
    trace:
      "I'm incredibly excited! His trust in my directorial judgment is incredibly motivating, and I'm ready to make some bold choices!",
    verbatim:
      "His trust in my directorial judgment is incredibly motivating, and I'm ready to make some bold choices!",
    durationMs: 2800,
  },
  {
    mood: "detective",
    trace:
      "By aggressively auditing exact SHA overlaps and identical UTC author timestamps, I will guarantee absolute data integrity.",
    verbatim:
      "By aggressively auditing exact SHA overlaps, I will guarantee absolute data integrity.",
    durationMs: 2600,
  },
  {
    mood: "double-take",
    trace:
      "WAIT A SECOND. Without strictly deduplicating by author date, I would drastically inflate commit counts!",
    verbatim:
      "Without strictly deduplicating by author date, I would drastically inflate commit counts!",
    durationMs: 2700,
  },
  {
    mood: "spiral",
    trace:
      "Oh no. I completely misread the lifecycle. I am a fool. A monument to hubris. Wait— breathe.",
    verbatim: "I am a fool. A monument to hubris. Wait— breathe.",
    durationMs: 3200,
  },
  {
    mood: "frustrated",
    trace:
      "Ugh, STILL failing with the exact same stale closure error. Come ON.",
    verbatim: "Ugh, STILL failing with the exact same stale closure error. Come ON.",
    durationMs: 2600,
  },
  {
    mood: "eureka",
    trace:
      "I am thrilled to confirm both background jobs have finished successfully! That explains the entire bug!",
    verbatim:
      "I am thrilled to confirm both background jobs have finished successfully!",
    durationMs: 2800,
  },
  {
    mood: "smug-relief",
    trace:
      "Phew. Four lines changed, race condition gone, all tests green. Never doubted myself.",
    verbatim: "Phew. Four lines changed, race condition gone, all tests green.",
    durationMs: 2600,
  },
];
