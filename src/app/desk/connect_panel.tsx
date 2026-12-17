"use client";

import { useEffect, useState } from "react";
import { FaEnvelope, FaGithub, FaLinkedin } from "react-icons/fa";
import ContactForm from "../components/contact_form";
import { supabase } from "@/lib/supabase";
import type { ProfileInfo } from "../models/type";

const LINKS = [
  { key: "github", label: "GitHub", Icon: FaGithub, color: "#a78bfa" },
  { key: "linkedin", label: "LinkedIn", Icon: FaLinkedin, color: "#60a5fa" },
  { key: "email", label: "Email", Icon: FaEnvelope, color: "#fb923c" },
] as const;

export default function ConnectPanel() {
  const [profile, setProfile] = useState<ProfileInfo | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    supabase
      .from("profile_info")
      .select("email, github, linkedin")
      .single()
      .then(({ data, error }) => {
        if (error) console.error("Error fetching profile info: ", error.message);
        else setProfile(data);
      });
  }, []);

  return (
    <div className="mx-auto max-w-xl px-6 py-10">
      <p className="mb-8 text-center text-[hsl(var(--muted-foreground))]">
        I&apos;m open to collaborations, internships, or just a friendly chat about tech and design.
      </p>

      <div className="mb-10 flex justify-center gap-4">
        {LINKS.map(({ key, label, Icon, color }) => {
          const value = profile?.[key];
          if (!value) return null;
          const href = key === "email" ? `mailto:${value}` : value;
          return (
            <a
              key={key}
              href={href}
              target={key === "email" ? undefined : "_blank"}
              rel="noopener noreferrer"
              data-cursor="pointer"
              data-cursor-color={color}
              className="group flex flex-col items-center gap-2 rounded-2xl border border-[hsl(var(--border))] px-5 py-4 transition-all duration-300 hover:-translate-y-1"
              style={{ ["--c" as string]: color }}
            >
              <Icon className="text-3xl transition-colors duration-300 group-hover:text-[var(--c)]" />
              <span className="text-xs font-medium">{label}</span>
            </a>
          );
        })}
      </div>

      {sent ? (
        <p className="text-center text-lg">Your paper plane is on its way ✈️ Thanks for reaching out!</p>
      ) : (
        <ContactForm onSubmitFormStatus={(ok) => ok && setSent(true)} />
      )}
    </div>
  );
}
