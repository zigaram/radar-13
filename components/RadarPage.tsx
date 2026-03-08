"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import Player from "./Player";
import Sidebar from "./Sidebar";
import type { RadarFrame, RainViewerData, WeatherCurrent, ForecastDaily } from "@/lib/types";
import type { RadarMapHandle } from "./RadarMap";

const RadarMap = dynamic(() => import("./RadarMap"), { ssr: false });

const NAV_ITEMS = ["Radar", "Opozorila", "Napoved", "Nevihte", "Mesta"];

export default function RadarPage() {
  const mapRef = useRef<RadarMapHandle>(null);
  const animTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const framesRef = useRef<RadarFrame[]>([]);
  const posRef = useRef(0);
  const playingRef = useRef(false);
  const speedRef = useRef(500);
  const apiHostRef = useRef("");

  const [frames, setFrames] = useState<RadarFrame[]>([]);
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(500);
  const [opacity, setOpacity] = useState(75);
  const [loading, setLoading] = useState(true);
  const [preloaded, setPreloaded] = useState(false);
  const [activeNav, setActiveNav] = useState("radar");
  const [showCities, setShowCities] = useState(true);
  const [weather, setWeather] = useState<WeatherCurrent | null>(null);
  const [forecast, setForecast] = useState<ForecastDaily | null>(null);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);

  framesRef.current = frames;
  posRef.current = pos;
  playingRef.current = playing;
  speedRef.current = speed;

  useEffect(() => {
    fetch("https://api.rainviewer.com/public/weather-maps.json")
      .then((r) => r.json())
      .then((data: RainViewerData) => {
        apiHostRef.current = data.host;
        // Use all available past frames (usually 12) + all nowcast (usually 3)
        const newFrames = [
          ...(data.radar?.past ?? []),
          ...(data.radar?.nowcast ?? []),
        ];
        framesRef.current = newFrames;
        setFrames(newFrames);
        setLoading(false);
        if (newFrames.length > 0) {
          const last = newFrames.length - 1;
          posRef.current = last;
          setPos(last);
          setTimeout(() => {
            mapRef.current?.preloadFrames(newFrames, data.host);
            setTimeout(() => {
              mapRef.current?.showFrame(last, newFrames, data.host);
              setPreloaded(true);
            }, 1500);
          }, 800);
        }
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetch("https://api.open-meteo.com/v1/forecast?latitude=46.05&longitude=14.51&current=temperature_2m,relative_humidity_2m,precipitation,surface_pressure,wind_speed_10m,weather_code&wind_speed_unit=kmh")
      .then((r) => r.json()).then((d) => setWeather(d.current)).catch(() => {});
    fetch("https://api.open-meteo.com/v1/forecast?latitude=46.05&longitude=14.51&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Europe%2FBerlin")
      .then((r) => r.json()).then((d) => setForecast(d.daily)).catch(() => {});
  }, []);

  useEffect(() => { mapRef.current?.setRadarOpacity(opacity / 100); }, [opacity]);
  useEffect(() => { mapRef.current?.toggleCities(showCities); }, [showCities]);

  const doAnimate = useCallback(() => {
    if (!playingRef.current) return;
    const frs = framesRef.current;
    if (!frs.length) return;
    const next = (posRef.current + 1) % frs.length;
    posRef.current = next;
    setPos(next);
    mapRef.current?.showFrame(next, frs, apiHostRef.current);
    const delay = next === 0 ? speedRef.current * 4 : speedRef.current;
    animTimerRef.current = setTimeout(doAnimate, delay);
  }, []);

  function togglePlay() {
    const nowPlaying = !playingRef.current;
    playingRef.current = nowPlaying;
    setPlaying(nowPlaying);
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    if (nowPlaying && framesRef.current.length > 0)
      animTimerRef.current = setTimeout(doAnimate, speedRef.current);
  }

  function step(delta: number) {
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    playingRef.current = false;
    setPlaying(false);
    const frs = framesRef.current;
    if (!frs.length) return;
    const next = Math.max(0, Math.min(posRef.current + delta, frs.length - 1));
    posRef.current = next;
    setPos(next);
    mapRef.current?.showFrame(next, frs, apiHostRef.current);
  }

  function onSlider(val: number) {
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    playingRef.current = false;
    setPlaying(false);
    posRef.current = val;
    setPos(val);
    mapRef.current?.showFrame(val, framesRef.current, apiHostRef.current);
  }

  function handleSpeedChange(val: number) {
    setSpeed(val);
    speedRef.current = val;
  }

  function flyTo(lat: number, lng: number, zoom: number) {
    mapRef.current?.flyTo(lat, lng, zoom);
    setShowSidebar(false);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100dvh", overflow: "hidden" }}>

      {/* ── HEADER ── */}
      <header style={{
        background: "var(--surface)", borderBottom: "1px solid var(--border)",
        height: 52, display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 14px", flexShrink: 0, zIndex: 200,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Hamburger — mobile only */}
          <button
            className="hamburger-btn"
            onClick={() => setShowMobileMenu(true)}
            style={{
              display: "none", flexDirection: "column", justifyContent: "center",
              gap: 5, width: 32, height: 32, background: "none", border: "none",
              cursor: "pointer", padding: 4, borderRadius: 6,
            }}
            aria-label="Meni"
          >
            <span style={{ display: "block", height: 2, width: 20, background: "var(--text)", borderRadius: 2 }} />
            <span style={{ display: "block", height: 2, width: 20, background: "var(--text)", borderRadius: 2 }} />
            <span style={{ display: "block", height: 2, width: 20, background: "var(--text)", borderRadius: 2 }} />
          </button>

          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 14.5, letterSpacing: "-0.4px" }}>
            <div style={{ width: 28, height: 28, background: "linear-gradient(135deg,#1a6bff,#0040cc)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, boxShadow: "0 2px 8px rgba(26,107,255,0.35)" }}>🌧</div>
            RadarskaSlika.si
          </div>
        </div>

        {/* Desktop nav */}
        <nav className="desktop-nav" style={{ display: "flex", gap: 2 }}>
          {NAV_ITEMS.map((t) => (
            <button key={t} onClick={() => setActiveNav(t.toLowerCase())} style={{
              padding: "5px 10px", borderRadius: 7, fontSize: 12.5, fontWeight: 500,
              border: "none", cursor: "pointer", transition: "all 0.15s", whiteSpace: "nowrap",
              background: activeNav === t.toLowerCase() ? "var(--accent-light)" : "transparent",
              color: activeNav === t.toLowerCase() ? "var(--accent)" : "var(--text-secondary)",
            }}>{t}</button>
          ))}
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Mobile sidebar toggle */}
          <button className="mobile-info-btn" onClick={() => setShowSidebar(v => !v)} style={{
            display: "none", width: 32, height: 32, borderRadius: 8,
            border: "1px solid var(--border)",
            background: showSidebar ? "var(--accent-light)" : "var(--surface2)",
            color: showSidebar ? "var(--accent)" : "var(--text-secondary)",
            cursor: "pointer", fontSize: 13, fontWeight: 700,
            alignItems: "center", justifyContent: "center",
          }}>☁</button>

          {/* Live badge */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, background: "#fef2f2", color: "#dc2626", borderRadius: 20, padding: "4px 10px", fontSize: 11, fontWeight: 700, letterSpacing: 0.6, flexShrink: 0 }}>
            <div style={{ width: 6, height: 6, background: "#dc2626", borderRadius: "50%", animation: "pulse 1.5s infinite" }} />
            V ŽIVO
          </div>
        </div>
      </header>

      {/* ── BODY ── */}
      <div style={{ flex: 1, display: "flex", minHeight: 0, position: "relative" }}>

        {/* MAP + TOOLBAR + PLAYER */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, minWidth: 0 }}>

          {/* Toolbar — desktop only */}
          <div className="desktop-toolbar" style={{
            background: "var(--surface)", borderBottom: "1px solid var(--border)",
            padding: "8px 16px", display: "flex", alignItems: "center",
            justifyContent: "space-between", flexShrink: 0,
          }}>
            <div>
              <div style={{ fontSize: 10.5, color: "var(--muted)", fontWeight: 500, textTransform: "uppercase", letterSpacing: 0.5 }}>Padavine · Slovenija & Balkan</div>
              <div style={{ fontSize: 15, fontWeight: 600, marginTop: 1 }}>Radarska Animacija</div>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              {loading ? (
                <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--muted)" }}>
                  <span style={{ width: 13, height: 13, border: "2px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.7s linear infinite", display: "inline-block" }} />Nalaganje…
                </span>
              ) : (
                <span style={{ fontSize: 11, color: "#10b981", fontWeight: 600 }}>✓ {frames.length} okvirjev naloženih</span>
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: "var(--text-secondary)" }}>
                <span style={{ fontWeight: 500 }}>Prosojnost</span>
                <input type="range" min={20} max={100} value={opacity}
                  onChange={(e) => setOpacity(parseInt(e.target.value))}
                  style={{ width: 72, background: `linear-gradient(90deg, var(--accent) ${opacity}%, var(--border) ${opacity}%)` }} />
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, width: 28, color: "var(--muted)" }}>{opacity}%</span>
              </div>
            </div>
          </div>

          {/* MAP */}
          <div style={{ flex: 1, minHeight: 0, position: "relative" }}>
            <RadarMap ref={mapRef} opacity={opacity / 100} />
          </div>

          {/* PLAYER */}
          <Player
            frames={frames} pos={pos} playing={playing} speed={speed} preloaded={preloaded}
            onTogglePlay={togglePlay} onStep={step} onSlider={onSlider} onSpeedChange={handleSpeedChange}
          />
        </div>

        {/* SIDEBAR — desktop right, mobile bottom sheet */}
        <div className={`sidebar-wrap${showSidebar ? " sidebar-open" : ""}`}>
          <Sidebar
            weather={weather} forecast={forecast}
            showCities={showCities}
            onToggleCities={() => setShowCities(v => !v)}
            onFlyTo={flyTo}
            onClose={() => setShowSidebar(false)}
          />
        </div>

        {/* Mobile sidebar backdrop */}
        {showSidebar && (
          <div onClick={() => setShowSidebar(false)} style={{
            display: "none",
            position: "absolute", inset: 0, background: "rgba(0,0,0,0.3)", zIndex: 149,
          }} className="mobile-backdrop" />
        )}
      </div>

      {/* ── MOBILE FULLSCREEN MENU ── */}
      {showMobileMenu && (
        <div style={{
          position: "fixed", inset: 0, background: "var(--surface)", zIndex: 500,
          display: "flex", flexDirection: "column",
        }}>
          {/* Menu header */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "0 18px", height: 60,
            borderBottom: "1px solid var(--border)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 15 }}>
              <div style={{ width: 28, height: 28, background: "linear-gradient(135deg,#1a6bff,#0040cc)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>🌧</div>
              RadarskaSlika.si
            </div>
            <button onClick={() => setShowMobileMenu(false)} style={{
              width: 36, height: 36, borderRadius: 10, border: "1px solid var(--border)",
              background: "var(--surface2)", cursor: "pointer", fontSize: 18,
              display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text)",
            }}>✕</button>
          </div>

          {/* Menu items */}
          <div style={{ flex: 1, padding: "12px 0", overflowY: "auto" }}>
            {NAV_ITEMS.map((t) => (
              <button key={t} onClick={() => { setActiveNav(t.toLowerCase()); setShowMobileMenu(false); }} style={{
                width: "100%", padding: "16px 22px", textAlign: "left",
                border: "none", background: activeNav === t.toLowerCase() ? "var(--accent-light)" : "transparent",
                color: activeNav === t.toLowerCase() ? "var(--accent)" : "var(--text)",
                fontSize: 17, fontWeight: activeNav === t.toLowerCase() ? 600 : 400,
                cursor: "pointer", borderRadius: 0,
                borderLeft: `3px solid ${activeNav === t.toLowerCase() ? "var(--accent)" : "transparent"}`,
              }}>{t}</button>
            ))}
          </div>

          {/* Footer */}
          <div style={{ padding: "16px 22px", borderTop: "1px solid var(--border)", fontSize: 11, color: "var(--muted)" }}>
            Vir: RainViewer · Open-Meteo · ARSO
          </div>
        </div>
      )}
    </div>
  );
}
