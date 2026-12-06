import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import type { Moment } from "./config";

gsap.registerPlugin(SplitText);

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function render(m: Moment): string {
  const kicker = `<div class="m-kicker label">${esc(m.kicker)}</div>`;
  if (m.kind === "statement") {
    return `${kicker}<p class="m-text">${esc(m.text)}</p>`;
  }
  if (m.kind === "event") {
    const details = m.details
      .map((d) => `<div class="m-in"><div class="lbl">${esc(d.label)}</div><div class="val">${esc(d.value)}</div></div>`)
      .join("");
    return `${kicker}<h2 class="m-title xerox">${esc(m.title)}</h2><div class="m-details">${details}</div>`;
  }
  const rows = m.rows
    .map(
      (r) =>
        `<div class="m-row m-in"><div class="name">${esc(r.name)}</div><div class="when">${esc(r.when)}</div><div class="where">${esc(r.where)}</div></div>`,
    )
    .join("");
  return `${kicker}<div class="m-rows">${rows}</div>`;
}

export class Moments {
  private active: Moment | null = null;
  private tl: gsap.core.Timeline | null = null;
  private split: SplitText | null = null;

  constructor(private root: HTMLElement) {}

  get current() {
    return this.active;
  }

  /** Which moment, if any, should be on screen with `secs` left on the clock. */
  static at(list: Moment[], secs: number): Moment | null {
    return list.find((m) => secs <= m.at && secs > m.at - m.length) ?? null;
  }

  enter(m: Moment) {
    this.clear();
    this.active = m;
    this.root.innerHTML = render(m);
    this.root.style.opacity = "1";

    const kicker = this.root.querySelector(".m-kicker");
    const body = this.root.querySelector(".m-text, .m-title");
    const extra = this.root.querySelectorAll(".m-in");
    const tl = gsap.timeline({ delay: 0.5 });

    tl.from(kicker, { opacity: 0, x: -24, duration: 0.6, ease: "power3.out" });
    if (body) {
      this.split = SplitText.create(body, { type: "lines", mask: "lines", linesClass: "line" });
      tl.from(
        this.split.lines,
        { yPercent: 110, duration: 1.1, stagger: 0.09, ease: "expo.out" },
        "-=0.3",
      );
    }
    if (extra.length) {
      tl.from(extra, { opacity: 0, y: 24, duration: 0.8, stagger: 0.12, ease: "power3.out" }, body ? "-=0.6" : "-=0.2");
    }
    this.tl = tl;
  }

  leave(): Promise<void> {
    if (!this.active) return Promise.resolve();
    this.active = null;
    this.tl?.kill();
    return new Promise((resolve) => {
      gsap.to(this.root, {
        opacity: 0,
        y: -16,
        duration: 0.7,
        ease: "power2.in",
        onComplete: () => {
          this.clear();
          resolve();
        },
      });
    });
  }

  clear() {
    this.tl?.kill();
    this.tl = null;
    this.split?.revert();
    this.split = null;
    gsap.killTweensOf(this.root);
    gsap.set(this.root, { y: 0 });
    this.root.innerHTML = "";
    this.active = null;
  }
}
