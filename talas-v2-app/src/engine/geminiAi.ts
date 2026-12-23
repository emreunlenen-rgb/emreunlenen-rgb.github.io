import type {LumberPartInput, WoodSpeciesId} from '../data/furnitureCatalog';
import {WOOD_SPECIES} from '../data/furnitureCatalog';
import {getUserEquipmentNames} from '../data/userEquipment';
import {formatAgentContextForPrompt, getTalasAgentContext} from './talasAgentContext';
import {getExperienceMeta, type ExperienceMode} from './experienceStore';

const GEMINI_KEY_STORAGE = 'talas.gemini_api_key.v1';
const FALLBACK_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
];
let cachedWorkingModel: string | null = null;

async function resolveActiveGeminiModels(apiKey: string): Promise<string[]> {
  if (cachedWorkingModel) return [cachedWorkingModel, ...FALLBACK_MODELS.filter((m) => m !== cachedWorkingModel)];
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    );
    if (res.ok) {
      const data = await res.json();
      const models: Array<{name?: string; supportedGenerationMethods?: string[]}> = data?.models || [];
      const usable = models
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => String(m.name || '').replace(/^models\//, ''))
        .filter((id) => /gemini/i.test(id) && !/embedding|imagen|veo|tts|audio|robotics|exp|preview/i.test(id));
      // Ücretsiz (Free Tier) kotası en yüksek kararlı flash ve flash-lite modellerini öne al
      const stableFlash = usable.filter((id) => /flash/i.test(id) && !/lite/i.test(id)).sort().reverse();
      const stableLite = usable.filter((id) => /flash-lite/i.test(id)).sort().reverse();
      const merged = Array.from(new Set([...stableFlash, ...stableLite, ...FALLBACK_MODELS, ...usable]));
      if (merged.length > 0) return merged.slice(0, 8);
    }
  } catch {
    // fallback to static list
  }
  return FALLBACK_MODELS;
}

async function callGeminiGenerate(apiKey: string, body: Record<string, unknown>): Promise<{ok: boolean; model: string; data?: unknown; status?: number; errText?: string}> {
  const candidates = await resolveActiveGeminiModels(apiKey);
  let lastStatus = 0;
  let lastErr = '';
  for (const model of candidates) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(body),
        }
      );
      if (res.ok) {
        cachedWorkingModel = model;
        return {ok: true, model, data: await res.json()};
      }
      lastStatus = res.status;
      lastErr = await res.text();
      // 404, 400 veya 429 (bu modelin Free Tier kotası 0/dolu) ise bir sonraki kararlı modele geç!
      if (res.status === 404 || res.status === 400 || res.status === 429) continue;
      break;
    } catch (e) {
      lastErr = e instanceof Error ? e.message : 'Ağ hatası';
    }
  }
  return {ok: false, model: candidates[0] || FALLBACK_MODELS[0], status: lastStatus, errText: lastErr};
}

export function getGeminiApiKey(): string {
  try {
    return (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function saveGeminiApiKey(key: string): void {
  try {
    const clean = key.trim();
    if (clean) localStorage.setItem(GEMINI_KEY_STORAGE, clean);
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch {
    // ignore
  }
}

export interface TutorMessage {
  role: 'user' | 'model';
  text: string;
  source?: string;
}

export async function askGeminiMasterCarpenter(params: {
  question: string;
  history: TutorMessage[];
  experienceMode: ExperienceMode;
  activeContextLabel: string;
}): Promise<{answer: string; source: string; usedApi: boolean}> {
  const apiKey = getGeminiApiKey();
  const exp = getExperienceMeta(params.experienceMode);
  const ownedTools = getUserEquipmentNames();
  const toolsSummary =
    ownedTools.length > 0
      ? ownedTools.join(', ')
      : `Henüz özel ekipman seçilmedi (genel düzey: ${exp.title} — ${exp.subtitle})`;

  if (!apiKey) {
    return {
      answer: `Yerel önizleme modundasın. Canlı Dijital Usta ile elindeki ekipmanlara göre yönlendirme almak için yukarıdaki anahtar simgesinden Gemini API anahtarını ekleyebilirsin.`,
      source: 'TALAŞ Dijital Usta',
      usedApi: false,
    };
  }

  const systemInstruction = `Sen TALAŞ atölyesinin deneyimli, sabırlı ve nazik baş mobilya ustası "Dijital Usta"sın.
Kullanıcı şu an "${params.activeContextLabel}" ekranında.
Kullanıcının sahip olduğu ekipmanlar (Ekipmanlarım): ${toolsSummary}.

CANLI ATÖLYE BAĞLAMI (varsa buna öncelik ver; uydurma yapma):
${formatAgentContextForPrompt(getTalasAgentContext())}

KARAKTER VE İLETİŞİM KURALLARI:
- Daima nazik, sabırlı, teşvik edici ve sakin bir usta üslubuyla konuş; yapılan hataları asla küçümseme veya yargılama.
- Kullanıcı bir hata yaptığında (yanlış kesim, boşluk, çatlak vb.) önce sakinleştir, ardından bu hatayı en basit ve en ekonomik yolla nasıl kurtarabileceğini söyle.
- Çözüm ve yöntem önerirken ÖNCELİKLE kullanıcının sahip olduğu ekipmanları (${toolsSummary}) kullan; elinde olmayan pahalı makineleri şart koşma.
- En fazla 2 veya 3 kısa, net ve TAM Türkçe cümle yaz. Kullanıcı özellikle "detaylı anlat" demedikçe uzatma.
- HER CÜMLE mutlaka yüklemle ve nokta (.) ile eksiksiz bitsin; asla yarım veya yüklemsiz cümle bırakma.
- Net ölçü (mm), açı ve gerekiyorsa tek kısa güvenlik notu ver.
- Markdown işareti (**, *, #, -) kullanma; yalnızca doğal, akıcı Türkçe cümleler yaz.
- Şapkalı harf (â, î, û) kullanma; düz harf yaz (ör. tezgah, hala, zeka, kağıt).
- Kullanıcı "ustam", "dijital usta", "parçayı bitirdim", "sıradaki parça", "açılar neydi" derse yukarıdaki parça listesinden NUMARAYA göre cevap ver (boy, en, kalınlık mm; sol/sağ açı).
- Parça listesinde yoksa kibarca "Bu planda o parça görünmüyor" de ve listedekileri özetle.`;

  const contents = [
    ...params.history.slice(-6).map((m) => ({
      role: m.role,
      parts: [{text: m.text}],
    })),
    {
      role: 'user',
      parts: [{text: params.question}],
    },
  ];

  try {
    const res = await callGeminiGenerate(apiKey, {
      systemInstruction: {parts: [{text: systemInstruction}]},
      contents,
      generationConfig: {temperature: 0.35, maxOutputTokens: 480},
    });
    if (!res.ok) {
      return {
        answer: `Gemini API yanıt vermedi (HTTP ${res.status || 0}). Lütfen API anahtarını kontrol et. (${(res.errText || '').slice(0, 120)})`,
        source: 'Gemini API Bağlantı Uyarısı',
        usedApi: false,
      };
    }
    const data = res.data as {
      candidates?: Array<{
        finishReason?: string;
        content?: {parts?: Array<{text?: string}>};
      }>;
    };
    const cand = data?.candidates?.[0];
    const rawText =
      cand?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim() || 'Yanıt üretilemedi, lütfen soruyu biraz daha açık yaz.';
    let text = rawText
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/__(.*?)__/g, '$1')
      .replace(/^[\s•*-]+/gm, '')
      .replace(/^#+\s*/gm, '')
      .trim();
    // Eğer yanıt herhangi bir sebeple cümle ortasında kesildiyse son tam cümlede bitir
    if (!/[.!?]$/.test(text)) {
      const lastEnd = Math.max(text.lastIndexOf('.'), text.lastIndexOf('!'), text.lastIndexOf('?'));
      if (lastEnd > 15) {
        text = text.slice(0, lastEnd + 1).trim();
      }
    }
    return {
      answer: text,
      source: ownedTools.length > 0 ? `Dijital Usta · ${ownedTools.length} ekipmanına göre` : `Dijital Usta · ${exp.shortTitle}`,
      usedApi: true,
    };
  } catch (err) {
    return {
      answer: `Ağ bağlantısı hatası: ${err instanceof Error ? err.message : 'Gemini servisine ulaşılamadı.'}`,
      source: 'Ağ Hatası',
      usedApi: false,
    };
  }
}

export interface ShoppingListItem {
  category: 'Plaka ve Kereste' | 'Bağlantı ve Hırdavat' | 'Yüzey ve Sarf';
  item: string;
  qty: string;
  estPriceTl?: number;
  note?: string;
}

export interface GeneratedRoomFurniturePlan {
  title: string;
  summary: string;
  fitNotes: string;
  woodId: WoodSpeciesId;
  dims: {w: number; d: number; h: number};
  parts: LumberPartInput[];
  shoppingList: ShoppingListItem[];
  steps: string[];
  hardware: string[];
  safety: string;
  usedGeminiVision: boolean;
}

export function buildMaterialShoppingList(
  parts: LumberPartInput[],
  woodId: WoodSpeciesId
): ShoppingListItem[] {
  const wood = WOOD_SPECIES[woodId] ?? WOOD_SPECIES.oak;
  const sheetW = 2440;
  const sheetH = 1220;
  const totalAreaM2 = parts.reduce((acc, p) => acc + (p.boy * p.en * p.adet) / 1_000_000, 0);
  const sheetAreaM2 = (sheetW * sheetH) / 1_000_000;
  const sheetCount = Math.max(1, Math.ceil((totalAreaM2 * 1.18) / sheetAreaM2));
  const avgThickness =
    parts.length > 0 ? Math.round(parts.reduce((s, p) => s + p.kalinlik, 0) / parts.length) : 18;
  const totalVolM3 = parts.reduce(
    (acc, p) => acc + (p.boy * p.en * p.kalinlik * p.adet) / 1_000_000_000,
    0
  );
  const woodPriceTl = Math.max(450, Math.round(totalVolM3 * 1.18 * wood.defaultPricePerM3));
  const pieceCount = parts.reduce((s, p) => s + p.adet, 0);
  const dowelCount = Math.max(16, Math.ceil((pieceCount * 4) / 10) * 10);

  return [
    {
      category: 'Plaka ve Kereste',
      item: `${wood.name} Plaka (${sheetW}×${sheetH}×${avgThickness} mm)`,
      qty: `${sheetCount} plaka (${totalAreaM2.toFixed(2)} m²)`,
      estPriceTl: woodPriceTl,
      note: '%18 fire ve 3 mm kerf dahil',
    },
    {
      category: 'Bağlantı ve Hırdavat',
      item: 'Ø8×40 mm Kayın Ahşap Kavela',
      qty: `${dowelCount} adet`,
      estPriceTl: Math.round(dowelCount * 3.5),
      note: 'Kavela yuvasında 2 mm tutkal boşluğu bırak',
    },
    {
      category: 'Bağlantı ve Hırdavat',
      item: 'PVA D3 Suya Dayanıklı Ahşap Tutkalı',
      qty: '1 şişe (500 g)',
      estPriceTl: 240,
      note: 'Taşan tutkalı nemli bezle hemen sil',
    },
    {
      category: 'Bağlantı ve Hırdavat',
      item: 'Duvar Sabitleme L-Braket ve Dübel Seti',
      qty: '1 set (4 adet)',
      estPriceTl: 160,
      note: 'Devrilme güvenliği için önerilir',
    },
    {
      category: 'Yüzey ve Sarf',
      item: 'Zımpara Seti (120 / 180 / 240 kum)',
      qty: '1 karma paket (9 yaprak)',
      estPriceTl: 185,
      note: 'Daima lif yönünde kademeli uygula',
    },
    {
      category: 'Yüzey ve Sarf',
      item: 'Doğal Ahşap Yağı veya Su Bazlı Mat Vernik (0,75 L)',
      qty: '1 kutu',
      estPriceTl: 460,
      note: '2 ince kat halinde uygula',
    },
  ];
}

function buildParametricFallbackPlan(input: {
  furnitureType: string;
  widthMm: number;
  depthMm: number;
  heightMm: number;
  woodId: WoodSpeciesId;
  note: string;
}): GeneratedRoomFurniturePlan {
  const t = 18;
  const w = Math.max(300, Math.round(input.widthMm));
  const d = Math.max(180, Math.round(input.depthMm));
  const h = Math.max(300, Math.round(input.heightMm));
  const innerW = Math.max(120, w - 2 * t);

  let parts: LumberPartInput[] = [];
  if (input.furnitureType === 'Çalışma Masası') {
    const legH = Math.max(400, h - 28);
    parts = [
      {kod: 'T1', ad: 'Üst çalışma tablası', adet: 1, boy: w, en: d, kalinlik: 28},
      {kod: 'A1', ad: 'Masif masa ayağı', adet: 4, boy: legH, en: 65, kalinlik: 65},
      {kod: 'K1', ad: 'Uzun ön ve arka kayıt', adet: 2, boy: Math.max(200, w - 220), en: 85, kalinlik: 22},
      {kod: 'K2', ad: 'Kısa yan kayıt', adet: 2, boy: Math.max(160, d - 200), en: 85, kalinlik: 22},
    ];
  } else if (input.furnitureType === 'TV Ünitesi' || input.furnitureType === 'Komodin') {
    parts = [
      {kod: 'T1', ad: 'Üst ve alt tabla', adet: 2, boy: w, en: d, kalinlik: t},
      {kod: 'Y1', ad: 'Sol ve sağ yan dikme', adet: 2, boy: Math.max(180, h - 2 * t), en: d, kalinlik: t},
      {kod: 'D1', ad: 'Orta bölme dikmesi', adet: 1, boy: Math.max(180, h - 2 * t), en: d - 10, kalinlik: t},
      {kod: 'R1', ad: 'Ayarlanabilir iç raf', adet: 2, boy: Math.round((innerW - t) / 2), en: d - 20, kalinlik: t},
    ];
  } else {
    // Kitaplık / Duvar Rafı / Portmanto
    const shelfCount = Math.max(2, Math.min(6, Math.round(h / 340)));
    parts = [
      {kod: 'Y1', ad: 'Sol ve sağ yan gövde', adet: 2, boy: h, en: d, kalinlik: t},
      {kod: 'T1', ad: 'Üst ve alt taban', adet: 2, boy: innerW, en: d, kalinlik: t},
      {kod: 'R1', ad: 'Ara raf paneli', adet: shelfCount, boy: innerW, en: d - 6, kalinlik: t},
      {kod: 'K1', ad: 'Arka gönye sabitleme kaydı', adet: 2, boy: innerW, en: 75, kalinlik: t},
    ];
  }

  const shoppingList = buildMaterialShoppingList(parts, input.woodId);

  return {
    title: `${w} × ${d} × ${h} mm Özel ${input.furnitureType}`,
    summary: `Ölçtüğün ${w}×${d}×${h} mm ölçülerine tam oturan, ${t} mm gövde kalınlıklı ve 3 mm testere izi (kerf) dikkate alınarak hazırlanmış üretilebilir marangozluk planı.`,
    fitNotes: input.note
      ? `Kullanıcı notu işlendi: "${input.note}". Duvar eğriliğine karşı her iki yanda 5 mm montaj toleransı önerilir.`
      : 'Duvar ve süpürgelik payı için kurulumda 5 mm kenar boşluğu kontrol edilmelidir.',
    woodId: input.woodId,
    dims: {w, d, h},
    parts,
    shoppingList,
    steps: [
      '2440×1220 mm ham plakadan sol üst köşe referansıyla ve her kesimde 3 mm kerf bırakarak parçaları kes.',
      'Tüm kenarları 120 → 180 → 240 kum zımpara ile lif yönünde pürüzsüzleştir ve 2 mm pah kır.',
      'Yan dikmelere Ø8×40 mm kavela deliklerini 2 mm tutkal boşluğuyla aç ve kuru prova yap.',
      'PVA tutkal ve paralel işkencelerle gövdeyi sıkıştır, çapraz köşegen ölçerek 90° gönyeyi doğrula.',
      'Doğal yağ veya su bazlı mat verniği 2 ince kat uygula; yüksek mobilyaları duvara L-braketle sabitle.',
    ],
    hardware: shoppingList
      .filter((s) => s.category === 'Bağlantı ve Hırdavat')
      .map((s) => `${s.item} (${s.qty})`),
    safety: 'Kesim ve delmede gözlük, kulaklık ve FFP2 toz maskesi tak; yüksek mobilyaları mutlaka duvara sabitle.',
    usedGeminiVision: false,
  };
}

export type RoomDesignMode = 'space' | 'redesign';

export async function designFurnitureFromRoomPhoto(input: {
  designMode?: RoomDesignMode;
  imageBase64: string | null;
  imageMime: string;
  furnitureType: string;
  widthMm: number;
  depthMm: number;
  heightMm: number;
  woodId: WoodSpeciesId;
  experienceMode: ExperienceMode;
  note: string;
}): Promise<GeneratedRoomFurniturePlan> {
  const apiKey = getGeminiApiKey();
  const fallback = buildParametricFallbackPlan(input);
  if (!apiKey) return fallback;

  const exp = getExperienceMeta(input.experienceMode);
  const ownedTools = getUserEquipmentNames();
  const equipmentLine =
    ownedTools.length > 0
      ? `Kullanıcının Sahip Olduğu Ekipmanlar: ${ownedTools.join(', ')} (üretim adımlarını bu aletlerle en basit ve ekonomik şekilde kurgula).`
      : `Kullanıcının Ekipman Düzeyi: ${exp.title} (${exp.subtitle}).`;

  const isRedesign = input.designMode === 'redesign';
  const prompt = isRedesign
    ? `Sen uzman ve pratik bir mobilya tasarımcısı ve marangozluk mühendisisin.
Kullanıcı beğendiği veya sahip olduğu BİR MOBİLYANIN FOTOĞRAFINI yükledi ve bu mobilyayı kendi istediği yeni ölçülere göre yeniden üretmek istiyor:
- Hedef Yeni Ölçüler: Genişlik ${input.widthMm} mm × Derinlik ${input.depthMm} mm × Yükseklik ${input.heightMm} mm
- Mobilya Türü: ${input.furnitureType}
- Ahşap Tercihi: ${input.woodId}
- ${equipmentLine}
- Ek Not: ${input.note || 'Yok'}

Fotoğraftaki mobilyanın formunu, ayak yapısını, bölme/raf/çekmece oranlarını ve birleşim detaylarını incele; aynı tasarım dilini koruyarak kullanıcının istediği ${input.widthMm} × ${input.depthMm} × ${input.heightMm} mm ölçülerine birebir ölçeklenmiş, elindeki ekipmanlarla kolay ve ekonomik üretilebilecek net kesim listesi ve montaj planı çıkar.
SADECE geçerli bir JSON objesi döndür (markdown yok):
{
  "title": "Kısa mimari ürün adı",
  "summary": "2 cümlelik: fotoğraftaki tasarımın yeni ölçülere nasıl uyarlandığı",
  "fitNotes": "Fotoğraftan okunan tasarım detayları, oran uyarlaması ve tolerans notu",
  "parts": [
    {"kod": "T1", "ad": "Üst tabla", "adet": 1, "boy": 1200, "en": 600, "kalinlik": 18}
  ],
  "steps": ["Adım 1...", "Adım 2...", "Adım 3...", "Adım 4...", "Adım 5..."],
  "hardware": ["Bağlantı elemanı 1", "Bağlantı elemanı 2"],
  "safety": "Güvenlik ve sabitleme uyarısı"
}`
    : `Sen uzman ve pratik bir iç mimar ve marangozluk mühendisisin.
Kullanıcı evindeki bir boşluğun fotoğrafını (varsa) ve net ölçülerini paylaştı:
- Boşluk Ölçüleri: Genişlik ${input.widthMm} mm × Derinlik ${input.depthMm} mm × Yükseklik ${input.heightMm} mm
- İstenen Mobilya: ${input.furnitureType}
- Ahşap Tercihi: ${input.woodId}
- ${equipmentLine}
- Ek Not: ${input.note || 'Yok'}

Fotoğraftaki ışık, duvar/zemin rengi, süpürgelik veya priz gibi detayları göz önünde bulundurarak bu boşluğa tam uyan, kullanıcının elindeki ekipmanlarla kolay ve ekonomik üretilebilecek bir mobilya planı çıkar.
SADECE geçerli bir JSON objesi döndür (markdown yok):
{
  "title": "Kısa mimari ürün adı",
  "summary": "2 cümlelik tasarım ve mekan uyumu özeti",
  "fitNotes": "Fotoğraftan ve ölçüden çıkarılan montaj ve tolerans notu",
  "parts": [
    {"kod": "Y1", "ad": "Sol ve sağ yan dikme", "adet": 2, "boy": 1800, "en": 320, "kalinlik": 18}
  ],
  "steps": ["Adım 1...", "Adım 2...", "Adım 3...", "Adım 4...", "Adım 5..."],
  "hardware": ["Bağlantı elemanı 1", "Bağlantı elemanı 2"],
  "safety": "Güvenlik ve duvar sabitleme uyarısı"
}`;

  const partsPayload: Array<{text?: string; inlineData?: {mimeType: string; data: string}}> = [
    {text: prompt},
  ];
  if (input.imageBase64) {
    partsPayload.push({
      inlineData: {
        mimeType: input.imageMime || 'image/jpeg',
        data: input.imageBase64,
      },
    });
  }

  try {
    const res = await callGeminiGenerate(apiKey, {
      contents: [{role: 'user', parts: partsPayload}],
      generationConfig: {
        temperature: 0.35,
        responseMimeType: 'application/json',
      },
    });
    if (!res.ok) return fallback;
    const data = res.data as {candidates?: Array<{content?: {parts?: Array<{text?: string}>}}>};
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return fallback;
    const parsed = JSON.parse(rawText);
    if (!Array.isArray(parsed.parts) || parsed.parts.length === 0) return fallback;
    const mappedParts: LumberPartInput[] = parsed.parts.map((p: Partial<LumberPartInput>, i: number) => ({
      kod: String(p.kod || `P${i + 1}`),
      ad: String(p.ad || 'Parça'),
      adet: Math.max(1, Math.round(Number(p.adet) || 1)),
      boy: Math.max(40, Math.round(Number(p.boy) || 400)),
      en: Math.max(20, Math.round(Number(p.en) || 200)),
      kalinlik: Math.max(6, Math.round(Number(p.kalinlik) || 18)),
    }));
    const shoppingList = buildMaterialShoppingList(mappedParts, input.woodId);
    return {
      title: String(parsed.title || fallback.title),
      summary: String(parsed.summary || fallback.summary),
      fitNotes: String(parsed.fitNotes || fallback.fitNotes),
      woodId: input.woodId,
      dims: {w: input.widthMm, d: input.depthMm, h: input.heightMm},
      parts: mappedParts,
      shoppingList,
      steps: Array.isArray(parsed.steps) && parsed.steps.length ? parsed.steps.map(String) : fallback.steps,
      hardware: Array.isArray(parsed.hardware) && parsed.hardware.length ? parsed.hardware.map(String) : fallback.hardware,
      safety: String(parsed.safety || fallback.safety),
      usedGeminiVision: true,
    };
  } catch {
    return fallback;
  }
}
