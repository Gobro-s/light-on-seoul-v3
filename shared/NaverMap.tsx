"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Coordinate = [number, number]; // 위도, 경도
type Line = { id: string; name: string; path: Coordinate[] };
type Pin = { id: string; at: Coordinate; kind: "device" | "shop"; label: string; alleyId?: string };
type Props = {
  lines: Line[];
  points?: Pin[];
  active?: string;
  onPick?: (id: string) => void;
  names?: boolean;
  focusSelection?: boolean;
  className: string;
  label: string;
  fallback: ReactNode;
};

// 외부 스크립트에서 사용하는 API만 정의한다.
type LatLng = { lat(): number; lng(): number };
type Bounds = { extend: (location: LatLng) => void };
export type MapView = {
  getZoom(): number;
  setZoom(zoom: number): void;
  fitBounds(bounds: Bounds, options: { top: number; left: number; bottom: number; right: number }): void;
  setSize(size: object): void;
  destroy(): void;
};
export type Overlay = { setMap(map: MapView | null): void; setOptions(options: object): void };
export type Maps = {
  Position: { TOP_RIGHT: number };
  Polygon: new (options: object) => Overlay;
  Map: new (element: HTMLElement, options: object) => MapView;
  LatLng: new (lat: number, lng: number) => LatLng;
  LatLngBounds: new () => Bounds;
  Size: new (width: number, height: number) => object;
  Point: new (x: number, y: number) => object;
  Polyline: new (options: object) => Overlay;
  Marker: new (options: object) => Overlay;
  Event: {
    addListener(target: Overlay, event: string, listener: () => void): object;
    removeListener(listener: object): void;
  };
};

export const clientId = process.env.NEXT_PUBLIC_NAVER_MAP_CLIENT_ID?.trim();
export const authError = "los:naver-auth-error";
let sdk: Promise<Maps> | undefined;
let denied = false;

export function loadMaps() {
  if (sdk) return sdk;
  const win = window as Window & { naver?: { maps?: Maps }; navermap_authFailure?: () => void };
  sdk = new Promise<Maps>((resolve, reject) => {
    if (win.naver?.maps?.Map) return resolve(win.naver.maps);
    const script = document.createElement("script");
    const timer = window.setTimeout(() => reject(new Error("지도 응답 지연")), 10000);
    win.navermap_authFailure = () => {
      denied = true;
      window.clearTimeout(timer);
      reject(new Error("지도 인증 실패"));
      window.dispatchEvent(new Event(authError));
    };
    script.async = true;
    script.src = "https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=" + encodeURIComponent(clientId ?? "");
    script.onload = () => {
      window.clearTimeout(timer);
      if (win.naver?.maps?.Map) resolve(win.naver.maps);
      else reject(new Error("지도 모듈을 불러오지 못했습니다."));
    };
    script.onerror = () => {
      window.clearTimeout(timer);
      sdk = undefined;
      reject(new Error("지도 연결 실패"));
    };
    document.head.appendChild(script);
  });
  return sdk;
}

export function NaverMap({ lines, points, active, onPick, names, focusSelection, className, label, fallback }: Props) {
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef({ active, onPick });
  const update = useRef<((id?: string) => void) | null>(null);

  useEffect(() => {
    latest.current = { active, onPick };
  }, [active, onPick]);

  useEffect(() => {
    const host = box.current;
    if (!host || !clientId || failed) return;
    let disposed = false;
    let map: MapView | undefined;
    const cleanup: (() => void)[] = [];
    const fail = () => { if (!disposed) setFailed(true); };
    window.addEventListener(authError, fail);
    loadMaps().then((api) => {
      if (disposed) return;
      if (denied) return fail();
      const css = getComputedStyle(document.documentElement);
      const color = (name: string) => css.getPropertyValue(name).trim();
      const ll = ([lat, lng]: Coordinate) => new api.LatLng(lat, lng);
      const view = new api.Map(host, {
        center: ll(lines[0].path[0]), zoom: 15, zoomControl: true, scrollWheel: false,
      });
      map = view;
      const track = (layer: Overlay, id?: string) => {
        cleanup.push(() => layer.setMap(null));
        if (id) {
          const listener = api.Event.addListener(layer, "click", () => latest.current.onPick?.(id));
          cleanup.push(() => api.Event.removeListener(listener));
        }
      };
      const routes = lines.map((line) => {
        const path = line.path.map(ll);
        const route = new api.Polyline({ map: view, path, strokeColor: color("--primary-3"), clickable: true });
        track(route, line.id);
        if (names) {
          const el = document.createElement("button");
          el.type = "button";
          el.textContent = line.name;
          el.style.cssText = "background:var(--bg-1);color:var(--primary-4);font:var(--text-caption-bold);padding:4px 8px;border-radius:var(--pill);border:1px solid var(--primary-2);white-space:nowrap;cursor:pointer";
          const marker = new api.Marker({ map: view, title: line.name,
            position: path[Math.floor((path.length - 1) / 2)], icon: { content: el, anchor: new api.Point(12, 20) } });
          track(marker, line.id);
        }
        return { id: line.id, route, path };
      });
      const pins = (points ?? []).map((point) => {
        const shop = point.kind === "shop";
        const dot = document.createElement("span");
        const diameter = shop ? 15 : 10;
        dot.style.cssText = `display:block;box-sizing:border-box;border-radius:50%;width:${diameter}px;height:${diameter}px;background:var(${shop ? "--map-shop" : "--bg-1"});border:${shop ? "0" : "2px solid var(--primary-4)"}`;
        const pin = new api.Marker({ position: ll(point.at), title: point.label,
          icon: { content: dot, anchor: new api.Point(diameter / 2, diameter / 2) } });
        track(pin, point.alleyId);
        return { point, pin };
      });
      const fit = (selected?: string) => {
        const bounds = new api.LatLngBounds();
        const target = focusSelection && routes.find((r) => r.id === selected);
        for (const route of target ? [target] : routes) route.path.forEach((p) => bounds.extend(p));
        for (const { point } of pins) {
          if (!target || point.alleyId === selected) bounds.extend(ll(point.at));
        }
        view.fitBounds(bounds, { top: 45, right: 48, bottom: 45, left: 45 });
      };
      update.current = (selected) => {
        for (const { id, route } of routes) {
          const dim = !!selected && selected !== id;
          route.setOptions({ strokeWeight: dim ? 4 : 7, strokeOpacity: dim ? 0.45 : 1 });
        }
        for (const { point, pin } of pins) {
          pin.setMap(!point.alleyId || point.alleyId === selected ? view : null);
        }
        if (focusSelection) fit(selected);
      };
      update.current(latest.current.active);
      if (!focusSelection) fit();
      const observer = new ResizeObserver(() => {
        if (host.clientWidth && host.clientHeight) {
          view.setSize(new api.Size(host.clientWidth, host.clientHeight));
          fit(latest.current.active);
        }
      });
      observer.observe(host);
      cleanup.push(() => observer.disconnect());
    }).catch(fail);
    return () => {
      disposed = true;
      window.removeEventListener(authError, fail);
      update.current = null;
      // 네이버 지도 스크립트가 정리 중에 자체 오류를 던질 때가 있다(removeListener에서 null.isArray).
      // 정리 오류가 화면 전체를 멈추지 않게 하나씩 감싼다.
      for (const fn of [...cleanup.reverse(), () => map?.destroy()]) {
        try {
          fn();
        } catch {
          // 이미 지워진 지도 객체: 무시해도 남는 것이 없다
        }
      }
    };
  }, [lines, points, names, focusSelection, failed]);

  useEffect(() => { update.current?.(active); }, [active]);

  if (!clientId || failed || !lines.length) return fallback;
  return <div ref={box} className={className} role="region" aria-label={label} />;
}
