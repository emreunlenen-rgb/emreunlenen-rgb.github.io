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
}

export function FurnitureLibraryView({
  experienceMode,
  a11ySettings,
  initialCustomDesignId = null,
  onOpenTool,
}: FurnitureLibraryViewProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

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
  }, [onOpenTool]);

  return (
    <div className="w-full h-[calc(100dvh-120px)] md:h-[calc(100dvh-122px)] min-h-[540px] bg-[#F5F2EC]">
      <iframe
        ref={iframeRef}
        key={initialCustomDesignId || 'catalog'}
        onLoad={postA11yToIframe}
        src={`./atolye-v2/index.html?embed=library&mode=${experienceMode}${
          initialCustomDesignId ? `&customDesign=${encodeURIComponent(initialCustomDesignId)}` : ''
        }`}
        title="TALAŞ Mobilya Kütüphanesi ve 3B Montaj Atölyesi"
        className="w-full h-full border-0 block"
      />
    </div>
  );
}
