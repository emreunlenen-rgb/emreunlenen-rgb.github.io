import {useEffect, useState} from 'react';
import {Check, Wrench, X} from 'lucide-react';
import {
  EQUIPMENT_CATALOG,
  EQUIPMENT_PRESETS,
  loadUserEquipmentIds,
  markEquipmentOnboarded,
  saveUserEquipmentIds,
  type EquipmentCategory,
} from '../data/userEquipment';

interface EquipmentOnboardingModalProps {
  open: boolean;
  isFirstTime?: boolean;
  onClose: () => void;
}

const CATEGORIES: Array<{id: EquipmentCategory; title: string}> = [
  {id: 'el', title: 'El Aletleri ve Ölçüm'},
  {id: 'tasinabilir', title: 'Taşınabilir Elektrikli Aletler'},
  {id: 'sabit', title: 'Sabit Atölye Makineleri'},
];

export function EquipmentOnboardingModal({
  open,
  isFirstTime = false,
  onClose,
}: EquipmentOnboardingModalProps) {
  const [selected, setSelected] = useState<string[]>(() => loadUserEquipmentIds());

  useEffect(() => {
    if (open) {
      setSelected(loadUserEquipmentIds());
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        markEquipmentOnboarded();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const toggleTool = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSave = () => {
    saveUserEquipmentIds(selected, true);
    onClose();
  };

  const handleSkip = () => {
    markEquipmentOnboarded();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141D18]/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={handleSkip}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="equipment-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-white border border-[#222321]/14 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#1C2A24] text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-white/10 text-[#E5B869] inline-flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5" />
            </span>
            <div>
              <h2 id="equipment-modal-title" className="font-editorial text-xl font-bold text-white leading-tight">
                Ekipmanlarım
              </h2>
              <p className="text-xs text-[#D3DDD7]">
                Elindeki aletleri seç; Dijital Usta ve üretim planları yalnızca senin ekipmanına göre yönlendirsin.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            aria-label="Ekipmanlarım penceresini kapat"
            className="p-1.5 rounded-lg hover:bg-white/10 text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Preset Bar */}
        <div className="px-6 py-3 bg-[#F8F7F4] border-b border-[#222321]/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#555752]">Hızlı Seçim:</span>
            {EQUIPMENT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelected(preset.toolIds)}
                className="px-3 py-1 rounded-full bg-white border border-[#222321]/15 hover:border-[#D69A4A] text-xs font-semibold text-[#1E201D] cursor-pointer transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => setSelected([])}
              className="text-xs font-semibold text-[#79543B] hover:underline cursor-pointer"
            >
              Temizle ({selected.length})
            </button>
          )}
        </div>

        {/* Categorized Tool Checkboxes */}
        <div className="p-6 overflow-y-auto space-y-5">
          {CATEGORIES.map((cat) => {
            const items = EQUIPMENT_CATALOG.filter((e) => e.category === cat.id);
            return (
              <div key={cat.id} className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#79543B]">
                  {cat.title}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {items.map((item) => {
                    const active = selected.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleTool(item.id)}
                        aria-pressed={active}
                        className={`text-left px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                          active
                            ? 'bg-[#1C2A24] text-white border-[#1C2A24]'
                            : 'bg-[#FAF8F3] text-[#1E201D] border-[#222321]/12 hover:border-[#D69A4A]'
                        }`}
                      >
                        <span className="leading-snug">{item.name}</span>
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                            active ? 'bg-[#E5B869] text-[#141D18]' : 'border border-[#222321]/25 bg-white'
                          }`}
                        >
                          {active && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#F8F7F4] border-t border-[#222321]/10 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#555752]">
            Seçili ekipman: <strong className="text-[#1C2A24]">{selected.length}</strong> · İstediğin zaman üst menüden değiştirebilirsin.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSkip}
              className="px-4 py-2 rounded-lg border border-[#222321]/18 bg-white text-xs font-semibold text-[#353733] hover:bg-[#F4F0E8] cursor-pointer"
            >
              {isFirstTime ? 'Şimdilik Atla' : 'İptal'}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-lg bg-[#1C2A24] hover:bg-[#263830] text-white text-xs font-bold cursor-pointer"
            >
              Kaydet ve Devam Et
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
