import { gsap } from "gsap";
import type { Background, BgName } from "./config";

export class Backgrounds {
  private imgs = new Map<BgName, HTMLImageElement>();
  private current: HTMLElement | null = null;
  private currentName: BgName | null = null;
  private index = -1;
  private nextAt = 0;
  /** Seconds each picture holds before the next one comes in. */
  hold = 13;
  /** Seconds the crossfade takes. */
  fade = 2.4;
  paused = false;

  constructor(
    private root: HTMLElement,
    private list: Background[],
  ) {}

  load(): Promise<void> {
    return Promise.all(
      this.list.map(
        (b) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.decoding = "async";
            img.src = b.src;
            img.alt = "";
            this.imgs.set(b.name, img);
            img.decode().then(resolve, resolve);
          }),
      ),
    ).then(() => undefined);
  }

  get name() {
    return this.currentName;
  }

  /** Called every frame with performance.now(). Advances the loop when due. */
  frame(now: number) {
    if (this.paused) return;
    if (now >= this.nextAt) this.next(now);
  }

  next(now = performance.now()) {
    this.index = (this.index + 1) % this.list.length;
    if (this.list[this.index].name === this.currentName) this.index = (this.index + 1) % this.list.length;
    this.show(this.list[this.index].name, now);
  }

  /** Bring a specific picture in now (used by moments) and restart the hold. */
  show(name: BgName, now = performance.now(), fade = this.fade) {
    const b = this.list.find((x) => x.name === name);
    const src = this.imgs.get(name);
    if (!b || !src) return;
    this.index = this.list.indexOf(b);
    this.nextAt = now + (this.hold + fade) * 1000;
    if (name === this.currentName) return;
    this.currentName = name;

    const slot = document.createElement("div");
    slot.className = `slot ${b.fit}`;
    if (b.tone) slot.style.background = b.tone;
    const img = src.cloneNode() as HTMLImageElement;
    slot.appendChild(img);
    this.root.appendChild(slot);

    const life = this.hold + fade * 2 + 2;
    if (b.fit === "cover") {
      const h = (1920 / src.naturalWidth) * src.naturalHeight;
      const excess = Math.max(0, h - 1080);
      const [p0, p1] = b.pan ?? [0.3, 0.7];
      gsap.fromTo(
        img,
        { y: -excess * p0, scale: 1.04 },
        { y: -excess * p1, scale: 1.12, duration: life, ease: "none" },
      );
    } else {
      const dir = Math.random() < 0.5 ? -1 : 1;
      gsap.fromTo(
        img,
        { xPercent: -50, yPercent: -50, x: -30 * dir, scale: 1, rotation: -1 * dir },
        { x: 30 * dir, scale: 1.1, rotation: 1 * dir, duration: life, ease: "none" },
      );
    }

    const prev = this.current;
    this.current = slot;
    gsap.to(slot, { opacity: 1, duration: fade, ease: "sine.inOut" });
    if (prev) {
      gsap.to(prev, {
        opacity: 0,
        duration: fade,
        delay: fade * 0.35,
        ease: "sine.inOut",
        onComplete: () => {
          gsap.killTweensOf(prev.firstChild);
          prev.remove();
        },
      });
    }
  }

  /** Hard cut, used when the build-up gets fast. */
  cut(now = performance.now()) {
    const fade = this.fade;
    this.fade = 0.12;
    this.next(now);
    this.fade = fade;
  }
}
