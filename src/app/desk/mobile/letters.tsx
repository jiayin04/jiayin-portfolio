"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { Download, ExternalLink, Send } from "lucide-react";
import { FaEnvelope, FaGithub, FaLinkedin, FaSpinner } from "react-icons/fa";
import { supabase } from "@/lib/supabase";
import type { ProfileInfo } from "../../models/type";
import { paper, SmoothHeight, useSwap } from "./shared";
import s from "./mobile_room.module.css";

/* ---------- About: the letter ---------- */

async function downloadResume() {
  // Signed when tapped, so the link can't expire while someone reads the page.
  const { data, error } = await supabase.storage.from("resume").createSignedUrl("Resume - KOK JIA YIN.pdf", 60);
  if (error) throw error;
  const res = await fetch(data.signedUrl);
  if (!res.ok) throw new Error(String(res.status));
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = "Kok Jia Yin_Resume.pdf";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function Letter() {
  const [unfolded, setUnfolded] = useState(false);
  const [resume, setResume] = useState<"idle" | "busy" | "failed">("idle");

  const getResume = async () => {
    setResume("busy");
    try {
      await downloadResume();
      setResume("idle");
    } catch (err) {
      console.error("Error downloading resume:", err);
      setResume("failed");
    }
  };

  return (
    <div className="relative mx-auto mt-10 max-w-[480px] px-5">
      <div aria-hidden className="absolute -bottom-4 left-8 right-8 top-10 -rotate-2 rounded-md bg-[#d9c7a3] shadow-xl" />
      <div className="relative rotate-[0.5deg] rounded-sm p-6 pb-7 shadow-[0_24px_44px_-18px_rgba(0,0,0,0.6)]" style={paper()}>
        <div className="relative float-right mb-3 ml-4 w-[118px] rotate-3 bg-white p-1.5 pb-6 shadow-lg">
          <span aria-hidden className="absolute -top-2.5 left-1/2 z-10 h-5 w-14 -translate-x-1/2 rotate-3 bg-violet-200/90" />
          <Image src="/profilePic.jpg" alt="Kok Jia Yin" width={212} height={212} className="aspect-square w-full object-cover" />
          <p className={`${s.hand} absolute inset-x-0 bottom-1 text-center text-[11px] opacity-75`}>me</p>
        </div>
        <p className={`${s.hand} text-[1.7rem]`}>Dear visitor,</p>
        <p className="mt-3 text-base leading-[1.75]">
          I am Jia Yin, a software engineering student who loves building applications. From untangling complex problems to dreaming up new ideas, coding is where I feel most at
          home.
        </p>
        <SmoothHeight show={unfolded}>
          <div className={s.unfold}>
            <p className="mt-4 text-base leading-[1.75]">
              I believe in continuous learning, collaboration, and using technology to make a real impact. Curiosity got me started, and the drive to push boundaries keeps me
              going.
            </p>
            <p className="mt-4 text-base leading-[1.75]">Thanks for stepping into my room. Look around, open a few books, and don&apos;t forget to send me a paper plane.</p>
          </div>
        </SmoothHeight>
        <button
          onClick={() => setUnfolded((v) => !v)}
          aria-expanded={unfolded}
          className="mt-1 min-h-11 text-[15px] font-semibold text-[#8a4a2a] underline decoration-dashed underline-offset-4"
        >
          {unfolded ? "Fold it back up" : "Unfold the letter"}
        </button>

        <div className="clear-both mt-5 flex items-end justify-between gap-4">
          <div>
            <p className={`${s.hand} opacity-75`}>Work hard, dream big,</p>
            <p className={`${s.hand} text-4xl`}>Jia Yin</p>
          </div>
          <button
            onClick={getResume}
            disabled={resume === "busy"}
            aria-label="Download my resume"
            className="flex h-24 w-24 shrink-0 -rotate-6 flex-col items-center justify-center text-[#ffe9ec] transition-transform active:scale-90 disabled:opacity-70"
            style={{
              background: "radial-gradient(circle at 35% 30%, #c93a52, #7d1228 70%)",
              boxShadow: "inset -5px -7px 12px rgba(0,0,0,0.35), inset 4px 4px 8px rgba(255,255,255,0.22), 0 8px 16px -6px rgba(90,0,25,0.6)",
              borderRadius: "48% 52% 50% 50% / 50% 46% 54% 50%",
            }}
          >
            <span className={`${s.hand} text-2xl font-bold leading-none`}>JY</span>
            <span className="mt-1.5 flex items-center gap-1 text-xs font-semibold">
              {resume === "busy" ? <FaSpinner className="animate-spin" /> : <Download size={12} />} Resume
            </span>
          </button>
        </div>
        <SmoothHeight show={resume === "failed"}>
          <p role="alert" className="pt-3 text-sm text-[#a3203a]">
            The resume didn&apos;t download. Please try again in a moment.
          </p>
        </SmoothHeight>
      </div>
    </div>
  );
}

/* ---------- Connect: the postcard ---------- */

const LINKS = [
  { key: "github", label: "GitHub", Icon: FaGithub },
  { key: "linkedin", label: "LinkedIn", Icon: FaLinkedin },
  { key: "email", label: "Email", Icon: FaEnvelope },
] as const;

export function Postcard() {
  const [profile, setProfile] = useState<ProfileInfo | null>(null);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<"writing" | "sending" | "sent">("writing");

  // the card is folded and flown off before the thank-you appears
  const [sent, folding] = useSwap(state === "sent", 620);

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

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!message.trim()) return setError("Write a little something first.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("That email doesn't look quite right.");
    setError(null);
    setState("sending");
    const { error } = await supabase.from("messages").insert([{ email, message }]);
    if (error) {
      setState("writing");
      return setError("The plane didn't take off. Please try again.");
    }
    setState("sent");
  };

  return (
    <div className="mx-auto mt-2 max-w-[480px] px-5">
      <div
        className="rounded-md p-2 shadow-[0_24px_44px_-18px_rgba(0,0,0,0.6)]"
        style={{ background: "repeating-linear-gradient(135deg,#b8323f 0 14px,#fdf8ee 14px 28px,#2f4d8f 28px 42px,#fdf8ee 42px 56px)" }}
      >
        <div className="rounded-[2px] p-5" style={paper("#fdf8ee")}>
          <SmoothHeight>
            {sent ? (
              <div className={s.arrive}>
                <div className="py-10 text-center" role="status">
                  <Send size={44} className={`${s.takeoff} mx-auto text-[#b4572e]`} />
                  <p className={`${s.hand} mt-5 text-balance text-3xl`}>Your postcard is on its way!</p>
                  <p className="mt-2 text-[15px] opacity-75">Thanks for reaching out. I&apos;ll write back soon.</p>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className={`${s.swap} ${folding ? s.flyOff : ""} flex flex-col`}>
                <div className="flex items-start justify-between">
                  <p className={`${s.hand} pt-2 text-[1.7rem]`}>Hello Jia Yin,</p>
                  <span
                    aria-hidden
                    className="flex h-16 w-14 rotate-3 flex-col items-center justify-center border-4 border-white bg-gradient-to-br from-[#26315c] to-[#5b6fae] text-white shadow-md"
                  >
                    <Send size={20} />
                  </span>
                </div>
                <label htmlFor="postcard-message" className="sr-only">
                  Your message
                </label>
                <textarea
                  id="postcard-message"
                  rows={5}
                  placeholder="An idea, an internship, or just hi…"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-4 w-full resize-none bg-transparent px-1 text-base leading-8 placeholder:text-[#2b2236]/60"
                  style={{ backgroundImage: "repeating-linear-gradient(transparent 0 31px, rgba(43,34,54,0.18) 31px 32px)", backgroundAttachment: "local" }}
                />
                <label htmlFor="postcard-email" className="mt-5 text-[13px] font-semibold opacity-75">
                  Your email, so I can write back
                </label>
                <input
                  id="postcard-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-11 w-full border-b border-dashed border-[#2b2236]/40 bg-transparent px-1 text-base placeholder:text-[#2b2236]/60"
                />
                {error && (
                  <p role="alert" className="mt-3 text-sm text-[#a3203a]">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={state !== "writing"}
                  className="mt-5 flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#2b2236] px-6 text-[15px] font-semibold text-white disabled:opacity-60"
                >
                  {state !== "writing" ? (
                    <>
                      Folding the plane <FaSpinner className="animate-spin" />
                    </>
                  ) : (
                    <>
                      Send it flying <Send size={16} />
                    </>
                  )}
                </button>
              </form>
            )}
          </SmoothHeight>
        </div>
      </div>

      <ul className="mt-9">
        {LINKS.map(({ key, label, Icon }) => {
          const value = profile?.[key];
          if (!value) return null;
          return (
            <li key={key}>
              <a
                href={key === "email" ? `mailto:${value}` : value}
                target={key === "email" ? undefined : "_blank"}
                rel="noopener noreferrer"
                className="flex min-h-14 items-center gap-4 border-b border-dashed border-[color-mix(in_srgb,var(--ink)_30%,transparent)]"
              >
                <Icon className="text-xl text-[var(--accent)]" />
                <span className={`${s.hand} text-xl`}>{label}</span>
                <ExternalLink size={14} className="ml-auto opacity-60" />
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
