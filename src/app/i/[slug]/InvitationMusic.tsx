"use client";

import { useEffect, useRef, useState } from "react";
import { Music2, Volume2, VolumeX, Play } from "lucide-react";

export default function InvitationMusic({ src }: { src: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [muted, setMuted] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.loop = true;
    audio.muted = false;
    const attempt = audio.play();
    if (attempt) {
      attempt.then(() => {
        setPlaying(true);
        setNeedsTap(false);
      }).catch(() => {
        setNeedsTap(true);
        setPlaying(false);
      });
    }
  }, [src]);

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const next = !muted;
    audio.muted = next;
    setMuted(next);
    if (!next && audio.paused) {
      audio.play().then(() => { setPlaying(true); setNeedsTap(false); }).catch(() => setNeedsTap(true));
    }
  };

  const startPlayback = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = false;
    audio.play().then(() => { setPlaying(true); setNeedsTap(false); setMuted(false); }).catch(() => setNeedsTap(true));
  };

  return (
    <div className="mx-auto mt-8 max-w-sm rounded-2xl border p-4 text-left" style={{ borderColor: "currentColor", backgroundColor: "rgba(255,255,255,.08)" }}>
      <audio ref={audioRef} src={src} preload="auto" loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}>
        Browser tidak mendukung pemutar audio.
      </audio>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold"><Music2 size={16}/> Musik undangan <span className="opacity-60">· Loop</span></div>
        <button type="button" onClick={toggleMute} aria-label={muted ? "Nyalakan suara" : "Matikan suara"} className="inline-flex items-center gap-2 rounded-full border border-current/30 px-3 py-2 text-xs font-semibold">
          {muted ? <VolumeX size={15}/> : <Volume2 size={15}/>} {muted ? "Unmute" : "Mute"}
        </button>
      </div>
      {needsTap && !playing && <button type="button" onClick={startPlayback} className="mt-3 inline-flex items-center gap-2 rounded-full border border-current/30 px-4 py-2 text-xs font-semibold"><Play size={14}/> Putar musik</button>}
      <p className="mt-2 text-[10px] opacity-60">{needsTap && !playing ? "Browser memerlukan sentuhan pertama untuk memulai musik." : "Musik diputar berulang. Kamu bisa mute kapan saja."}</p>
    </div>
  );
}
