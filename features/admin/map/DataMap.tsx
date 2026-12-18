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
import s from "@/features/admin/common/admin.module.css";

/** 켜고 끄는 공공데이터 범주. ids는 그 범주가 켜고 끄는 지도 층 */
const LAYERS = [
  { key: "alley", label: "골목상권", icon: "가게", ids: ["alley-fill", "alley-line"] },
  { key: "market", label: "전통시장", icon: "시장", ids: ["market-fill", "market-line"] },
  { key: "route", label: "안심귀갓길", icon: "귀갓길", ids: ["route-halo", "route-line"] },
  { key: "night", label: "야간 점포", icon: "야간", ids: ["night"] },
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
const ALL = boundsOf(publicZones.flatMap((z) => z.ring));

function valueOf(c: Candidate, by: Criterion) {
  if (by === "night") return `${c.nightStores}곳`;
  if (by === "length") return `${c.lengthM}m`;
  if (by === "safety") return `${safetyOf(c)}개`;
  return `${scoreOf(c, by)}점`;
}

/** 같은 골목을 다시 누르면 고르기를 푼다 */
const flip = (street: string) => (p?: string) => (p === street ? undefined : street);

const swatch = (color: string) => ({ "--c": `var(${color})` }) as CSSProperties;

/** 1-2 테마길 고르기: 공공데이터 범주를 지도에 켜고 끄며 후보 골목 우선순위를 본다 */
export function DataMap() {
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDetailsElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const map = useRef<MlMap | null>(null);
  const pins = useRef(new Map<string, HTMLButtonElement>());
  const badges = useRef(new Map<string, HTMLElement>());
  const padding = useRef<PaddingOptions>({ top: 40, right: 40, bottom: 40, left: 40 });
  const [ready, setReady] = useState(false);
  const [on, setOn] = useState<Record<LayerKey, boolean>>({ alley: true, market: true, route: true, night: false, safety: false, rank: true });
  const [by, setBy] = useState<Criterion>("total");
  const [pick, setPick] = useState<string>();
  const ranked = useMemo(() => rankCandidates(by), [by]);

  useEffect(() => {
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
      pinEls.clear();
      badgeEls.clear();
    };
  }, []);

  // 범주 켜고 끄기
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    for (const l of LAYERS) for (const id of l.ids) m.setLayoutProperty(id, "visibility", on[l.key] ? "visible" : "none");
    for (const el of pins.current.values()) el.style.display = on.rank ? "" : "none";
    for (const el of badges.current.values()) el.style.display = on.safety ? "" : "none";
  }, [ready, on]);

  // 우선순위 번호·선 색, 고른 골목 강조
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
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
    const byTier = (vals: [unknown, unknown, unknown], rest: unknown) =>
      (on.rank ? ["match", ["get", "street"], ...ranked.flatMap((c, i) => [c.street, vals[tierOf(i) - 1]]), rest] : rest) as ExpressionSpecification;
    const width = byTier([7, 5, 4], 5);
    const picked = ["==", ["get", "street"], pick ?? ""] as ExpressionSpecification;
    m.setPaintProperty("route-line", "line-color", byTier([v("--primary-5"), v("--primary-3"), v("--primary-2")], v("--primary-3")));
    m.setPaintProperty("route-line", "line-width", pick ? ["case", picked, 9, width] : width);
    m.setPaintProperty("route-line", "line-opacity", pick ? ["case", picked, 1, 0.35] : 1);
  }, [ready, ranked, pick, on.rank]);

  // 고른 골목으로 지도 옮기기
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    const c = candidates.find((x) => x.street === pick);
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
            <div ref={box} className={s.map} role="region" aria-label="공공데이터 지도. 번호나 골목 선을 누르면 목록에서 그 골목을 표시합니다" />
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
      </p>
    </section>
  );
}
