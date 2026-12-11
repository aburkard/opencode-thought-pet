import { Match, Show, Switch, createEffect, createMemo, createUniqueId } from "solid-js";
import { sanitizeCustomSvg, type CustomPetPack } from "../core/custom-pets.js";
import type { MoodId, PetId } from "../core/types.js";
import { GoldieBody, IncogBody, SparkyBody } from "./sprites/cast-a.js";
import { ChomperBody, GlueyBody, NoogBody, SunsetBody } from "./sprites/cast-b.js";

export interface PetSpriteProps {
  readonly character: PetId;
  readonly mood: MoodId;
  readonly poked?: boolean;
  readonly customPack?: CustomPetPack;
  readonly svgRef?: (el: SVGSVGElement) => void;
}

const INK = "#0d1017";

function CustomSvgSprite(props: {
  readonly pack: CustomPetPack;
  readonly mood: MoodId;
  readonly poked?: boolean;
  readonly uid: string;
  readonly svgRef?: (el: SVGSVGElement) => void;
}) {
  let hostEl: HTMLDivElement | undefined;

  const sanitized = createMemo(() => {
    const raw = props.pack.svgs[props.mood] ?? props.pack.svgs.idle ?? "";
    return sanitizeCustomSvg(raw, props.uid, {
      mood: props.mood,
      poked: props.poked,
    });
  });

  createEffect(() => {
    sanitized();
    const svg = hostEl?.querySelector("svg") as SVGSVGElement | null | undefined;
    if (svg && props.svgRef) {
      props.svgRef(svg);
    }
  });

  return (
    <div
      ref={hostEl}
      class="tp-custom-host"
      innerHTML={sanitized() ?? ""}
    />
  );
}

export function PetSprite(props: PetSpriteProps) {
  const uid = createUniqueId();
  return (
    <Show
      when={props.customPack}
      fallback={
        <svg
          ref={props.svgRef}
          class="tp-svg"
          data-char={props.character}
          data-mood={props.mood}
          data-poked={props.poked ? "true" : "false"}
          viewBox="0 0 140 140"
          aria-hidden="true"
        >
          <Show
            when={props.character === "sunset"}
            fallback={<ellipse cx="70" cy="129" rx="36" ry="5.5" fill="rgba(0,0,0,0.3)" />}
          >
            <ellipse cx="70" cy="126" rx="44" ry="8" fill="#27272a" stroke={INK} stroke-width="2" />
          </Show>
          <Switch fallback={<GoldieBody mood={props.mood} uid={uid} />}>
            <Match when={props.character === "goldie"}>
              <GoldieBody mood={props.mood} uid={uid} />
            </Match>
            <Match when={props.character === "sparky"}>
              <SparkyBody mood={props.mood} uid={uid} />
            </Match>
            <Match when={props.character === "incog"}>
              <IncogBody mood={props.mood} uid={uid} />
            </Match>
            <Match when={props.character === "sunset"}>
              <SunsetBody mood={props.mood} uid={uid} />
            </Match>
            <Match when={props.character === "noog"}>
              <NoogBody mood={props.mood} uid={uid} />
            </Match>
            <Match when={props.character === "gluey"}>
              <GlueyBody mood={props.mood} uid={uid} />
            </Match>
            <Match when={props.character === "chomper"}>
              <ChomperBody mood={props.mood} uid={uid} />
            </Match>
          </Switch>
        </svg>
      }
    >
      {(pack) => (
        <CustomSvgSprite
          pack={pack()}
          mood={props.mood}
          poked={props.poked}
          uid={uid}
          svgRef={props.svgRef}
        />
      )}
    </Show>
  );
}
