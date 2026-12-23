import {useEffect, useRef, useState} from 'react';
import {
  Camera,
  Check,
  Copy,
  Crosshair,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {ProductEntry} from '../data/catalog';
import {getDeviceReferenceInfo} from '../data/verifiedReferences';
import {
  deleteStoredGlbForProduct,
  loadHotspotCalibration,
  saveGlbForProduct,
  type GlbModelSource,
} from '../engine/glbModelStore';
import {
  deleteStoredProductPhoto,
  getStoredProductPhoto,
  saveProductPhoto,
  type StoredPhotoRecord,
} from '../engine/productPhotoStore';
import {ProductThumbnail} from './ProductThumbnail';

export interface GlbControlPointItem {
  id: string;
  name: string;
}

interface GlbStudioModalProps {
  open: boolean;
  onClose: () => void;
  product: ProductEntry;
  controlPoints: GlbControlPointItem[];
  activeGlbSource: GlbModelSource | null;
  calibratingPartId: string | null;
  onStartCalibration: (partId: string) => void;
  onGlbChanged: () => void;
}

export function GlbStudioModal({
  open,
  onClose,
  product,
  controlPoints,
  activeGlbSource,
  calibratingPartId,
  onStartCalibration,
  onGlbChanged,
}: GlbStudioModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [storedPhoto, setStoredPhoto] = useState<StoredPhotoRecord | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    getStoredProductPhoto(product.slug).then((rec) => {
      if (!cancelled) setStoredPhoto(rec);
    });
    return () => {
      cancelled = true;
    };
  }, [open, product.slug]);

  if (!open) return null;

  const refInfo = getDeviceReferenceInfo(product);
  const calibrationMap = loadHotspotCalibration(product.slug);
  const calibratedCount = Object.keys(calibrationMap).length;

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
      setUploadError('Lütfen yalnızca .glb veya .gltf formatında gerçek 3B model dosyası yükleyin.');
      return;
    }
    setUploadError(null);
    setUploading(true);
    try {
      await saveGlbForProduct(product.slug, file);
      onGlbChanged();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Model kaydedilirken beklenmedik bir hata oluştu.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveGlb = async () => {
    await deleteStoredGlbForProduct(product.slug);
    onGlbChanged();
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(refInfo.flowPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const batchCmd = `TRIPO_API_KEY="anahtariniz" node scripts/batch-image-to-3d.mjs --slug=${product.slug}`;
  const handleCopyCmd = async () => {
    try {
      await navigator.clipboard.writeText(batchCmd);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleDownloadCalibrationJson = () => {
    const payload = {
      productSlug: product.slug,
      fullName: product.fullName,
      glbPath: refInfo.repoGlbPath,
      updatedAt: new Date().toISOString(),
      hotspots: calibrationMap,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${product.slug}-hotspots.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141513]/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${product.fullName} Gerçek 3B Model (.GLB) Stüdyosu`}
    >
      <div className="w-full max-w-3xl max-h-[88vh] bg-[#FAF8F3] text-[#222321] rounded-xl border border-[#222321]/18 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#F4F0E8] border-b border-[#222321]/12 flex items-center justify-between gap-4 shrink-0">
          <div>
            <div className="text-[11px] font-mono text-[#79543B]">
              GERÇEKÇİ 3B MODEL HATTI · IMAGE → .GLB + PIN KALİBRASYONU
            </div>
            <h2 className="font-editorial text-xl text-[#222321]">{product.fullName}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#4A4C47] hover:text-[#222321] hover:bg-[#EBE5D8]"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* 1. Active Model Status & Upload Zone */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h3 className="text-sm font-semibold text-[#222321] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#79543B]" />
                <span>1. Gerçek 3B Model (.GLB) Yükle</span>
              </h3>
              <span className="text-xs font-mono text-[#595B55]">
                {activeGlbSource
                  ? `Aktif: ${activeGlbSource.fileName} (${
                      activeGlbSource.source === 'indexeddb' ? 'Yerel Stüdyo' : 'Repo /kilavuzlar'
                    })`
                  : 'Aktif: Mekanik Şematik Önizleme (.GLB bekleniyor)'}
              </span>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handleFile(e.dataTransfer.files?.[0]);
              }}
              className="rounded-lg border-2 border-dashed border-[#79543B]/35 bg-[#F4F0E8] p-5 text-center space-y-3"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".glb,.gltf"
                className="hidden"
                onChange={(e) => void handleFile(e.target.files?.[0])}
              />
              <p className="text-sm text-[#353733] leading-relaxed">
                Hunyuan3D, Meshy, Tripo3D, Rodin veya Blender çıktısı olan orijinal{' '}
                <span className="font-mono font-semibold text-[#222321]">.glb</span> dosyasını
                buraya sürükleyip bırakın. Model anında stüdyoya yüklenir ve bu cihaz için kalıcı
                kaydedilir.
              </p>
              <div className="flex items-center justify-center gap-3 flex-wrap">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#222321] text-[#F4F0E8] text-xs font-semibold hover:bg-[#30312E]"
                >
                  <Upload className="w-4 h-4 text-[#D69A4A]" />
                  <span>{uploading ? 'Yükleniyor...' : '.GLB Dosyası Seç'}</span>
                </button>
                {activeGlbSource?.source === 'indexeddb' && (
                  <button
                    type="button"
                    onClick={() => void handleRemoveGlb()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#C8232C]/35 text-[#8E1C22] bg-white text-xs font-semibold hover:bg-[#FCECEE]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yüklü .GLB’yi Kaldır</span>
                  </button>
                )}
              </div>
              {uploadError && (
                <p className="text-xs text-[#8E1C22] font-medium">{uploadError}</p>
              )}
              <p className="text-[11px] font-mono text-[#6B6D67]">
                GitHub kalıcı yol: {refInfo.repoGlbPath}
              </p>
            </div>
          </section>

          {/* 2. Pin Calibration (Visible when GLB is loaded) */}
          {activeGlbSource && (
            <section className="space-y-3 pt-4 border-t border-[#222321]/12">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h3 className="text-sm font-semibold text-[#222321] flex items-center gap-2">
                  <Crosshair className="w-4 h-4 text-[#79543B]" />
                  <span>
                    2. Gerçek Düğmelere 3B Pin Kalibrasyonu ({calibratedCount}/
                    {controlPoints.length})
                  </span>
                </h3>
                {calibratedCount > 0 && (
                  <button
                    type="button"
                    onClick={handleDownloadCalibrationJson}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#79543B] hover:text-[#222321]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Pin JSON İndir</span>
                  </button>
                )}
              </div>
              <p className="text-xs text-[#4E504B]">
                Bir parçanın yanındaki <strong>Konumlandır</strong> düğmesine tıklayın, ardından
                sağdaki gerçekçi 3B model üzerinde o düğmenin tam üstüne tıklayın.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {controlPoints.map((cp) => {
                  const isCalibrated = Boolean(calibrationMap[cp.id]);
                  const isActive = calibratingPartId === cp.id;
                  return (
                    <div
                      key={cp.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F4F0E8] border border-[#222321]/10 text-xs"
                    >
                      <span className="truncate font-medium text-[#222321]">
                        {isCalibrated ? '✓ ' : ''}
                        {cp.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onStartCalibration(cp.id);
                          onClose();
                        }}
                        className={`px-2.5 py-1 rounded font-semibold shrink-0 ${
                          isActive
                            ? 'bg-[#D69A4A] text-[#222321]'
                            : 'bg-white border border-[#222321]/18 text-[#222321] hover:border-[#D69A4A]'
                        }`}
                      >
                        Konumlandır
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 3. Studio Reference Photo & Web-Verified Technical Specs */}
          <section className="space-y-3 pt-4 border-t border-[#222321]/12">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h3 className="text-sm font-semibold text-[#222321] flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#79543B]" />
                <span>
                  {refInfo.verifiedFromWeb
                    ? 'Orijinal Ürün Referansı ve Doğrulanmış Teknik Özellikler'
                    : 'Google Flow / Image-to-3D Referans Hazırlığı'}
                </span>
              </h3>
              <a
                href={refInfo.manufacturerSearchUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#79543B] hover:text-[#222321]"
              >
                <span>Üretici Kaynaklarını Ara</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
              <div className="md:col-span-5 space-y-2.5">
                <ProductThumbnail product={product} allowQuickUpload={false} />
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    const rec = await saveProductPhoto(product.slug, f);
                    setStoredPhoto(rec);
                  }}
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#222321] text-[#F4F0E8] text-xs font-semibold hover:bg-[#30312E] cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#D69A4A]" />
                    <span>{storedPhoto ? 'Fotoğrafı Değiştir' : 'Orijinal Fotoğraf Eşleştir'}</span>
                  </button>
                  {(storedPhoto?.dataUrl || refInfo.studioReferenceImage) && (
                    <a
                      href={storedPhoto?.dataUrl || refInfo.studioReferenceImage}
                      download={`${product.slug}.jpg`}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border border-[#222321]/20 text-xs font-semibold text-[#222321] hover:border-[#D69A4A]"
                      title={`kilavuzlar/assets/images/${product.slug}.jpg olarak indir`}
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {storedPhoto && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteStoredProductPhoto(product.slug);
                        setStoredPhoto(null);
                      }}
                      className="inline-flex items-center justify-center px-2.5 py-2 rounded-lg border border-[#A8382B]/30 text-[#A8382B] hover:bg-[#A8382B]/10 cursor-pointer"
                      title="Yüklenen fotoğrafı kaldır"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#595B55] leading-relaxed">
                  GitHub kalıcı eşleştirmesi için fotoğrafı{' '}
                  <code className="font-mono text-[#222321]">kilavuzlar/assets/images/{product.slug}.jpg</code>{' '}
                  yoluna kaydetmeniz yeterlidir.
                </p>
              </div>

              <div className="md:col-span-7 space-y-3">
                <div className="rounded-lg bg-[#F4F0E8] border border-[#222321]/10 divide-y divide-[#222321]/8 text-xs">
                  {refInfo.specs.map((row) => (
                    <div key={row.label} className="px-3.5 py-2 flex justify-between gap-4">
                      <span className="text-[#595B55] shrink-0">{row.label}</span>
                      <span className="font-mono text-[#222321] text-right">{row.value}</span>
                    </div>
                  ))}
                </div>
                <ul className="space-y-1 text-xs text-[#454742] list-disc pl-4">
                  {refInfo.realControlsSummary.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* 4. Automated Flow + 3D Robot Prompt & CLI */}
          <section className="space-y-3 pt-4 border-t border-[#222321]/12">
            <h3 className="text-sm font-semibold text-[#222321]">
              Otomatik 3B Model Robotu (Google Flow → Hunyuan3D / Tripo3D / Meshy)
            </h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#595B55]">
                <span>Google Flow / Stüdyo Görsel Promptu</span>
                <button
                  type="button"
                  onClick={() => void handleCopyPrompt()}
                  className="inline-flex items-center gap-1 font-semibold text-[#79543B] hover:text-[#222321]"
                >
                  {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPrompt ? 'Kopyalandı' : 'Promptu Kopyala'}</span>
                </button>
              </div>
              <pre className="p-3 rounded-lg bg-[#222321] text-[#F4F0E8]/90 text-[11px] font-mono whitespace-pre-wrap leading-relaxed">
                {refInfo.flowPrompt}
              </pre>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#595B55]">
                <span>Toplu 3B Robot Komutu (Repo içinde hazır)</span>
                <button
                  type="button"
                  onClick={() => void handleCopyCmd()}
                  className="inline-flex items-center gap-1 font-semibold text-[#79543B] hover:text-[#222321]"
                >
                  {copiedCmd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCmd ? 'Kopyalandı' : 'Komutu Kopyala'}</span>
                </button>
              </div>
              <pre className="p-2.5 rounded-lg bg-[#EBE5D8] text-[#222321] text-[11px] font-mono overflow-x-auto">
                {batchCmd}
              </pre>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
