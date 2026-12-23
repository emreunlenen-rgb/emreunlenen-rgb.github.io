import {useEffect} from 'react';
import type {ExperienceMode} from '../engine/experienceStore';
import type {UstalikState} from '../engine/ustalikStore';

interface FurnitureLibraryViewProps {
  ustalik: UstalikState;
  experienceMode: ExperienceMode;
  initialCustomDesignId?: string | null;
  onChangeExperienceMode?: (mode: ExperienceMode) => void;
  onSendToWorkbench: (modelId: string) => void;
  onOpenTool: (productSlug: string) => void;
}

export function FurnitureLibraryView({
  experienceMode,
  initialCustomDesignId = null,
  onOpenTool,
}: FurnitureLibraryViewProps) {
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data && e.data.type === 'talas-open-device' && typeof e.data.slug === 'string') {
        onOpenTool(e.data.slug);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [onOpenTool]);

  return (
    <div className="w-full h-[calc(100vh-64px)] min-h-[680px] bg-[#F5F2EC]">
      <iframe
        key={initialCustomDesignId || 'catalog'}
        src={`./atolye-v2/index.html?embed=library&mode=${experienceMode}${
          initialCustomDesignId ? `&customDesign=${encodeURIComponent(initialCustomDesignId)}` : ''
        }`}
        title="TALAŞ Mobilya Kütüphanesi ve 3B Montaj Atölyesi"
        className="w-full h-full border-0 block"
      />
    </div>
  );
}
