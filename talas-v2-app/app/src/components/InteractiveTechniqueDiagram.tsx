import {CheckCircle2} from 'lucide-react';
import type {MasteryTaskInstance, MasteryTrack} from '../data/masteryTracks';

interface InteractiveTechniqueDiagramProps {
  trackId: MasteryTrack['id'];
  task: MasteryTaskInstance;
  rawValues: string[];
  fieldResults: boolean[] | null;
  allCorrect: boolean;
}

function extractNums(spec: string): number[] {
  const m = spec.match(/\d+(?:[.,]\d+)?/g) || [];
  return m.map((s) => Number(s.replace(',', '.'))).filter((n) => Number.isFinite(n));
}

function fmtVal(raw: string | undefined, unit: string): string {
  if (!raw || !raw.trim()) return `? ${unit}`;
  return `${raw.trim()} ${unit}`;
}

export function InteractiveTechniqueDiagram({
  trackId,
  task,
  rawValues,
  fieldResults,
  allCorrect,
}: InteractiveTechniqueDiagramProps) {
  const nums = extractNums(task.specLine);

  const ink = '#222321';
  const muted = '#6E706A';
  const woodFill = '#E7CFA8';
  const woodStroke = '#79543B';
  const accent = '#C84B31';
  const ok = '#2E7D5B';

  const valColor = (idx: number) => {
    if (!fieldResults) return rawValues[idx]?.trim() ? ink : '#79543B';
    return fieldResults[idx] ? ok : '#C8232C';
  };

  return (
    <div className="rounded-xl bg-[#F4F0E8] border border-[#222321]/12 p-4 space-y-3.5 text-[#222321]">
      {/* Direct Task Guidance: Senden İstenen */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#79543B]">
            Senden İstenen · Teknik Çizim
          </span>
          {allCorrect && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E7D5B]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Doğrulandı
            </span>
          )}
        </div>
        <ol className="space-y-1">
          {task.fields.map((f, idx) => {
            const okField = fieldResults ? fieldResults[idx] : false;
            return (
              <li key={idx} className="flex items-center justify-between gap-2 text-xs">
                <span className={okField ? 'text-[#2E7D5B] font-medium' : 'text-[#353733]'}>
                  {okField ? '✓ ' : `${idx + 1}. `}
                  {f.label}
                </span>
                <span
                  className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-white border border-[#222321]/10"
                  style={{color: valColor(idx)}}
                >
                  {fmtVal(rawValues[idx], f.unit)}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* True-to-Scale Architectural Technical Drawing */}
      <div className="rounded-lg bg-white border border-[#222321]/10 p-2 flex items-center justify-center">
        {trackId === 'cerceve' && (() => {
          // specLine: Dış W × H mm · çıta eni T mm · çaprazlar A ve B mm
          const w = nums[0] || 200;
          const h = nums[1] || 200;
          const t = nums[2] || 20;
          const a = nums[3] || 283;
          const b = nums[4] || 283;
          const maxBoxW = 190;
          const maxBoxH = 114;
          const sc = Math.min(maxBoxW / w, maxBoxH / h);
          const drawW = Math.round(w * sc);
          const drawH = Math.round(h * sc);
          const drawT = Math.max(8, Math.min(drawW * 0.22, drawH * 0.22, t * sc));
          const ox = Math.round((340 - drawW) / 2);
          const oy = Math.round((168 - drawH) / 2) + 6;
          return (
            <svg viewBox="0 0 340 168" className="w-full h-auto max-h-[180px]" role="img" aria-label={`${task.rowTitle} teknik çizimi`}>
              {/* Outer top dimension */}
              <line x1={ox} y1={oy - 12} x2={ox + drawW} y2={oy - 12} stroke={muted} strokeWidth="1" />
              <line x1={ox} y1={oy - 16} x2={ox} y2={oy - 8} stroke={muted} strokeWidth="1" />
              <line x1={ox + drawW} y1={oy - 16} x2={ox + drawW} y2={oy - 8} stroke={muted} strokeWidth="1" />
              <text x={ox + drawW / 2} y={oy - 16} textAnchor="middle" fill={ink} fontSize="10" fontFamily="monospace" fontWeight="600">
                Dış: {w} mm
              </text>
              {/* Outer left dimension */}
              <line x1={ox - 12} y1={oy} x2={ox - 12} y2={oy + drawH} stroke={muted} strokeWidth="1" />
              <line x1={ox - 16} y1={oy} x2={ox - 8} y2={oy} stroke={muted} strokeWidth="1" />
              <line x1={ox - 16} y1={oy + drawH} x2={ox - 8} y2={oy + drawH} stroke={muted} strokeWidth="1" />
              <text x={ox - 18} y={oy + drawH / 2 + 3} textAnchor="end" fill={ink} fontSize="10" fontFamily="monospace" fontWeight="600">
                {h} mm
              </text>

              {/* True-proportion frame outer & inner */}
              <rect x={ox} y={oy} width={drawW} height={drawH} fill={woodFill} stroke={woodStroke} strokeWidth="1.5" />
              <rect x={ox + drawT} y={oy + drawT} width={drawW - 2 * drawT} height={drawH - 2 * drawT} fill="#FFFFFF" stroke={woodStroke} strokeWidth="1.2" />
              {/* 45° miter corner lines */}
              <line x1={ox} y1={oy} x2={ox + drawT} y2={oy + drawT} stroke={accent} strokeWidth="1.2" />
              <line x1={ox + drawW} y1={oy} x2={ox + drawW - drawT} y2={oy + drawT} stroke={accent} strokeWidth="1.2" />
              <line x1={ox} y1={oy + drawH} x2={ox + drawT} y2={oy + drawH - drawT} stroke={accent} strokeWidth="1.2" />
              <line x1={ox + drawW} y1={oy + drawH} x2={ox + drawW - drawT} y2={oy + drawH - drawT} stroke={accent} strokeWidth="1.2" />
              {/* Diagonals */}
              <line x1={ox + drawT} y1={oy + drawT} x2={ox + drawW - drawT} y2={oy + drawH - drawT} stroke={muted} strokeWidth="0.9" strokeDasharray="3 3" />
              <line x1={ox + drawW - drawT} y1={oy + drawT} x2={ox + drawT} y2={oy + drawH - drawT} stroke={muted} strokeWidth="0.9" strokeDasharray="3 3" />

              {/* Center inner size readout */}
              <text x={ox + drawW / 2} y={oy + drawH / 2 - 2} textAnchor="middle" fill={valColor(0)} fontSize="9.5" fontFamily="monospace" fontWeight="700">
                İç: {rawValues[0]?.trim() || '?'} × {rawValues[1]?.trim() || '?'}
              </text>
              <text x={ox + drawW / 2} y={oy + drawH / 2 + 11} textAnchor="middle" fill={muted} fontSize="8.5" fontFamily="monospace">
                Çıta: {t} mm
              </text>
              {/* Right side diagonal note */}
              <text x={ox + drawW + 10} y={oy + drawH / 2 - 4} fill={muted} fontSize="9" fontFamily="monospace">
                AC: {a}
              </text>
              <text x={ox + drawW + 10} y={oy + drawH / 2 + 9} fill={muted} fontSize="9" fontFamily="monospace">
                BD: {b}
              </text>
            </svg>
          );
        })()}

        {trackId === 'raf' && (() => {
          // specLine: Stok S mm · N adet × L mm · testere izi K mm
          const s = nums[0] || 800;
          const n = Math.max(1, Math.min(6, Math.round(nums[1] || 1)));
          const l = nums[2] || 500;
          const k = nums[3] || 3;
          const barX = 20, barW = 300, barY = 58, barH = 42;
          const sc = barW / s;
          let curX = barX;
          const segs: Array<{x: number; w: number; kx: number}> = [];
          for (let i = 0; i < n; i++) {
            const pw = Math.max(12, l * sc);
            const kw = Math.max(2.5, k * sc);
            segs.push({x: curX, w: pw, kx: curX + pw});
            curX += pw + kw;
          }
          const remW = Math.max(0, barX + barW - curX);
          return (
            <svg viewBox="0 0 340 156" className="w-full h-auto max-h-[170px]" role="img" aria-label="Stok ve kerf kesim planı">
              {/* Total stock dimension */}
              <line x1={barX} y1="32" x2={barX + barW} y2="32" stroke={muted} strokeWidth="1" />
              <line x1={barX} y1="27" x2={barX} y2="37" stroke={muted} strokeWidth="1" />
              <line x1={barX + barW} y1="27" x2={barX + barW} y2="37" stroke={muted} strokeWidth="1" />
              <text x={barX + barW / 2} y="25" textAnchor="middle" fill={ink} fontSize="10" fontFamily="monospace" fontWeight="700">
                Toplam Stok: {s} mm ({n} × {l} mm · kerf {k} mm)
              </text>
              {/* Stock base */}
              <rect x={barX} y={barY} width={barW} height={barH} rx="3" fill="#F4F0E8" stroke={muted} strokeWidth="1" strokeDasharray="3 2" />
              {/* Pieces + red kerf lines */}
              {segs.map((sg, idx) => (
                <g key={idx}>
                  <rect x={sg.x} y={barY} width={sg.w} height={barH} fill={woodFill} stroke={woodStroke} strokeWidth="1.2" />
                  {sg.w > 26 && (
                    <text x={sg.x + sg.w / 2} y={barY + 25} textAnchor="middle" fill={ink} fontSize="9.5" fontFamily="monospace" fontWeight="700">
                      {l}
                    </text>
                  )}
                  <rect x={sg.kx} y={barY - 3} width={Math.max(2.5, k * sc)} height={barH + 6} fill={accent} />
                </g>
              ))}
              {remW > 24 && (
                <text x={curX + remW / 2} y={barY + 25} textAnchor="middle" fill={muted} fontSize="9" fontFamily="monospace">
                  Artık
                </text>
              )}
              {/* Bottom legend */}
              <text x={barX} y="128" fill={woodStroke} fontSize="9.5" fontFamily="monospace">■ Net parça</text>
              <text x="125" y="128" fill={accent} fontSize="9.5" fontFamily="monospace">┃ Testere izi ({k} mm)</text>
              <text x="262" y="128" fill={muted} fontSize="9.5" fontFamily="monospace">□ Artık</text>
            </svg>
          );
        })()}

        {trackId === 'kutu' && (() => {
          // specLine: Uç kalınlık T mm · kavela boyu L mm · ilk giriş A mm · pay P mm · N kavela
          const t = nums[0] || 18;
          const l = nums[1] || 40;
          const a = nums[2] || 20;
          const p = nums[3] || 2;
          return (
            <svg viewBox="0 0 340 156" className="w-full h-auto max-h-[170px]" role="img" aria-label="Kavela ve kör delik kesiti">
              {/* Left panel (vertical) & Right panel (horizontal) */}
              <rect x="44" y="34" width="110" height="86" rx="2" fill={woodFill} stroke={woodStroke} strokeWidth="1.4" />
              <rect x="158" y="34" width="138" height="86" rx="2" fill="#EFE0C6" stroke={woodStroke} strokeWidth="1.4" />
              {/* Center axis */}
              <line x1="36" y1="77" x2="306" y2="77" stroke={muted} strokeWidth="1" strokeDasharray="4 3" />
              {/* Dowel */}
              <rect x="104" y="67" width="108" height="20" rx="3" fill="#B8844A" stroke={woodStroke} strokeWidth="1.2" />
              {/* Glue pocket (2 mm) */}
              <rect x="212" y="67" width="14" height="20" fill="#2E7D5B" opacity="0.28" stroke={ok} strokeWidth="1" strokeDasharray="2 2" />
              <text x="99" y="25" textAnchor="middle" fill={ink} fontSize="9.5" fontFamily="monospace" fontWeight="600">
                İlk giriş: {a} mm
              </text>
              <text x="226" y="25" textAnchor="middle" fill={valColor(1)} fontSize="9.5" fontFamily="monospace" fontWeight="700">
                2. delik: {rawValues[1]?.trim() || '?'} mm (+{p} mm)
              </text>
              <text x="158" y="81" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontFamily="monospace" fontWeight="700">
                Kavela {l} mm
              </text>
              <text x="170" y="142" textAnchor="middle" fill={muted} fontSize="9.5" fontFamily="monospace">
                Uç kalınlık: {t} mm → Merkez ekseni: {rawValues[0]?.trim() || '?'} mm
              </text>
            </svg>
          );
        })()}

        {trackId === 'cekmece' && (() => {
          // specLine: İç açıklık W mm · tek ray R mm · tek yan T mm · N çekmece
          const w = nums[0] || 400;
          const r = nums[1] || 12;
          const t = nums[2] || 15;
          return (
            <svg viewBox="0 0 340 156" className="w-full h-auto max-h-[170px]" role="img" aria-label="Çekmece ray ve gövde kesiti">
              <text x="170" y="22" textAnchor="middle" fill={ink} fontSize="10" fontFamily="monospace" fontWeight="700">
                Dolap İç Açıklığı: {w} mm
              </text>
              {/* Cabinet walls */}
              <rect x="24" y="34" width="18" height="90" fill="#C9C3B8" stroke={ink} strokeWidth="1.2" />
              <rect x="298" y="34" width="18" height="90" fill="#C9C3B8" stroke={ink} strokeWidth="1.2" />
              {/* Slide clearances */}
              <rect x="42" y="54" width="22" height="50" fill="#FBEAE5" stroke={accent} strokeWidth="1.2" />
              <rect x="276" y="54" width="22" height="50" fill="#FBEAE5" stroke={accent} strokeWidth="1.2" />
              <text x="53" y="82" textAnchor="middle" fill={accent} fontSize="8.5" fontFamily="monospace" fontWeight="700">{r}</text>
              <text x="287" y="82" textAnchor="middle" fill={accent} fontSize="8.5" fontFamily="monospace" fontWeight="700">{r}</text>
              {/* Drawer sides */}
              <rect x="64" y="42" width="20" height="74" fill={woodFill} stroke={woodStroke} strokeWidth="1.2" />
              <rect x="256" y="42" width="20" height="74" fill={woodFill} stroke={woodStroke} strokeWidth="1.2" />
              <text x="74" y="82" textAnchor="middle" fill={woodStroke} fontSize="8.5" fontFamily="monospace" fontWeight="700">{t}</text>
              <text x="266" y="82" textAnchor="middle" fill={woodStroke} fontSize="8.5" fontFamily="monospace" fontWeight="700">{t}</text>
              {/* Front panel between sides */}
              <rect x="84" y="50" width="172" height="58" fill="#FAF8F3" stroke={woodStroke} strokeWidth="1.2" strokeDasharray="3 2" />
              <text x="170" y="75" textAnchor="middle" fill={valColor(0)} fontSize="9.5" fontFamily="monospace" fontWeight="700">
                Kutu Dış Eni: {rawValues[0]?.trim() || '?'} mm
              </text>
              <text x="170" y="92" textAnchor="middle" fill={valColor(1)} fontSize="9.5" fontFamily="monospace" fontWeight="700">
                Ön Parça: {rawValues[1]?.trim() || '?'} mm
              </text>
              <text x="170" y="144" textAnchor="middle" fill={muted} fontSize="9" fontFamily="monospace">
                Ray ({r} mm × 2) · Yan panel ({t} mm × 2)
              </text>
            </svg>
          );
        })()}

        {trackId === 'masa' && (() => {
          // specLine: Tabla W × D mm · toplam yükseklik H mm · tabla T mm · ayak B mm · taşma E mm
          const w = nums[0] || 1200;
          const d = nums[1] || 650;
          const h = nums[2] || 750;
          const t = nums[3] || 40;
          const b = nums[4] || 80;
          const e = nums[5] || 50;
          return (
            <svg viewBox="0 0 340 156" className="w-full h-auto max-h-[170px]" role="img" aria-label="Masa ön görünüş teknik çizimi">
              <text x="170" y="20" textAnchor="middle" fill={ink} fontSize="10" fontFamily="monospace" fontWeight="700">
                Tabla: {w} × {d} mm · Kalınlık: {t} mm
              </text>
              {/* Tabletop */}
              <rect x="34" y="30" width="272" height="16" rx="2" fill={woodFill} stroke={woodStroke} strokeWidth="1.4" />
              {/* Legs */}
              <rect x="58" y="46" width="22" height="82" fill="#D8B98A" stroke={woodStroke} strokeWidth="1.4" />
              <rect x="260" y="46" width="22" height="82" fill="#D8B98A" stroke={woodStroke} strokeWidth="1.4" />
              {/* Long apron */}
              <rect x="80" y="46" width="180" height="22" fill="#EFE0C6" stroke={woodStroke} strokeWidth="1.2" />
              {/* Dimensions */}
              <text x="46" y="60" textAnchor="middle" fill={accent} fontSize="8.5" fontFamily="monospace">e:{e}</text>
              <text x="294" y="60" textAnchor="middle" fill={accent} fontSize="8.5" fontFamily="monospace">e:{e}</text>
              <text x="170" y="60" textAnchor="middle" fill={valColor(1)} fontSize="9.5" fontFamily="monospace" fontWeight="700">
                Uzun Kayıt: {rawValues[1]?.trim() || '?'} mm
              </text>
              <text x="170" y="96" textAnchor="middle" fill={valColor(0)} fontSize="9.5" fontFamily="monospace" fontWeight="700">
                Ayak Boyu (H − T): {rawValues[0]?.trim() || '?'} mm
              </text>
              <text x="170" y="144" textAnchor="middle" fill={muted} fontSize="9" fontFamily="monospace">
                Toplam Yükseklik: {h} mm · Ayak kesiti: {b} mm · Taşma: {e} mm
              </text>
            </svg>
          );
        })()}

        {trackId === 'lif' && (() => {
          // specLine: Net panel eni W mm · toplam çalışma payı G mm · N panel
          const w = nums[0] || 300;
          const g = nums[1] || 2;
          const n = nums[2] || 1;
          return (
            <svg viewBox="0 0 340 156" className="w-full h-auto max-h-[170px]" role="img" aria-label="Ahşap lif yönü ve genleşme payı">
              <text x="170" y="22" textAnchor="middle" fill={ink} fontSize="10" fontFamily="monospace" fontWeight="700">
                Net En: {w} mm · Genleşme Payı: +{g} mm ({n} panel)
              </text>
              {/* Frame slot */}
              <rect x="44" y="40" width="252" height="70" rx="3" fill="#FAF8F3" stroke={muted} strokeWidth="1.2" strokeDasharray="4 2" />
              {/* Expansion zones */}
              <rect x="44" y="40" width="18" height="70" fill="#FBEAE5" stroke={accent} strokeWidth="1" />
              <rect x="278" y="40" width="18" height="70" fill="#FBEAE5" stroke={accent} strokeWidth="1" />
              {/* Wood panel with vertical grain */}
              <rect x="62" y="40" width="216" height="70" fill={woodFill} stroke={woodStroke} strokeWidth="1.4" />
              {[52, 66, 80, 94].map((y) => (
                <line key={y} x1="68" y1={y} x2="272" y2={y} stroke={woodStroke} strokeWidth="0.9" opacity="0.35" />
              ))}
              <text x="170" y="79" textAnchor="middle" fill={ink} fontSize="10.5" fontFamily="monospace" fontWeight="700">
                Yuva Açıklığı: {rawValues[2]?.trim() || '?'} mm
              </text>
              <text x="170" y="136" textAnchor="middle" fill={muted} fontSize="9.5" fontFamily="monospace">
                ← Kırmızı kenarlar lif yönüne dik çalışma boşluğudur →
              </text>
            </svg>
          );
        })()}

        {trackId === 'boyama' && (() => {
          // specLine: Yüzey A m² · C kat · sarfiyat M ml/m² · kat arası D dk
          const area = nums[0] || 1;
          const coats = Math.max(1, Math.min(4, Math.round(nums[1] || 2)));
          const ml = nums[2] || 100;
          const dry = nums[3] || 30;
          return (
            <svg viewBox="0 0 340 156" className="w-full h-auto max-h-[170px]" role="img" aria-label="Boyama ve katman şeması">
              <text x="170" y="22" textAnchor="middle" fill={ink} fontSize="10" fontFamily="monospace" fontWeight="700">
                Yüzey: {area} m² · {coats} Kat · {ml} ml/m²
              </text>
              {/* Layered wood + coats cross-section */}
              <rect x="34" y="88" width="272" height="28" rx="3" fill={woodFill} stroke={woodStroke} strokeWidth="1.4" />
              <text x="170" y="106" textAnchor="middle" fill={woodStroke} fontSize="9.5" fontFamily="monospace" fontWeight="700">
                Zımparalanmış Ahşap Yüzey ({area} m²)
              </text>
              {Array.from({length: coats}).map((_, idx) => {
                const cy = 72 - idx * 14;
                return (
                  <g key={idx}>
                    <rect
                      x="38"
                      y={cy}
                      width="264"
                      height="11"
                      rx="2"
                      fill="#D69A4A"
                      opacity={0.28 + idx * 0.2}
                      stroke="#9A6828"
                      strokeWidth="0.9"
                    />
                    <text x="170" y={cy + 8.5} textAnchor="middle" fill={ink} fontSize="8.5" fontFamily="monospace" fontWeight="600">
                      {idx + 1}. Kat ({dry} dk kuruma)
                    </text>
                  </g>
                );
              })}
              <text x="170" y="142" textAnchor="middle" fill={valColor(1)} fontSize="9.5" fontFamily="monospace" fontWeight="700">
                Toplam Boya/Vernik: {rawValues[1]?.trim() || '?'} ml · Süre: {rawValues[2]?.trim() || '?'} dk
              </text>
            </svg>
          );
        })()}
      </div>
    </div>
  );
}
