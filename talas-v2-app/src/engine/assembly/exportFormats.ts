export const EXPORT_FORMATS = [
  {id: 'pdf' as const, label: 'PDF Montaj kitapçığı', supported: true},
  {id: 'html' as const, label: 'HTML interaktif kılavuz', supported: true},
  {id: 'png' as const, label: 'PNG adım görselleri', supported: true},
  {id: 'glb' as const, label: 'GLB 3B model', supported: true},
  {id: 'mp4' as const, label: 'WEBM montaj filmi', supported: true, note: 'Tarayıcı destekliyorsa WebM.'},
  {id: 'csv' as const, label: 'CSV üretim verisi', supported: true},
  {id: 'json' as const, label: 'JSON proje', supported: true},
  {id: 'zip' as const, label: 'Tam ZIP paketi', supported: true},
];