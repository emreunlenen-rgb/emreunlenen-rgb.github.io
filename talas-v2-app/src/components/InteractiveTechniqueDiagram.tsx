import {useState} from 'react';
import {Play, Sparkles} from 'lucide-react';
import type {MasteryTaskInstance, MasteryTrack} from '../data/masteryTracks';

interface InteractiveTechniqueDiagramProps {
  trackId: MasteryTrack['id'];
  task: MasteryTaskInstance;
  rawValues: string[];
  fieldResults: boolean[] | null;
  allCorrect: boolean;
}

function parseNum(raw: string | undefined, fallback: number): number {
  if (!raw || !raw.trim()) return fallback;
  const n = Number(raw.trim().replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function hasInput(raw: string | undefined): boolean {
  return Boolean(raw && raw.trim() !== '' && Number.isFinite(Number(raw.trim().replace(',', '.'))));
}

export function InteractiveTechniqueDiagram({
  trackId,
  task,
  rawValues,
  fieldResults,
  allCorrect,
}: InteractiveTechniqueDiagramProps) {
  const [pulseKey, setPulseKey] = useState(0);

  const v0 = parseNum(rawValues[0], task.fields[0]?.answer ?? 0);
  const v1 = parseNum(rawValues[1], task.fields[1]?.answer ?? 0);
  const v2 = parseNum(rawValues[2], task.fields[2]?.answer ?? 0);

  const userActive = rawValues.some((r) => hasInput(r));
  const statusColor = (idx: number, def = '#D69A4A') => {
    if (!fieldResults) return hasInput(rawValues[idx]) ? '#2E7D5B' : def;
    return fieldResults[idx] ? '#2E7D5B' : '#C8232C';
  };

  return (
    <div className="rounded-xl bg-[#1D201D] border border-[#222321]/18 p-4 text-[#F4F0E8] flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#D69A4A] animate-pulse" />
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#D8BE98]">
            {allCorrect
              ? '✓ Ölçü Doğrulandı · Canlı Simülasyon'
              : userActive
                ? 'Canlı Ölçü Önizlemesi (Girdiğin Değer)'
                : 'Etkileşimli Teknik Şema'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setPulseKey((k) => k + 1)}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#2B2E2A] hover:bg-[#383C37] text-[11px] font-medium text-[#F4F0E8] cursor-pointer transition-colors"
          title="Animasyonu yeniden oynat"
        >
          <Play className="w-3 h-3 text-[#D69A4A]" />
          <span>Oynat</span>
        </button>
      </div>

      {/* Inline keyframe animations */}
      <style>{`
        @keyframes talasSawSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes talasDrillPlunge { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(14px); } }
        @keyframes talasRollerGlide { 0%,100% { transform: translateX(0px); } 50% { transform: translateX(132px); } }
        @keyframes talasGrainPulse { 0%,100% { opacity: .45; } 50% { opacity: 1; } }
        @keyframes talasLaserDash { to { stroke-dashoffset: -24; } }
        .talas-spin { transform-box: fill-box; transform-origin: center; animation: talasSawSpin 2.6s linear infinite; }
        .talas-plunge { animation: talasDrillPlunge 2.2s ease-in-out infinite; }
        .talas-glide { animation: talasRollerGlide 2.8s ease-in-out infinite; }
        .talas-grain { animation: talasGrainPulse 2.4s ease-in-out infinite; }
        .talas-laser { stroke-dasharray: 6 6; animation: talasLaserDash 1.2s linear infinite; }
      `}</style>

      <div
        key={pulseKey}
        className="w-full rounded-lg bg-[#151715] border border-white/8 overflow-hidden flex items-center justify-center p-2"
      >
        {trackId === 'raf' && (
          <svg viewBox="0 0 380 170" className="w-full h-auto max-h-[185px]" role="img" aria-label="Kerf ve kesim şeması">
            {/* 0 mm origin */}
            <line x1="24" y1="22" x2="24" y2="122" stroke="#D95B43" strokeWidth="1.5" strokeDasharray="3 3" />
            <text x="24" y="16" textAnchor="middle" fill="#E89885" fontSize="9.5" fontFamily="monospace" fontWeight="700">0 mm</text>
            {/* Full stock bar */}
            {(() => {
              const totalAns = Math.max(1, (task.fields[0]?.answer || 500) + (task.fields[1]?.answer || 3) + (task.fields[2]?.answer || 297));
              const barW = 328;
              const netW = Math.min(barW - 12, Math.max(18, (v0 / totalAns) * barW));
              const kerfW = Math.min(28, Math.max(5, (v1 / totalAns) * barW * 2.4));
              const remW = Math.max(8, barW - netW - kerfW);
              return (
                <>
                  <rect x="24" y="42" width={barW} height="48" rx="4" fill="#2A2D29" stroke="#575B54" strokeWidth="1" />
                  {/* Net cut piece */}
                  <rect
                    x="24"
                    y="42"
                    width={netW}
                    height="48"
                    rx="4"
                    fill="#C99658"
                    stroke={statusColor(0, '#F5D48C')}
                    strokeWidth="2"
                    style={{transition: 'width 0.35s ease'}}
                  />
                  {/* Wood grain lines */}
                  <line x1="30" y1="54" x2={24 + netW - 6} y2="54" stroke="#8C5E2D" strokeWidth="1" opacity="0.45" />
                  <line x1="30" y1="68" x2={24 + netW - 6} y2="66" stroke="#8C5E2D" strokeWidth="1" opacity="0.45" />
                  <line x1="30" y1="80" x2={24 + netW - 6} y2="80" stroke="#8C5E2D" strokeWidth="1" opacity="0.45" />
                  <text x={24 + netW / 2} y="70" textAnchor="middle" fill="#1E1409" fontSize="11" fontFamily="monospace" fontWeight="700">
                    {Math.round(v0)} mm
                  </text>
                  {/* Animated Kerf Band */}
                  <rect
                    x={24 + netW}
                    y="36"
                    width={kerfW}
                    height="60"
                    fill="#D95B43"
                    opacity="0.88"
                    style={{transition: 'x 0.35s ease, width 0.35s ease'}}
                  />
                  {/* Spinning mini saw blade */}
                  <g className="talas-spin" style={{transformOrigin: `${24 + netW + kerfW / 2}px 30px`}}>
                    <circle cx={24 + netW + kerfW / 2} cy="30" r="9" fill="none" stroke="#F5BC55" strokeWidth="2" strokeDasharray="3 2" />
                    <circle cx={24 + netW + kerfW / 2} cy="30" r="2.5" fill="#F5BC55" />
                  </g>
                  {/* Remaining stock */}
                  <rect
                    x={24 + netW + kerfW}
                    y="42"
                    width={remW}
                    height="48"
                    rx="3"
                    fill="#343D37"
                    stroke={statusColor(2, '#6A8375')}
                    strokeWidth="1.5"
                    strokeDasharray="4 2"
                    style={{transition: 'x 0.35s ease, width 0.35s ease'}}
                  />
                  {remW > 38 && (
                    <text x={24 + netW + kerfW + remW / 2} y="70" textAnchor="middle" fill="#CFE2D8" fontSize="10" fontFamily="monospace">
                      {Math.round(v2)} mm
                    </text>
                  )}
                  {/* Bottom dimension readouts */}
                  <text x="24" y="114" fill="#E8C38E" fontSize="10" fontFamily="monospace">
                    Net: {Math.round(v0)} mm
                  </text>
                  <text x="150" y="114" fill="#E89885" fontSize="10" fontFamily="monospace">
                    Kerf: {Math.round(v1)} mm
                  </text>
                  <text x="262" y="114" fill="#8CF2BE" fontSize="10" fontFamily="monospace">
                    Artık: {Math.round(v2)} mm
                  </text>
                  <text x="190" y="148" textAnchor="middle" fill="#9DA6A0" fontSize="10">
                    Değer girdikçe parça boyu, kırmızı testere izi ve kalan stok anlık hareket eder.
                  </text>
                </>
              );
            })()}
          </svg>
        )}

        {trackId === 'lif' && (
          <svg viewBox="0 0 380 170" className="w-full h-auto max-h-[185px]" role="img" aria-label="Ahşap lif yönü ve genleşme şeması">
            {(() => {
              const targetW = Math.max(100, task.fields[0]?.answer || 400);
              const expMm = Math.min(24, Math.max(1, v1 || 4));
              const boardW = Math.min(250, Math.max(110, (v0 / targetW) * 210));
              const xStart = (380 - boardW) / 2;
              return (
                <>
                  {/* Timber plank */}
                  <rect
                    x={xStart}
                    y="38"
                    width={boardW}
                    height="64"
                    rx="5"
                    fill="#C69156"
                    stroke={statusColor(0, '#E8C38E')}
                    strokeWidth="2"
                    style={{transition: 'all 0.35s ease'}}
                  />
                  {/* Animated wood grain fibers */}
                  {[48, 58, 68, 78, 88].map((gy, i) => (
                    <path
                      key={i}
                      className="talas-grain"
                      d={`M${xStart + 8} ${gy} Q 190 ${gy + (i % 2 === 0 ? -4 : 4)} ${xStart + boardW - 8} ${gy}`}
                      fill="none"
                      stroke="#74461B"
                      strokeWidth="1.4"
                    />
                  ))}
                  {/* Swelling expansion wings (left & right) */}
                  <rect
                    x={xStart - expMm * 1.4}
                    y="38"
                    width={expMm * 1.4}
                    height="64"
                    fill="#D95B43"
                    opacity="0.45"
                    style={{transition: 'all 0.35s ease'}}
                  />
                  <rect
                    x={xStart + boardW}
                    y="38"
                    width={expMm * 1.4}
                    height="64"
                    fill="#D95B43"
                    opacity="0.45"
                    style={{transition: 'all 0.35s ease'}}
                  />
                  {/* Expansion arrows */}
                  <text x="190" y="25" textAnchor="middle" fill="#E8C38E" fontSize="10.5" fontFamily="monospace" fontWeight="700">
                    ← Lif Yönüne Dik Genleşme (+{v1} mm) →
                  </text>
                  <text x="190" y="74" textAnchor="middle" fill="#1E1307" fontSize="12" fontFamily="monospace" fontWeight="800">
                    Net: {v0} mm · Toplam: {v2} mm
                  </text>
                  <text x="190" y="132" textAnchor="middle" fill="#8CF2BE" fontSize="10" fontFamily="monospace">
                    Damar boyunca çalışır · Enine genleşme payı bırakılır
                  </text>
                  <text x="190" y="152" textAnchor="middle" fill="#9DA6A0" fontSize="10">
                    Sayıları değiştirdikçe tahta eni ve kırmızı genleşme payı canlı güncellenir.
                  </text>
                </>
              );
            })()}
          </svg>
        )}

        {trackId === 'cerceve' && (
          <svg viewBox="0 0 380 170" className="w-full h-auto max-h-[185px]" role="img" aria-label="45 derece gönye çerçeve şeması">
            {(() => {
              const outW = 190, outH = 112;
              const ox = 95, oy = 22;
              const frameT = 18;
              return (
                <>
                  {/* Outer frame */}
                  <rect x={ox} y={oy} width={outW} height={outH} fill="#C69156" stroke="#F5D48C" strokeWidth="1.5" />
                  {/* Inner opening */}
                  <rect x={ox + frameT} y={oy + frameT} width={outW - 2 * frameT} height={outH - 2 * frameT} fill="#151715" stroke={statusColor(0, '#8CF2BE')} strokeWidth="1.5" />
                  {/* 45 degree miter corners */}
                  <line x1={ox} y1={oy} x2={ox + frameT} y2={oy + frameT} stroke="#D95B43" strokeWidth="2" />
                  <line x1={ox + outW} y1={oy} x2={ox + outW - frameT} y2={oy + frameT} stroke="#D95B43" strokeWidth="2" />
                  <line x1={ox} y1={oy + outH} x2={ox + frameT} y2={oy + outH - frameT} stroke="#D95B43" strokeWidth="2" />
                  <line x1={ox + outW} y1={oy + outH} x2={ox + outW - frameT} y2={oy + outH - frameT} stroke="#D95B43" strokeWidth="2" />
                  {/* Animated Diagonal Square Check Lasers */}
                  <line x1={ox + frameT} y1={oy + frameT} x2={ox + outW - frameT} y2={oy + outH - frameT} stroke={allCorrect ? '#45D48A' : '#F5BC55'} strokeWidth="1.5" className="talas-laser" />
                  <line x1={ox + outW - frameT} y1={oy + frameT} x2={ox + frameT} y2={oy + outH - frameT} stroke={allCorrect ? '#45D48A' : '#F5BC55'} strokeWidth="1.5" className="talas-laser" />
                  {/* Spinning saw icon at top-left miter */}
                  <g className="talas-spin" style={{transformOrigin: `${ox + 8}px ${oy + 8}px`}}>
                    <circle cx={ox + 8} cy={oy + 8} r="7" fill="none" stroke="#F5BC55" strokeWidth="1.6" strokeDasharray="3 2" />
                  </g>
                  <text x="190" y={oy + outH / 2 - 4} textAnchor="middle" fill="#FAF7F2" fontSize="11" fontFamily="monospace" fontWeight="700">
                    İç: {v0} × {v1} mm
                  </text>
                  <text x="190" y={oy + outH / 2 + 12} textAnchor="middle" fill={statusColor(2, '#F5BC55')} fontSize="10" fontFamily="monospace">
                    45° Gönye · Fark: {v2} mm
                  </text>
                  <text x="190" y="156" textAnchor="middle" fill="#9DA6A0" fontSize="10">
                    Köşegen farkı 0 mm ise çerçeve tam 90° gönyededir.
                  </text>
                </>
              );
            })()}
          </svg>
        )}

        {trackId === 'kutu' && (
          <svg viewBox="0 0 380 170" className="w-full h-auto max-h-[185px]" role="img" aria-label="Kavela ve kör delik derinliği şeması">
            {(() => {
              const depthPx = Math.min(72, Math.max(16, v1 * 2.1));
              const tooDeep = v1 > 34;
              return (
                <>
                  {/* Timber cross section */}
                  <rect x="64" y="64" width="252" height="72" rx="4" fill="#C69156" stroke="#E8C38E" strokeWidth="1.5" />
                  {/* Center axis line */}
                  <line x1="190" y1="16" x2="190" y2="146" stroke="#8CF2BE" strokeWidth="1.2" strokeDasharray="4 3" />
                  <text x="198" y="26" fill="#8CF2BE" fontSize="10" fontFamily="monospace">Merkez: {v0} mm</text>
                  {/* Drilled blind hole */}
                  <rect
                    x="176"
                    y="64"
                    width="28"
                    height={depthPx}
                    fill="#1C140D"
                    stroke={tooDeep ? '#C8232C' : statusColor(1, '#F5BC55')}
                    strokeWidth="2"
                    style={{transition: 'height 0.35s ease'}}
                  />
                  {/* Glue pocket highlight (2 mm) */}
                  <rect
                    x="178"
                    y={64 + Math.max(4, depthPx - 8)}
                    width="24"
                    height="7"
                    fill="#2E7D5B"
                    opacity="0.85"
                    style={{transition: 'y 0.35s ease'}}
                  />
                  {/* Animated Drill Bit plunging */}
                  <g className="talas-plunge">
                    <rect x="183" y="16" width="14" height="44" rx="2" fill="#B8C4CC" stroke="#5A666E" strokeWidth="1" />
                    <line x1="183" y1="26" x2="197" y2="34" stroke="#364047" strokeWidth="1.5" />
                    <line x1="183" y1="38" x2="197" y2="46" stroke="#364047" strokeWidth="1.5" />
                    <polygon points="183,60 197,60 190,67" fill="#D8E0E5" />
                  </g>
                  <text x="220" y={64 + depthPx / 2 + 4} fill="#F5D48C" fontSize="10.5" fontFamily="monospace" fontWeight="700">
                    Derinlik: {v1} mm
                  </text>
                  <text x="74" y="156" fill="#9DA6A0" fontSize="10" fontFamily="monospace">
                    Toplam Delik: {v2} adet · Yeşil bölge: 2 mm tutkal boşluğu
                  </text>
                </>
              );
            })()}
          </svg>
        )}

        {trackId === 'cekmece' && (
          <svg viewBox="0 0 380 170" className="w-full h-auto max-h-[185px]" role="img" aria-label="Çekmece ray payı şeması">
            {/* Cabinet outer walls */}
            <rect x="30" y="24" width="18" height="106" fill="#8C6239" />
            <rect x="332" y="24" width="18" height="106" fill="#8C6239" />
            {/* Left & Right drawer slide clearances */}
            <rect x="48" y="54" width="18" height="44" fill="#D95B43" opacity="0.7" />
            <rect x="314" y="54" width="18" height="44" fill="#D95B43" opacity="0.7" />
            <text x="57" y="48" textAnchor="middle" fill="#E89885" fontSize="9" fontFamily="monospace">Ray</text>
            <text x="323" y="48" textAnchor="middle" fill="#E89885" fontSize="9" fontFamily="monospace">Ray</text>
            {/* Drawer box outer & inner front */}
            <rect x="66" y="34" width="248" height="86" rx="3" fill="#C99658" stroke={statusColor(0, '#F5D48C')} strokeWidth="2" />
            <rect x="86" y="42" width="208" height="70" rx="2" fill="#232724" stroke={statusColor(1, '#8CF2BE')} strokeWidth="1.5" />
            <text x="190" y="72" textAnchor="middle" fill="#FAF7F2" fontSize="11" fontFamily="monospace" fontWeight="700">
              Kutu Dış En: {v0} mm
            </text>
            <text x="190" y="90" textAnchor="middle" fill="#8CF2BE" fontSize="10.5" fontFamily="monospace">
              Ön Parça: {v1} mm · Toplam: {v2} mm
            </text>
            <text x="190" y="152" textAnchor="middle" fill="#9DA6A0" fontSize="10">
              İki yanda ray payı + iki yan panel kalınlığı otomatik düşülür.
            </text>
          </svg>
        )}

        {trackId === 'masa' && (
          <svg viewBox="0 0 380 170" className="w-full h-auto max-h-[185px]" role="img" aria-label="Masa ayak ve kayıt montaj şeması">
            {/* Tabletop */}
            <rect x="36" y="28" width="308" height="18" rx="3" fill="#C69156" stroke="#F5D48C" strokeWidth="1.5" />
            {/* Left & Right legs */}
            <rect x="68" y="46" width="20" height="86" fill="#A6743E" stroke={statusColor(0, '#E8C38E')} strokeWidth="1.5" />
            <rect x="292" y="46" width="20" height="86" fill="#A6743E" stroke={statusColor(0, '#E8C38E')} strokeWidth="1.5" />
            {/* Long apron */}
            <rect x="88" y="46" width="204" height="22" fill="#B9844A" stroke={statusColor(1, '#8CF2BE')} strokeWidth="1.5" />
            {/* Animated sanding shimmer */}
            <rect x="88" y="46" width="46" height="22" fill="#FFFFFF" opacity="0.18" className="talas-glide" />
            <text x="190" y="61" textAnchor="middle" fill="#1C1208" fontSize="10.5" fontFamily="monospace" fontWeight="700">
              Uzun Kayıt: {v1} mm
            </text>
            <text x="116" y="100" fill="#E8C38E" fontSize="10.5" fontFamily="monospace">
              Ayak: {v0} mm
            </text>
            <text x="216" y="100" fill="#8CF2BE" fontSize="10.5" fontFamily="monospace">
              Kısa Kayıt: {v2} mm
            </text>
            <text x="190" y="152" textAnchor="middle" fill="#9DA6A0" fontSize="10">
              Taşma ve ayak kesitleri düşüldüğünde gövde tam gönyede kilitlenir.
            </text>
          </svg>
        )}

        {trackId === 'boyama' && (
          <svg viewBox="0 0 380 170" className="w-full h-auto max-h-[185px]" role="img" aria-label="Boyama ve vernik sarfiyat şeması">
            {(() => {
              const targetMl = Math.max(50, task.fields[1]?.answer || 300);
              const fillH = Math.min(72, Math.max(10, (v1 / targetMl) * 62));
              return (
                <>
                  {/* Wood panel being coated */}
                  <rect x="24" y="40" width="210" height="72" rx="5" fill="#C99658" stroke="#E8C38E" strokeWidth="1.5" />
                  {/* Translucent varnish coat */}
                  <rect x="24" y="40" width="210" height="72" rx="5" fill="#D69A4A" opacity="0.28" />
                  {/* Animated Paint Roller gliding across wood */}
                  <g className="talas-glide">
                    <rect x="34" y="46" width="24" height="60" rx="4" fill="#F4EFE6" stroke="#D69A4A" strokeWidth="2" />
                    <line x1="46" y1="106" x2="46" y2="124" stroke="#9DA6A0" strokeWidth="3" />
                    <rect x="41" y="120" width="10" height="16" rx="2" fill="#D95B43" />
                  </g>
                  <text x="129" y="30" textAnchor="middle" fill="#E8C38E" fontSize="10.5" fontFamily="monospace" fontWeight="700">
                    Alan: {v0} m² · Toplam Süre: {v2} dk
                  </text>
                  {/* Animated Measuring Beaker (ml) */}
                  <rect x="274" y="36" width="76" height="82" rx="6" fill="#232724" stroke="#8C9690" strokeWidth="1.5" />
                  <rect
                    x="277"
                    y={115 - fillH}
                    width="70"
                    height={fillH}
                    rx="4"
                    fill="#D69A4A"
                    opacity="0.88"
                    style={{transition: 'y 0.35s ease, height 0.35s ease'}}
                  />
                  <text x="312" y="84" textAnchor="middle" fill="#1C1208" fontSize="11.5" fontFamily="monospace" fontWeight="800">
                    {Math.round(v1)} ml
                  </text>
                  <text x="312" y="132" textAnchor="middle" fill="#8CF2BE" fontSize="9.5" fontFamily="monospace">
                    Boya / Yağ
                  </text>
                  <text x="190" y="156" textAnchor="middle" fill="#9DA6A0" fontSize="10">
                    Sarfiyat girdikçe ölçü kabı doluluk seviyesi canlı güncellenir.
                  </text>
                </>
              );
            })()}
          </svg>
        )}
      </div>

      {allCorrect && (
        <div className="flex items-center gap-2 text-xs text-[#8CF2BE] font-medium">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Harika! Tüm ölçüler gerçek imalat toleransıyla birebir eşleşti.</span>
        </div>
      )}
    </div>
  );
}
