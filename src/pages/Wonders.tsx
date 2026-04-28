/**
 * Wonders.tsx — Nepal Street View Explorer
 * Inspired by Neal.fun/wonders-of-street-view
 *
 * HOW TO USE:
 * 1. Set GOOGLE_MAPS_API_KEY below (or in .env as VITE_GOOGLE_MAPS_API_KEY)
 * 2. For shared likes across users, point LIKES_API_URL at your own endpoint
 *    (or leave it empty to use localStorage-only likes per device)
 * 3. Drop this file into src/pages/ and add <Route path="/wonders" element={<Wonders />} />
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring } from "motion/react";
import { X } from "lucide-react";
import { navigateToPage } from "../lib/site";

// ─── CONFIG ──────────────────────────────────────────────────────────────────
const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "YOUR_GOOGLE_MAPS_API_KEY";

// Nepal bounding box (with a tiny buffer)
const NEPAL = {
  minLat: 26.35,
  maxLat: 30.45,
  minLng: 80.06,
  maxLng: 88.20,
};

// Weighted search grid: denser coverage for known Street-View-rich zones
// Each entry: [centerLat, centerLng, weight] — higher weight = picked more often
const SEARCH_ZONES: [number, number, number][] = [
  // Kathmandu Valley (very rich)
  [27.70, 85.31, 8], [27.67, 85.43, 6], [27.67, 85.32, 6],
  // Pokhara & Gandaki
  [28.21, 83.95, 6], [28.39, 83.70, 4],
  // Everest corridor
  [27.80, 86.71, 5], [28.00, 86.85, 4], [27.95, 86.65, 4],
  // Lumbini / Terai west
  [27.48, 83.28, 4], [27.68, 84.44, 3],
  // Janakpur / Terai east
  [26.71, 85.93, 3], [26.90, 87.93, 2],
  // Highways A1 / B1
  [27.90, 84.35, 3], [27.55, 84.50, 3],
  // Mustang / Annapurna
  [28.78, 83.72, 3], [28.54, 83.68, 3],
  // Langtang / Helambu
  [28.21, 85.50, 3],
  // Chitwan
  [27.53, 84.45, 4],
  // Bandipur / Tansen
  [27.93, 84.42, 2], [27.87, 83.55, 2],
  // Fully random across Nepal (keep exploration wide)
  ...Array.from({ length: 12 }, () => [
    NEPAL.minLat + Math.random() * (NEPAL.maxLat - NEPAL.minLat),
    NEPAL.minLng + Math.random() * (NEPAL.maxLng - NEPAL.minLng),
    1,
  ] as [number, number, number]),
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function getUserId(): string {
  let id = localStorage.getItem("nsv_uid");
  if (!id) {
    id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem("nsv_uid", id);
  }
  return id;
}

function weightedRandomZone(): { lat: number; lng: number } {
  const totalWeight = SEARCH_ZONES.reduce((s, [, , w]) => s + w, 0);
  let rand = Math.random() * totalWeight;
  for (const [lat, lng, w] of SEARCH_ZONES) {
    rand -= w;
    if (rand <= 0) {
      // Add jitter ±0.3°
      return {
        lat: lat + (Math.random() - 0.5) * 0.6,
        lng: lng + (Math.random() - 0.5) * 0.6,
      };
    }
  }
  return {
    lat: NEPAL.minLat + Math.random() * (NEPAL.maxLat - NEPAL.minLat),
    lng: NEPAL.minLng + Math.random() * (NEPAL.maxLng - NEPAL.minLng),
  };
}

function inNepal(lat: number, lng: number): boolean {
  return (
    lat >= NEPAL.minLat - 0.5 && lat <= NEPAL.maxLat + 0.5 &&
    lng >= NEPAL.minLng - 0.5 && lng <= NEPAL.maxLng + 0.5
  );
}

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

// ─── TYPES ───────────────────────────────────────────────────────────────────
interface LocationInfo {
  panoId: string;
  name: string;
  district: string;
  province: string;
  lat: number;
  lng: number;
}

// ─── COMPONENT ───────────────────────────────────────────────────────────────
export const Wonders = () => {
  const svContainerRef = useRef<HTMLDivElement>(null);
  const svRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const svServiceRef = useRef<google.maps.StreetViewService | null>(null);
  const geocoderRef = useRef<google.maps.Geocoder | null>(null);
  const visitedPanos = useRef<Set<string>>(new Set());
  const userId = useRef(getUserId());

  const [mapsReady, setMapsReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [location, setLocation] = useState<LocationInfo | null>(null);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [shareToast, setShareToast] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const tinyEyeX = useSpring(useTransform(mouseX, [0, 1000], [-1.5, 1.5]), { stiffness: 500, damping: 30 });
  const tinyEyeY = useSpring(useTransform(mouseY, [0, 1000], [-1, 1]), { stiffness: 500, damping: 30 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [mouseX, mouseY]);

  // ── Load Google Maps script ───────────────────────────────────────────────
  useEffect(() => {
    if (!API_KEY || API_KEY === "YOUR_GOOGLE_MAPS_API_KEY") {
      setLoading(false);
      setMapError("Google Maps API key is missing. Add VITE_GOOGLE_MAPS_API_KEY to enable Street View Nepal.");
      return;
    }

    if ((window as any).google?.maps) {
      setMapError(null);
      setMapsReady(true);
      return;
    }
    
    // Check if the script is already being loaded by another instance or page
    const existingScript = document.getElementById("google-maps-script");
    if (existingScript) {
      // If script exists but google.maps isn't ready, we just wait for the global callback 
      // or check periodically. For simplicity in this manual loader:
      const interval = setInterval(() => {
        if ((window as any).google?.maps) {
          setMapError(null);
          setMapsReady(true);
          clearInterval(interval);
        }
      }, 100);
      return () => clearInterval(interval);
    }

    const cbName = `__nsvMapReady_${Date.now()}`;
    (window as any)[cbName] = () => {
      setMapError(null);
      setMapsReady(true);
      delete (window as any)[cbName];
    };
    const s = document.createElement("script");
    s.id = "google-maps-script";
    s.src = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&callback=${cbName}&libraries=places,geometry`;
    s.async = true;
    s.defer = true;
    s.crossOrigin = "anonymous";
    s.onerror = () => {
      setLoading(false);
      setMapError("Google Maps could not load right now. Check the API key or your connection and try again.");
      delete (window as any)[cbName];
    };
    document.head.appendChild(s);
  }, []);

  // ── Init Street View once Maps is ready ──────────────────────────────────
  useEffect(() => {
    if (!mapsReady || !svContainerRef.current || svRef.current) return;

    svServiceRef.current = new window.google.maps.StreetViewService();
    geocoderRef.current = new window.google.maps.Geocoder();

    svRef.current = new window.google.maps.StreetViewPanorama(
      svContainerRef.current,
      {
        addressControl: false,
        showRoadLabels: false,
        zoomControl: false,
        panControl: false,
        fullscreenControl: false,
        enableCloseButton: false,
        motionTracking: false,
        motionTrackingControl: false,
        clickToGo: true,
        linksControl: true,
      }
    );

    findRandom();
  }, [mapsReady]);

  // ── Core: find a random Nepal panorama ───────────────────────────────────
  const findRandom = useCallback(async () => {
    if (!svServiceRef.current || !geocoderRef.current) return;

    setIsTransitioning(true);
    setLoading(true);
    setMapError(null);
    setLocation(null);

    let found = false;
    let attempts = 0;

    while (!found && attempts < 25) {
      attempts++;
      const coord = weightedRandomZone();

      try {
        const result = await new Promise<google.maps.StreetViewPanoramaData>(
          (resolve, reject) => {
            svServiceRef.current!.getPanorama(
              {
                location: coord,
                radius: 50000,
                preference: window.google.maps.StreetViewPreference.NEAREST,
                source: window.google.maps.StreetViewSource.DEFAULT,
              },
              (data, status) => {
                status === window.google.maps.StreetViewStatus.OK && data
                  ? resolve(data)
                  : reject(new Error(status as string));
              }
            );
          }
        );

        const panoId = result.location!.pano;
        const pLat = result.location!.latLng!.lat();
        const pLng = result.location!.latLng!.lng();

        // Skip if already seen this session, or not in Nepal bounding box
        if (visitedPanos.current.has(panoId) || !inNepal(pLat, pLng)) continue;

        // Perform reverse geocode to check for blacklisted regions (Bihar, UP, Shigatse/Tibet)
        const geocodeResult = await new Promise<google.maps.GeocoderResponse | null>((resolve) => {
          geocoderRef.current!.geocode({ location: { lat: pLat, lng: pLng } }, (results, status) => {
            resolve(status === "OK" ? { results: results || [] } : null);
          });
        });

        if (!geocodeResult) continue;

        const results = geocodeResult.results;
        const comps = results[0]?.address_components || [];
        const has = (val: string) => comps.some(c => c.long_name.toLowerCase().includes(val.toLowerCase()));

        // Filter: skip if it's Bihar, Uttar Pradesh, or Shigatse (Tibet)
        if (has("Bihar") || has("Uttar Pradesh") || has("Shigatse") || has("Tibet")) {
          console.log("Filtered out border location:", results[0]?.formatted_address);
          continue;
        }

        visitedPanos.current.add(panoId);

        // Apply to panorama
        svRef.current?.setPano(panoId);
        svRef.current?.setPov({
          heading: Math.random() * 360,
          pitch: (Math.random() - 0.5) * 8,
        });

        // Map geocode results to LocationInfo state
        let name = "Nepal", district = "", province = "Nepal";
        const get = (type: string) => comps.find((c) => c.types.includes(type))?.long_name ?? "";

        const locality = get("locality");
        const sub = get("sublocality") || get("sublocality_level_1");
        const a3 = get("administrative_area_level_3");
        const a2 = get("administrative_area_level_2");
        const a1 = get("administrative_area_level_1");

        name = locality || sub || a3 || a2 || "Nepal";
        district = a2 && a2 !== name ? a2 : a3 && a3 !== name ? a3 : "";
        province = a1 || "Nepal";

        const loc: LocationInfo = {
          panoId, name, district, province, lat: pLat, lng: pLng,
        };
        setLocation(loc);
        loadLikes(panoId);
        setLoading(false);
        setTimeout(() => setIsTransitioning(false), 200);

        found = true;
      } catch (_) {
        // Try a different coord
      }
    }

    if (!found) {
      setLoading(false);
      setIsTransitioning(false);
      setMapError("Couldn't find Nepal Street View coverage right now. Try another shuffle in a moment.");
    }
  }, []);

  // ── Likes (localStorage + optional shared storage) ───────────────────────
  const loadLikes = async (panoId: string) => {
    // Local fallback
    const localLiked = localStorage.getItem(`nsv_liked_${userId.current}_${panoId}`) === "1";
    const localCount = parseInt(localStorage.getItem(`nsv_count_${panoId}`) || "0");
    setLiked(localLiked);
    setLikeCount(localCount);

    // Shared storage (artifact context) — wrap in try/catch for production
    try {
      const countRes = await (window as any).storage?.get(`likes:${panoId}`, true);
      if (countRes) setLikeCount(parseInt(countRes.value) || 0);

      const userRes = await (window as any).storage?.get(
        `ul:${userId.current}:${panoId}`, false
      );
      if (userRes) setLiked(userRes.value === "1");
    } catch (_) {}
  };

  const handleLike = async () => {
    if (!location) return;
    const { panoId } = location;

    const newLiked = !liked;
    const newCount = Math.max(0, likeCount + (newLiked ? 1 : -1));

    setLiked(newLiked);
    setLikeCount(newCount);

    // Persist locally
    localStorage.setItem(`nsv_liked_${userId.current}_${panoId}`, newLiked ? "1" : "0");
    localStorage.setItem(`nsv_count_${panoId}`, String(newCount));

    // Shared storage
    try {
      await (window as any).storage?.set(`likes:${panoId}`, String(newCount), true);
      await (window as any).storage?.set(
        `ul:${userId.current}:${panoId}`, newLiked ? "1" : "0", false
      );
    } catch (_) {}
  };

  const handleShare = () => {
    const text = location
      ? `Exploring ${location.name}${location.province ? ", " + location.province : ""} on Nepal Street View!`
      : "Exploring Nepal on Street View!";
    const url = window.location.href;

    if (navigator.share) {
      navigator.share({ title: "Nepal Street View", text, url }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        setShareToast(true);
        setTimeout(() => setShareToast(false), 2000);
      }).catch(() => {});
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden"
      style={{ fontFamily: "'DM Sans', sans-serif", background: "#0f0f0f" }}
    >
      {/* ── HEADER ── */}
      <header
        className="shrink-0 flex items-center justify-between px-10 z-50 shadow-sm"
        style={{
          height: 96,
          background: "rgba(250,249,246,0.98)",
          borderBottom: "1px solid rgba(0,0,0,0.08)",
        }}
      >
        {/* Brand - Nepalish Logo */}
        <div onClick={() => navigateToPage('home')} className="cursor-pointer group flex items-center shrink-0">
          <div className="text-5xl font-flavina tracking-tighter flex items-end justify-center select-none lowercase leading-none text-black">
            <span>nepal</span>
            <div className="flex flex-col items-center px-1">
               <motion.div 
                 initial={{ y: -5, opacity: 0 }}
                 animate={{ y: 0, opacity: 1 }}
                 className="relative"
               >
                 <div className="absolute -top-[7px] left-1/2 -translate-x-1/2 z-10 w-6.5 h-3.2 overflow-hidden">
                   <div className="w-full h-full bg-[#8b0000] relative rounded-t-[2px]" style={{ clipPath: 'polygon(0% 100%, 10% 0%, 90% 10%, 100% 100%)' }}>
                     <div className="absolute inset-0 opacity-40 bg-[repeating-linear-gradient(45deg,#fff,#fff_1px,transparent_1px,transparent_3px)]" />
                   </div>
                 </div>
                 <div className="w-7 h-7 bg-white rounded-full border-[1.8px] border-black flex items-center justify-center relative mb-1">
                   <div className="flex gap-1.5 -translate-y-[1.8px]">
                     <motion.div style={{ x: tinyEyeX, y: tinyEyeY }} className="w-[4px] h-[4px] bg-black rounded-full" />
                     <motion.div style={{ x: tinyEyeX, y: tinyEyeY }} className="w-[4px] h-[4px] bg-black rounded-full" />
                   </div>
                   <div className="absolute w-3.2 h-[1.5px] border-b-[1.8px] border-black rounded-full translate-y-[1.2px]" />
                 </div>
               </motion.div>
               <div className="w-2.4 h-[32px] bg-black rounded-full" />
            </div>
            <span>sh</span>
          </div>
        </div>

        {/* Center title */}
        <div
          className="absolute left-1/2 -translate-x-1/2 pointer-events-none hidden lg:block text-center"
          style={{ fontSize: 26, fontWeight: 900, letterSpacing: "0.22em", textTransform: "uppercase", color: "#000", width: "50%" }}
        >
          ✦ Wonders Of Nepal's Street View
        </div>

        {/* Right: close */}
        <div className="flex items-center gap-4">
          <motion.button
            whileHover={{ scale: 1.04, background: "rgba(0,0,0,0.1)" }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigateToPage('home')}
            className="flex items-center gap-5 px-8 h-[64px] rounded-full"
            style={{ background: "rgba(0,0,0,0.06)", border: "none", cursor: "pointer" }}
          >
            <span className="text-[24px] font-bold uppercase tracking-[0.15em] text-[#333]">Close</span>
            <X size={32} color="#333" />
          </motion.button>
        </div>
      </header>

      {/* ── STREET VIEW AREA ── */}
      <div className="relative flex-1 overflow-hidden">
        {/* Street View mount point */}
        <div ref={svContainerRef} className="absolute inset-0" />

        {/* Dark transition flash */}
        <AnimatePresence>
          {isTransitioning && (
            <motion.div
              key="flash"
              className="absolute inset-0 z-40 pointer-events-none"
              style={{ background: "#0f0f0f" }}
              initial={{ opacity: 0.9 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: "easeOut" }}
            />
          )}
        </AnimatePresence>

        {/* Loading screen */}
        <AnimatePresence>
          {loading && (
            <motion.div
              key="loader"
              className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-4"
              style={{ background: "#0f0f0f" }}
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 0.75, repeat: Infinity, ease: "linear" }}
                style={{
                  width: 22, height: 22,
                  border: "2px solid rgba(255,255,255,0.08)",
                  borderTopColor: "rgba(255,255,255,0.5)",
                  borderRadius: "50%",
                }}
              />
              <div style={{ fontSize: 12, letterSpacing: "0.25em", textTransform: "uppercase", color: "rgba(255,255,255,0.4)" }}>
                Finding street view...
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Location card (top-right) ── */}
        <AnimatePresence>
          {mapError && !loading && (
            <motion.div
              key="map-error"
              className="absolute inset-0 z-50 flex items-center justify-center px-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div
                className="max-w-xl rounded-[2rem] border border-white/10 px-7 py-8 text-center"
                style={{ background: "rgba(15,15,15,0.9)", boxShadow: "0 24px 80px rgba(0,0,0,0.35)" }}
              >
                <div style={{ fontSize: 12, letterSpacing: "0.28em", textTransform: "uppercase", color: "rgba(255,255,255,0.45)" }}>
                  Street View Nepal
                </div>
                <h2 style={{ fontSize: 34, fontWeight: 700, color: "#fff", marginTop: 14, marginBottom: 14 }}>
                  This page needs one more thing
                </h2>
                <p style={{ color: "rgba(255,255,255,0.72)", fontSize: 16, lineHeight: 1.7 }}>
                  {mapError}
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  {mapsReady && (
                    <button
                      onClick={() => {
                        setMapError(null);
                        findRandom();
                      }}
                      className="rounded-full bg-white px-5 py-3 text-sm font-bold uppercase tracking-[0.2em] text-black transition hover:bg-[#f2f2f2]"
                    >
                      Retry
                    </button>
                  )}
                  <button
                    onClick={() => navigateToPage('home')}
                    className="rounded-full border border-white/20 px-5 py-3 text-sm font-bold uppercase tracking-[0.2em] text-white transition hover:border-white/40"
                  >
                    Back home
                  </button>
                </div>
              </div>
            </motion.div>
          )}
          {location && !loading && (
            <motion.div
              key={location.panoId + "_card"}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              style={{
                position: "absolute",
                top: 20, right: 20,
                zIndex: 40,
                background: "rgba(250,249,246,0.96)",
                borderRadius: 18,
                padding: "20px 24px",
                minWidth: 260,
                maxWidth: 380,
                border: "1px solid rgba(0,0,0,0.07)",
                boxShadow: "0 10px 40px rgba(0,0,0,0.08)"
              }}
            >
              <div
                style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: 52, fontWeight: 700,
                  color: "#000", lineHeight: 1, marginBottom: 10,
                }}
              >
                {location.name}
              </div>

              <div className="flex items-center gap-4 mt-5 pt-5 border-t border-black/5">
                <div style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", color: "#888", letterSpacing: "0.18em" }}>
                  Where
                </div>
                <div style={{ fontSize: 16, color: "#1a1a1a", fontWeight: 600, letterSpacing: "-0.01em" }}>
                  {[location.district, location.province]
                    .filter((s) => s && s !== location.name)
                    .join(", ") || "Nepal"}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Actions (bottom-right) ── */}
        <AnimatePresence>
          {location && !loading && (
            <motion.div
              key={location.panoId + "_actions"}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.28, delay: 0.05, ease: "easeOut" }}
              style={{ position: "absolute", right: 24, bottom: 28, zIndex: 40 }}
              className="flex flex-col items-center gap-5"
            >
              {/* Random Button - BIG CIRCLE on top */}
              <motion.button
                whileHover={{ scale: 1.05, background: "#C41E3A" }}
                whileTap={{ scale: 0.95 }}
                onClick={findRandom}
                disabled={loading}
                className="flex flex-col items-center justify-center shadow-2xl relative group"
                style={{
                  width: 120, height: 120,
                  background: "#1a1a1a", color: "#fff",
                  border: "none", borderRadius: "50%",
                  cursor: loading ? "not-allowed" : "pointer",
                  opacity: loading ? 0.5 : 1,
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                <motion.svg
                  animate={loading ? { rotate: 360 } : {}}
                  transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                  width="42" height="42" viewBox="0 0 24 24"
                  fill="none" stroke="currentColor" strokeWidth="2.5"
                  strokeLinecap="round" strokeLinejoin="round"
                >
                  <polyline points="17 1 21 5 17 9" />
                  <path d="M3 11V9a4 4 0 0 1 4-4h14" />
                  <polyline points="7 23 3 19 7 15" />
                  <path d="M21 13v2a4 4 0 0 1-4 4H3" />
                </motion.svg>
                <div style={{ fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 8 }}>
                  Shuffle
                </div>
              </motion.button>

              {/* Like Button - BIG CIRCLE in the middle */}
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleLike}
                title="Like this place"
                style={{
                  width: 120, height: 120,
                  borderRadius: "50%",
                  background: liked ? "rgba(255,240,242,0.97)" : "rgba(250,249,246,0.96)",
                  border: liked ? "1px solid rgba(196,30,58,0.25)" : "1px solid rgba(0,0,0,0.08)",
                  display: "flex", flexDirection: "column", alignItems: "center", justifyItems: "center", justifyContent: "center",
                  cursor: "pointer", gap: 6,
                  boxShadow: "0 10px 30px -5px rgba(0,0,0,0.15)"
                }}
              >
                <motion.svg
                  key={liked ? "filled" : "outline"}
                  initial={{ scale: 0.7 }}
                  animate={{ scale: 1 }}
                  width="44" height="44" viewBox="0 0 24 24"
                  fill={liked ? "#C41E3A" : "none"}
                  stroke={liked ? "#C41E3A" : "#555"}
                  strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
                >
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </motion.svg>
                <span style={{ fontSize: 16, fontWeight: 800, color: liked ? "#C41E3A" : "#777", lineHeight: 1 }}>
                  {likeCount > 0 ? formatCount(likeCount) : "Like"}
                </span>
              </motion.button>

              {/* Share Button - BIG CIRCLE at the bottom */}
              <motion.button
                whileHover={{ scale: 1.08, background: "#fff" }}
                whileTap={{ scale: 0.9 }}
                onClick={handleShare}
                title={shareToast ? "Copied Link!" : "Share"}
                style={{
                  width: 120, height: 120,
                  borderRadius: "50%",
                  background: "rgba(250,249,246,0.96)",
                  border: "1px solid rgba(0,0,0,0.08)",
                  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                  cursor: "pointer", gap: 6,
                  boxShadow: "0 10px 30px -5px rgba(0,0,0,0.15)"
                }}
              >
                <svg width="40" height="40" viewBox="0 0 24 24"
                  fill="none" stroke="#555" strokeWidth="2.2"
                  strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
                {shareToast && (
                  <motion.span 
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{ fontSize: 11, fontWeight: 800, color: "#C41E3A", position: "absolute", bottom: 20 }}
                  >
                    COPIED!
                  </motion.span>
                )}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Nepal badge (bottom-left) ── */}
        <AnimatePresence>
          {!loading && (
            <motion.div
              key="nepal-badge"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.28, delay: 0.1 }}
              style={{
                position: "absolute", bottom: 28, left: 14, zIndex: 40,
                display: "flex", alignItems: "center", gap: 7,
                background: "rgba(250,249,246,0.9)",
                borderRadius: 20, padding: "5px 12px 5px 8px",
                border: "1px solid rgba(0,0,0,0.07)",
                fontSize: 11, fontWeight: 500, color: "#555",
              }}
            >
              🇳🇵 <span>Nepal</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Google Fonts ── */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=DM+Sans:wght@300;400;500;600&display=swap');
      `}</style>
    </div>
  );
};
