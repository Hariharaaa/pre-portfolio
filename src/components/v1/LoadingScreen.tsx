"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { enableSound, playClick, playTick } from "@/components/v1/sound";

const MIN_DURATION = 2600; // ms, long enough to enjoy the show
const BOOST = 7; // % added per click while loading
const STRIPS = 5; // shutter strips for the exit

const quips = [
  "Brewing chai",
  "Untangling hackathon wires",
  "Debugging at 3 AM",
  "Counting ₹72,790",
  "Waiting for the midnight metro",
  "Practising Japanese (N5, still)",
  "Feeding the crowd",
  "Pushing to main, carefully",
];

const stampWords = ["SHIP!", "HACK!", "DEBUG!", "BUILD!", "DEPLOY!", "NICE!", "+7%", "ZOOM!"];

// Crowd sprite sheet used by the hero: 15 characters across, 7 down
const SPRITE = { src: "/images/peeps/all-peeps.png", cols: 15, rows: 7 };

interface Stamp {
  id: number;
  x: number;
  y: number;
  word: string;
  rotate: number;
}

// Full-screen intro: counts 000 to 100 while the page loads, then waits for Enter.
// Clicking while it loads speeds it up, and any click switches sound on for the rest of the visit.
export function LoadingScreen() {
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const [quip, setQuip] = useState(0);
  const [peep, setPeep] = useState<{ col: number; row: number } | null>(null);
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const loaded = useRef(false);
  const bonus = useRef(0);
  const enterRef = useRef<HTMLButtonElement>(null);
  const counter = useAnimationControls();
  const done = progress >= 100;

  // Lock scrolling while the intro covers the page
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.scrollTo(0, 0);
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Drive the counter: time plus click boosts, held at 90% until the page and fonts have loaded
  useEffect(() => {
    const markLoaded = () => {
      document.fonts.ready.then(() => {
        loaded.current = true;
      });
    };
    if (document.readyState === "complete") markLoaded();
    else window.addEventListener("load", markLoaded, { once: true });

    const start = performance.now();
    let frame = 0;
    let shown = 0;
    let firstFrame = true;
    const step = (now: number) => {
      if (firstFrame) {
        firstFrame = false;
        // Pick a random runner from the hero's crowd
        setPeep({ col: Math.floor(Math.random() * SPRITE.cols), row: Math.floor(Math.random() * SPRITE.rows) });
      }
      const timeShare = Math.min(1, (now - start) / MIN_DURATION);
      const eased = 1 - Math.pow(1 - timeShare, 2.4);
      const raw = Math.min(100, Math.round(eased * 100 + bonus.current));
      const target = loaded.current ? raw : Math.min(90, raw);
      if (target !== shown) {
        shown = target;
        setProgress(target);
      }
      if (shown < 100) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("load", markLoaded);
    };
  }, []);

  // Rotate the joke status lines while loading
  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setQuip((q) => (q + 1) % quips.length), 850);
    return () => clearInterval(id);
  }, [done]);

  // Jolt the counter at each quarter, slam it at 100
  const lastMilestone = useRef(0);
  useEffect(() => {
    const milestone = Math.floor(progress / 25) * 25;
    if (milestone > lastMilestone.current) {
      lastMilestone.current = milestone;
      if (milestone === 100) {
        counter.start({ scale: [1.18, 0.96, 1], rotate: [-3, 1, 0], transition: { duration: 0.45, ease: "easeOut" } });
      } else {
        counter.start({ x: [0, -10, 8, -4, 0], rotate: [0, -2, 2, 0], transition: { duration: 0.35 } });
      }
    }
  }, [progress, counter]);

  const leave = useCallback(() => {
    if (leaving) return;
    enableSound();
    setLeaving(true);
  }, [leaving]);

  // Once ready, Enter or Space anywhere opens the site
  useEffect(() => {
    if (!done || leaving) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        leave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, leaving, leave]);

  // Click anywhere while loading: stamp a word where you clicked and boost the counter
  const boost = (e: React.PointerEvent<HTMLDivElement>) => {
    if (done || leaving) return;
    bonus.current += BOOST;
    playTick();
    const stamp: Stamp = {
      id: performance.now() + Math.random(),
      x: e.clientX,
      y: e.clientY,
      word: stampWords[Math.floor(Math.random() * stampWords.length)],
      rotate: (Math.random() - 0.5) * 30,
    };
    setStamps((list) => [...list.slice(-8), stamp]);
    setTimeout(() => setStamps((list) => list.filter((s) => s.id !== stamp.id)), 900);
  };

  if (!open) return null;

  const status = done ? "Ready. Let's go" : quips[quip];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Loading Harihara Srinivas' portfolio"
      onPointerDown={boost}
      className={`fixed inset-0 z-[200] font-sans select-none ${done ? "" : "cursor-pointer"}`}
    >
      {/* Shutter strips: the black background, which slide up one after another on exit */}
      <div className="absolute inset-0 flex" aria-hidden="true">
        {Array.from({ length: STRIPS }, (_, i) => (
          <motion.div
            key={i}
            className="h-full flex-1 bg-black -mx-px"
            initial={false}
            animate={leaving ? { y: "-100%" } : { y: "0%" }}
            transition={{ duration: 0.75, ease: [0.76, 0, 0.24, 1], delay: leaving ? 0.15 + i * 0.07 : 0 }}
            onAnimationComplete={() => {
              if (leaving && i === STRIPS - 1) setOpen(false);
            }}
          />
        ))}
      </div>

      {/* Content */}
      <motion.div
        animate={{ opacity: leaving ? 0 : 1, y: leaving ? -30 : 0 }}
        transition={{ duration: 0.25 }}
        className="relative h-full text-white flex flex-col justify-between p-5 md:p-12"
      >
        {/* Top bar */}
        <div className="flex items-start justify-between gap-4 text-[12px] md:text-[14px] font-black uppercase tracking-[0.2em]">
          <span className="border-[3px] border-white px-3 py-2">[ {done ? "Ready" : "Loading"} ]</span>
          <span className="text-right">Harihara<br className="sm:hidden" /> Srinivas</span>
        </div>

        {/* Counter + status */}
        <div className="flex flex-col items-start">
          <motion.span
            animate={counter}
            aria-live="polite"
            className="inline-block origin-bottom-left text-[34vw] md:text-[22vw] leading-[0.8] font-black tracking-tighter tabular-nums"
          >
            {String(progress).padStart(3, "0")}
          </motion.span>
          <div className="mt-4 h-[24px] overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.span
                key={status}
                initial={{ y: 24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -24, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="block text-[14px] md:text-[18px] font-black uppercase tracking-[0.15em] text-[#888888]"
              >
                {status}{done ? "." : "..."}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>

        {/* Track with runner, then Enter */}
        <div className="min-h-[120px] flex items-end">
          <AnimatePresence mode="wait">
            {!done ? (
              <motion.div key="track" exit={{ opacity: 0, y: 10 }} className="w-full">
                <div className="relative w-full h-[16px] md:h-[20px] border-[3px] border-white">
                  <div className="h-full bg-white origin-left" style={{ transform: `scaleX(${progress / 100})` }} />

                  {/* Runner: a character from the hero's crowd, drawn in white line-art */}
                  {peep && (
                    <div
                      className="absolute bottom-full mb-1 w-[64px] md:w-[84px] -translate-x-1/2"
                      style={{ left: `${progress}%` }}
                      aria-hidden="true"
                    >
                      <motion.div
                        animate={{ y: [0, -7, 0], rotate: [-4, 4, -4] }}
                        transition={{ duration: 0.4, repeat: Infinity, ease: "easeInOut" }}
                        className="aspect-[240/324] w-full invert"
                        style={{
                          backgroundImage: `url(${SPRITE.src})`,
                          backgroundSize: `${SPRITE.cols * 100}% ${SPRITE.rows * 100}%`,
                          backgroundPosition: `${(peep.col / (SPRITE.cols - 1)) * 100}% ${(peep.row / (SPRITE.rows - 1)) * 100}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
                <p className="mt-4 text-[11px] md:text-[12px] font-black uppercase tracking-[0.2em] text-[#888888]">
                  ⚡ Click anywhere to speed it up
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="enter"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                onAnimationComplete={() => enterRef.current?.focus({ preventScroll: true })}
                className="w-full flex flex-col sm:flex-row sm:items-end justify-between gap-4"
              >
                <motion.button
                  ref={enterRef}
                  type="button"
                  onClick={leave}
                  onPointerDown={(e) => e.stopPropagation()}
                  onMouseEnter={playClick}
                  animate={{ rotate: [0, -3, 3, -2, 0] }}
                  transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 1.6 }}
                  className="group self-start bg-white text-black border-[4px] border-white px-8 py-4 md:px-10 md:py-5 text-[20px] md:text-[28px] font-black uppercase tracking-tight shadow-[8px_8px_0_#888888] hover:shadow-[11px_11px_0_#888888] active:shadow-none transition-shadow duration-200 outline-none focus-visible:ring-4 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-black"
                >
                  [ Let&apos;s go <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span> ]
                </motion.button>
                <span className="text-[11px] md:text-[12px] font-black uppercase tracking-[0.2em] text-[#888888]">
                  🔊 Best with sound on · Press Enter
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Click stamps */}
      <AnimatePresence>
        {stamps.map((s) => (
          <motion.span
            key={s.id}
            aria-hidden="true"
            initial={{ scale: 0.3, opacity: 0, rotate: s.rotate - 20 }}
            animate={{ scale: 1, opacity: 1, rotate: s.rotate }}
            exit={{ opacity: 0, y: -40, scale: 0.8 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
            className="pointer-events-none fixed z-10 -translate-x-1/2 -translate-y-1/2 bg-white text-black border-[3px] border-black px-3 py-1 text-[16px] md:text-[22px] font-black shadow-[4px_4px_0_#888888]"
            style={{ left: s.x, top: s.y }}
          >
            {s.word}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}
