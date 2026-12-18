"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import type { Map as MlMap, PositionAnchor, RasterLayerSpecification, RasterSourceSpecification } from "maplibre-gl";
import { NaverMap } from "@/shared/NaverMap";
import { pointAlong } from "./geo";
import s from "./admin.module.css";

/** 바탕 지도: OpenStreetMap 타일을 흑백으로 흐리게. 서울시 지도 두 곳이 같이 쓴다 */
export const osmSource: RasterSourceSpecification = {
  type: "raster",
  tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
  tileSize: 256,
  maxzoom: 19,
  attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> 기여자',
};
export const osmLayer: RasterLayerSpecification = {
  id: "osm", type: "raster", source: "osm",
  paint: { "raster-saturation": -1, "raster-opacity": 0.7, "raster-brightness-min": 0.3, "raster-contrast": -0.15 },
};

export type MapLine = { id: string; name: string; path: [number, number][] };
export type MapPoint = { id: string; at: [number, number]; kind: "device" | "shop"; label: string };

/**
 * 골목 선 지도. 바탕은 OpenStreetMap 타일(흑백), 선·점 색은 tokens.css 변수에서 읽는다.
 * 골목 이름은 선 옆 글자(동그라미 없음), 마우스를 올린 골목만 진한 알약으로 바뀌고 나머지는 흐려진다.
 * lines·points는 처음 그릴 때만 읽으므로 부모에서 모듈 상수나 useMemo로 고정해 넘긴다.
 */
type Props = {
  lines: MapLine[];
  points?: MapPoint[];
  /** 굵게 보일 골목 ID */
  active?: string;
  /** 골목 선이나 이름을 눌렀을 때 */
  onPick?: (id: string) => void;
  /** 화면 읽기용 지도 설명 */
  label: string;
  /** 선 옆에 골목 이름을 띄울지. 골목 하나만 보는 상세 화면은 제목이 이름이라 끈다 */
  names?: boolean;
};

export function AlleyMap(props: Props) {
  return <NaverMap {...props} className={s.map} names={props.names ?? true} fallback={<OpenMap {...props} />} />;
}

function OpenMap({ lines, points, active, onPick, label, names = true }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const pins = useRef(new Map<string, HTMLElement>());
  const pick = useRef(onPick);
  const activeRef = useRef(active);

  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  useEffect(() => {
    let cancelled = false;
    const markers = pins.current;
    import("maplibre-gl").then((ml) => {
      if (cancelled || !box.current) return;
      const css = getComputedStyle(document.documentElement);
      const v = (name: string) => css.getPropertyValue(name).trim();
      const all = [...lines.flatMap((l) => l.path), ...(points ?? []).map((p) => p.at)];
      const lats = all.map((p) => p[0]);
      const lngs = all.map((p) => p[1]);
      const bounds: [[number, number], [number, number]] = [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]];
      const m = new ml.Map({
        container: box.current,
        bounds,
        fitBoundsOptions: { padding: PAD, maxZoom: 18 },
        scrollZoom: false,
        dragRotate: false,
        touchPitch: false,
        attributionControl: { compact: false },
        style: {
          version: 8,
          sources: {
            osm: osmSource,
            lines: {
              type: "geojson",
              data: {
                type: "FeatureCollection",
                features: lines.map((l) => ({
                  type: "Feature",
                  properties: { id: l.id },
                  geometry: { type: "LineString", coordinates: l.path.map(([lat, lng]) => [lng, lat]) },
                })),
              },
            },
            points: {
              type: "geojson",
              data: {
                type: "FeatureCollection",
                features: (points ?? [])
                  .filter((p) => p.kind === "device")
                  .map((p) => ({ type: "Feature", properties: { id: p.id }, geometry: { type: "Point", coordinates: [p.at[1], p.at[0]] } })),
              },
            },
          },
          layers: [
            { id: "bg", type: "background", paint: { "background-color": v("--bg-2") } },
            osmLayer,
            { id: "halo", type: "line", source: "lines", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": v("--bg-1"), "line-width": 11 } },
            { id: "line", type: "line", source: "lines", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": v("--primary-3"), "line-width": 6 } },
            { id: "device", type: "circle", source: "points", paint: { "circle-radius": 5, "circle-color": v("--bg-1"), "circle-stroke-color": v("--primary-5"), "circle-stroke-width": 2.5 } },
          ],
        },
      });
      m.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
      m.on("click", "line", (e) => {
        const id = e.features?.[0]?.properties?.id;
        if (id) pick.current?.(String(id));
      });
      m.on("mouseenter", "line", () => (m.getCanvas().style.cursor = pick.current ? "pointer" : ""));
      m.on("mouseleave", "line", () => (m.getCanvas().style.cursor = ""));

      for (const l of names ? lines : []) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = s.lineLabel;
        el.textContent = l.name;
        el.addEventListener("click", () => pick.current?.(l.id));
        const [lat, lng] = pointAlong(l.path, 0.5);
        new ml.Marker({ element: el, ...labelPlace(l, lines) }).setLngLat([lng, lat]).addTo(m);
        el.setAttribute("aria-label", `${l.name} 상세 보기`); // Marker가 넣는 "Map marker"를 덮어쓴다
        markers.set(l.id, el);
      }
      for (const p of points ?? []) {
        if (p.kind !== "shop") continue;
        const el = document.createElement("span");
        el.className = s.shopPin;
        el.textContent = p.label;
        new ml.Marker({ element: el, anchor: "bottom", offset: [0, -8] }).setLngLat([p.at[1], p.at[0]]).addTo(m);
      }
      m.on("load", () => {
        paintActive(m, markers, activeRef.current);
        fitLabels(m, bounds, markers);
      });
      map.current = m;
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      markers.clear();
    };
  }, [lines, points, names]);

  useEffect(() => {
    activeRef.current = active;
    const m = map.current;
    if (m?.loaded()) paintActive(m, pins.current, active);
  }, [active]);

  return <div ref={box} className={s.map} role="region" aria-label={label} />;
}

function paintActive(m: MlMap, pins: Map<string, HTMLElement>, active?: string) {
  const on = ["==", ["get", "id"], active ?? ""];
  m.setPaintProperty("line", "line-width", active ? ["case", on, 9, 5] : 6);
  m.setPaintProperty("line", "line-opacity", active ? ["case", on, 1, 0.4] : 1);
  m.getContainer().toggleAttribute("data-picking", !!active);
  for (const [id, el] of pins) el.toggleAttribute("data-active", id === active);
}

const PAD = 56;

/** 지도 밖으로 삐져나간 이름표만큼 그쪽 여백을 늘려 다시 맞춘다(좁은 화면에서 이름이 잘리지 않게). 몇 번 되풀이하면 자리 잡는다 */
function fitLabels(m: MlMap, bounds: [[number, number], [number, number]], labels: Map<string, HTMLElement>) {
  const pad = { top: PAD, right: PAD, bottom: PAD, left: PAD };
  for (let round = 0; round < 3; round++) {
    const box = m.getContainer().getBoundingClientRect();
    let moved = false;
    for (const el of labels.values()) {
      const r = el.getBoundingClientRect();
      const over = { left: box.left + 12 - r.left, right: r.right - box.right + 12, top: box.top + 12 - r.top, bottom: r.bottom - box.bottom + 12 };
      for (const side of ["left", "right", "top", "bottom"] as const) {
        if (over[side] > 0) {
          pad[side] += over[side];
          moved = true;
        }
      }
    }
    if (!moved || pad.left + pad.right > box.width - 40 || pad.top + pad.bottom > box.height - 40) return;
    m.fitBounds(bounds, { padding: pad, maxZoom: 18, animate: false });
  }
}

/** 이름을 선과 직각 방향, 가장 가까운 다른 골목의 반대쪽으로 12px 민다. 미는 방향의 반대가 anchor */
const ANCHORS: PositionAnchor[] = ["left", "bottom-left", "bottom", "bottom-right", "right", "top-right", "top", "top-left"];

function labelPlace(line: MapLine, lines: MapLine[]): { anchor: PositionAnchor; offset: [number, number] } {
  const xy = ([lat, lng]: [number, number]) => [lng * Math.cos((lat * Math.PI) / 180), lat];
  const [mx, my] = xy(pointAlong(line.path, 0.5));
  const [ax, ay] = xy(line.path[0]);
  const [bx, by] = xy(line.path.at(-1)!);
  let n = [ay - by, bx - ax]; // 선 방향에 직각
  const near = lines
    .filter((o) => o.id !== line.id)
    .map((o) => xy(pointAlong(o.path, 0.5)))
    .sort((p, q) => Math.hypot(p[0] - mx, p[1] - my) - Math.hypot(q[0] - mx, q[1] - my))[0];
  if (near && n[0] * (mx - near[0]) + n[1] * (my - near[1]) < 0) n = [-n[0], -n[1]];
  const len = Math.hypot(n[0], n[1]) || 1;
  const [ux, uy] = [n[0] / len, n[1] / len];
  const sector = (Math.round(Math.atan2(uy, ux) / (Math.PI / 4)) + 8) % 8;
  return { anchor: ANCHORS[sector], offset: [ux * 12, -uy * 12] };
}
