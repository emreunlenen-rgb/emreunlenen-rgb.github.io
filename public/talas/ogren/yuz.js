window.TALAS.yuz=function(T,stage,canvas,cam,render){
 let mode=false,start,mesh,overlay,solo=false,output
 const matte=new T.MeshStandardMaterial({color:0xc6d4dc,roughness:1,flatShading:true,side:T.DoubleSide})
 const glow=new T.MeshBasicMaterial({color:0xffa126,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 const ink=new T.LineBasicMaterial({color:0x223b46})
 const edges=new Map()
 const ray=new T.Raycaster()
 function clear(){
  if(overlay){mesh.remove(overlay);overlay.geometry.dispose()}
  overlay=mesh=null;solo=false
  if(output)output.textContent=mode?'Yüz seç · Sürükleyerek döndür':''
 }
 function reset(){clear();for(const e of edges.values()){e.parent?.remove(e);e.geometry.dispose()}edges.clear()}
 function draw(fn){
  if(!mode)return fn()
  const saved=[]
  stage.traverse(m=>{
   if(!m.isMesh||m===overlay)return
   saved.push([m,m.material,m.visible])
   if(solo&&m!==mesh)m.visible=false
   m.material=matte
   if(!edges.has(m)){
    const e=new T.LineSegments(new T.EdgesGeometry(m.geometry,12),ink)
    edges.set(m,e);m.add(e)
   }
  })
  try{fn()}finally{for(const [m,v,b] of saved){m.material=v;m.visible=b}}
 }
 function select(hit){
  const isolated=solo
  clear()
  if(!hit)return render()
  mesh=hit.object;solo=isolated
  const g=mesh.geometry,attr=g.attributes.position,pts=[],faces=[],byEdge=new Map()
  const key=v=>v.toArray().map(x=>Math.round(x*1e4)).join('/')
  for(let i=0;i<(g.index?.count||attr.count);i+=3){
   const vs=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(attr,g.index?g.index.getX(i+k):i+k))
   const normal=new T.Triangle(...vs).getNormal(new T.Vector3())
   const links=vs.map((v,j)=>[key(v),key(vs[(j+1)%3])].sort().join('|'))
   for(const k of links){if(!byEdge.has(k))byEdge.set(k,[]);byEdge.get(k).push(i/3)}
   faces.push({vs,normal,links})
  }
  const group=new Set([hit.faceIndex])
  for(const i of group){
   const f=faces[i]
   for(const v of f.vs)pts.push(...v.toArray())
   for(const k of f.links)for(const j of byEdge.get(k))if(faces[j].normal.dot(f.normal)>.99999)group.add(j)
  }
  const patch=new T.BufferGeometry()
  patch.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  overlay=new T.Mesh(patch,glow);overlay.raycast=()=>{};mesh.add(overlay)
  const n=hit.face.normal.clone().applyMatrix3(new T.Matrix3().getNormalMatrix(mesh.matrixWorld)).normalize()
  output.textContent='Yatayla '+(Math.acos(Math.min(1,Math.abs(n.y)))*180/Math.PI).toFixed(1)+'° · Model yüzeyi'
  render()
 }
 canvas.addEventListener('pointerdown',e=>{start=mode?[e.clientX,e.clientY]:null},true)
 canvas.addEventListener('pointerup',e=>{
  if(!mode||!start||Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5)return
  const r=canvas.getBoundingClientRect()
  ray.setFromCamera({x:(e.clientX-r.left)*2/r.width-1,y:1-(e.clientY-r.top)*2/r.height},cam)
  const list=[]
  stage.traverseVisible(m=>{if(m.isMesh&&m!==overlay&&(!solo||m===mesh))list.push(m)})
  select(ray.intersectObjects(list,false)[0])
 },true)
 function bind(btn,soloBtn,status){
  output=status
  btn.onclick=()=>{
   mode=!mode;reset()
   btn.classList.toggle('active',mode);btn.textContent=mode?'Ahşaba dön':'Yüzey incele'
   soloBtn.hidden=!mode;render()
  }
  soloBtn.onclick=()=>{if(mesh){solo=!solo;render()}}
 }
 return {bind,draw,reset,enabled:()=>mode,dispose(){reset();ink.dispose();glow.dispose();matte.dispose()}}
}
