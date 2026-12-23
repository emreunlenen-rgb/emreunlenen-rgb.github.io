import {useId, type ReactNode} from 'react';
import '../styles/glossary-visuals.css';

type Props = {
  id: string;
  label: string;
};

const vb = (children: ReactNode) => (
  <svg viewBox="0 0 160 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    {children}
  </svg>
);

const VISUALS: Record<string, (uid: string) => ReactNode> = {
  kerf: (_uid) =>
    vb(
      <>
        <rect x="8" y="42" width="100" height="18" rx="2" fill="var(--g-wood)" />
        <rect x="52" y="42" width="56" height="18" rx="2" fill="#ddb888" />
        <rect
          x="50"
          y="40"
          width="3"
          height="22"
          fill="var(--g-kerf)"
          style={{animation: 'gloss-kerf-slot 2.4s ease-in-out infinite'}}
        />
        <g style={{animation: 'gloss-kerf-cut 2.4s ease-in-out infinite', transformOrigin: '72px 36px'}}>
          <path d="M72 28v44" stroke="var(--g-blade)" strokeWidth="3" />
          <circle cx="72" cy="28" r="10" stroke="var(--g-blade)" strokeWidth="2" fill="#9ca3af" />
        </g>
        <text x="108" y="56" fontSize="9" fill="var(--g-ink)" fontFamily="system-ui">
          3 mm
        </text>
      </>,
    ),
  'lif-yonu': (_uid) =>
    vb(
      <>
        <rect x="12" y="20" width="136" height="60" rx="3" fill="#ddb888" />
        {Array.from({length: 8}).map((_, i) => (
          <path
            key={i}
            d={`M20 ${28 + i * 7} h120`}
            stroke="var(--g-wood-dark)"
            strokeWidth="1.5"
            strokeDasharray="8 4"
            style={{animation: 'gloss-grain-flow 3s linear infinite'}}
          />
        ))}
        <path d="M145 35 L155 50 L145 65" stroke="var(--g-accent)" strokeWidth="2" fill="none" />
      </>,
    ),
  kavela: (_uid) =>
    vb(
      <>
        <rect x="20" y="50" width="48" height="28" rx="2" fill="var(--g-wood)" />
        <rect x="92" y="50" width="48" height="28" rx="2" fill="var(--g-wood)" />
        <circle cx="44" cy="64" r="5" fill="#1c2a24" opacity="0.35" />
        <circle cx="116" cy="64" r="5" fill="#1c2a24" opacity="0.35" />
        <g style={{animation: 'gloss-dowel-in 2.8s ease-in-out infinite'}}>
          <rect x="40" y="58" width="8" height="28" rx="4" fill="#f5e6c8" stroke="var(--g-wood-dark)" />
        </g>
      </>,
    ),
  'kor-delik': (_uid) =>
    vb(
      <>
        <rect x="50" y="24" width="60" height="52" rx="2" fill="var(--g-wood)" />
        <rect x="72" y="36" width="16" height="28" fill="#5c4030" opacity="0.5" />
        <g style={{animation: 'gloss-drill-depth 2.5s ease-in-out infinite'}}>
          <path d="M80 12 L76 36 L84 36 Z" fill="var(--g-blade)" />
          <rect x="78" y="36" width="4" height="20" fill="#9ca3af" />
        </g>
        <line x1="50" y1="76" x2="110" y2="76" stroke="var(--g-accent)" strokeWidth="2" strokeDasharray="4 3" />
        <text x="14" y="80" fontSize="8" fill="var(--g-ink)" fontFamily="system-ui">
          kör
        </text>
      </>,
    ),
  gonye: (_uid) =>
    vb(
      <>
        <path
          d="M40 75 L40 35 L95 35"
          stroke="var(--g-accent)"
          strokeWidth="3"
          fill="none"
          style={{animation: 'gloss-square-pulse 2s ease-in-out infinite'}}
        />
        <path d="M38 75h58" stroke="#9ca3af" strokeWidth="1" strokeDasharray="3 2" />
        <path d="M40 33v42" stroke="#9ca3af" strokeWidth="1" strokeDasharray="3 2" />
        <text x="58" y="88" fontSize="11" fill="var(--g-ink)" fontFamily="system-ui">
          90°
        </text>
      </>,
    ),
  verev: (_uid) =>
    vb(
      <>
        <rect x="30" y="45" width="100" height="20" fill="var(--g-wood)" />
        <g style={{animation: 'gloss-miter-swing 3s ease-in-out infinite', transformOrigin: '80px 55px'}}>
          <path d="M30 45 L80 25 L130 45 Z" fill="#ddb888" stroke="var(--g-wood-dark)" />
        </g>
        <text x="68" y="88" fontSize="10" fill="var(--g-ink)" fontFamily="system-ui">
          45°
        </text>
      </>,
    ),
  'capraz-kontrol': (_uid) =>
    vb(
      <>
        <rect x="35" y="25" width="90" height="55" fill="none" stroke="var(--g-wood-dark)" strokeWidth="2" />
        <line
          x1="35"
          y1="25"
          x2="125"
          y2="80"
          stroke="var(--g-kerf)"
          strokeWidth="2"
          style={{animation: 'gloss-diag-flash 2.2s ease-in-out infinite'}}
        />
        <line
          x1="125"
          y1="25"
          x2="35"
          y2="80"
          stroke="var(--g-accent)"
          strokeWidth="2"
          style={{animation: 'gloss-diag-flash-b 2.2s ease-in-out infinite'}}
        />
        <text x="48" y="92" fontSize="8" fontFamily="ui-monospace" fill="var(--g-ink)">
          AC = BD
        </text>
      </>,
    ),
  'yarma-kamasi': (_uid) =>
    vb(
      <>
        <rect x="20" y="50" width="120" height="14" fill="var(--g-wood)" />
        <circle cx="80" cy="38" r="14" stroke="var(--g-blade)" strokeWidth="3" fill="#d1d5db" />
        <g style={{animation: 'gloss-riving-follow 2s ease-in-out infinite'}}>
          <rect x="78" y="26" width="4" height="42" fill="#374151" />
        </g>
        <text x="100" y="40" fontSize="8" fill="var(--g-ink)" fontFamily="system-ui">
          yarma
        </text>
      </>,
    ),
  'paralel-dayama': (_uid) =>
    vb(
      <>
        <rect x="15" y="48" width="130" height="16" fill="var(--g-wood)" />
        <circle cx="80" cy="40" r="12" stroke="var(--g-blade)" strokeWidth="2" fill="#9ca3af" />
        <g style={{animation: 'gloss-fence-lock 2.6s ease-in-out infinite'}}>
          <rect x="100" y="20" width="6" height="68" fill="#4b5563" />
          <rect x="98" y="18" width="10" height="8" fill="#6b7280" />
        </g>
        <line x1="106" y1="88" x2="130" y2="88" stroke="var(--g-accent)" strokeWidth="1" />
        <text x="108" y="86" fontSize="7" fill="var(--g-ink)" fontFamily="system-ui">
          ‖
        </text>
      </>,
    ),
  'itme-cubugu': (_uid) =>
    vb(
      <>
        <rect x="25" y="52" width="70" height="14" fill="var(--g-wood)" />
        <circle cx="95" cy="48" r="11" stroke="var(--g-blade)" strokeWidth="2" fill="#9ca3af" />
        <g style={{animation: 'gloss-push-slide 2.2s ease-in-out infinite'}}>
          <path d="M20 58 L20 48 L8 53 Z" fill="#805b3d" />
          <rect x="18" y="46" width="4" height="24" fill="#6b4423" />
        </g>
      </>,
    ),
  'kuru-prova': (_uid) =>
    vb(
      <>
        <rect x="28" y="40" width="40" height="36" fill="var(--g-wood)" stroke="var(--g-accent)" strokeDasharray="5 4" />
        <g style={{animation: 'gloss-dry-fit 2.8s ease-in-out infinite'}}>
          <rect x="72" y="40" width="40" height="36" fill="#ddb888" stroke="var(--g-wood-dark)" />
        </g>
        <text x="40" y="92" fontSize="8" fill="var(--g-ink)" fontFamily="system-ui">
          tutkalsız
        </text>
      </>,
    ),
  pafta: (_uid) =>
    vb(
      <>
        <rect x="15" y="22" width="130" height="56" fill="#e8dcc8" stroke="var(--g-wood-dark)" />
        <g style={{animation: 'gloss-nest-in 1.2s ease-out infinite alternate'}}>
          <rect x="22" y="28" width="50" height="22" fill="var(--g-wood)" opacity="0.9" />
        </g>
        <g style={{animation: 'gloss-nest-in 1.2s ease-out 0.3s infinite alternate'}}>
          <rect x="76" y="28" width="60" height="22" fill="#c4a574" opacity="0.9" />
        </g>
        <g style={{animation: 'gloss-nest-in 1.2s ease-out 0.6s infinite alternate'}}>
          <rect x="22" y="54" width="114" height="18" fill="#ddb888" opacity="0.9" />
        </g>
        <rect x="73" y="24" width="3" height="56" fill="var(--g-kerf)" opacity="0.6" />
      </>,
    ),
  'ray-payi': (_uid) =>
    vb(
      <>
        <rect x="30" y="30" width="100" height="50" fill="none" stroke="var(--g-wood-dark)" strokeWidth="2" />
        <g style={{animation: 'gloss-clearance-gap 2s ease-in-out infinite', transformOrigin: '80px 55px'}}>
          <rect x="42" y="38" width="76" height="34" fill="var(--g-wood)" rx="1" />
        </g>
        <rect x="36" y="38" width="8" height="34" fill="var(--g-accent)" opacity="0.5" />
        <rect x="116" y="38" width="8" height="34" fill="var(--g-accent)" opacity="0.5" />
        <text x="44" y="92" fontSize="8" fill="var(--g-ink)" fontFamily="system-ui">
          12,5 + 12,5 mm
        </text>
      </>,
    ),
  zivana: (_uid) =>
    vb(
      <>
        <rect x="70" y="28" width="50" height="50" fill="var(--g-wood)" />
        <rect x="78" y="42" width="24" height="20" fill="#5c4030" />
        <g style={{animation: 'gloss-tenon-seat 2.6s ease-in-out infinite'}}>
          <rect x="40" y="46" width="28" height="12" fill="#ddb888" stroke="var(--g-wood-dark)" />
        </g>
      </>,
    ),
  'lamba-kanal': (_uid) =>
    vb(
      <>
        <rect x="40" y="30" width="80" height="45" fill="var(--g-wood)" />
        <rect x="40" y="30" width="14" height="45" fill="#5c4030" />
        <rect
          x="54"
          y="56"
          width="66"
          height="12"
          fill="var(--g-accent)"
          opacity="0.65"
          style={{transformOrigin: '54px 68px', animation: 'gloss-rabbet-fill 2s ease-in-out infinite alternate'}}
        />
        <text x="88" y="50" fontSize="7" fill="var(--g-ink)" fontFamily="system-ui">
          kanal
        </text>
      </>,
    ),
  pah: (_uid) =>
    vb(
      <>
        <path d="M35 70 L35 30 L95 30" stroke="var(--g-wood-dark)" strokeWidth="4" fill="none" />
        <path
          d="M35 30 L42 37 L35 44"
          fill="var(--g-accent)"
          style={{animation: 'gloss-chamfer-reveal 2s ease-in-out infinite'}}
        />
        <text x="50" y="88" fontSize="8" fill="var(--g-ink)" fontFamily="system-ui">
          pah
        </text>
      </>,
    ),
  'kum-grit': (_uid) =>
    vb(
      <>
        <rect x="30" y="35" width="100" height="30" rx="4" fill="#ddb888" />
        <text x="45" y="55" fontSize="14" fill="var(--g-ink)" fontFamily="ui-monospace" style={{animation: 'gloss-grit-cycle 3s step-end infinite'}}>
          80
        </text>
        <text
          x="72"
          y="55"
          fontSize="14"
          fill="var(--g-ink)"
          fontFamily="ui-monospace"
          style={{animation: 'gloss-grit-cycle 3s step-end 1s infinite'}}
        >
          120
        </text>
        <text
          x="99"
          y="55"
          fontSize="14"
          fill="var(--g-ink)"
          fontFamily="ui-monospace"
          style={{animation: 'gloss-grit-cycle 3s step-end 2s infinite'}}
        >
          240
        </text>
        <path d="M35 70 Q80 78 125 70" stroke="var(--g-accent)" strokeWidth="2" fill="none" />
      </>,
    ),
  'planya-kalinlik': (uid) =>
    vb(
      <>
        <rect x="25" y="40" width="110" height="22" fill="var(--g-wood)" />
        <rect
          x="25"
          y="40"
          width="110"
          height="22"
          fill={`url(#${uid})`}
          style={{animation: 'gloss-planer-pass 2.5s linear infinite'}}
        />
        <defs>
          <linearGradient id={uid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="white" stopOpacity="0" />
            <stop offset="50%" stopColor="white" stopOpacity="0.35" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>
        <text x="40" y="80" fontSize="8" fill="var(--g-ink)" fontFamily="system-ui">
          22 → 18 mm
        </text>
      </>,
    ),
  'kur-suresi': (_uid) =>
    vb(
      <>
        <rect x="60" y="25" width="40" height="50" rx="4" fill="none" stroke="var(--g-wood-dark)" strokeWidth="2" />
        <rect
          x="62"
          y="73"
          width="36"
          height="46"
          rx="2"
          fill="var(--g-accent)"
          style={{transformOrigin: '80px 73px', animation: 'gloss-cure-fill 3s ease-in-out infinite alternate', transform: 'scaleY(0.05)'}}
        />
        <circle cx="80" cy="20" r="6" fill="#60a5fa" opacity="0.7" />
        <text x="38" y="88" fontSize="8" fill="var(--g-ink)" fontFamily="system-ui">
          kür
        </text>
      </>,
    ),
  'masif-kontrplak': (_uid) =>
    vb(
      <>
        <g style={{animation: 'gloss-layer-stack 2.4s ease-in-out infinite'}}>
          <rect x="22" y="32" width="36" height="40" fill="#c4a574" stroke="var(--g-wood-dark)" />
          <text x="26" y="88" fontSize="7" fill="var(--g-ink)" fontFamily="system-ui">
            masif
          </text>
        </g>
        <g style={{animation: 'gloss-layer-stack 2.4s ease-in-out 0.2s infinite'}}>
          <rect x="62" y="32" width="36" height="40" fill="#ddb888" />
          <line x1="62" y1="40" x2="98" y2="40" stroke="#8b6914" />
          <line x1="62" y1="48" x2="98" y2="48" stroke="#8b6914" />
          <line x1="62" y1="56" x2="98" y2="56" stroke="#8b6914" />
          <text x="64" y="88" fontSize="7" fill="var(--g-ink)" fontFamily="system-ui">
            kontra
          </text>
        </g>
        <g style={{animation: 'gloss-layer-stack 2.4s ease-in-out 0.4s infinite'}}>
          <rect x="102" y="32" width="36" height="40" fill="#9ca3af" />
          <text x="112" y="88" fontSize="7" fill="var(--g-ink)" fontFamily="system-ui">
            MDF
          </text>
        </g>
      </>,
    ),
};

function FallbackVisual() {
  return vb(
    <>
      <rect x="20" y="30" width="120" height="40" rx="4" fill="#e8dcc8" stroke="var(--g-wood-dark)" />
      <text x="52" y="55" fontSize="10" fill="var(--g-ink)" fontFamily="system-ui">
        TALAŞ
      </text>
    </>,
  );
}

export function GlossaryTermVisual({id, label}: Props) {
  const uid = useId().replace(/:/g, '');
  const render = VISUALS[id] ?? (() => FallbackVisual());
  return (
    <div
      className="glossary-visual w-full aspect-[16/10] rounded-xl bg-gradient-to-br from-[#F4F0E8] to-[#E8DCC8] border border-[#222321]/8 p-3 flex items-center justify-center overflow-hidden"
      role="img"
      aria-label={label}
    >
      {render(uid)}
    </div>
  );
}