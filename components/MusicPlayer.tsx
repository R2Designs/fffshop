"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MusicEngine } from "@/lib/music/engine";
import { readJSON, writeJSON } from "@/lib/storage";

type Prefs = {
  /** null = never chosen; false = user switched music off. */
  on: boolean | null;
  volume: number;
  muted: boolean;
};

const PREFS_KEY = "vista:music";
const DEFAULT_PREFS: Prefs = { on: null, volume: 0.8, muted: false };

function loadPrefs(): Prefs {
  const p = readJSON<Partial<Prefs>>(PREFS_KEY, {});
  return {
    on: typeof p.on === "boolean" ? p.on : null,
    volume: typeof p.volume === "number" ? Math.min(1, Math.max(0, p.volume)) : DEFAULT_PREFS.volume,
    muted: p.muted === true,
  };
}

/**
 * Floating mini player ("the mall feeling").
 * Browsers block autoplay with sound, so music starts on the first click,
 * keypress or search, unless the user has turned it off or muted it before.
 */
export function MusicPlayer() {
  const engineRef = useRef<MusicEngine | null>(null);
  const loadingRef = useRef<Promise<MusicEngine> | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [title, setTitle] = useState("Café lo-fi");
  const [expanded, setExpanded] = useState(false);

  const getEngine = useCallback(async () => {
    if (engineRef.current) return engineRef.current;
    loadingRef.current ??= import("@/lib/music/engine").then(async ({ createEngine }) => {
      const e = await createEngine();
      e.onChange(() => setTitle(e.title()));
      setTitle(e.title());
      engineRef.current = e;
      return e;
    });
    return loadingRef.current;
  }, []);

  const savePrefs = useCallback((next: Prefs) => {
    setPrefs(next);
    writeJSON(PREFS_KEY, next);
  }, []);

  const play = useCallback(
    async (p: Prefs) => {
      try {
        const e = await getEngine();
        e.setVolume(p.muted ? 0 : p.volume);
        await e.play();
        setPlaying(true);
      } catch (err) {
        console.warn("[vista] music could not start", err);
      }
    },
    [getEngine],
  );

  // Load prefs after mount (localStorage isn't available during SSR).
  useEffect(() => {
    const p = loadPrefs();
    const id = setTimeout(() => {
      setPrefs(p);
      setHydrated(true);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  // Start on the first user interaction, unless the user opted out or muted.
  useEffect(() => {
    if (!hydrated || prefs.on === false || prefs.muted) return;
    let fired = false;
    const start = (ev: Event) => {
      if (fired) return;
      // Ignore interactions with the player itself; its buttons handle those.
      if ((ev.target as HTMLElement | null)?.closest?.("[data-music-player]")) return;
      fired = true;
      cleanup();
      void play(prefs);
    };
    const events = ["pointerup", "keydown", "touchend"] as const;
    const cleanup = () => events.forEach((e) => window.removeEventListener(e, start, true));
    events.forEach((e) => window.addEventListener(e, start, { capture: true }));
    return cleanup;
  }, [hydrated, prefs, play]);

  // Warm the Tone.js chunk when the browser is idle, so first play is quick.
  useEffect(() => {
    if (!hydrated || prefs.on === false) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    const id = w.requestIdleCallback ? w.requestIdleCallback(() => void import("tone")) : undefined;
    return () => {
      if (id !== undefined)
        (window as Window & { cancelIdleCallback?: (n: number) => void }).cancelIdleCallback?.(id);
    };
  }, [hydrated, prefs.on]);

  useEffect(() => () => engineRef.current?.dispose(), []);

  const togglePlay = async () => {
    if (playing) {
      engineRef.current?.pause();
      setPlaying(false);
      savePrefs({ ...prefs, on: false });
    } else {
      const next = { ...prefs, on: true, muted: false };
      savePrefs(next);
      await play(next);
    }
  };

  const toggleMute = () => {
    const next = { ...prefs, muted: !prefs.muted };
    savePrefs(next);
    engineRef.current?.setVolume(next.muted ? 0 : next.volume);
  };

  const changeVolume = (v: number) => {
    const next = { ...prefs, volume: v, muted: v === 0 };
    savePrefs(next);
    engineRef.current?.setVolume(next.muted ? 0 : v);
  };

  const showHint = hydrated && !playing && prefs.on !== false && !prefs.muted;

  return (
    <div
      data-music-player
      className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:right-5 sm:bottom-5"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      onFocus={() => setExpanded(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setExpanded(false);
      }}
    >
      <AnimatePresence>
        {showHint && (
          <motion.button
            type="button"
            onClick={togglePlay}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="text-muted-ink rounded-full bg-white/70 px-3 py-1 text-xs shadow-sm backdrop-blur-md"
          >
            ♪ Tap for ambience
          </motion.button>
        )}
      </AnimatePresence>

      <motion.div
        layout
        className="flex items-center gap-2 rounded-full border border-white/70 bg-white/60 py-1.5 pr-2 pl-1.5 shadow-[0_12px_36px_-14px_rgba(46,42,51,0.35)] backdrop-blur-xl"
        transition={{ type: "spring", stiffness: 400, damping: 34 }}
        animate={{ scale: expanded ? 1.03 : 1 }}
      >
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pause ambient music" : "Play ambient music"}
          aria-pressed={playing}
          className="relative grid h-9 w-9 place-items-center rounded-full"
        >
          {/* Vinyl record */}
          <svg
            aria-hidden
            viewBox="0 0 36 36"
            className={`absolute inset-0 h-9 w-9 ${playing ? "vista-spin" : ""}`}
          >
            <circle cx="18" cy="18" r="17" fill="#2E2A33" />
            <circle cx="18" cy="18" r="13" fill="none" stroke="#4A4452" strokeWidth="0.6" />
            <circle cx="18" cy="18" r="10" fill="none" stroke="#4A4452" strokeWidth="0.6" />
            <circle cx="18" cy="18" r="6.5" fill="#E8A9A9" />
            <path d="M18 11.5a6.5 6.5 0 0 1 6.5 6.5" stroke="#F6D6D6" strokeWidth="1.2" fill="none" />
            <circle cx="18" cy="18" r="1.2" fill="#2E2A33" />
          </svg>
          <span className="text-ink relative grid h-5 w-5 place-items-center rounded-full bg-white/85">
            {playing ? (
              <svg aria-hidden viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="currentColor">
                <rect x="2" y="1.5" width="2.6" height="9" rx="0.8" />
                <rect x="7.4" y="1.5" width="2.6" height="9" rx="0.8" />
              </svg>
            ) : (
              <svg aria-hidden viewBox="0 0 12 12" className="ml-px h-2.5 w-2.5" fill="currentColor">
                <path d="M3 1.8v8.4L10 6z" />
              </svg>
            )}
          </span>
        </button>

        <div className="hidden min-w-0 flex-col sm:flex">
          <span className="text-ink max-w-[9.5rem] truncate text-xs font-medium">{title}</span>
          <span className="text-muted-ink text-[10px]">
            {playing ? (prefs.muted ? "Muted" : "Now playing") : "Paused"}
          </span>
        </div>

        <AnimatePresence initial={false}>
          {expanded && (
            <motion.label
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 84, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="flex items-center overflow-hidden"
            >
              <span className="sr-only">Volume</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={prefs.muted ? 0 : prefs.volume}
                onChange={(e) => changeVolume(Number(e.target.value))}
                className="h-1 w-20 cursor-pointer accent-[#C98989]"
              />
            </motion.label>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={prefs.muted ? "Unmute" : "Mute"}
          aria-pressed={prefs.muted}
          className="text-ink/80 grid h-8 w-8 place-items-center rounded-full hover:bg-white/70"
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
            {prefs.muted ? (
              <path d="M16 9.5l5 5M21 9.5l-5 5" />
            ) : (
              <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
            )}
          </svg>
        </button>
      </motion.div>
    </div>
  );
}
