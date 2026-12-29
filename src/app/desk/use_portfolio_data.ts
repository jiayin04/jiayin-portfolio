"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { ExperienceInterface, ProjectInterface } from "../models/interface";

export interface SkillItem {
  name: string;
  description: string;
  icon_name: string;
  category: string;
}

export interface PortfolioData {
  projects: ProjectInterface[];
  skills: SkillItem[];
  experiences: ExperienceInterface[];
  /** True once the content has arrived (or failed), so the room can finish building behind the splash. */
  loaded: boolean;
}

/* Only used when the URL has ?demo, so the room can be previewed without Supabase. */
const DEMO: PortfolioData = {
  loaded: true,
  projects: Array.from({ length: 9 }).map((_, i) => ({
    title: ["Weather Buddy", "Campus Eats", "Study Timer", "Budget Bear", "Pixel Garden", "Chat Room", "Task Board", "Portfolio v1", "Recipe Box"][i],
    description: "A demo project used only for previewing the bookshelf. Your real projects load from Supabase.",
    image: "",
    tags: [["React", "API"], ["Next.js", "Supabase"], ["TypeScript"], ["Flutter"], ["Three.js"], ["Socket.io"], ["Vue"], ["Tailwind"], ["Firebase"]][i],
    project_link: "#",
    demo_link: "",
    created_at: new Date(2025, 11 - i, 1),
  })),
  skills: [
    ["Languages", ["TypeScript", "JavaScript", "Python", "Java", "Dart", "SQL"]],
    ["Frontend", ["React", "Next.js", "Tailwind", "Three.js", "Flutter"]],
    ["Backend", ["Node.js", "Supabase", "Firebase", "Express"]],
    ["Tools", ["Git", "Figma", "Docker", "VS Code"]],
  ].flatMap(([category, names]) =>
    (names as string[]).map((name) => ({ name, description: `Demo description for ${name}.`, icon_name: "code2", category: category as string }))
  ),
  experiences: [
    { title: "Hackathon Finalist", desc: "", from_date: new Date(2025, 9, 1), to_date: null, category: "Competition", proof_link: "", organization: "Demo" },
    { title: "Software Intern", desc: "", from_date: new Date(2025, 5, 1), to_date: new Date(2025, 8, 1), category: "Job", proof_link: "", organization: "Demo" },
    { title: "Tech Talk Volunteer", desc: "", from_date: new Date(2025, 2, 1), to_date: null, category: "Event", proof_link: "", organization: "Demo" },
    { title: "Coding Challenge", desc: "", from_date: new Date(2024, 10, 1), to_date: null, category: "Competition", proof_link: "", organization: "Demo" },
    { title: "Open Day Booth", desc: "", from_date: new Date(2024, 6, 1), to_date: null, category: "Event", proof_link: "", organization: "Demo" },
  ],
};

export function usePortfolioData(): PortfolioData {
  const [isDemo] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("demo"));
  const [data, setData] = useState<PortfolioData>(() => (isDemo ? DEMO : { projects: [], skills: [], experiences: [], loaded: false }));

  useEffect(() => {
    if (isDemo) return;
    let alive = true;
    (async () => {
      const [p, s, e] = await Promise.all([
        supabase
          .from("projects")
          .select("title, description, image, tags, project_link, demo_link, created_at")
          .order("created_at", { ascending: false }),
        supabase.from("skills").select("*, categories:category_id(name)"),
        supabase
          .from("experiences")
          .select("title, desc, image, category, from_date, to_date, proof_link, organization")
          .order("from_date", { ascending: false }),
      ]);
      if (!alive) return;
      if (p.error) console.error("Error fetching projects:", p.error.message);
      if (s.error) console.error("Error fetching skills:", s.error.message);
      if (e.error) console.error("Error fetching experiences:", e.error.message);
      setData({
        loaded: true,
        projects: (p.data as ProjectInterface[]) ?? [],
        skills: ((s.data ?? []) as { name: string; description: string; icon_name: string; categories?: { name: string } }[]).map((x) => ({
          name: x.name,
          description: x.description,
          icon_name: x.icon_name,
          category: x.categories?.name ?? "Other",
        })),
        experiences: (e.data as ExperienceInterface[]) ?? [],
      });
    })();
    return () => {
      alive = false;
    };
  }, [isDemo]);

  return data;
}

const monthYear = (d: Date | string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "");

/** A role Jia Yin still holds: a Leadership entry with no end date. Any other entry with no end date is a one-off moment. */
export const isCurrentRole = (e: ExperienceInterface) => e.category === "Leadership" && !e.to_date;

/** The date label shown on every experience, e.g. "Jan 2026 → Present", "Aug 2024 → Jan 2025" or "Jun 2024". */
export function dateLabel(e: ExperienceInterface): string {
  const from = monthYear(e.from_date);
  if (isCurrentRole(e)) return `${from} → Present`;
  const to = monthYear(e.to_date);
  return to && to !== from ? `${from} → ${to}` : from;
}

/** Skill categories in the order they first appear, each with its skills. */
export function skillCategories(skills: SkillItem[]): { name: string; skills: SkillItem[] }[] {
  const m = new Map<string, SkillItem[]>();
  skills.forEach((s) => {
    if (!m.has(s.category)) m.set(s.category, []);
    m.get(s.category)!.push(s);
  });
  return [...m.entries()].map(([name, list]) => ({ name, skills: list }));
}
