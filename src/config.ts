// Everything you are likely to edit lives in this file.

/** Length of the countdown, in seconds. Override with ?t=90 in the URL. */
export const DURATION = 600;

/** Small text in the corners while the big timer is showing. */
export const CORNERS = {
  topLeft: "Worship & Healing Service",
  topRight: "Sunday · 3:00 PM",
  bottomLeft: "33761 Essendene Ave",
};

export const KICKER = "Service begins in";
/** Replaces the kicker during the build-up before the final ten seconds. */
export const BUILD_KICKER = "Almost home";
export const WELCOME = ["Welcome", "Home"];

export type BgName = "cross" | "dove" | "clouds" | "poppies" | "cosmos" | "meadow";

export interface Background {
  name: BgName;
  src: string;
  /**
   * cover: fills the screen and pans slowly from `pan[0]` to `pan[1]`
   *        (0 = top of the photo, 1 = bottom).
   * float: the photo sits in the middle and its edges fade into `tone`,
   *        for dark photos with one subject.
   */
  fit: "cover" | "float";
  pan?: [number, number];
  tone?: string;
}

export const BACKGROUNDS: Background[] = [
  { name: "clouds", src: "/bg/clouds.webp", fit: "cover", pan: [0.15, 0.75] },
  { name: "poppies", src: "/bg/poppies.webp", fit: "cover", pan: [0.25, 0.75] },
  { name: "cross", src: "/bg/cross.webp", fit: "float", tone: "#0d1514" },
  { name: "cosmos", src: "/bg/cosmos.webp", fit: "cover", pan: [0.7, 0.3] },
  { name: "meadow", src: "/bg/meadow.webp", fit: "cover", pan: [0.2, 0.6] },
  { name: "dove", src: "/bg/dove.webp", fit: "float", tone: "#0b0807" },
];

/** Seconds each background stays up during the normal part of the countdown. */
export const BG_HOLD = 13;

const VISION =
  "A glorious church evangelizing and discipling Filipinos and all the peoples of the world through teaching, preaching and living-out the full-Gospel of the Lord Jesus Christ.";
const MISSION =
  "To bring all peoples to the kingdom of the living God regardless of race, status, belief and religious affiliations through the saving, healing, delivering, and transforming power of the Lord Jesus Christ.";

export type Moment =
  | { kind: "statement"; at: number; length: number; bg?: BgName; kicker: string; text: string }
  | {
      kind: "event";
      at: number;
      length: number;
      bg?: BgName;
      kicker: string;
      title: string;
      details: { label: string; value: string }[];
    }
  | {
      kind: "list";
      at: number;
      length: number;
      bg?: BgName;
      kicker: string;
      rows: { name: string; when: string; where: string }[];
    };

/**
 * Moments take over the screen while the timer shrinks into the corner.
 * `at` is the time left on the clock (in seconds) when the moment starts.
 */
export const MOMENTS: Moment[] = [
  { kind: "statement", at: 540, length: 20, bg: "cross", kicker: "Our Vision", text: VISION },
  {
    kind: "event",
    at: 460,
    length: 18,
    bg: "clouds",
    kicker: "Join us this Wednesday",
    title: "Prayer Revival Meeting",
    details: [
      { label: "When", value: "Wednesday · 7:30 PM" },
      { label: "Where", value: "33761 Essendene Ave" },
    ],
  },
  { kind: "statement", at: 380, length: 20, bg: "dove", kicker: "Our Mission", text: MISSION },
  {
    kind: "event",
    at: 300,
    length: 18,
    bg: "poppies",
    kicker: "You belong here",
    title: "Weekly Lifegroups",
    details: [
      { label: "When", value: "Once a week" },
      { label: "How", value: "Contact your leader" },
    ],
  },
  {
    kind: "list",
    at: 220,
    length: 20,
    bg: "meadow",
    kicker: "This week at church",
    rows: [
      { name: "Worship & Healing Service", when: "Sunday · 3:00 PM", where: "33761 Essendene Ave" },
      { name: "Prayer Revival Meeting", when: "Wednesday · 7:30 PM", where: "33761 Essendene Ave" },
      { name: "Weekly Lifegroups", when: "Once a week", where: "Contact your leader" },
    ],
  },
  { kind: "statement", at: 140, length: 18, bg: "cross", kicker: "Our Vision", text: VISION },
  { kind: "statement", at: 78, length: 18, bg: "dove", kicker: "Our Mission", text: MISSION },
];

/** When the build-up starts (seconds left). Backgrounds speed up, colour drains, grain rises. */
export const BUILD_AT = 30;
/** When the physical countdown takes over (seconds left). */
export const FINALE_AT = 10;
