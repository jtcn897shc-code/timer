import "./style.css";
import { gsap } from "gsap";
import {
  BACKGROUNDS,
  BG_HOLD,
  BUILD_AT,
  BUILD_KICKER,
  CORNERS,
  DURATION,
  FINALE_AT,
  KICKER,
  MOMENTS,
  WELCOME,
} from "./config";
import { Backgrounds } from "./backgrounds";
import { Finale } from "./finale";
import { Grain } from "./grain";
import { Moments } from "./moments";

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;

const stage = $("#stage");
const bgRoot = $("#bg");
const shade = $("#shade");
const corners = $("#corners");
const timer = $("#timer");
const kicker = $("#timer .kicker");
const clock = $("#timer .clock");
const welcome = $("#welcome");
const flash = $("#flash");

const grain = new Grain($<HTMLCanvasElement>("#grain-a"), $<HTMLCanvasElement>("#grain-b"));
const bg = new Backgrounds(bgRoot, BACKGROUNDS);
const moments = new Moments($("#moment"));
const finale = new Finale($("#finale"), stage);
bg.hold = BG_HOLD;

/* ---------- fit the 1920x1080 stage to the screen ---------- */

function fit() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.setProperty("--s", String(s));
}
addEventListener("resize", fit);
fit();

/* ---------- clock state ---------- */

const params = new URLSearchParams(location.search);
const duration = Number(params.get("t")) || DURATION;
const endParam = params.get("end"); // e.g. ?end=15:00 finishes at 3:00 PM today

let running = false;
let endAt = 0; // performance.now() timestamp when the count hits zero
let pausedLeft = duration * 1000;
let wallTarget: number | null = null;

if (endParam && /^\d{1,2}:\d{2}$/.test(endParam)) {
  const [h, m] = endParam.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  wallTarget = d.getTime();
}

function msLeft(now: number) {
  if (wallTarget !== null) return wallTarget - Date.now();
  return running ? endAt - now : pausedLeft;
}

function start() {
  if (running || wallTarget !== null) return;
  running = true;
  endAt = performance.now() + pausedLeft;
  document.body.classList.add("running");
}

function pause() {
  if (!running || wallTarget !== null) return;
  pausedLeft = Math.max(0, endAt - performance.now());
  running = false;
  document.body.classList.remove("running");
}

function nudge(sec: number) {
  if (wallTarget !== null) {
    wallTarget += sec * 1000;
  } else if (running) {
    endAt += sec * 1000;
  } else {
    pausedLeft = Math.max(0, pausedLeft + sec * 1000);
  }
}

/* ---------- timer display ---------- */

const two = (n: number) => String(n).padStart(2, "0");

function format(secs: number) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  // More than an hour away (e.g. ?end= opened early): show hours instead of 534 minutes.
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`;
}

function drawClock(secs: number) {
  clock.classList.toggle("long", secs >= 3600);
  clock.innerHTML = [...format(secs)]
    .map((c) => (c === ":" ? '<span class="colon">:</span>' : `<span>${c}</span>`))
    .join("");
}

function measureDigits() {
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.font = '700 100px "Array"';
  let max = 0;
  for (const d of "0123456789") max = Math.max(max, ctx.measureText(d).width);
  if (max > 0) clock.style.setProperty("--dw", `${(max / 100 + 0.04).toFixed(3)}em`);
}

let timerPlace: "hero" | "corner" | "hidden" = "hero";

function timerTo(place: typeof timerPlace) {
  if (place === timerPlace) return;
  timerPlace = place;
  gsap.killTweensOf(timer);
  gsap.killTweensOf(kicker);
  if (place === "hero") {
    gsap.to(timer, { x: 0, y: 0, scale: 1, opacity: 1, duration: 1.1, ease: "expo.inOut" });
    gsap.to(kicker, { opacity: 1, duration: 0.5, delay: 0.7 });
    gsap.to(corners, { opacity: 1, duration: 0.8, delay: 0.5 });
  } else if (place === "corner") {
    const s = 0.26;
    const w = clock.offsetWidth * s;
    const h = clock.offsetHeight * s;
    const cx = 1920 - 72 - w / 2;
    const cy = 1080 - 60 - h / 2;
    // The kicker sits above the clock, so the clock's centre is a little below the stage centre.
    const clockCy = clock.offsetTop + clock.offsetHeight / 2;
    gsap.to(kicker, { opacity: 0, duration: 0.3 });
    gsap.to(corners, { opacity: 0, duration: 0.5 });
    gsap.to(timer, {
      x: cx - 960,
      y: cy - 540 - (clockCy - 540) * s,
      scale: s,
      opacity: 1,
      duration: 1.1,
      ease: "expo.inOut",
    });
  } else {
    gsap.to(timer, { scale: 1.25, opacity: 0, duration: 0.35, ease: "power2.in" });
    gsap.to(corners, { opacity: 0, duration: 0.3 });
  }
}

/* ---------- look: colour grade + film weave ---------- */

const grade = { sat: 1, bright: 1, shade: 0.5 };
let lastFilter = "";
let lastWeave = 0;

function applyLook(now: number) {
  const f = `saturate(${grade.sat.toFixed(3)}) brightness(${grade.bright.toFixed(3)}) contrast(1.06)`;
  if (f !== lastFilter) {
    bgRoot.style.filter = f;
    lastFilter = f;
  }
  shade.style.opacity = grade.shade.toFixed(3);
  // Gate weave: the picture shivers a fraction of a pixel, like film in a projector.
  if (now - lastWeave > 83) {
    lastWeave = now;
    bgRoot.style.transform = `translate(${(Math.random() - 0.5) * 1.6}px, ${(Math.random() - 0.5) * 1.6}px)`;
  }
}

/* ---------- welcome home ---------- */

function showWelcome() {
  stage.classList.remove("is-light");
  welcome.innerHTML = `
    <div class="bgimg"><img src="/bg/dove.webp" alt=""></div>
    <div class="words xerox-heavy">${WELCOME.map((w) => `<div>${w}</div>`).join("")}</div>`;
  const words = welcome.querySelectorAll(".words div");
  const img = welcome.querySelector(".bgimg");
  gsap.set(welcome, { opacity: 1 });
  gsap.fromTo(flash, { opacity: 0.85 }, { opacity: 0, duration: 0.9, ease: "power2.out" });
  gsap.fromTo(
    words,
    { scale: 1.35, opacity: 0, y: 30 },
    { scale: 1, opacity: 1, y: 0, duration: 0.55, stagger: 0.14, ease: "power4.out" },
  );
  gsap.fromTo(stage, { x: -8 }, { x: 0, duration: 0.5, ease: "elastic.out(1, 0.3)", delay: 0.1, clearProps: "x" });
  gsap.to(words, { scale: 1.02, duration: 4, delay: 1, ease: "sine.inOut", yoyo: true, repeat: -1 });
  gsap.fromTo(img, { opacity: 0, scale: 1 }, { opacity: 0.5, duration: 5, delay: 1.2, ease: "sine.inOut" });
  gsap.to(img, { scale: 1.12, duration: 40, delay: 1.2, ease: "none" });
  gsap.to(grain, { level: 0.55, duration: 3 });
}

function hideWelcome() {
  gsap.killTweensOf([welcome, ...welcome.querySelectorAll("*")]);
  welcome.innerHTML = "";
  gsap.set(welcome, { opacity: 0 });
}

/* ---------- the timeline, driven by seconds left ---------- */

type Phase = "normal" | "build" | "finale" | "done";
let phase: Phase | null = null;
let lastSecs = -1;

const phaseOf = (secs: number): Phase =>
  secs <= 0 ? "done" : secs <= FINALE_AT ? "finale" : secs <= BUILD_AT ? "build" : "normal";

function enterPhase(next: Phase, prev: Phase | null) {
  if ((prev === "finale" || prev === "done") && (next === "normal" || next === "build")) {
    // Rewound out of the ending.
    finale.reset();
    hideWelcome();
    gsap.to(bgRoot, { opacity: 1, duration: 0.6 });
    timerPlace = "hidden";
    timerTo("hero");
  }
  if (next === "normal") {
    kicker.textContent = KICKER;
    bg.paused = false;
    bg.hold = BG_HOLD;
    bg.fade = 2.4;
    gsap.to(grade, { sat: 1, bright: 1, duration: 1.5 });
    gsap.to(grain, { level: 0.36, duration: 1.5 });
  }
  if (next === "build") {
    kicker.textContent = BUILD_KICKER;
    bg.paused = false;
    if (moments.current) moments.leave();
    timerTo("hero");
    gsap.to(grade, { shade: 0.45, duration: 1 });
  }
  if (next === "finale") {
    moments.clear();
    bg.paused = true;
    timerTo("hidden");
    gsap.to(bgRoot, { opacity: 0, duration: 0.3 });
    gsap.to(grade, { shade: 0, duration: 0.3 });
    gsap.to(grain, { level: 0.78, duration: 0.5 });
  }
  if (next === "done") {
    finale.end();
    gsap.delayedCall(0.45, showWelcome);
  }
}

function onSecond(secs: number, now: number) {
  const next = phaseOf(secs);
  if (next !== phase) {
    const prev = phase;
    phase = next;
    enterPhase(next, prev);
  }

  if (phase === "normal" || phase === "build") drawClock(secs);

  if (phase === "normal") {
    const m = Moments.at(MOMENTS, secs);
    if (m !== moments.current) {
      if (m) {
        moments.enter(m);
        if (m.bg) bg.show(m.bg, now);
        timerTo("corner");
        gsap.to(grade, { shade: 1, duration: 1.2 });
      } else {
        moments.leave();
        timerTo("hero");
        gsap.to(grade, { shade: 0.5, duration: 1.2 });
      }
    }
  }

  if (phase === "build") {
    // 0 at the start of the build-up, 1 just before the finale.
    const f = gsap.utils.clamp(0, 1, (BUILD_AT - secs) / (BUILD_AT - FINALE_AT - 1));
    bg.hold = gsap.utils.interpolate(3.2, 0.7, f);
    bg.fade = gsap.utils.interpolate(1.2, 0.12, f);
    gsap.to(grade, { sat: gsap.utils.interpolate(0.9, 0.15, f), bright: gsap.utils.interpolate(1, 0.85, f), duration: 0.8 });
    gsap.to(grain, { level: gsap.utils.interpolate(0.42, 0.68, f), duration: 0.8 });
    if (running || wallTarget !== null) {
      gsap.fromTo(clock, { scale: 1.06 }, { scale: 1, duration: 0.6, ease: "expo.out" });
    }
  }

  if (phase === "finale") finale.tick(secs);
}

/* ---------- main loop ---------- */

function frame(now: number) {
  const secs = Math.max(0, Math.ceil(msLeft(now) / 1000));
  if (secs !== lastSecs) {
    // Ticks are never skipped in the finale, even if a frame came late.
    lastSecs = secs;
    onSecond(secs, now);
  }
  bg.frame(now);
  finale.frame(now);
  applyLook(now);
  grain.frame(now);
  requestAnimationFrame(frame);
}

/* ---------- controls ---------- */

addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const step = e.shiftKey ? 60 : 10;
  switch (e.key) {
    case " ":
      e.preventDefault();
      if (running) pause();
      else start();
      break;
    case "ArrowLeft":
      nudge(step);
      break;
    case "ArrowRight":
      nudge(-step);
      break;
    case "f":
    case "F":
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(() => {});
      break;
    case "r":
    case "R":
      location.reload();
      break;
  }
});

stage.addEventListener("click", () => {
  if (!running) start();
});

let cursorTimer = 0;
addEventListener("mousemove", () => {
  document.body.classList.remove("hide-cursor");
  clearTimeout(cursorTimer);
  cursorTimer = window.setTimeout(() => document.body.classList.add("hide-cursor"), 2000);
});

/* ---------- boot ---------- */

(Object.keys(CORNERS) as (keyof typeof CORNERS)[]).forEach((k) => {
  const cls = { topLeft: "tl", topRight: "tr", bottomLeft: "bl" }[k];
  corners.querySelector(`.${cls}`)!.textContent = CORNERS[k];
});
kicker.textContent = KICKER;

Promise.all([document.fonts.load('700 100px "Array"'), bg.load()]).then(() => {
  document.body.classList.add("ready");
  if (wallTarget !== null) document.body.classList.add("running");
  measureDigits();
  bg.next();
  requestAnimationFrame(frame);
  if (params.has("start")) start();
});
