window.TALAS = window.TALAS || {};

window.TALAS.rigRender = (function(){
 function esc(s){
  return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
 }

 /** Rig kartı — yalnızca katalog JPG; SVG karikatür kaldırıldı */
 function renderThumbnailSvg(item){
  if(window.TALAS.catalogMedia && typeof window.TALAS.catalogMedia.renderStudioThumb === 'function'){
   return window.TALAS.catalogMedia.renderStudioThumb(item);
  }
  const code = item && item.code ? String(item.code) : '';
  return '<div class="lib-thumb-studio lib-thumb-missing" style="height:152px;border-radius:10px;margin:6px 0;background:#e6e3dc;display:flex;align-items:center;justify-content:center;font-size:11px;color:#6a655c;text-align:center;padding:8px">Katalog fotoğrafı yok<br><strong>'+esc(code)+'</strong></div>';
 }

 function render3D(activeScene, item, ctx){
  const stage = ctx.stage;
  const benchY = ctx.benchY || 80;
  const wood = ctx.wood;
  const ghost = ctx.ghostMat;
  const d = item.dims;
  const S = ctx.S || 0.2;
  const W = d.w * S, D = d.d * S, H = d.h * S;
  const arch = item.rigArchetype || 'drill_guide';
  const solid = ctx.activeStep === 0 || ctx.activeStep >= 6 || ctx.topSolid;
  const mat = solid ? wood : ghost;
  const accent = 0x5a7a9a;
  const dark = 0x2a3338;

  const baseY = benchY + H * 0.35;

  if(arch === 'crosscut_fence' || arch === 'featherboard'){
   activeScene.box(0, benchY + H * 0.15, 0, W, H * 0.22, D * 0.85, mat, stage);
   activeScene.box(0, benchY + H * 0.55, D * 0.38, W * 0.92, H * 0.72, D * 0.12, mat, stage);
   if(arch === 'featherboard'){
    for(let i = -3; i <= 3; i++){
     activeScene.box(i * W * 0.11, benchY + H * 0.62, D * 0.42, W * 0.04, H * 0.35, D * 0.06, accent, stage);
    }
   }
  }else if(arch === 'rip_sled' || arch === 'panel_carrier'){
   activeScene.box(0, benchY + H * 0.35, 0, W, H * 0.35, D, mat, stage);
   activeScene.box(-W * 0.38, benchY + H * 0.12, -D * 0.42, W * 0.08, H * 0.55, D * 0.08, dark, stage);
   activeScene.box(W * 0.38, benchY + H * 0.12, -D * 0.42, W * 0.08, H * 0.55, D * 0.08, dark, stage);
   activeScene.box(0, benchY + H * 0.75, D * 0.35, W * 0.75, H * 0.08, D * 0.15, accent, stage);
  }else if(arch === 'miter_jig' || arch === 'corner_clamp_frame'){
   activeScene.box(-W * 0.22, benchY + H * 0.4, 0, W * 0.18, H * 0.65, D * 0.55, mat, stage);
   activeScene.box(0, benchY + H * 0.4, W * 0.22, W * 0.18, H * 0.65, D * 0.55, mat, stage);
   activeScene.box(0, benchY + H * 0.15, 0, W * 0.5, H * 0.2, D * 0.5, accent, stage);
  }else if(arch === 't_track_stop' || arch === 'spacing_blocks'){
   const n = arch === 'spacing_blocks' ? 4 : 1;
   for(let i = 0; i < n; i++){
    const ox = arch === 'spacing_blocks' ? (i - 1.5) * W * 0.22 : 0;
    activeScene.box(ox, benchY + H * 0.35 + i * 2, 0, W * (n > 1 ? 0.18 : 0.55), H * (n > 1 ? 0.35 : 0.5), D * 0.7, mat, stage);
   }
   activeScene.box(0, benchY + H * 0.65, 0, W * 0.35, H * 0.12, D * 0.25, dark, stage);
  }else if(arch === 'dowel_jig' || arch === 'drill_guide' || arch === 'shelf_pin_jig' || arch === 'hinge_jig'){
   activeScene.box(0, benchY + H * 0.32, 0, W, H * 0.28, D, mat, stage);
   for(let i = -2; i <= 2; i++){
    activeScene.cyl(i * W * 0.18, benchY + H * 0.55, D * 0.15, H * 0.08, H * 0.08, H * 0.35, dark, stage, 12);
   }
  }else if(arch === 'push_block'){
   activeScene.box(0, benchY + H * 0.35, 0, W * 0.55, H * 0.45, D * 0.65, mat, stage);
   activeScene.box(0, benchY + H * 0.72, -D * 0.1, W * 0.35, H * 0.55, D * 0.2, accent, stage);
  }else if(arch === 'assembly_square' || arch === 'panel_press'){
   activeScene.box(-W * 0.42, benchY + H * 0.5, 0, W * 0.12, H * 0.85, D * 0.85, mat, stage);
   activeScene.box(0, benchY + H * 0.5, -D * 0.42, W * 0.85, H * 0.85, D * 0.12, mat, stage);
   activeScene.box(0, benchY + H * 0.12, 0, W * 0.7, H * 0.15, D * 0.7, accent, stage);
  }else if(arch === 'router_trammel' || arch === 'router_template'){
   activeScene.cyl(0, benchY + baseY, 0, W * 0.42, W * 0.42, H * 0.25, mat, stage, 36);
   activeScene.cyl(0, benchY + baseY + H * 0.1, 0, H * 0.12, H * 0.12, H * 0.35, dark, stage, 16);
   activeScene.box(W * 0.28, benchY + baseY, 0, W * 0.45, H * 0.12, D * 0.25, accent, stage);
  }else if(arch === 'sanding_block' || arch === 'clamp_caul'){
   activeScene.box(0, benchY + H * 0.38, 0, W, H * (arch === 'clamp_caul' ? 0.22 : 0.35), D, mat, stage);
   activeScene.box(0, benchY + H * 0.58, D * 0.05, W * 0.92, H * 0.08, D * 0.6, accent, stage);
  }else{
   activeScene.box(0, benchY + H * 0.4, 0, W * 0.85, H * 0.4, D * 0.85, mat, stage);
  }

  activeScene.setCallouts([{
   pos: [0, benchY + H + 6, 0],
   title: item.code + ' Rig',
   sub: (item.rigSegmentLabel || '') + ' · ' + d.w + '×' + d.d + ' mm',
   tone: 'info'
  }]);
  activeScene.render();
 }

 return {
  renderThumbnailSvg,
  render3D
 };
})();