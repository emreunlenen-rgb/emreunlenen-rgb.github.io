window.TALAS = window.TALAS || {};

window.TALAS.rigRender = (function(){
 function esc(s){
  return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
 }

 /** İzometrik kart — tüm rigler aynı viewBox, kütüphane düzlemi ile uyumlu */
 function renderThumbnailSvg(item, opts){
  const realistic = !!(opts && opts.realistic);
  const arch = item.rigArchetype || 'drill_guide';
  const p = realistic
   ? { base: '#b8956a', side: '#9a7448', accent: '#5c6d8a', dark: '#4a3418' }
   : { base: '#d7b47c', side: '#b28b52', accent: '#6a8fbd', dark: '#3a2510' };
  const st = realistic ? 'stroke="#3a2f26" stroke-width="0.85"' : 'stroke="#23160b" stroke-width="1.2"';
  const bg = realistic
   ? 'background:linear-gradient(180deg,#eceae4,#ddd9d0);border-radius:8px;margin:6px 0'
   : 'background:linear-gradient(180deg,#243137,#192226);border-radius:8px;margin:6px 0';
  const shadow = realistic
   ? '<ellipse cx="110" cy="124" rx="70" ry="9" fill="rgba(0,0,0,.14)"/>'
   : '<ellipse cx="110" cy="118" rx="70" ry="11" fill="rgba(0,0,0,.35)"/>';

  let body = '';
  if(arch === 'crosscut_fence' || arch === 'featherboard'){
   body =
    '<polygon points="35,95 185,95 178,72 42,72" fill="'+p.base+'" '+st+'/>' +
    '<polygon points="42,72 178,72 170,48 50,48" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="50,48 62,48 58,28 48,28" fill="'+p.accent+'" '+st+'/>' +
    '<polygon points="158,48 170,48 166,28 154,28" fill="'+p.accent+'" '+st+'/>' +
    (arch === 'featherboard'
     ? '<g fill="'+p.dark+'" opacity=".85">' + Array.from({length:7}, (_,i) =>
        '<polygon points="'+(52+i*16)+',70 '+(60+i*16)+',62 '+(58+i*16)+',50 '+(50+i*16)+',58"/>').join('') + '</g>'
     : '');
  }else if(arch === 'rip_sled' || arch === 'panel_carrier'){
   body =
    '<polygon points="48,98 172,98 165,78 55,78" fill="'+p.base+'" '+st+'/>' +
    '<polygon points="55,78 165,78 158,58 62,58" fill="'+p.side+'" '+st+'/>' +
    '<rect x="52" y="52" width="116" height="8" rx="2" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="70,58 78,58 74,40 66,40" fill="'+p.accent+'" '+st+'/>' +
    '<polygon points="142,58 150,58 146,40 138,40" fill="'+p.accent+'" '+st+'/>';
  }else if(arch === 'miter_jig' || arch === 'corner_clamp_frame'){
   body =
    '<polygon points="55,96 95,56 125,56 165,96" fill="'+p.base+'" '+st+'/>' +
    '<polygon points="95,56 125,56 118,42 102,42" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="55,96 75,96 75,76 55,76" fill="'+p.accent+'" opacity=".9" '+st+'/>';
  }else if(arch === 't_track_stop' || arch === 'spacing_blocks'){
   body =
    '<polygon points="70,100 150,100 145,82 75,82" fill="'+p.base+'" '+st+'/>' +
    '<polygon points="75,82 145,82 140,66 80,66" fill="'+p.side+'" '+st+'/>' +
    '<rect x="88" y="58" width="44" height="10" rx="2" fill="'+p.dark+'" '+st+'/>';
  }else if(arch === 'dowel_jig' || arch === 'drill_guide' || arch === 'shelf_pin_jig' || arch === 'hinge_jig'){
   body =
    '<polygon points="40,98 180,98 173,80 47,80" fill="'+p.base+'" '+st+'/>' +
    '<polygon points="47,80 173,80 166,62 54,62" fill="'+p.side+'" '+st+'/>' +
    Array.from({length:5}, (_,i) =>
     '<circle cx="'+(58+i*26)+'" cy="70" r="4" fill="#1a1a1a" stroke="#555" stroke-width=".6"/>'
    ).join('');
  }else if(arch === 'push_block'){
   body =
    '<polygon points="78,100 142,100 138,70 82,70" fill="'+p.base+'" '+st+'/>' +
    '<polygon points="82,70 138,70 120,38 100,38" fill="'+p.accent+'" '+st+'/>' +
    '<polygon points="100,38 120,38 118,28 102,28" fill="'+p.dark+'" '+st+'/>';
  }else if(arch === 'assembly_square' || arch === 'panel_press'){
   body =
    '<polygon points="32,104 188,104 180,88 40,88" fill="'+p.base+'" '+st+'/>' +
    '<polygon points="32,88 48,88 48,52 32,52" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="172,88 188,88 188,52 172,52" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="48,52 188,52 180,36 56,36" fill="'+p.accent+'" opacity=".85" '+st+'/>';
  }else if(arch === 'router_trammel' || arch === 'router_template'){
   body =
    '<ellipse cx="110" cy="74" rx="62" ry="22" fill="'+p.base+'" '+st+'/>' +
    '<circle cx="110" cy="74" r="6" fill="'+p.dark+'"/>' +
    '<line x1="110" y1="74" x2="158" y2="54" stroke="'+p.accent+'" stroke-width="3"/>';
  }else if(arch === 'sanding_block' || arch === 'clamp_caul'){
   body =
    '<polygon points="55,98 165,98 160,78 60,78" fill="'+p.base+'" '+st+'/>' +
    '<polygon points="60,78 160,78 155,64 65,64" fill="'+p.side+'" '+st+'/>' +
    '<path d="M60,64 Q110,52 160,64" fill="none" stroke="'+p.accent+'" stroke-width="2"/>';
  }else{
   body = '<polygon points="45,98 175,98 168,68 52,68" fill="'+p.base+'" '+st+'/>';
  }

  return '<svg class="icon-svg rig-thumb" aria-hidden="true" viewBox="0 0 220 136" style="'+bg+'" data-rig="'+esc(arch)+'">' +
   shadow + body + '</svg>';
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