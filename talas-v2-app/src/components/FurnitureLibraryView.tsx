import {useEffect, useRef} from 'react';
import {
  parseWorkshopMessage,
  patchTalasAgentContext,
  resetWorkshopAgentContext,
  TALAS_WORKSHOP_MESSAGE,
} from '../engine/talasAgentContext';
import type {AccessibilitySettings} from './AccessibilityPanel';
import type {ExperienceMode} from '../engine/experienceStore';
import type {UstalikState} from '../engine/ustalikStore';

interface FurnitureLibraryViewProps {
  ustalik: UstalikState;
  experienceMode: ExperienceMode;
  a11ySettings?: AccessibilitySettings;
  initialCustomDesignId?: string | null;
  onChangeExperienceMode?: (mode: ExperienceMode) => void;
  onSendToWorkbench: (modelId: string) => void;
  onOpenTool: (productSlug: string) => void;
  onOpenAssemblyGuide?: (furnitureId: string) => void;
  onDownloadDesignGuide?: (furnitureId: string) => void | Promise<void>;
}

function atolyeEmbedUrl(query: string): string {
  const base = import.meta.env.BASE_URL || './';
  return new URL(`atolye-v2/index.html${query}`, new URL(base, window.location.href)).href;
}

export function FurnitureLibraryView({
  experienceMode,
  a11ySettings,
  initialCustomDesignId = null,
  onOpenTool,
  onOpenAssemblyGuide,
  onDownloadDesignGuide,
}: FurnitureLibraryViewProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const iframeSrc = atolyeEmbedUrl(
    `?embed=library&mode=${experienceMode}${
      initialCustomDesignId ? `&customDesign=${encodeURIComponent(initialCustomDesignId)}` : ''
    }`
  );

  const postA11yToIframe = () => {
    if (!a11ySettings || !iframeRef.current?.contentWindow) return;
    try {
      iframeRef.current.contentWindow.postMessage(
        {type: 'talas-a11y-sync', settings: a11ySettings},
        '*'
      );
    } catch {
      // ignore cross-origin restrictions
    }
  };

  useEffect(() => {
    postA11yToIframe();
  }, [a11ySettings]);

  useEffect(() => {
    patchTalasAgentContext({screenLabel: 'Mobilya Kütüphanesi · 3B Montaj Atölyesi'});
    return () => resetWorkshopAgentContext();
  }, []);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data && e.data.type === 'talas-open-device' && typeof e.data.slug === 'string') {
        onOpenTool(e.data.slug);
        return;
      }
      if (
        e.data &&
        e.data.type === 'talas-open-assembly' &&
        typeof e.data.furnitureId === 'string' &&
        onOpenAssemblyGuide
      ) {
        onOpenAssemblyGuide(e.data.furnitureId);
        return;
      }
      if (
        e.data &&
        e.data.type === 'talas-download-design-guide' &&
        typeof e.data.furnitureId === 'string' &&
        onDownloadDesignGuide
      ) {
        void onDownloadDesignGuide(e.data.furnitureId);
        return;
      }
      if (e.data && e.data.type === TALAS_WORKSHOP_MESSAGE) {
        const patch = parseWorkshopMessage(e.data);
        if (patch) {
          patchTalasAgentContext({
            screenLabel: 'Mobilya Kütüphanesi · 3B Montaj Atölyesi',
            ...patch,
          });
        }
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [onOpenTool, onOpenAssemblyGuide, onDownloadDesignGuide]);

  return (
    <div className="w-full h-[calc(100dvh-120px)] md:h-[calc(100dvh-122px)] min-h-[540px] bg-[#F5F2EC]">
      <iframe
        ref={iframeRef}
        key={initialCustomDesignId || 'catalog'}
        onLoad={postA11yToIframe}
        src={iframeSrc}
        title="TALAŞ Mobilya Kütüphanesi ve 3B Montaj Atölyesi"
        className="w-full h-full border-0 block"
      />
    </div>
  );
}
