import {useEffect, useRef, useState} from 'react';
import {Camera} from 'lucide-react';
import type {ProductEntry} from '../data/catalog';
import {getDeviceReferenceInfo} from '../data/verifiedReferences';
import {
  PHOTO_UPDATED_EVENT,
  resolveProductPhoto,
  saveProductPhoto,
} from '../engine/productPhotoStore';
import {requestProduct3DThumbnail} from '../engine/productThumbnailRenderer';

interface ProductThumbnailProps {
  product: ProductEntry;
  allowQuickUpload?: boolean;
}

export function ProductThumbnail({product, allowQuickUpload = true}: ProductThumbnailProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string>('3B Stüdyo');
  const [refreshTick, setRefreshTick] = useState(0);

  // Lazy visibility detection so only on-screen cards render thumbnails
  useEffect(() => {
    const el = containerRef.current;
    if (!el || visible) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      {rootMargin: '160px'}
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [visible]);

  // Listen for photo upload/delete events for this slug
  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<{slug?: string}>).detail;
      if (!detail?.slug || detail.slug === product.slug) {
        setRefreshTick((t) => t + 1);
      }
    };
    window.addEventListener(PHOTO_UPDATED_EVENT, handler);
    return () => window.removeEventListener(PHOTO_UPDATED_EVENT, handler);
  }, [product.slug]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    const refInfo = getDeviceReferenceInfo(product);

    resolveProductPhoto(product.slug, refInfo.studioReferenceImage).then((resolved) => {
      if (cancelled) return;
      if (resolved) {
        setImgSrc(resolved.url);
        setSourceLabel(resolved.labelTr);
        return;
      }
      requestProduct3DThumbnail(product).then((dataUrl) => {
        if (cancelled) return;
        if (dataUrl) {
          setImgSrc(dataUrl);
          setSourceLabel('3B Stüdyo');
        }
      });
    });

    return () => {
      cancelled = true;
    };
  }, [visible, product, refreshTick]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      await saveProductPhoto(product.slug, file);
    } catch {
      // Ignore storage error
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative aspect-[4/3] w-full overflow-hidden rounded-md bg-[#EAE6DC] border border-[#222321]/10 group/thumb"
    >
      {imgSrc ? (
        <img
          src={imgSrc}
          alt={product.fullName}
          referrerPolicy="no-referrer"
          className={`w-full h-full transition-transform duration-300 group-hover/thumb:scale-[1.03] ${
            /\.png($|\?)/i.test(imgSrc) ||
            /scheppach-|kreg-|bosch-pfs|bosch-psm|dasqua-|milescraft-|stanley-/.test(imgSrc)
              ? 'object-contain bg-white p-2'
              : 'object-cover'
          }`}
        />
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#595B55]"
          style={{
            background: `linear-gradient(135deg, #ECE8DF 0%, #E1DBD0 100%)`,
          }}
        >
          <span
            className="w-8 h-1.5 rounded-xs"
            style={{backgroundColor: product.palette.primary}}
          />
          <span className="font-mono text-[11px] text-[#4E504B]">{product.model}</span>
        </div>
      )}

      <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-[#222321]/72 text-[#F4F0E8] font-mono text-[10px]">
        {sourceLabel}
      </span>

      {allowQuickUpload && (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoSelect}
            className="hidden"
          />
          <button
            type="button"
            onClick={(ev) => {
              ev.stopPropagation();
              fileInputRef.current?.click();
            }}
            title={`${product.fullName} için orijinal ürün fotoğrafı eşleştir`}
            className="absolute top-2 right-2 opacity-0 group-hover/thumb:opacity-100 focus:opacity-100 transition-opacity inline-flex items-center gap-1 px-2 py-1 rounded bg-[#222321]/82 hover:bg-[#222321] text-[#F4F0E8] text-[10px] font-medium cursor-pointer"
          >
            <Camera className="w-3 h-3 text-[#D69A4A]" aria-hidden="true" />
            <span>Fotoğraf Eşleştir</span>
          </button>
        </>
      )}
    </div>
  );
}
