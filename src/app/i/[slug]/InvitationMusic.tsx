"use client";

import { useEffect, useRef, useState } from "react";
import { Music2, Volume2, VolumeX } from "lucide-react";

export default function InvitationMusic({ src }: { src: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [muted, setMuted] = useState(false);
  const [needsInteraction, setNeedsInteraction] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.loop = true;
    audio.muted = false;

    const tryPlay = () => {
      audio.play()
        .then(() => {
          setPlaying(true);
          setNeedsInteraction(false);
        })
        .catch(() => {
          setPlaying(false);
          setNeedsInteraction(true);
        });
    };

    // Attempt immediately when the invitation page opens and again when
    // the audio is ready. Browsers may still require a user gesture.
    tryPlay();
    audio.addEventListener("canplay", tryPlay);

    // If autoplay is blocked, the first tap/key anywhere on the invitation
    // starts the music; no separate Play button is required.
    const startAfterGesture = () => {
      if (audio.paused) tryPlay();
      window.removeEventListener("pointerdown", startAfterGesture);
      window.removeEventListener("keydown", startAfterGesture);
    };
    window.addEventListener("pointerdown", startAfterGesture, { once: true });
    window.addEventListener("keydown", startAfterGesture, { once: true });

    return () => {
      audio.removeEventListener("canplay", tryPlay);
      window.removeEventListener("pointerdown", startAfterGesture);
      window.removeEventListener("keydown", startAfterGesture);
    };
  }, [src]);

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const next = !muted;
    audio.muted = next;
    setMuted(next);
    if (!next && audio.paused) {
      audio.play()
        .then(() => { setPlaying(true); setNeedsInteraction(false); })
        .catch(() => setNeedsInteraction(true));
    }
  };

  return (
    <div className="mx-auto mt-8 max-w-sm rounded-2xl border p-4 text-left" style={{ borderColor: "currentColor", backgroundColor: "rgba(255,255,255,.08)" }}>
      <audio
        ref={audioRef}
        src={src}
        autoPlay
        preload="auto"
        loop
        playsInline
        onPlay={() => { setPlaying(true); setNeedsInteraction(false); }}
        onPause={() => setPlaying(false)}
      >
        Browser tidak mendukung pemutar audio.
      </audio>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold"><Music2 size={16}/> Musik undangan <span className="opacity-60">· Loop</span></div>
        <button type="button" onClick={toggleMute} aria-label={muted ? "Nyalakan suara" : "Matikan suara"} className="inline-flex items-center gap-2 rounded-full border border-current/30 px-3 py-2 text-xs font-semibold">
          {muted ? <VolumeX size={15}/> : <Volume2 size={15}/>} {muted ? "Unmute" : "Mute"}
        </button>
      </div>
      {needsInteraction && !playing && (
        <p className="mt-2 text-[10px] opacity-60">Browser memblokir autoplay. Sentuh layar sekali untuk mulai memutar musik.</p>
      )}
      {!needsInteraction && (
        <p className="mt-2 text-[10px] opacity-60">Musik diputar berulang. Kamu bisa mute kapan saja.</p>
      )}
    </div>
  );
}
