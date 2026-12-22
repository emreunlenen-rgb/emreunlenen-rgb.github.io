interface CategoryBlueprintVisualProps {
  variant: 'dust' | 'assembly' | 'auxiliary';
  categoryNumber: string;
}

export function CategoryBlueprintVisual({variant, categoryNumber}: CategoryBlueprintVisualProps) {
  return (
    <div className="w-full h-full bg-[#2B2C29] relative flex items-center justify-center overflow-hidden">
      {/* Subtle architectural drafting grid */}
      <svg
        viewBox="0 0 400 300"
        className="w-full h-full"
        role="img"
        aria-label={`Kategori ${categoryNumber} teknik çizim illüstrasyonu`}
      >
        <defs>
          <pattern id={`grid-${variant}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="rgba(244,240,232,0.06)"
              strokeWidth="0.75"
            />
          </pattern>
        </defs>
        <rect width="400" height="300" fill="#2B2C29" />
        <rect width="400" height="300" fill={`url(#grid-${variant})`} />

        {variant === 'dust' && (
          <g stroke="#D8BE98" fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            {/* Cyclone Dust Collector Technical Elevation */}
            <rect x="88" y="218" width="224" height="14" rx="2" stroke="rgba(244,240,232,0.45)" />
            <circle cx="116" cy="242" r="10" stroke="#87917F" />
            <circle cx="284" cy="242" r="10" stroke="#87917F" />
            {/* Collection drum */}
            <rect x="195" y="136" width="84" height="82" rx="4" fill="rgba(216,190,152,0.06)" />
            {/* Upper filter canister */}
            <rect x="195" y="54" width="84" height="72" rx="6" stroke="#F4F0E8" strokeDasharray="3 3" />
            <line x1="210" y1="64" x2="210" y2="116" stroke="rgba(244,240,232,0.35)" />
            <line x1="226" y1="64" x2="226" y2="116" stroke="rgba(244,240,232,0.35)" />
            <line x1="242" y1="64" x2="242" y2="116" stroke="rgba(244,240,232,0.35)" />
            <line x1="258" y1="64" x2="258" y2="116" stroke="rgba(244,240,232,0.35)" />
            {/* Impeller housing & hose */}
            <circle cx="136" cy="148" r="32" stroke="#D69A4A" strokeWidth="2" />
            <circle cx="136" cy="148" r="10" stroke="#D69A4A" />
            <path d="M 158 126 L 195 126 L 195 148 L 166 148" />
            <path d="M 104 148 C 72 148, 72 96, 112 96" stroke="#87917F" strokeWidth="2" />
            {/* Dimension line */}
            <line x1="88" y1="268" x2="312" y2="268" stroke="rgba(244,240,232,0.3)" strokeWidth="1" />
            <text x="200" y="282" textAnchor="middle" fill="rgba(244,240,232,0.45)" fontSize="10" fontFamily="IBM Plex Mono, monospace" stroke="none">
              Ø 100 mm · 1150 m³/h
            </text>
          </g>
        )}

        {variant === 'assembly' && (
          <g stroke="#D8BE98" fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            {/* Precision Brad Nailer & HVLP Spray Nozzle Technical Silhouette */}
            <path d="M 108 112 L 258 112 L 268 128 L 268 148 L 208 148 L 196 218 L 164 218 L 172 152 L 108 152 Z" fill="rgba(216,190,152,0.06)" />
            {/* Magazine rail */}
            <path d="M 116 152 L 116 226 L 138 226 L 146 152" stroke="#F4F0E8" />
            {/* Contact safety nose */}
            <rect x="86" y="122" width="22" height="16" stroke="#D69A4A" strokeWidth="2" />
            <line x1="74" y1="130" x2="86" y2="130" stroke="#D69A4A" strokeWidth="2" />
            {/* Depth adjustment dial */}
            <circle cx="128" cy="130" r="8" stroke="#87917F" />
            {/* Trigger & ergonomic grip lines */}
            <path d="M 164 152 Q 158 168, 170 174" stroke="#D69A4A" />
            {/* Fastener guide ticks */}
            <line x1="292" y1="112" x2="292" y2="226" stroke="rgba(244,240,232,0.3)" strokeWidth="1" />
            <text x="304" y="174" fill="rgba(244,240,232,0.45)" fontSize="10" fontFamily="IBM Plex Mono, monospace" stroke="none">
              18Ga · 15–50 mm
            </text>
          </g>
        )}

        {variant === 'auxiliary' && (
          <g stroke="#D8BE98" fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            {/* Electric Chainsaw Bar & Safety Brake Technical Elevation */}
            <rect x="86" y="124" width="118" height="72" rx="10" fill="rgba(216,190,152,0.06)" />
            {/* Top wrap handle */}
            <path d="M 102 124 L 112 88 L 176 88 L 188 124" stroke="#F4F0E8" strokeWidth="2" />
            {/* Kickback hand guard */}
            <path d="M 186 124 L 198 84 L 210 88 L 200 124" stroke="#D69A4A" strokeWidth="2" />
            {/* Guide bar & chain oval */}
            <path d="M 204 146 L 316 146 A 14 14 0 0 1 316 174 L 204 174 Z" stroke="#F4F0E8" />
            <path d="M 204 142 L 316 142 A 18 18 0 0 1 316 178 L 204 178" stroke="#87917F" strokeDasharray="4 4" />
            {/* SDS tensioning knob */}
            <circle cx="170" cy="160" r="14" stroke="#D69A4A" />
            <circle cx="170" cy="160" r="5" stroke="#D69A4A" />
            <text x="200" y="256" textAnchor="middle" fill="rgba(244,240,232,0.45)" fontSize="10" fontFamily="IBM Plex Mono, monospace" stroke="none">
              350 mm · SDS · FREN SİSTEMİ
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
