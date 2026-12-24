import {useState} from 'react';
import {getGlossaryAnim, glossaryAnimAssetUrl, glossaryStillImagePath} from '../data/glossaryAnimManifest';
import '../styles/glossary-visuals.css';

type Props = {
  id: string;
  label: string;
};

export function GlossaryTermVisual({id, label}: Props) {
  const anim = getGlossaryAnim(id);
  const [imgFailed, setImgFailed] = useState(false);
  const still = anim ? glossaryAnimAssetUrl(glossaryStillImagePath(anim.id)) : undefined;

  if (!anim || !still || imgFailed) {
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
      className="glossary-visual glossary-visual--still w-full aspect-[16/10] rounded-xl bg-[#1a1612] border border-[#222321]/12 overflow-hidden relative"
      role="img"
      aria-label={label}
    >
      <img
        src={still}
        alt=""
        className="w-full h-full object-cover"
        loading="lazy"
        decoding="async"
        onError={() => setImgFailed(true)}
      />
      <div
        className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10 rounded-xl"
        aria-hidden
      />
    </div>
  );
}