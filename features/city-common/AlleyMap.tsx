"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import type { Map as MlMap } from "maplibre-gl";
import s from "./city.module.css";

export type MapLine = { id: string; no: number; name: string; path: [number, number][] };
export type MapPoint = { id: string; at: [number, number]; kind: "device" | "shop"; label: string };

/**
 * 골목 선 지도. 바탕은 OpenStreetMap 타일(흑백), 선·점 색은 tokens.css 변수에서 읽는다.
 * lines·points는 처음 그릴 때만 읽으므로 부모에서 모듈 상수나 useMemo로 고정해 넘긴다.
 */
export function AlleyMap({ lines, points, active, onPick, label }: {
  lines: MapLine[];
  points?: MapPoint[];
  /** 굵게 보일 골목 ID */
  active?: string;
  /** 골목 선이나 번호를 눌렀을 때 */
  onPick?: (id: string) => void;
  /** 화면 읽기용 지도 설명 */
  label: string;
}) {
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
      const m = new ml.Map({
        container: box.current,
        bounds: [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
        fitBoundsOptions: { padding: 56, maxZoom: 18 },
        scrollZoom: false,
        dragRotate: false,
        touchPitch: false,
        attributionControl: { compact: false },
        style: {
          version: 8,
          sources: {
            osm: {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              maxzoom: 19,
              attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> 기여자',
            },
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
            { id: "osm", type: "raster", source: "osm", paint: { "raster-saturation": -1, "raster-opacity": 0.6 } },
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

      for (const l of lines) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = s.pin;
        el.textContent = String(l.no);
        el.setAttribute("aria-label", `${l.no}. ${l.name}`);
        el.addEventListener("click", () => pick.current?.(l.id));
        // 번호는 골목 시작점 위에 세워 짧은 골목 선을 가리지 않게 한다
        const [lat, lng] = l.path[0];
        new ml.Marker({ element: el, anchor: "bottom", offset: [0, -4] }).setLngLat([lng, lat]).addTo(m);
        markers.set(l.id, el);
      }
      for (const p of points ?? []) {
        if (p.kind !== "shop") continue;
        const el = document.createElement("span");
        el.className = s.shopPin;
        el.textContent = p.label;
        new ml.Marker({ element: el, anchor: "bottom", offset: [0, -8] }).setLngLat([p.at[1], p.at[0]]).addTo(m);
      }
      m.on("load", () => paintActive(m, markers, activeRef.current));
      map.current = m;
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      markers.clear();
    };
  }, [lines, points]);

  useEffect(() => {
    activeRef.current = active;
    const m = map.current;
    if (m?.loaded()) paintActive(m, pins.current, active);
  }, [active]);

  return <div ref={box} className={s.map} role="region" aria-label={label} />;
}

function paintActive(m: MlMap, pins: Map<string, HTMLElement>, active?: string) {
  m.setPaintProperty("line", "line-width", active ? ["case", ["==", ["get", "id"], active], 9, 5] : 6);
  for (const [id, el] of pins) el.toggleAttribute("data-active", id === active);
}
