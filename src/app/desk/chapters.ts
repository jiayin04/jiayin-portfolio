// The Dreamer's Desk: one "chapter" per spot in the room.
// Scrolling moves the camera from chapter to chapter; each object
// appears the first time you reach it. Edit copy, colours and
// camera angles here.

export type PanelKey = "about" | "projects" | "skills" | "experience" | "connect";

export type CursorKind =
  | "default"
  | "pointer"
  | "text"
  | "star"
  | "lamp"
  | "frame"
  | "code"
  | "book"
  | "pin"
  | "plane";

export type ObjectId = "window" | "lamp" | "frame" | "laptop" | "bookshelf" | "jar" | "corkboard" | "plane";

export interface Chapter {
  /** Also used as the section id, so the navbar links keep working. */
  id: string;
  eyebrow: string;
  title: string;
  blurb: string;
  cta?: string;
  /** What the main button does. */
  action?: { type: "panel"; panel: PanelKey } | { type: "burst" } | { type: "openBook" };
  /** Optional quieter second button that opens the classic list. */
  listPanel?: PanelKey;
  object?: ObjectId;
  color: string;
  camera: [number, number, number];
  target: [number, number, number];
}

export const OBJECT_STYLE: Record<ObjectId, { color: string; cursor: CursorKind; label: string }> = {
  window: { color: "#c4b5fd", cursor: "star", label: "Make a wish" },
  lamp: { color: "#fcd34d", cursor: "lamp", label: "Flip the lamp" },
  frame: { color: "#f472b6", cursor: "frame", label: "About me" },
  laptop: { color: "#fb923c", cursor: "code", label: "All projects" },
  bookshelf: { color: "#f2b880", cursor: "book", label: "Project shelf" },
  jar: { color: "#60a5fa", cursor: "star", label: "Jar of skills" },
  corkboard: { color: "#34d399", cursor: "pin", label: "Corkboard" },
  plane: { color: "#a78bfa", cursor: "plane", label: "Message me" },
};

export const CHAPTERS: Chapter[] = [
  {
    id: "home",
    eyebrow: "Welcome in",
    title: "Work Hard, Dream Big",
    blurb: "",
    object: "window",
    color: OBJECT_STYLE.window.color,
    camera: [-1.2, 1.55, 1.4],
    target: [-0.6, 1.6, -3],
  },
  {
    id: "about",
    eyebrow: "01 · The photo frame",
    title: "About me",
    blurb: "A passionate software engineering student, always eager to learn and innovate.",
    cta: "Look closer",
    action: { type: "panel", panel: "about" },
    object: "frame",
    color: OBJECT_STYLE.frame.color,
    camera: [1.95, 1.2, -1.2],
    target: [1.25, 0.98, -2.6],
  },
  {
    id: "projects",
    eyebrow: "02 · The bookshelf",
    title: "Projects",
    blurb: "Every book on this shelf is something I built. Hover to peek, click to pull one out and read it.",
    cta: "Pull out the newest",
    action: { type: "openBook" },
    listPanel: "projects",
    object: "bookshelf",
    color: OBJECT_STYLE.bookshelf.color,
    camera: [-2.35, 1.38, -0.75],
    target: [-2.55, 1.25, -2.9],
  },
  {
    id: "skills",
    eyebrow: "03 · The jar of stars",
    title: "My tech stack",
    blurb: "I keep everything I've learned in a jar. Uncork it and see what flies out.",
    cta: "Uncork the jar",
    action: { type: "burst" },
    listPanel: "skills",
    object: "jar",
    color: OBJECT_STYLE.jar.color,
    camera: [0.75, 1.3, 0.55],
    target: [0.85, 1.5, -2.2],
  },
  {
    id: "experience",
    eyebrow: "04 · The corkboard",
    title: "Moments I've pinned up",
    blurb: "Competitions, events and jobs, all pinned up in one place.",
    cta: "Read the board",
    action: { type: "panel", panel: "experience" },
    object: "corkboard",
    color: OBJECT_STYLE.corkboard.color,
    camera: [1.95, 1.75, -0.95],
    target: [2.6, 1.85, -3],
  },
  {
    id: "connect",
    eyebrow: "05 · Mail by paper plane",
    title: "Let's connect",
    blurb: "Got an idea, an internship or just want to chat? Send a plane my way.",
    cta: "Write me a message",
    action: { type: "panel", panel: "connect" },
    object: "plane",
    color: OBJECT_STYLE.plane.color,
    camera: [-1.05, 1.3, -0.95],
    target: [-0.2, 0.86, -2.1],
  },
  {
    id: "room",
    eyebrow: "The whole room",
    title: "My little corner of the universe",
    blurb: "Everything is switched on now. Click anything in the room to explore it again.",
    color: "#c4b5fd",
    camera: [2.9, 2.5, 3.6],
    target: [0.1, 1.2, -1.9],
  },
];

/** Chapter index at which each object first appears. */
export const REVEAL_AT: Record<ObjectId, number> = {
  window: 0,
  lamp: 0,
  laptop: 0,
  frame: 1,
  bookshelf: 2,
  jar: 3,
  corkboard: 4,
  plane: 5,
};

export const PANEL_FOR_OBJECT: Partial<Record<ObjectId, PanelKey>> = {
  frame: "about",
  laptop: "projects",
  corkboard: "experience",
  plane: "connect",
};

export const BOOK_COLORS = [
  { cover: "#b9a3e3", ink: "#2b2147" },
  { cover: "#f2b89f", ink: "#4a2418" },
  { cover: "#f1d9a2", ink: "#4a3812" },
  { cover: "#a8c5ea", ink: "#16304f" },
  { cover: "#b5dfc6", ink: "#173d2a" },
  { cover: "#ebb1c9", ink: "#4a1630" },
  { cover: "#efe6d4", ink: "#3b3324" },
  { cover: "#7d5ba6", ink: "#f6efff" },
  { cover: "#3d4a7a", ink: "#efe9ff" },
];

/** One colour per skill category, shared by the star-trail sky and its category chips. */
export const SKY_COLORS = ["#c4b5fd", "#fdba74", "#93c5fd", "#86efac", "#f9a8d4", "#fde68a", "#67e8f9"];
