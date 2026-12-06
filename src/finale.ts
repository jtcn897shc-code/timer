// The last ten seconds: each number punches in at full size, then drops into
// a physics pile like the "Physical Clocks" reference, while the screen
// flips between ink and paper on every tick.
import { gsap } from "gsap";
import Matter from "matter-js";

const { Engine, Bodies, Composite, Body } = Matter;

const W = 1920;
const H = 1080;
const BIG = 620;
const PILE = 190;
const STEP = 1000 / 60;

interface Piece {
  el: HTMLElement;
  body: Matter.Body;
  w: number;
  h: number;
  look: { scale: number };
}

const pad = (n: number) => String(n).padStart(2, "0");

export class Finale {
  private engine: Matter.Engine | null = null;
  private floor: Matter.Body | null = null;
  private pieces: Piece[] = [];
  private big: HTMLElement | null = null;
  private lastStep = 0;
  private acc = 0;
  running = false;

  constructor(
    private root: HTMLElement,
    private stage: HTMLElement,
  ) {}

  start() {
    this.reset();
    this.running = true;
    this.engine = Engine.create({ gravity: { x: 0, y: 1.7 } });
    this.floor = Bodies.rectangle(W / 2, H + 60, W * 2, 120, { isStatic: true, friction: 0.9 });
    const wallL = Bodies.rectangle(-60, H / 2, 120, H * 4, { isStatic: true });
    const wallR = Bodies.rectangle(W + 60, H / 2, 120, H * 4, { isStatic: true });
    Composite.add(this.engine.world, [this.floor, wallL, wallR]);
    gsap.to(this.root, { opacity: 1, duration: 0.25, ease: "power2.out" });
  }

  /** Show `n` big in the middle; the previous big number falls into the pile. */
  tick(n: number) {
    if (!this.running) this.start();
    this.dropBig();
    this.stage.classList.toggle("is-light", n % 2 === 0);

    const el = document.createElement("div");
    el.className = "num big xerox";
    el.textContent = pad(n);
    this.root.appendChild(el);
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const rot = gsap.utils.random(-5, 5);
    gsap.fromTo(
      el,
      { x: (W - w) / 2, y: (H - h) / 2, scale: 1.55, rotation: rot * 3, opacity: 0, transformOrigin: "50% 50%" },
      { scale: 1, rotation: rot, opacity: 1, duration: 0.42, ease: "expo.out" },
    );
    this.big = el;
  }

  private dropBig() {
    const el = this.big;
    if (!el || !this.engine) return;
    this.big = null;
    gsap.killTweensOf(el);
    const rot = (Number(gsap.getProperty(el, "rotation")) * Math.PI) / 180;

    el.className = "num pile";
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    gsap.set(el, { clearProps: "all" });

    const body = Bodies.rectangle(W / 2 + gsap.utils.random(-20, 20), H / 2, w * 0.94, h * 0.9, {
      chamfer: { radius: 18 },
      restitution: 0.22,
      friction: 0.7,
      frictionAir: 0.012,
      density: 0.002,
      angle: rot,
    });
    // Alternate sides so the pile spreads across the floor instead of stacking into a tower.
    const side = this.pieces.length % 2 ? 1 : -1;
    Body.setVelocity(body, { x: side * gsap.utils.random(10, 22), y: gsap.utils.random(-9, -4) });
    Body.setAngularVelocity(body, gsap.utils.random(-0.12, 0.12));
    Composite.add(this.engine.world, body);

    const look = { scale: BIG / PILE };
    gsap.to(look, { scale: 1, duration: 0.45, ease: "power3.out" });
    this.pieces.push({ el, body, w, h, look });
  }

  /** Zero: the last number drops and the floor opens. */
  end(): Promise<void> {
    this.dropBig();
    return new Promise((resolve) => {
      gsap.delayedCall(0.15, () => {
        if (this.engine && this.floor) {
          Composite.remove(this.engine.world, this.floor);
          this.engine.gravity.y = 3;
        }
      });
      gsap.to(this.root, {
        opacity: 0,
        duration: 0.4,
        delay: 1.4,
        ease: "power2.in",
        onComplete: () => {
          this.reset();
          resolve();
        },
      });
    });
  }

  frame(now: number) {
    if (!this.engine) return;
    // Fixed 60 Hz steps, so a slow machine drops frames but never runs in slow motion.
    this.acc += Math.min(250, now - (this.lastStep || now));
    this.lastStep = now;
    while (this.acc >= STEP) {
      Engine.update(this.engine, STEP);
      this.acc -= STEP;
    }
    for (const p of this.pieces) {
      const { x, y } = p.body.position;
      p.el.style.transform = `translate(${x - p.w / 2}px, ${y - p.h / 2}px) rotate(${p.body.angle}rad) scale(${p.look.scale})`;
    }
  }

  reset() {
    this.running = false;
    gsap.killTweensOf(this.root);
    if (this.engine) Engine.clear(this.engine);
    this.engine = null;
    this.floor = null;
    this.pieces = [];
    this.big = null;
    this.lastStep = 0;
    this.acc = 0;
    this.root.innerHTML = "";
    this.root.style.opacity = "0";
    this.stage.classList.remove("is-light");
  }
}
