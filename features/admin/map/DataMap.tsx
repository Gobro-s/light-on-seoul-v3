"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { ExpressionSpecification, LngLatBoundsLike, Map as MlMap, PaddingOptions } from "maplibre-gl";
import { Dropdown, Icon, Tag, type IconName } from "@/shared/ui";
import { alleySource } from "@/entities/bonseon/data";
import {
  candidates, criteria, publicZones, rankCandidates, routeSegs, safetyOf, scoreOf, type Candidate, type Criterion,
} from "@/entities/bonseon/publicData";
import { osmLayer, osmSource } from "@/features/admin/common/AlleyMap";
import { pointAlong } from "@/features/admin/common/geo";
import { authError, clientId, loadMaps, type MapView, type Overlay } from "@/shared/NaverMap";
import s from "@/features/admin/common/admin.module.css";
import type { Crowd, OpenData } from "./api/openData";

/** 켜고 끄는 공공데이터 범주. ids는 그 범주가 켜고 끄는 지도 층 */
const LAYERS = [
  { key: "alley", label: "골목상권", icon: "가게", ids: ["alley-fill", "alley-line"] },
  { key: "market", label: "전통시장", icon: "시장", ids: ["market-fill", "market-line"] },
  { key: "route", label: "안심귀갓길", icon: "귀갓길", ids: ["route-halo", "route-line"] },
  { key: "night", label: "야간 점포", icon: "야간", ids: ["night"] },
  { key: "light", label: "가로등", icon: "조명", ids: ["light"] },
  { key: "crowd", label: "혼잡도", icon: "마이", ids: [] },
  { key: "safety", label: "CCTV·안심벨", icon: "CCTV", ids: [] },
  { key: "rank", label: "우선순위", icon: "순위", ids: [] },
] as const satisfies readonly { key: string; label: string; icon: IconName; ids: readonly string[] }[];
type LayerKey = (typeof LAYERS)[number]["key"];

/** 순위 묶음: 1~3위, 4~6위, 7위 아래 */
const tierOf = (i: number) => (i < 3 ? 1 : i < 6 ? 2 : 3);
const ll = ([lat, lng]: [number, number]): [number, number] => [lng, lat];
/** 번호를 찍는 자리: 가장 긴 구간의 가운데 */
const midOf = (c: Candidate) => pointAlong(c.segs.reduce((a, b) => (b.lengthM > a.lengthM ? b : a)).path, 0.5);

function boundsOf(points: [number, number][]): LngLatBoundsLike {
  const lats = points.map((p) => p[0]);
  const lngs = points.map((p) => p[1]);
  return [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]];
}
const ALL_POINTS = publicZones.flatMap((z) => z.ring);
const ALL = boundsOf(ALL_POINTS);

/** 네이버 지도에 올린 것들. 범주별 층과 귀갓길 선(색·굵기를 바꿈) */
type Naver = {
  view: MapView;
  layers: Record<LayerKey, Overlay[]>;
  routes: { street: string; line: Overlay }[];
  fit: (points: [number, number][]) => void;
};

/** 지도 위 HTML 표시: 크기 0 칸 안에서 transform으로 자리를 맞춘다(네이버 표시는 고정 anchor만 받음) */
function anchored(el: HTMLElement, transform: string) {
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:relative;width:0;height:0";
  el.style.position = "absolute";
  el.style.left = "0";
  el.style.top = "0";
  el.style.transform = transform;
  wrap.appendChild(el);
  return wrap;
}

function valueOf(c: Candidate, by: Criterion) {
  if (by === "night") return `${c.nightStores}곳`;
  if (by === "length") return `${c.lengthM}m`;
  if (by === "safety") return `${safetyOf(c)}개`;
  return `${scoreOf(c, by)}점`;
}

/** 같은 골목을 다시 누르면 고르기를 푼다 */
const flip = (street: string) => (p?: string) => (p === street ? undefined : street);

const swatch = (color: string) => ({ "--c": `var(${color})` }) as CSSProperties;

/** 1-2 테마길 고르기: 공공데이터 범주를 지도에 켜고 끄며 후보 골목 우선순위를 본다.
 *  open: 서울 열린데이터 OpenAPI(가로등·보안등·점포 수). 늦게 오거나 실패(null)해도 지도는 조사 자료로 먼저 그린다 */
export function DataMap({ open, crowd }: { open: Promise<OpenData | null>; crowd: Promise<Crowd[] | null> }) {
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDetailsElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const map = useRef<MlMap | null>(null);
  const pins = useRef(new Map<string, HTMLButtonElement>());
  const badges = useRef(new Map<string, HTMLElement>());
  const padding = useRef<Required<PaddingOptions>>({ top: 40, right: 40, bottom: 40, left: 40 });
  const naver = useRef<Naver | null>(null);
  // 네이버 지도가 기본, 키가 없거나 인증·연결이 안 되면 OpenStreetMap
  const [engine, setEngine] = useState<"naver" | "osm">(clientId ? "naver" : "osm");
  const [ready, setReady] = useState(false);
  const [on, setOn] = useState<Record<LayerKey, boolean>>({ alley: true, market: true, route: true, night: false, light: true, crowd: true, safety: false, rank: true });
  const [api, setApi] = useState<OpenData | null>(null);
  const [now, setNow] = useState<Crowd[] | null>(null);
  const crowdEls = useRef<HTMLElement[]>([]);
  useEffect(() => {
    open.then(setApi, () => {});
    crowd.then(setNow, () => {});
  }, [open, crowd]);
  const [by, setBy] = useState<Criterion>("total");
  const [pick, setPick] = useState<string>();
  const ranked = useMemo(() => rankCandidates(by), [by]);

  useEffect(() => {
    if (engine !== "naver") return;
    let cancelled = false;
    let view: MapView | undefined;
    const pinEls = pins.current;
    const badgeEls = badges.current;
    const toOsm = () => { if (!cancelled) setEngine("osm"); };
    window.addEventListener(authError, toOsm);
    let observer: ResizeObserver | undefined;
    loadMaps().then((api) => {
      const host = box.current;
      if (cancelled || !host) return;
      const css = getComputedStyle(document.documentElement);
      const v = (name: string) => css.getPropertyValue(name).trim();
      const p = panel.current;
      if (p?.open && getComputedStyle(p).position === "absolute") padding.current.left = p.offsetWidth + 36;
      const at = ([lat, lng]: [number, number]) => new api.LatLng(lat, lng);
      const map = new api.Map(host, { center: at(ALL_POINTS[0]), zoom: 15, zoomControl: true, zoomControlOptions: { position: api.Position.TOP_RIGHT }, scrollWheel: false }); // 왼쪽 위는 공공데이터 칸
      view = map;
      const fit = (points: [number, number][]) => {
        const b = new api.LatLngBounds();
        points.forEach((pt) => b.extend(at(pt)));
        map.fitBounds(b, padding.current);
        if (map.getZoom() > 17) map.setZoom(17);
      };
      const zone = (kind: "골목상권" | "전통시장", color: string, opacity: number) =>
        publicZones.filter((z) => z.kind === kind).map((z) => new api.Polygon({
          map, paths: [z.ring.map(at)], fillColor: color, fillOpacity: opacity, strokeColor: color, strokeWeight: 1.5, strokeOpacity: 0.8, clickable: false,
        }));
      const night = publicZones.map((z) => {
        const r = 4 + (z.nightStores * 18) / 111; // OpenStreetMap 쪽과 같은 크기(0곳 4px ~ 111곳 22px)
        const dot = document.createElement("span");
        dot.style.cssText = `display:block;width:${r * 2}px;height:${r * 2}px;border-radius:50%;background:color-mix(in srgb, var(--map-night) 45%, transparent);border:1.5px solid var(--map-night)`;
        return new api.Marker({ position: at(z.at), clickable: false, icon: { content: dot, anchor: new api.Point(r, r) } });
      });
      const round = { strokeLineCap: "round", strokeLineJoin: "round" };
      const halos = routeSegs.map((sg) => new api.Polyline({ map, path: sg.path.map(at), strokeColor: v("--bg-1"), strokeWeight: 10, ...round }));
      const routes = routeSegs.map((sg) => {
        const line = new api.Polyline({ map, path: sg.path.map(at), strokeColor: v("--primary-3"), strokeWeight: 5, clickable: true, ...round });
        api.Event.addListener(line, "click", () => setPick(flip(sg.street)));
        return { street: sg.street, line };
      });
      const pinsOn: Overlay[] = [];
      const badgesOn: Overlay[] = [];
      for (const c of candidates) {
        const pos = at(midOf(c));
        const pin = document.createElement("button");
        pin.type = "button";
        pin.className = s.rankPin;
        pin.addEventListener("click", () => setPick(flip(c.street)));
        pinsOn.push(new api.Marker({ map, position: pos, icon: { content: anchored(pin, "translate(-50%, calc(-100% - 6px))"), anchor: new api.Point(0, 0) } }));
        pinEls.set(c.street, pin);
        const badge = document.createElement("span");
        badge.className = s.safetyTag;
        badge.textContent = `${c.cctv}·${c.bells ?? "-"}`;
        badge.setAttribute("aria-label", `${c.street} CCTV ${c.cctv}대, 안심벨 ${c.bells ?? "자료 없음"}`);
        badgesOn.push(new api.Marker({ map, position: pos, icon: { content: anchored(badge, "translate(-50%, 6px)"), anchor: new api.Point(0, 0) } }));
        badgeEls.set(c.street, badge);
      }
      naver.current = {
        view: map,
        layers: {
          alley: zone("골목상권", v("--map-alley"), 0.16), market: zone("전통시장", v("--map-market"), 0.18),
          route: [...halos, ...routes.map((r) => r.line)], night, light: [], crowd: [], safety: badgesOn, rank: pinsOn,
        },
        routes,
        fit,
      };
      fit(ALL_POINTS);
      observer = new ResizeObserver(() => {
        if (!host.clientWidth || !host.clientHeight) return;
        map.setSize(new api.Size(host.clientWidth, host.clientHeight));
        fit(ALL_POINTS);
      });
      observer.observe(host);
      setReady(true);
    }).catch(toOsm);
    return () => {
      cancelled = true;
      window.removeEventListener(authError, toOsm);
      observer?.disconnect();
      naver.current = null;
      setReady(false);
      pinEls.clear();
      badgeEls.clear();
      try {
        view?.destroy(); // 네이버 스크립트가 정리 중 자체 오류를 던질 때가 있다(shared/NaverMap과 같음)
      } catch {}
    };
  }, [engine]);

  useEffect(() => {
    if (engine !== "osm") return;
    let cancelled = false;
    const pinEls = pins.current;
    const badgeEls = badges.current;
    import("maplibre-gl").then((ml) => {
      if (cancelled || !box.current) return;
      const css = getComputedStyle(document.documentElement);
      const v = (name: string) => css.getPropertyValue(name).trim();
      // 펼친 범주 칸이 지도 왼쪽을 덮으면 그만큼 비워 두고 맞춘다
      const p = panel.current;
      if (p?.open && getComputedStyle(p).position === "absolute") padding.current.left = p.offsetWidth + 36;
      const zones = (kind: "골목상권" | "전통시장") => ({
        type: "geojson" as const,
        data: {
          type: "FeatureCollection" as const,
          features: publicZones
            .filter((z) => z.kind === kind)
            .map((z) => ({ type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [z.ring.map(ll)] } })),
        },
      });
      const round = { "line-cap": "round", "line-join": "round" } as const;
      const m = new ml.Map({
        container: box.current,
        bounds: ALL,
        fitBoundsOptions: { padding: padding.current },
        scrollZoom: false,
        dragRotate: false,
        touchPitch: false,
        attributionControl: { compact: false },
        style: {
          version: 8,
          sources: {
            osm: osmSource,
            alley: zones("골목상권"),
            market: zones("전통시장"),
            route: {
              type: "geojson",
              data: {
                type: "FeatureCollection",
                features: routeSegs.map((sg) => ({ type: "Feature", properties: { street: sg.street }, geometry: { type: "LineString", coordinates: sg.path.map(ll) } })),
              },
            },
            night: {
              type: "geojson",
              data: {
                type: "FeatureCollection",
                features: publicZones.map((z) => ({ type: "Feature", properties: { n: z.nightStores }, geometry: { type: "Point", coordinates: ll(z.at) } })),
              },
            },
          },
          layers: [
            { id: "bg", type: "background", paint: { "background-color": v("--bg-2") } },
            osmLayer,
            { id: "alley-fill", type: "fill", source: "alley", paint: { "fill-color": v("--map-alley"), "fill-opacity": 0.16 } },
            { id: "alley-line", type: "line", source: "alley", paint: { "line-color": v("--map-alley"), "line-width": 1.5, "line-opacity": 0.8 } },
            { id: "market-fill", type: "fill", source: "market", paint: { "fill-color": v("--map-market"), "fill-opacity": 0.18 } },
            { id: "market-line", type: "line", source: "market", paint: { "line-color": v("--map-market"), "line-width": 1.5, "line-opacity": 0.8 } },
            {
              id: "night", type: "circle", source: "night",
              paint: {
                "circle-radius": ["interpolate", ["linear"], ["get", "n"], 0, 4, 111, 22],
                "circle-color": v("--map-night"), "circle-opacity": 0.45, "circle-stroke-color": v("--map-night"), "circle-stroke-width": 1.5,
              },
            },
            { id: "route-halo", type: "line", source: "route", layout: round, paint: { "line-color": v("--bg-1"), "line-width": 10 } },
            { id: "route-line", type: "line", source: "route", layout: round, paint: { "line-color": v("--primary-3"), "line-width": 5 } },
          ],
        },
      });
      m.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
      for (const c of candidates) {
        const at = ll(midOf(c));
        const pin = document.createElement("button");
        pin.type = "button";
        pin.className = s.rankPin;
        pin.addEventListener("click", () => setPick(flip(c.street)));
        new ml.Marker({ element: pin, anchor: "bottom", offset: [0, -6] }).setLngLat(at).addTo(m);
        pinEls.set(c.street, pin);
        const badge = document.createElement("span");
        badge.className = s.safetyTag;
        badge.textContent = `${c.cctv}·${c.bells ?? "-"}`; // 붙어 있는 골목끼리 겹치지 않게 숫자만
        new ml.Marker({ element: badge, anchor: "top", offset: [0, 6] }).setLngLat(at).addTo(m);
        badge.setAttribute("aria-label", `${c.street} CCTV ${c.cctv}대, 안심벨 ${c.bells ?? "자료 없음"}`);
        badgeEls.set(c.street, badge);
      }
      m.on("click", "route-line", (e) => {
        const street = e.features?.[0]?.properties?.street;
        if (street) setPick(flip(String(street)));
      });
      m.on("mouseenter", "route-line", () => (m.getCanvas().style.cursor = "pointer"));
      m.on("mouseleave", "route-line", () => (m.getCanvas().style.cursor = ""));
      m.on("load", () => setReady(true));
      map.current = m;
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      setReady(false);
      pinEls.clear();
      badgeEls.clear();
    };
  }, [engine]);

  // 범주 켜고 끄기
  useEffect(() => {
    if (!ready) return;
    const nv = naver.current;
    if (nv) {
      for (const l of LAYERS) for (const o of nv.layers[l.key]) o.setMap(on[l.key] ? nv.view : null);
      return;
    }
    const m = map.current;
    if (!m) return;
    for (const l of LAYERS) for (const id of l.ids) if (m.getLayer(id)) m.setLayoutProperty(id, "visibility", on[l.key] ? "visible" : "none");
    for (const el of pins.current.values()) el.style.display = on.rank ? "" : "none";
    for (const el of badges.current.values()) el.style.display = on.safety ? "" : "none";
    for (const el of crowdEls.current) el.style.display = on.crowd ? "" : "none";
  }, [ready, on]);

  // 가로등 점: API가 오면 한 번 올린다(지도를 다시 만들지 않음). 켜짐은 위 범주 효과가 맞춘다
  useEffect(() => {
    if (!ready || !api) return;
    const nv = naver.current;
    if (nv) {
      loadMaps().then((maps) => {
        if (naver.current !== nv || nv.layers.light.length) return;
        nv.layers.light = api.lights.map(([lat, lng]) => {
          const dot = document.createElement("span");
          dot.style.cssText = "display:block;width:6px;height:6px;border-radius:50%;background:var(--map-light);border:1px solid var(--map-shop)";
          return new maps.Marker({ map: on.light ? nv.view : null, position: new maps.LatLng(lat, lng), clickable: false, icon: { content: dot, anchor: new maps.Point(3, 3) } });
        });
      });
      return;
    }
    const m = map.current;
    if (!m || m.getSource("light")) return;
    const v = getComputedStyle(document.documentElement).getPropertyValue("--map-light").trim();
    const edge = getComputedStyle(document.documentElement).getPropertyValue("--map-shop").trim();
    m.addSource("light", {
      type: "geojson",
      data: { type: "FeatureCollection", features: api.lights.map((p) => ({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: ll(p) } })) },
    });
    m.addLayer(
      { id: "light", type: "circle", source: "light", layout: { visibility: on.light ? "visible" : "none" },
        paint: { "circle-radius": 3, "circle-color": v, "circle-stroke-color": edge, "circle-stroke-width": 1 } },
      "route-halo",
    );
  }, [ready, api]); // eslint-disable-line react-hooks/exhaustive-deps -- 켜짐(on)이 바뀔 때는 범주 효과가 맡는다

  // 실시간 혼잡도 표시: 핫스팟 자리에 "쌍문역 여유" 딱지
  useEffect(() => {
    if (!ready || !now || crowdEls.current.length) return;
    const tags = now.map((c) => {
      const el = document.createElement("span");
      el.className = s.safetyTag;
      el.textContent = `${c.name} ${c.level}`;
      el.setAttribute("aria-label", `${c.name} 실시간 혼잡도 ${c.level}, ${c.min.toLocaleString("ko-KR")}~${c.max.toLocaleString("ko-KR")}명`);
      el.style.display = on.crowd ? "" : "none";
      return { c, el };
    });
    crowdEls.current = tags.map((t) => t.el);
    const nv = naver.current;
    if (nv) {
      loadMaps().then((maps) => {
        nv.layers.crowd = tags.map(({ c, el }) =>
          new maps.Marker({ map: nv.view, position: new maps.LatLng(c.at[0], c.at[1]), clickable: false, icon: { content: anchored(el, "translate(-50%, -50%)"), anchor: new maps.Point(0, 0) } }));
      });
      return;
    }
    const m = map.current;
    if (!m) return;
    import("maplibre-gl").then((ml) => {
      for (const { c, el } of tags) new ml.Marker({ element: el, anchor: "center" }).setLngLat(ll(c.at)).addTo(m);
    });
  }, [ready, now]); // eslint-disable-line react-hooks/exhaustive-deps -- 켜짐(on)이 바뀔 때는 범주 효과가 맡는다

  // 우선순위 번호·선 색, 고른 골목 강조
  useEffect(() => {
    const m = map.current;
    if (!ready || !(m || naver.current)) return;
    ranked.forEach((c, i) => {
      const el = pins.current.get(c.street);
      if (!el) return;
      el.textContent = String(i + 1);
      el.dataset.tier = String(tierOf(i));
      el.toggleAttribute("data-active", c.street === pick);
      el.setAttribute("aria-label", `${i + 1}위 ${c.street}`);
      el.setAttribute("aria-pressed", String(c.street === pick));
    });
    const css = getComputedStyle(document.documentElement);
    const v = (name: string) => css.getPropertyValue(name).trim();
    const nv = naver.current;
    if (nv) {
      const tier = new Map(ranked.map((c, i) => [c.street, tierOf(i)]));
      const colors = [v("--primary-5"), v("--primary-3"), v("--primary-2")];
      for (const { street, line } of nv.routes) {
        const t = on.rank ? tier.get(street) : undefined;
        const picked = street === pick;
        line.setOptions({
          strokeColor: t ? colors[t - 1] : v("--primary-3"),
          strokeWeight: pick && picked ? 9 : t ? [7, 5, 4][t - 1] : 5,
          strokeOpacity: pick && !picked ? 0.35 : 1,
        });
      }
      return;
    }
    const byTier = (vals: [unknown, unknown, unknown], rest: unknown) =>
      (on.rank ? ["match", ["get", "street"], ...ranked.flatMap((c, i) => [c.street, vals[tierOf(i) - 1]]), rest] : rest) as ExpressionSpecification;
    const width = byTier([7, 5, 4], 5);
    const picked = ["==", ["get", "street"], pick ?? ""] as ExpressionSpecification;
    if (!m) return;
    m.setPaintProperty("route-line", "line-color", byTier([v("--primary-5"), v("--primary-3"), v("--primary-2")], v("--primary-3")));
    m.setPaintProperty("route-line", "line-width", pick ? ["case", picked, 9, width] : width);
    m.setPaintProperty("route-line", "line-opacity", pick ? ["case", picked, 1, 0.35] : 1);
  }, [ready, ranked, pick, on.rank]);

  // 고른 골목으로 지도 옮기기
  useEffect(() => {
    const m = map.current;
    const c = candidates.find((x) => x.street === pick);
    if (ready && naver.current) naver.current.fit(c ? c.segs.flatMap((sg) => sg.path) : ALL_POINTS);
    if (!ready || !m) return;
    m.fitBounds(c ? boundsOf(c.segs.flatMap((sg) => sg.path)) : ALL, { padding: padding.current, maxZoom: 17 });
    const ol = list.current;
    if (c && ol && ol.scrollHeight > ol.clientHeight) ol.querySelector(`[data-street="${c.street}"]`)?.scrollIntoView({ block: "nearest" });
  }, [ready, pick]);

  const label = criteria.find((c) => c.value === by)?.label;

  return (
    <section className={s.section} aria-labelledby="pick-head">
      <div className={s.sectionHead}>
        <h2 id="pick-head">테마길 고르기</h2>
        <p>공공데이터를 켜고 끄며 도봉구 골목상권 안 안심귀갓길 {candidates.length}곳을 비교합니다</p>
      </div>
      <div className={s.dataSplit}>
        <div className={s.dataMap}>
          <details ref={panel} className={s.layerPanel} open>
            <summary>
              <Icon name="지도" size={20} />
              공공데이터
              <Icon name="아래" size={20} />
            </summary>
            <div className={s.layerGrid}>
              {LAYERS.map((l) => (
                <button key={l.key} type="button" className={s.layerBtn} aria-pressed={on[l.key]} onClick={() => setOn((o) => ({ ...o, [l.key]: !o[l.key] }))}>
                  <span className={s.layerIcon}>
                    <Icon name={l.icon} />
                  </span>
                  {l.label}
                </button>
              ))}
            </div>
          </details>
          <div className={`${s.mapCard} ${s.dataMapCard}`}>
            <div key={engine} ref={box} className={s.map} role="region" aria-label="공공데이터 지도. 번호나 골목 선을 누르면 목록에서 그 골목을 표시합니다" />
          </div>
          <ul className={s.legend}>
            {on.rank && <li><span className={s.legendPin}>1</span>우선순위({label})</li>}
            {on.alley && <li><i className={s.swatch} style={swatch("--map-alley")} />골목상권</li>}
            {on.market && <li><i className={s.swatch} style={swatch("--map-market")} />전통시장</li>}
            {on.route && !on.rank && <li><i className={s.swatch} data-line style={swatch("--primary-3")} />안심귀갓길(상권 안 구간)</li>}
            {on.route && on.rank && (
              <>
                <li><i className={s.swatch} data-line style={swatch("--primary-5")} />귀갓길 1~3위</li>
                <li><i className={s.swatch} data-line style={swatch("--primary-3")} />4~6위</li>
                <li><i className={s.swatch} data-line style={swatch("--primary-2")} />7위 아래</li>
              </>
            )}
            {on.night && <li><i className={s.swatch} data-dot style={swatch("--map-night")} />원 크기 = 상권의 야간 관련 점포 수</li>}
            {on.light && api && <li><i className={s.swatch} data-dot style={swatch("--map-light")} />가로등 {api.lights.length.toLocaleString("ko-KR")}개(도로사업소·시설공단 관리)</li>}
            {on.crowd && now && (
              <li>
                <span className={s.safetyTag}>쌍문역 {now[0].level}</span>
                실시간 혼잡도({now[0].time} 기준, {now.map((c) => `${c.name} ${c.min.toLocaleString("ko-KR")}~${c.max.toLocaleString("ko-KR")}명`).join(" · ")})
              </li>
            )}
            {on.safety && <li><span className={s.safetyTag}>8·3</span>CCTV·안심벨 수(귀갓길 경로 전체)</li>}
          </ul>
        </div>

        <div className={s.rankBox}>
          <div className={s.rankHead}>
            <h3>후보 골목 {candidates.length}곳</h3>
            <Dropdown label="우선순위 기준" options={criteria} value={by} onChange={(e) => setBy(e.target.value as Criterion)} />
          </div>
          <ol ref={list} className={s.rankList}>
            {ranked.map((c, i) => (
              <li key={c.street}>
                <button type="button" className={s.rankItem} data-street={c.street} aria-pressed={pick === c.street} onClick={() => setPick(flip(c.street))}>
                  <span className={s.rankNo} data-tier={tierOf(i)}>{i + 1}</span>
                  <span className={s.rankText}>
                    <span className={s.alleyName}>
                      <b>{c.street}</b>
                      {c.alleyId && <Tag tone="accent">테마길</Tag>}
                    </span>
                    <span className={s.alleyMeta}>{c.zones.map((z) => z.name).join(" · ")} · {c.zones[0].dong}</span>
                    <span className={`${s.alleyMeta} ${s.rankFacts} ${s.num}`}>
                      <span>야간 점포 {c.nightStores}</span>
                      <span>귀갓길 {c.lengthM}m</span>
                      <span>CCTV {c.cctv}</span>
                      <span>안심벨 {c.bells ?? "-"}</span>
                      {api && <span>점포 {Math.max(...c.zones.map((z) => api.stores[z.code] ?? 0))}</span>}
                      {api && <span>가로등 {api.lightsNear[c.street] ?? 0}</span>}
                      {api && <span>보안등 {c.routes.reduce((n, r) => n + (api.routes[r]?.lamps ?? 0), 0)}</span>}
                    </span>
                  </span>
                  <span className={`${s.rankScore} ${s.num}`}>{valueOf(c, by)}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <p className={s.source}>
        출처: {alleySource}. 종합은 야간 관련 점포 수와 귀갓길 길이(가장 큰 골목 대비), CCTV·안심벨이 적은 정도를 0~100으로 맞춰 평균한 값입니다.
        CCTV·안심벨은 귀갓길 경로 전체 수이고, 안심벨 자료가 없는 경로는 0으로 셌습니다.
        {api
          ? ` 가로등(위치), 보안등(귀갓길 경로 전체), 도봉구 상권 ${api.dobongZones}곳, 점포 수(${api.quarter.slice(0, 4)}년 ${api.quarter.slice(4)}분기)는 서울 열린데이터광장 OpenAPI에서 하루 한 번 새로 받습니다. 목록의 가로등은 귀갓길 선에서 25m 안의 수로, 적을수록 어두운 골목입니다.`
          : " 서울 열린데이터광장 OpenAPI(가로등·보안등·점포 수)를 불러오는 중이거나 받지 못했습니다."}
        {now && " 혼잡도는 서울시 실시간 도시데이터(핫스팟 중 도봉구 근처 쌍문역·창동 신경제 중심지)를 몇 분마다 새로 받습니다."}
      </p>
    </section>
  );
}
