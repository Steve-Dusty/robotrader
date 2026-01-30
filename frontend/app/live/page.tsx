"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Button } from "@/components/ui/button";

type Leader = { name: string; amount: number; avatar: string };

export default function LiveMapPage() {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const eventsRef = useRef<GeoJSON.Feature<GeoJSON.Point>[]>([]);
  const flowsRef = useRef<{
    coords: [number, number][];
    idx: number;
    amount: number;
    color: string;
  }[]>([]);
  const hotspotsRef = useRef<Record<string, { coord: [number, number]; amount: number }>>({});
  const pulsesRef = useRef<GeoJSON.Feature<GeoJSON.Point>[]>([]);
  const [leaders, setLeaders] = useState<Leader[]>([
    { name: "AlphaQuant", amount: 120_000, avatar: "🟣" },
    { name: "NovaTrader", amount: 97_500, avatar: "🔵" },
    { name: "ZenBot", amount: 84_320, avatar: "🟢" },
    { name: "PulseAI", amount: 72_140, avatar: "🟡" },
    { name: "SigmaFlow", amount: 68_980, avatar: "🟠" },
  ]);
  const [isRunning, setIsRunning] = useState(true);
  const [mapError, setMapError] = useState<string | null>(null);

  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

  useEffect(() => {
    console.log("Mapbox token:", token ? "✅ Present" : "❌ Missing");
  }, [token]);

  const spawnEvent = () => {
    const lon = -180 + Math.random() * 360;
    const lat = -60 + Math.random() * 120;
    const value = Math.floor(200 + Math.random() * 4800);
    const feature: GeoJSON.Feature<GeoJSON.Point> = {
      type: "Feature",
      properties: { age: 0, value },
      geometry: { type: "Point", coordinates: [lon, lat] },
    };
    eventsRef.current.push(feature);
    const i = Math.floor(Math.random() * leaders.length);
    setLeaders((prev) => {
      const copy = [...prev];
      copy[i] = { ...copy[i], amount: copy[i].amount + value };
      return copy.sort((a, b) => b.amount - a.amount).slice(0, 5);
    });
  };

  const cities: { name: string; coord: [number, number] }[] = [
    { name: "San Francisco", coord: [-122.4194, 37.7749] },
    { name: "New York", coord: [-74.006, 40.7128] },
    { name: "London", coord: [-0.1276, 51.5074] },
    { name: "Paris", coord: [2.3522, 48.8566] },
    { name: "Dubai", coord: [55.296249, 25.276987] },
    { name: "Singapore", coord: [103.8198, 1.3521] },
    { name: "Tokyo", coord: [139.6503, 35.6762] },
    { name: "Sydney", coord: [151.2093, -33.8688] },
    { name: "São Paulo", coord: [-46.6333, -23.55] },
    { name: "Toronto", coord: [-79.3832, 43.6532] },
  ];

  useEffect(() => {
    const initial: Record<string, { coord: [number, number]; amount: number }> = {};
    for (const c of cities) initial[c.name] = { coord: c.coord, amount: 0 };
    hotspotsRef.current = initial;
  }, []);


  const spawnFlow = () => {
    const si = Math.floor(Math.random() * cities.length);
    let ei = Math.floor(Math.random() * cities.length);
    if (ei === si) ei = (ei + 1) % cities.length;
    const start = cities[si].coord;
    const end = cities[ei].coord;
    const path = greatCircle(start, end, 160);
    const amount = Math.floor(500 + Math.random() * 9500);
    const color = Math.random() < 0.5 ? "#a855f7" : "#3b82f6";
    flowsRef.current.push({ coords: path, idx: 0, amount, color });
    hotspotsRef.current[cities[si].name].amount += Math.floor(amount * 0.4);
    hotspotsRef.current[cities[ei].name].amount += Math.floor(amount * 0.6);
    pulsesRef.current.push({
      type: "Feature",
      properties: { age: 0, amount, color },
      geometry: { type: "Point", coordinates: end },
    });
  };

  const deg2rad = (d: number) => (d * Math.PI) / 180;
  const rad2deg = (r: number) => (r * 180) / Math.PI;
  const greatCircle = (start: [number, number], end: [number, number], steps = 160) => {
    const [lon1, lat1] = start.map(deg2rad) as [number, number];
    const [lon2, lat2] = end.map(deg2rad) as [number, number];
    const a = [Math.cos(lat1) * Math.cos(lon1), Math.cos(lat1) * Math.sin(lon1), Math.sin(lat1)];
    const b = [Math.cos(lat2) * Math.cos(lon2), Math.cos(lat2) * Math.sin(lon2), Math.sin(lat2)];
    const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const omega = Math.acos(Math.min(Math.max(dot, -1), 1));
    const sinOmega = Math.sin(omega);
    const coords: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      let x, y, z;
      if (sinOmega < 1e-6) {
        x = a[0] + t * (b[0] - a[0]);
        y = a[1] + t * (b[1] - a[1]);
        z = a[2] + t * (b[2] - a[2]);
      } else {
        const s1 = Math.sin((1 - t) * omega) / sinOmega;
        const s2 = Math.sin(t * omega) / sinOmega;
        x = s1 * a[0] + s2 * b[0];
        y = s1 * a[1] + s2 * b[1];
        z = s1 * a[2] + s2 * b[2];
      }
      const lon = Math.atan2(y, x);
      const hyp = Math.sqrt(x * x + y * y);
      const lat = Math.atan2(z, hyp);
      coords.push([rad2deg(lon), rad2deg(lat)]);
    }
    return coords;
  };

  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;
    if (!token) return;
    mapboxgl.accessToken = token;
    const map = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/dark-v11",
      projection: "globe",
      center: [0, 20],
      zoom: 1.25,
      pitch: 15,
      bearing: 0,
      attributionControl: false,
    });
    mapRef.current = map;
    const handleResize = () => map.resize();
    window.addEventListener("resize", handleResize);

    map.on("error", (e) => {
      console.error("Mapbox error:", e);
      setMapError(`Map failed to load: ${e.error?.message || "Check your Mapbox token and network."}`);
    });

    map.on("load", () => {
      console.log("🗺️ Mapbox loaded successfully!");
      map.setFog({
        color: "#0a0a0a",
        "high-color": "#111827",
        "horizon-blend": 0.02,
      });

      map.addSource("events", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "events",
        type: "circle",
        source: "events",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["get", "age"],
            0,
            2,
            30,
            10,
            60,
            24,
            90,
            48,
          ],
          "circle-color": [
            "interpolate",
            ["linear"],
            ["get", "age"],
            0,
            "#06b6d4",
            90,
            "rgba(6,182,212,0)",
          ],
          "circle-opacity": [
            "interpolate",
            ["linear"],
            ["get", "age"],
            0,
            0.9,
            90,
            0,
          ],
          "circle-blur": 0.6,
        },
      });

      map.addSource("flow-lines", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
        lineMetrics: true,
      });
      map.addLayer({
        id: "flow-lines",
        type: "line",
        source: "flow-lines",
        paint: {
          "line-cap": "round",
          "line-join": "round",
          "line-width": 2,
          "line-color": [
            "case",
            ["has", "color"],
            ["get", "color"],
            "#7dd3fc",
          ],
          "line-opacity": 0.9,
          "line-blur": 0.5,
          "line-gradient": [
            "interpolate",
            ["linear"],
            ["line-progress"],
            0,
            "rgba(168,85,247,0)",
            0.2,
            "#a855f7",
            0.5,
            "#3b82f6",
            1,
            "rgba(59,130,246,0)",
          ],
        },
      });

      map.addSource("flow-dots", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "flow-dots",
        type: "circle",
        source: "flow-dots",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["get", "amount"],
            500,
            3,
            2000,
            5,
            10000,
            8,
          ],
          "circle-color": [
            "case",
            ["has", "color"],
            ["get", "color"],
            "#06b6d4",
          ],
          "circle-stroke-color": "#ffffff",
          "circle-stroke-opacity": 0.15,
          "circle-stroke-width": 1,
          "circle-opacity": 0.95,
        },
      });

      map.addSource("hotspots", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "hotspots",
        type: "circle",
        source: "hotspots",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["get", "amount"],
            0,
            2,
            5000,
            12,
            20000,
            24,
          ],
          "circle-color": [
            "interpolate",
            ["linear"],
            ["get", "amount"],
            0,
            "#0ea5e9",
            5000,
            "#22d3ee",
            20000,
            "#a855f7",
          ],
          "circle-opacity": 0.35,
          "circle-blur": 0.6,
        },
      });

      map.addSource("hotspot-pulse", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "hotspot-pulse",
        type: "circle",
        source: "hotspot-pulse",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["get", "age"],
            0,
            3,
            30,
            30,
            60,
            80,
          ],
          "circle-color": [
            "case",
            ["has", "color"],
            ["get", "color"],
            "#22d3ee",
          ],
          "circle-opacity": [
            "interpolate",
            ["linear"],
            ["get", "age"],
            0,
            0.8,
            60,
            0,
          ],
          "circle-blur": 0.8,
        },
      });

      map.addLayer({
        id: "3d-buildings",
        source: "composite",
        "source-layer": "building",
        type: "fill-extrusion",
        minzoom: 15,
        paint: {
          "fill-extrusion-color": "#1f2937",
          "fill-extrusion-height": [
            "interpolate",
            ["linear"],
            ["zoom"],
            15,
            ["get", "height"],
            17,
            ["get", "height"],
          ],
          "fill-extrusion-opacity": 0.25,
        },
      });

      let dashPhase = 0;
      const tick = () => {
        if (!isRunning) return;
        if (!map.getSource("events")) return;

        for (const f of eventsRef.current) {
          const age = (f.properties as any).age as number;
          (f.properties as any).age = age + 1;
        }
        eventsRef.current = eventsRef.current.filter(
          (f) => ((f.properties as any).age as number) < 95
        );
        const fc: GeoJSON.FeatureCollection<GeoJSON.Point> = {
          type: "FeatureCollection",
          features: eventsRef.current,
        };
        (map.getSource("events") as mapboxgl.GeoJSONSource).setData(fc);

        dashPhase = (dashPhase + 0.02) % 2;
        if (Math.random() < 0.9) spawnEvent();
        if (Math.random() < 0.25) spawnFlow();

        const flowLineFeatures: GeoJSON.Feature<GeoJSON.LineString>[] = [];
        const flowDotFeatures: GeoJSON.Feature<GeoJSON.Point>[] = [];
        for (const flow of flowsRef.current) {
          flow.idx = Math.min(flow.idx + 2, flow.coords.length - 1);
          const head = flow.coords[flow.idx];
          flowDotFeatures.push({
            type: "Feature",
            properties: { amount: flow.amount, color: flow.color },
            geometry: { type: "Point", coordinates: head },
          });
          const trail = flow.coords.slice(0, flow.idx + 1);
          flowLineFeatures.push({
            type: "Feature",
            properties: { color: flow.color },
            geometry: { type: "LineString", coordinates: trail },
          });
        }
        flowsRef.current = flowsRef.current.filter((f) => f.idx < f.coords.length - 1);
        const flowLinesFC: GeoJSON.FeatureCollection<GeoJSON.LineString> = {
          type: "FeatureCollection",
          features: flowLineFeatures,
        };
        const flowDotsFC: GeoJSON.FeatureCollection<GeoJSON.Point> = {
          type: "FeatureCollection",
          features: flowDotFeatures,
        };
        if (map.getSource("flow-lines")) {
          (map.getSource("flow-lines") as mapboxgl.GeoJSONSource).setData(flowLinesFC);
        }
        if (map.getSource("flow-dots")) {
          (map.getSource("flow-dots") as mapboxgl.GeoJSONSource).setData(flowDotsFC);
        }

        for (const k of Object.keys(hotspotsRef.current)) {
          hotspotsRef.current[k].amount = Math.max(0, hotspotsRef.current[k].amount * 0.995);
        }
        for (const p of pulsesRef.current) {
          const age = (p.properties as any).age as number;
          (p.properties as any).age = age + 1;
        }
        pulsesRef.current = pulsesRef.current.filter((f) => ((f.properties as any).age as number) < 65);
        const hotspotFeatures: GeoJSON.Feature<GeoJSON.Point>[] = Object.entries(hotspotsRef.current).map(
          ([name, v]) => ({
            type: "Feature",
            properties: { name, amount: Math.floor(v.amount) },
            geometry: { type: "Point", coordinates: v.coord },
          })
        );
        const hotspotsFC: GeoJSON.FeatureCollection<GeoJSON.Point> = {
          type: "FeatureCollection",
          features: hotspotFeatures,
        };
        const pulseFC: GeoJSON.FeatureCollection<GeoJSON.Point> = {
          type: "FeatureCollection",
          features: pulsesRef.current,
        };
        if (map.getSource("hotspots")) {
          (map.getSource("hotspots") as mapboxgl.GeoJSONSource).setData(hotspotsFC);
        }
        if (map.getSource("hotspot-pulse")) {
          (map.getSource("hotspot-pulse") as mapboxgl.GeoJSONSource).setData(pulseFC);
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    return () => {
      window.removeEventListener("resize", handleResize);
      map.remove();
    };
  }, [token, isRunning]);

  const ready = useMemo(() => !!mapRef.current, [mapRef.current]);

  return (
    <div className="relative w-full h-screen bg-[#0a0a0a] overflow-hidden">
      <div ref={mapContainer} className="absolute inset-0 w-full h-full" style={{ minHeight: "100vh" }} />

      {!token && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="px-6 py-4 rounded-xl border border-white/10 bg-white/5 text-white">
            Set `NEXT_PUBLIC_MAPBOX_TOKEN` to view the live map.
          </div>
        </div>
      )}

      {mapError && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="px-6 py-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300">
            {mapError}
          </div>
        </div>
      )}

      <div className="absolute top-6 left-6 flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center shadow-lg shadow-purple-500/25">
          <span className="text-xl text-white">🌐</span>
        </div>
        <div>
          <div className="text-white font-semibold text-lg">Global Live Activity</div>
          <div className="text-slate-400 text-sm">Users popping up and money flows worldwide</div>
        </div>
      </div>
      <div className="absolute bottom-6 right-6 flex flex-col gap-2 w-64">
        <div className="rounded-xl border border-white/10 bg-[#0a0a0a]/70 backdrop-blur-xl p-3">
          <div className="text-xs text-slate-400 mb-2">View Controls</div>
          <div className="grid grid-cols-3 gap-2 mb-3">
            <Button
              onClick={() => mapRef.current?.easeTo({ zoom: Math.min((mapRef.current?.getZoom() || 1) + 1.2, 18) })}
              className="h-9 text-xs bg-white/10 hover:bg-white/15 text-white"
            >
              Zoom In
            </Button>
            <Button
              onClick={() => mapRef.current?.easeTo({ zoom: Math.max((mapRef.current?.getZoom() || 1) - 1.2, 1) })}
              className="h-9 text-xs bg-white/10 hover:bg-white/15 text-white"
            >
              Zoom Out
            </Button>
            <Button
              onClick={() => mapRef.current?.easeTo({ pitch: 60, bearing: 20 })}
              className="h-9 text-xs bg-gradient-to-r from-purple-600 to-blue-600 text-white"
            >
              Tilt 3D
            </Button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { name: "SF", coord: [-122.4194, 37.7749] },
              { name: "NYC", coord: [-74.006, 40.7128] },
              { name: "LDN", coord: [-0.1276, 51.5074] },
              { name: "DXB", coord: [55.296249, 25.276987] },
              { name: "TKY", coord: [139.6503, 35.6762] },
              { name: "SG", coord: [103.8198, 1.3521] },
            ].map((c) => (
              <Button
                key={c.name}
                onClick={() => {
                  mapRef.current?.flyTo({ center: c.coord as [number, number], zoom: 12, pitch: 60, speed: 0.8, curve: 1.5 });
                  pulsesRef.current.push({
                    type: "Feature",
                    properties: { age: 0, amount: 8000, color: "#a855f7" },
                    geometry: { type: "Point", coordinates: c.coord as [number, number] },
                  });
                }}
                className="h-8 px-2 text-xs bg-white/10 hover:bg-white/15 text-white"
              >
                {c.name}
              </Button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button
              onClick={() => mapRef.current?.flyTo({ center: [0, 20], zoom: 1.25, pitch: 15, bearing: 0 })}
              className="h-9 text-xs bg-white/10 hover:bg-white/15 text-white"
            >
              World
            </Button>
            <Button
              onClick={() => {
                const b = (mapRef.current?.getBearing() || 0) + 90;
                mapRef.current?.easeTo({ bearing: b });
              }}
              className="h-9 text-xs bg-white/10 hover:bg-white/15 text-white"
            >
              Rotate
            </Button>
          </div>
        </div>
      </div>

      <div className="absolute top-6 right-6 w-80 rounded-xl border border-white/10 bg-[#0a0a0a]/70 backdrop-blur-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="text-white font-semibold">Leaderboard</div>
          <Button
            variant="outline"
            className="h-8 px-3 text-xs border border-white/10 bg-transparent text-white hover:bg-white/5"
            onClick={() => setIsRunning((v) => !v)}
          >
            {isRunning ? "Pause" : "Resume"}
          </Button>
        </div>
        <div className="space-y-2">
          {leaders.map((l, i) => (
            <div
              key={l.name}
              className="flex items-center justify-between p-2 rounded-lg bg-white/5 border border-white/10"
            >
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-white/10 flex items-center justify-center">
                  <span className="text-sm">{l.avatar}</span>
                </div>
                <div className="text-slate-200 text-sm">{i + 1}. {l.name}</div>
              </div>
              <div className="text-white font-mono text-sm">${Intl.NumberFormat().format(l.amount)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute bottom-6 left-6 flex items-center gap-3">
        <Button
          onClick={() => setIsRunning(true)}
          className="h-10 px-5 text-sm font-semibold bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-lg shadow-purple-500/25 text-white rounded-lg"
        >
          Ignite Activity
        </Button>
        <Button
          onClick={() => {
            for (let i = 0; i < 8; i++) spawnFlow();
          }}
          className="h-10 px-5 text-sm font-semibold bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 shadow-lg shadow-blue-500/25 text-white rounded-lg"
        >
          Boost Flows
        </Button>
        <Button
          onClick={() => setIsRunning(false)}
          variant="outline"
          className="h-10 px-5 text-sm font-medium border border-white/10 hover:border-white/20 hover:bg-white/5 text-white rounded-lg bg-transparent"
        >
          Calm Down
        </Button>
      </div>
    </div>
  );
}
