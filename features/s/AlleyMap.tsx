"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import type { LngLatBoundsLike, Map as MapLibre } from "maplibre-gl";
import { alleyById, alleys, devices, shops, type Device } from "@/entities/bonseon/data";
import { NaverMap } from "@/shared/NaverMap";
import s from "./s.module.css";

type LngLat = [number, number];
const toLngLat = ([lat, lng]: [number, number]): LngLat => [lng, lat];
/** 서울 위도에서 경도 1도는 위도 1도의 약 0.79배 길이 */
const LNG_SCALE = Math.cos((37.66 * Math.PI) / 180);

/** 골목 선 위 t(0~1) 지점 */
function along(path: [number, number][], t: number): LngLat {
  const pts = path.map(toLngLat);
  const seg = pts.slice(1).map((p, i) => Math.hypot((p[0] - pts[i][0]) * LNG_SCALE, p[1] - pts[i][1]));
  let d = t * seg.reduce((a, b) => a + b, 0);
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const r = seg[i] ? Math.min(1, d / seg[i]) : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r];
    }
    d -= seg[i];
  }
  return pts[0];
}

export function devicePoint(d: Device) {
  const alley = alleyById(d.alleyId)!;
  return along(alley.path, d.positionM / alley.lengthM);
}

function bounds(path: [number, number][]): LngLatBoundsLike {
  const lng = path.map((p) => p[1]);
  const lat = path.map((p) => p[0]);
  return [Math.min(...lng), Math.min(...lat), Math.max(...lng), Math.max(...lat)];
}

const geo = {
  alleys: {
    type: "FeatureCollection" as const,
    features: alleys.map((a) => ({ type: "Feature" as const, properties: { id: a.id }, geometry: { type: "LineString" as const, coordinates: a.path.map(toLngLat) } })),
  },
  devices: {
    type: "FeatureCollection" as const,
    features: devices.map((d) => ({ type: "Feature" as const, properties: { id: d.alleyId }, geometry: { type: "Point" as const, coordinates: devicePoint(d) } })),
  },
  // 가게는 실제 위치(카카오맵)
  shops: {
    type: "FeatureCollection" as const,
    features: shops.map((sh) => ({ type: "Feature" as const, properties: { id: sh.alleyId }, geometry: { type: "Point" as const, coordinates: [sh.lng, sh.lat] } })),
  },
};
// 가게가 골목에서 250m까지 떨어져 있어 범위에 가게도 넣는다
const withShops = (id: string) => [...alleyById(id)!.path, ...shops.filter((sh) => sh.alleyId === id).map((sh) => [sh.lat, sh.lng] as [number, number])];
const allBounds = bounds(alleys.flatMap((a) => withShops(a.id)));

const pins = [
  ...geo.devices.features.map(({ geometry: { coordinates: [lng, lat] }, properties }, i) => ({
    id: devices[i].id, alleyId: properties.id, kind: "device" as const,
    at: [lat, lng] as [number, number], label: `${devices[i].no}번 장비`,
  })),
  ...geo.shops.features.map(({ geometry: { coordinates: [lng, lat] }, properties }, i) => ({
    id: shops[i].id, alleyId: properties.id, kind: "shop" as const,
    at: [lat, lng] as [number, number], label: shops[i].name,
  })),
];

type Props = { selected: string; onSelect: (id: string) => void };

export function AlleyMap(props: Props) {
  return (
    <NaverMap
      lines={alleys}
      points={pins}
      active={props.selected}
      onPick={props.onSelect}
      focusSelection
      className={s.map}
      label="테마길 지도"
      fallback={<OpenMap {...props} />}
    />
  );
}

/** 테마길 5곳 지도. OpenStreetMap 바탕에 골목 선·장비 점·가게 점. 선을 누르면 onSelect */
function OpenMap({ selected, onSelect }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibre | null>(null);
  const latest = useRef({ selected, onSelect });
  useEffect(() => {
    latest.current = { selected, onSelect };
  });

  useEffect(() => {
    let alive = true;
    let instance: MapLibre | undefined;
    import("maplibre-gl").then(({ Map, NavigationControl, AttributionControl }) => {
      if (!alive || !box.current) return;
      const css = getComputedStyle(document.documentElement);
      const color = (name: string) => css.getPropertyValue(name).trim();
      instance = new Map({
        container: box.current,
        style: {
          version: 8,
          sources: {
            osm: {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              maxzoom: 19,
              attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> 기여자',
            },
          },
          layers: [{ id: "osm", type: "raster", source: "osm" }],
        },
        bounds: allBounds,
        fitBoundsOptions: { padding: { top: 32, bottom: 32, left: 32, right: 56 } },
        attributionControl: false,
        cooperativeGestures: true,
        locale: {
          "CooperativeGesturesHandler.WindowsHelpText": "Ctrl 키를 누른 채 굴리면 지도를 확대합니다",
          "CooperativeGesturesHandler.MacHelpText": "⌘ 키를 누른 채 굴리면 지도를 확대합니다",
          "CooperativeGesturesHandler.MobileHelpText": "두 손가락으로 지도를 움직입니다",
          "NavigationControl.ZoomIn": "확대",
          "NavigationControl.ZoomOut": "축소",
        },
      });
      instance.addControl(new AttributionControl({ compact: false }), "bottom-right");
      instance.addControl(new NavigationControl({ showCompass: false }), "top-right");
      const m = instance;
      // 바탕 타일을 기다리지 않고 틀이 준비되면 바로 선을 그린다
      m.once("style.load", () => {
        const main = color("--primary-3");
        m.addSource("alleys", { type: "geojson", data: geo.alleys });
        m.addSource("devices", { type: "geojson", data: geo.devices });
        m.addSource("shops", { type: "geojson", data: geo.shops });
        m.addLayer({ id: "alley-line", type: "line", source: "alleys", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": main } });
        m.addLayer({ id: "alley-hit", type: "line", source: "alleys", paint: { "line-color": main, "line-width": 28, "line-opacity": 0 } });
        m.addLayer({ id: "device", type: "circle", source: "devices", paint: { "circle-color": color("--bg-1"), "circle-stroke-color": color("--primary-4"), "circle-stroke-width": 2 } });
        m.addLayer({ id: "shop", type: "circle", source: "shops", paint: { "circle-radius": 7, "circle-color": color("--font-1"), "circle-stroke-color": color("--bg-1"), "circle-stroke-width": 2 } });
        for (const layer of ["alley-hit", "device", "shop"]) {
          m.on("click", layer, (e) => {
            const id = e.features?.[0]?.properties?.id;
            if (typeof id === "string") latest.current.onSelect(id);
          });
          m.on("mouseenter", layer, () => (m.getCanvas().style.cursor = "pointer"));
          m.on("mouseleave", layer, () => (m.getCanvas().style.cursor = ""));
        }
        map.current = m;
        paint(m, latest.current.selected, false);
      });
    });
    return () => {
      alive = false;
      map.current = null;
      instance?.remove();
    };
  }, []);

  useEffect(() => {
    if (map.current) paint(map.current, selected, true);
  }, [selected]);

  return <div ref={box} className={s.map} role="region" aria-label="테마길 지도" />;
}

/** 고른 골목만 진하게, 그 골목으로 화면 이동 */
function paint(m: MapLibre, id: string, move: boolean) {
  const sel: ["==", ["get", string], string] = ["==", ["get", "id"], id];
  m.setPaintProperty("alley-line", "line-width", ["case", sel, 7, 4]);
  m.setPaintProperty("alley-line", "line-opacity", ["case", sel, 1, 0.45]);
  // 다른 골목의 장비·가게 점은 감춘다(전체 보기에서 겹쳐 보이지 않게)
  m.setFilter("device", sel);
  m.setFilter("shop", sel);
  m.setPaintProperty("device", "circle-radius", 4);
  if (move) m.fitBounds(bounds(withShops(id)), { padding: 56, maxZoom: 17.5, duration: 600 });
}
