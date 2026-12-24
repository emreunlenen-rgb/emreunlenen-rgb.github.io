import {useEffect, useRef, useState} from 'react';
import {getGlossaryAnim, glossaryAnimAssetUrl} from '../data/glossaryAnimManifest';
import '../styles/glossary-visuals.css';

type Props = {
  id: string;
  label: string;
  /** prefers-reduced-motion: poster only */
  reduceMotion?: boolean;
};

export function GlossaryTermVisual({id, label, reduceMotion = false}: Props) {
  const anim = getGlossaryAnim(id);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const poster = anim ? glossaryAnimAssetUrl(anim.poster) : undefined;
  const src = anim ? glossaryAnimAssetUrl(anim.video) : undefined;

  useEffect(() => {
    setVideoFailed(false);
  }, [id, src]);

  useEffect(() => {
    const el = videoRef.current;
    const wrap = wrapRef.current;
    if (!el || !wrap || reduceMotion || !src) return;

    const tryPlay = () => {
      el.play().catch(() => {});
    };

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        if (visible) {
          if (el.readyState >= 2) tryPlay();
          else el.addEventListener('loadeddata', tryPlay, {once: true});
        } else {
          el.pause();
        }
      },
      {rootMargin: '80px', threshold: 0.15}
    );
    io.observe(wrap);
    return () => io.disconnect();
  }, [src, reduceMotion, id]);

  if (!anim || videoFailed) {
    return (
      <div
        className="glossary-visual w-full aspect-[16/10] rounded-xl bg-gradient-to-br from-[#F4F0E8] to-[#E8DCC8] border border-[#222321]/8 flex items-center justify-center overflow-hidden"
        role="img"
        aria-label={label}
      >
        <span className="text-sm text-[#5c5248] px-4 text-center">Görsel yüklenemedi · {label}</span>
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      className="glossary-visual glossary-visual--video w-full aspect-[16/10] rounded-xl bg-[#1a1612] border border-[#222321]/12 overflow-hidden relative"
      role="img"
      aria-label={label}
    >
      {reduceMotion ? (
        <img src={poster} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
      ) : (
        <video
          ref={videoRef}
          key={src}
          className="w-full h-full object-cover"
          poster={poster}
          src={src}
          muted
          playsInline
          loop
          autoPlay
          preload="metadata"
          onError={() => setVideoFailed(true)}
        />
      )}
      <div
        className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10 rounded-xl"
        aria-hidden
      />
    </div>
  );
}