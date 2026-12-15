import * as T from './three.module.min.js';
import { rooms, outfits, exhibits, exhibitPreview, characters, closingText, routeNotes, reprise } from './exhibition.js?v=b91990cc1d3e';

const woodColors = [0x5f3823,0x3b2116,0x9a632e];
const v = (x,y,z) => new T.Vector3(x,y,z);
const boxGeo = new T.BoxGeometry(1,1,1);
const sphereGeo = new T.SphereGeometry(1,24,16);
const palette = new Map();
const canvas = (w,h) => Object.assign(document.createElement('canvas'),{width:w,height:h});

function scenePixelRatio(width,height,touch) {
  const pixelBudget=touch?2_600_000:8_400_000;
  return Math.min(devicePixelRatio||1,touch?2.75:2.5,Math.sqrt(pixelBudget/(width*height)));
}

function matte(color, roughness=.72, metalness=0) {
  const key = `${color}-${roughness}-${metalness}`;
  if (!palette.has(key)) palette.set(key,new T.MeshStandardMaterial({color,roughness,metalness}));
  return palette.get(key);
}
function shape(group, geometry, material, x,y,z, w,h,d) {
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);group.add(mesh);
  return mesh;
}
const box=(g,x,y,z,w,h,d,m)=>shape(g,boxGeo,m,x,y,z,w,h,d);
const orb=(g,x,y,z,w,h,d,m)=>shape(g,sphereGeo,m,x,y,z,w,h,d);
function cone(g,x,y,z,top,bottom,h,m,segments=12) {
  return shape(g,new T.CylinderGeometry(top,bottom,h,segments),m,x,y,z,1,1,1);
}
function group(g,x=0,y=0,z=0,yaw=0) {
  const node=new T.Group();node.position.set(x,y,z);node.rotation.y=yaw;g.add(node);return node;
}
function texture(surface, repeat=1) {
  const map=new T.CanvasTexture(surface);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  if(repeat!==1){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(repeat,repeat);}
  return map;
}
function seeded(seed) {return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function floorTexture(dark) {
  const width=768,height=576,c=canvas(width*2,height*2),ctx=c.getContext('2d'),r=seeded(1721);
  ctx.scale(2,2);
  for(let row=0;row<22;row++){
    const h=height/22,y=row*h;let x=row%2?-120:0;
    while(x<width){
      const plank=120+r()*230, light=(dark?22:29)+r()*11;
      ctx.fillStyle=`hsl(${24+r()*12},35%,${light}%)`;ctx.fillRect(x,y,plank,h);
      ctx.strokeStyle='#25140c82';ctx.strokeRect(x,y,plank,h);
      for(let i=0;i<33;i++){
        const yy=y+r()*h;ctx.strokeStyle=r()>.5?'#e7ab7029':'#26150f2c';ctx.beginPath();ctx.moveTo(x,yy);ctx.bezierCurveTo(x+plank*.25,yy+r()*6,x+plank*.62,yy-r()*6,x+plank,yy+r()*5);ctx.stroke();
      }
      x+=plank;
    }
  }
  return texture(c);
}
function furnitureGrain() {
  const c=canvas(768,768),ctx=c.getContext('2d'),r=seeded(39);
  ctx.scale(2,2);
  ctx.fillStyle='#e9bb92';ctx.fillRect(0,0,384,384);
  for(let i=0;i<240;i++){
    const y=r()*384,flow=r()*15;
    ctx.strokeStyle=r()>.65?'#73502942':'#a271493b';ctx.lineWidth=.4+r()*.9;
    ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(100,y-flow,260,y+flow,384,y+3);ctx.stroke();
  }
  return texture(c);
}
function surfaceGrain(kind){
  const c=canvas(320,320),ctx=c.getContext('2d'),random=seeded(37),cloth=kind==='cloth';
  ctx.fillStyle=cloth?'#d8cabf':'#e1cebb';ctx.fillRect(0,0,c.width,c.height);
  for(let i=0;i<2250;i++){
    const x=random()*c.width,y=random()*c.height,length=(cloth?3:7)+random()*(cloth?12:31);
    ctx.strokeStyle=['#6d53491d','#fff5d62b','#c09a7624','#80614014'][i%4];
    ctx.lineWidth=.6+random()*(cloth?2.3:6.1);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+length*.47,y+length*.29,x+length,y+length*(.15+random()*.26));ctx.stroke();
  }
  if(cloth){
    for(let y=0;y<c.height;y+=3){ctx.fillStyle='#fff5dc26';ctx.fillRect(0,y,c.width,1);}
    for(let x=0;x<c.width;x+=3){ctx.fillStyle='#6256481d';ctx.fillRect(x,0,1,c.height);}
  }
  for(let i=0;i<3500;i++){
    ctx.fillStyle=random()<.5?'#66584d15':'#fff4df20';
    ctx.fillRect(random()*c.width,random()*c.height,1+random()*3,1+random()*2);
  }
  return texture(c,cloth?2:1);
}
function wovenTexture(main, border, detail) {
  const c=canvas(512,400),q=c.getContext('2d'),r=seeded(152);
  q.fillStyle=main;q.fillRect(0,0,512,400);
  for(let i=0;i<17000;i++){
    q.fillStyle=r()>.5?'#f0d58b28':'#120e1244';q.fillRect(r()*512,r()*400,1+r()*3,1);
  }
  [10,17,23,38,43].forEach((p,i)=>{q.strokeStyle=i===2?detail:border;q.lineWidth=i===2?7:1.4;q.strokeRect(p,p,512-p*2,400-p*2);});
  function rosette(x,y,s){
    q.save();q.translate(x,y);q.strokeStyle=border;q.lineWidth=1.4;
    for(let i=0;i<8;i++){q.rotate(Math.PI/4);q.beginPath();q.ellipse(s*.48,0,s*.44,s*.16,0,0,Math.PI*2);q.stroke();}
    q.fillStyle=detail;q.beginPath();q.arc(0,0,s*.11,0,Math.PI*2);q.fill();q.restore();
  }
  for(let x=31;x<510;x+=23){rosette(x,29,8);rosette(x,371,8);}
  for(let y=54;y<366;y+=23){rosette(29,y,8);rosette(483,y,8);}
  rosette(256,200,90);
  for(const x of [102,410])for(const y of [94,306])rosette(x,y,36);
  return texture(c);
}
const sans='"Microsoft YaHei", "PingFang SC", sans-serif';
const serif='STSong, SimSun, Georgia, serif';
function fittedText(ctx,value,x,y,size,maxWidth,weight,font){
  ctx.font=`${weight} ${size}px ${font}`;
  const measured=ctx.measureText(value).width;
  if(measured>maxWidth)ctx.font=`${weight} ${Math.floor(size*maxWidth/measured)}px ${font}`;
  ctx.fillText(value,x,y,maxWidth);
}
function inscription(lines,w,h) {
  const c=canvas(1280,Math.round(1280*h/w)),ctx=c.getContext('2d');
  const {width,height}=c, pad=height*.11;
  ctx.fillStyle='#d7c7a6';ctx.fillRect(0,0,width,height);
  ctx.lineWidth=Math.max(1,height*.012);ctx.strokeStyle='#907549';ctx.strokeRect(pad,pad,width-2*pad,height-2*pad);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#291f16';fittedText(ctx,lines[0],width/2,height*(lines.length>1?.37:.51),height*(lines.length>1?.36:.52),width-4*pad,'700',sans);
  if(lines[1]){
    ctx.fillStyle='#453425';fittedText(ctx,lines[1],width/2,height*.74,height*.23,width-4*pad,'500',sans);
  }
  return new T.MeshBasicMaterial({map:texture(c)});
}
function plane(g,x,y,z,w,h,m) {return shape(g,new T.PlaneGeometry(1,1),m,x,y,z,w,h,1);}
function rug(g,x,z,w,d,map) {const o=plane(g,x,.014,z,w,d,new T.MeshStandardMaterial({map,roughness:1}));o.rotation.x=-Math.PI/2;return o;}
const shadeCanvas=canvas(96,96),shadeContext=shadeCanvas.getContext('2d');
const shadeFalloff=shadeContext.createRadialGradient(48,48,3,48,48,48);
shadeFalloff.addColorStop(0,'#160e0bc0');shadeFalloff.addColorStop(.55,'#160e0b83');shadeFalloff.addColorStop(1,'#160e0b00');
shadeContext.fillStyle=shadeFalloff;shadeContext.fillRect(0,0,96,96);
const shadeMaterial=new T.MeshBasicMaterial({map:texture(shadeCanvas),transparent:true,depthWrite:false,opacity:.70});
function shadow(g,x,z,w,d) {
  const o=plane(g,x,.024,z,w*2,d*2,shadeMaterial);
  o.rotation.x=-Math.PI/2;o.userData.groundShadow=true;
}

const grain=furnitureGrain(),plasterGrain=surfaceGrain('plaster'),clothGrain=surfaceGrain('cloth');
const gold=matte(0xb9995b,.34,.43),trim=matte(0x624125);
const wood=color=>new T.MeshPhysicalMaterial({color,map:grain,bumpMap:grain,bumpScale:.012,roughness:.46,clearcoat:.24,clearcoatRoughness:.42});
const [warmWood,darkWood,woodEdge]=woodColors.map(wood);
const textiles=new Map();
function textile(color){
  if(!textiles.has(color))textiles.set(color,new T.MeshStandardMaterial({color,map:clothGrain,bumpMap:clothGrain,bumpScale:.007,roughness:.93}));
  return textiles.get(color);
}
const cream=matte(0xd5c4a0),velvet=textile(0x3f5648),red=textile(0x652e36);
const lampMaterial=new T.MeshBasicMaterial({color:0xffd59a});
const photoLoader=new T.TextureLoader();
const photos=new Map();

function loadPhoto(url){
  if(!photos.has(url))photos.set(url,new Promise(resolve=>photoLoader.load(url,m=>{m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;resolve(m);},undefined,()=>resolve(null))));
  return photos.get(url);
}
function photo(g,id,x,y,z,width,height,{onLoad=()=>{},schedule=load=>load()}={}) {
  const panel=plane(g,x,y,z,width,height,new T.MeshStandardMaterial({color:0xe1d1ad,roughness:.86,emissive:0x5a4d36,emissiveIntensity:.24}));
  const fit=map=>{
    const ratio=map.image.width/map.image.height;
    panel.scale.x=Math.min(width,height*ratio);panel.scale.y=Math.min(height,width/ratio);
    panel.material.map=map;panel.material.color.set(0xffffff);panel.material.needsUpdate=true;
  };
  schedule(()=>loadPhoto(exhibitPreview(id)).then(m=>{if(m)fit(m);onLoad();}));
  return panel;
}
function panelSign(g,x,y,z,yaw,w,h,lines) {
  const p=group(g,x,y,z,yaw);
  box(p,0,0,.015,w+.018,h+.018,.026,trim);plane(p,0,0,.030,w,h,inscription(lines,w,h));
  return p;
}
function wrappedRows(ctx,text,maxWidth){
  const rows=[];let line='';
  for(const word of text.match(/[A-Za-z0-9]+|./gu)??[]){
    if(line&&ctx.measureText(line+word).width>maxWidth&&!/[，。；、！？：）」》]/.test(word)){
      rows.push(line.trimEnd());line=word.trimStart();
    }else line+=word;
  }
  if(line)rows.push(line);
  return rows;
}
function wallCopy(g,x,y,z,yaw,w,h,title,paragraphs,{subtitle='',next='',prominent=false,centerHeading=false}={}) {
  const density=500,c=canvas(Math.round(w*density),Math.round(h*density)),ctx=c.getContext('2d');
  const mx=Math.round(c.width*.055),available=c.width-mx*2;
  const titleSize=Math.min(prominent?126:101,Math.round(c.height*.55));
  const subtitleSize=prominent?80:67,top=Math.round(c.height*.06);
  const ruleY=top+titleSize+(subtitle?subtitleSize+30:12);
  const bodyTop=ruleY+24;
  const blocks=next?[...paragraphs,next]:paragraphs;
  ctx.textBaseline='top';
  const centered=centerHeading||!blocks.length,headingX=centered?c.width/2:mx;
  ctx.textAlign=centered?'center':'left';
  ctx.fillStyle='#fff1d0';fittedText(ctx,title,headingX,top,titleSize,available,'700',serif);
  if(subtitle){
    ctx.fillStyle='#e5c791';fittedText(ctx,subtitle,headingX,top+titleSize+10,subtitleSize,available,'600',sans);
  }
  ctx.textAlign='left';
  if(blocks.length){ctx.fillStyle='#d1ab69';ctx.fillRect(mx,ruleY,Math.min(120,available*.25),3);}
  let size=prominent?65:60,rows;
  do{
    ctx.font=`500 ${size}px ${sans}`;
    rows=blocks.map(p=>wrappedRows(ctx,p,available-size));
    const height=rows.reduce((n,p)=>n+p.length*size*1.48+size*.40,0);
    if(height<=c.height-bodyTop-top)break;
    size-=2;
  }while(size>=18);
  let baseline=bodyTop;
  for(const [index,paragraph] of rows.entries()){
    ctx.fillStyle=next&&index===rows.length-1?'#e5c791':'#fff0cf';
    for(const row of paragraph){ctx.fillText(row,mx,baseline,available);baseline+=size*1.48;}
    baseline+=size*.40;
  }
  const p=group(g,x,y,z,yaw);
  plane(p,0,0,0,w,h,new T.MeshBasicMaterial({map:texture(c),transparent:true,depthWrite:false,alphaTest:.015,polygonOffset:true,polygonOffsetFactor:-1}));
  return p;
}
function wallTimeline(g,{x,z,yaw,width}) {
  const c=canvas(1220,770),ctx=c.getContext('2d');
  const nodes=[
    [108,224,'约 1475','手绘'],[301,224,'约 1500','雕版'],
    [472,402,'约 1550–1600','印张',53,119],[690,402,'1616','银鎏金',-94,-34],
    [860,580,'1644','地理纸牌',53,119],[1068,580,'17 世纪晚期','游戏钱袋']
  ];
  ctx.fillStyle='#e9cf9f';ctx.font=`700 87px ${serif}`;ctx.fillText('纸牌与游戏用品',66,107);
  ctx.strokeStyle='#c4a670';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();
  ctx.moveTo(nodes[0][0],nodes[0][1]);
  for(let i=1;i<nodes.length;i++){
    const [prevX,prevY]=nodes[i-1],[px,py]=nodes[i];
    if(py===prevY)ctx.lineTo(px,py);
    else {
      const midX=(prevX+px)/2;
      ctx.bezierCurveTo(midX,prevY,midX,py,px,py);
    }
  }
  ctx.stroke();
  ctx.textAlign='center';
  for(const [px,py,date,label,dateOffset=-34,labelOffset=67] of nodes){
    ctx.fillStyle='#e7c58c';ctx.beginPath();ctx.arc(px,py,13,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f5e5c4';ctx.font=`49px ${serif}`;ctx.fillText(date,px,py+dateOffset);
    ctx.font=`55px ${serif}`;ctx.fillText(label,px,py+labelOffset);
  }
  const p=group(g,x,2.25,z,yaw);
  plane(p,0,0,0,width,width*c.height/c.width,new T.MeshBasicMaterial({map:texture(c),transparent:true,depthWrite:false,alphaTest:.02}));
}
function frame(g,id,x,y,z,yaw,w,h,highlight,imageWidth,imageHeight,schedule) {
  const p=group(g,x,y,z,yaw), border=highlight?.087:.045;
  box(p,0,0,.045,w+border*2,h+border*2,.085,trim);
  const channel=matte(0x8f6434,.68,.14),rim=matte(0xd4ac64,.67,.18);
  box(p,0,0,.086,w+border*1.69,h+border*1.69,.032,channel);
  box(p,0,0,.101,w+border,h+border,.027,gold);
  box(p,0,0,.118,w,h,.025,matte(0xc5b591));
  for(const side of [-1,1]){
    box(p,0,side*(h/2+border*.57),.107,w+border*1.39,border*.13,.012,rim);
    box(p,side*(w/2+border*.57),0,.107,border*.13,h+border*1.12,.012,rim);
  }
  photo(p,id,0,0,.133,imageWidth,imageHeight,{schedule});
  const item=exhibits[id-1];
  panelSign(p,0,-h/2-.16,.012,0,Math.min(1.12,w+.14),.135,[item.name,item.date],true);
  if(highlight) {
    box(p,0,h/2+.17,.1,w*.48,.055,.10,gold);
    box(p,0,h/2+.145,.132,w*.44,.016,.047,lampMaterial);
  }
}
function galleryCase(g,id,x,z,yaw,w,d,schedule) {
  const p=group(g,x,0,z,yaw),glass=new T.MeshPhysicalMaterial({color:0xc7e6df,roughness:.16,transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide});
  shadow(p,0,0,w*.68,d*.75);box(p,0,.44,0,w,.88,d,darkWood);
  box(p,0,.91,0,w+.05,.06,d+.05,gold);box(p,0,.95,0,w,.045,d,matte(0x53463b));
  const display=group(p,0,1.125,-.035,-0.0);display.rotation.x=-.86;
  box(display,0,0,0,w*.91,d*.85,.035,matte(0x262622));
  const [imageWidth,imageHeight]={6:[w*.86,d*.80],7:[.18,.133],8:[.291,.445],9:[.60,.42],10:[.055,.088],11:[.126,.134],16:[.066,.066]}[id];
  if(id===11)orb(display,0,0,.035,.075,.071,.064,red);
  photo(display,id,0,0,id===11?.102:.024,imageWidth,imageHeight,{schedule});
  for(const sx of [-1,1])for(const sz of [-1,1])box(p,sx*w/2,1.18,sz*d/2,.022,.46,.022,gold);
  box(p,0,1.42,0,w,.024,d,glass);box(p,0,1.19,d/2,w,.45,.012,glass);
  box(p,-w/2,1.19,0,.012,.45,d,glass);box(p,w/2,1.19,0,.012,.45,d,glass);
  panelSign(p,0,.76,d/2+.012,0,w*.88,.21,[exhibits[id-1].name,exhibits[id-1].date]);
  return p;
}
function curvedLeg(g,x,z,h,m,mirror=1) {
  const curve=new T.CatmullRomCurve3([v(x,.045,z),v(x-mirror*.029,h*.25,z),v(x+mirror*.054,h*.76,z),v(x,h,z)]);
  const geometry=new T.TubeGeometry(curve,12,.038,10,false),positions=geometry.attributes.position;
  for(let ring=0;ring<=12;ring++){
    const t=ring/12,center=curve.getPointAt(t),radius=.50+t*.64+Math.sin(t*Math.PI*2-.7)*-.14;
    for(let side=0;side<=10;side++){
      const i=ring*11+side;
      positions.setXYZ(i,center.x+(positions.getX(i)-center.x)*radius,positions.getY(i),center.z+(positions.getZ(i)-center.z)*radius);
    }
  }
  geometry.computeVertexNormals();shape(g,geometry,m,0,0,0,1,1,1);
  orb(g,x,.043,z,.045,.028,.043,m);
}
function chair(g,x,z,yaw,{wide=false,royal=false}={}) {
  const p=group(g,x,0,z,yaw),w=wide?1.68:royal?.70:.57,d=royal?.58:.53,m=royal?gold:warmWood,seat=royal?textile(0xa77575):wide?red:velvet;
  shadow(p,0,0,w*.64,d*.66);
  for(const sx of [-1,1])for(const sz of [-1,1])curvedLeg(p,sx*w*.40,sz*d*.40,.47,m,sx);
  box(p,0,.46,0,w,.073,d,m);orb(p,0,.51,0,w*.505,.037,d*.505,seat);
  const piping=royal?matte(0xc4a06e,.83):matte(wide?0x996454:0x78836b,.89);
  const seam=new T.EllipseCurve(0,0,w*.495,d*.49);
  const outline=new T.CatmullRomCurve3(seam.getPoints(22).slice(0,-1).map(point=>v(point.x,.511,point.y)),true);
  shape(p,new T.TubeGeometry(outline,26,.007,5,true),piping,0,0,0,1,1,1);
  box(p,0,.484,d*.49,w*.92,.015,.017,royal?gold:woodEdge);
  for(const sx of [-1,1]){
    const upright=new T.CatmullRomCurve3([v(sx*w*.43,.47,-d*.41),v(sx*w*.46,.67,-d*.43),v(sx*w*.48,.91,-d*.46)]);
    shape(p,new T.TubeGeometry(upright,10,.029,8,false),m,0,0,0,1,1,1);
    if(royal||wide){
      const armCurve=new T.CatmullRomCurve3([v(sx*w*.44,.72,-d*.39),v(sx*w*.49,.695,-.02),v(sx*w*.45,.67,d*.31)]);
      shape(p,new T.TubeGeometry(armCurve,10,.027,8,false),m,0,0,0,1,1,1);
      box(p,sx*w*.45,.59,d*.24,.042,.19,.042,m);
      if(royal)orb(p,sx*w*.48,.703,-.025,.034,.023,.144,seat);
    }
  }
  const crest=new T.CatmullRomCurve3([v(-w*.48,.91,-d*.46),v(-w*.28,.961,-d*.48),v(0,1.018,-d*.49),v(w*.28,.961,-d*.48),v(w*.48,.91,-d*.46)]);
  shape(p,new T.TubeGeometry(crest,18,.029,9,false),m,0,0,0,1,1,1);
  if(wide||royal){
    orb(p,0,.765,-d*.43,w*.46,.205,.045,m);orb(p,0,.775,-d*.40,w*.43,.183,.044,seat);
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const angle=.55+i*.49;
      orb(p,Math.cos(angle)*w*.408,.774+side*Math.sin(angle)*.172,-d*.40+.023,.006,.006,.005,piping);
    }
  }
  else {
    box(p,0,.59,-d*.43,w*.90,.033,.045,m);
    for(const sx of [-1,1]){const splat=box(p,sx*.073,.755,-d*.43,.036,.35,.036,m);splat.rotation.z=sx*.20;}
    orb(p,0,.958,-d*.45,w*.32,.041,.035,m);
  }
  return p;
}
function cardTable(g,x,z,yaw,{game=false,dual=false}={}) {
  const p=group(g,x,0,z,yaw),w=game?1.65:dual?.91:.96,d=game?1.04:dual?.86:.96;
  shadow(p,0,0,w*.76,d*.72);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    curvedLeg(p,sx*w*.41,sz*d*.41,.69,warmWood,sx);orb(p,sx*w*.44,.755,sz*d*.44,.11,.055,.105,woodEdge);
  }
  box(p,0,.64,0,w-.065,.14,d-.065,warmWood);box(p,0,.73,0,w,.065,d,woodEdge);
  for(const side of [-1,1]){
    box(p,0,.683,side*d*.475,w*.94,.023,.026,woodEdge);
    box(p,side*w*.475,.683,0,.024,.023,d*.94,woodEdge);
  }
  box(p,0,.763,0,w-.14,.019,d-.14,textile(0x325143));
  if(dual){
    const leaf=group(p,0,.776,-d/2);
    box(leaf,0,0,d/2,w,.037,d,darkWood);
    const board=canvas(600,600),ink=board.getContext('2d');
    ink.fillStyle='#b48251';ink.fillRect(0,0,600,600);
    ink.fillStyle='#573522';ink.fillRect(25,25,550,550);
    ink.fillStyle='#cc9f68';ink.fillRect(34,34,532,532);
    for(let i=0;i<12;i++)for(const back of [false,true]){
      const mx=41+i*43+(i>=6?8:0), base=back?557:43, point=back?358:242;
      ink.fillStyle=i%2?'#732d2b':'#e5c18e';ink.beginPath();ink.moveTo(mx,base);ink.lineTo(mx+38,base);ink.lineTo(mx+19,point);ink.closePath();ink.fill();
    }
    ink.fillStyle='#6f4430';ink.fillRect(297,33,11,534);
    const surface=plane(leaf,0,.020,d/2,w-.08,d-.08,new T.MeshStandardMaterial({map:texture(board),roughness:.64}));surface.rotation.x=-Math.PI/2;
    const underside=box(leaf,0,-.025,d/2,w-.075,.015,d-.075,warmWood);
    const hinges=group(p,0,.775,-d/2);
    for(const sx of [-1,1])box(hinges,sx*w*.30,0,0,.086,.021,.037,gold);
    return {mesh:p,leaf,underside};
  }else{
    for(let i=0;i<6;i++){
      const card=box(p,-.19+i*.082,.775,.06+Math.sin(i*2)*.08,.060,.010,.094,cream);card.rotation.y=(i-3)*.12;
      const mark=box(p,card.position.x,.781,card.position.z,.017,.002,.025,i%2?red:darkWood);mark.rotation.y=card.rotation.y;
    }
    candle(p,-w*.37,.766,-d*.32,.14);candle(p,w*.38,.766,-d*.32,.12);
  }
  return {mesh:p};
}
function candle(g,x,y,z,h) {
  cone(g,x,y+.012,z,.051,.065,.024,gold);
  orb(g,x,y+.056,z,.025,.038,.025,gold);
  cone(g,x,y+.085,z,.046,.030,.018,gold);
  cone(g,x,y+.093+h/2,z,.016,.019,h,cream);
  cone(g,x+.003,y+.098+h,z,.003,.003,.012,darkWood);
  const flame=orb(g,x+.004,y+.121+h,z,.011,.026,.010,lampMaterial);
  flame.rotation.z=-.17;
  orb(g,x+.002,y+.111+h,z+.003,.006,.012,.006,matte(0xffeaaf));
}
function sconce(g,x,z,yaw,y=2.15) {
  const p=group(g,x,y,z,yaw);
  orb(p,0,0,0,.08,.15,.04,gold);box(p,0,-.075,.10,.043,.038,.22,gold);candle(p,0,-.09,.22,.13);
}
function chandelier(g,x,z) {
  const p=group(g,x,2.72,z);
  cone(p,0,.54,0,.35,.29,.038,cream);
  for(let i=0;i<6;i++){
    const link=shape(p,new T.TorusGeometry(.028,.005,7,16),gold,0,.10+i*.073,0,1,1.4,1);
    link.rotation.y=i*Math.PI/2;
  }
  orb(p,0,-.04,0,.112,.13,.112,gold);
  cone(p,0,-.163,0,.037,.012,.057,gold);
  for(let i=0;i<6;i++){
    const limb=group(p,0,0,0,i*Math.PI/3);
    const curve=new T.CatmullRomCurve3([v(0,-.036,.059),v(0,-.139,.18),v(0,-.126,.31),v(0,-.031,.398)]);
    shape(limb,new T.TubeGeometry(curve,12,.014,8,false),gold,0,0,0,1,1,1);
    candle(limb,0,-.03,.40,.13);
  }
}
function hearth(g,x,z,yaw) {
  const p=group(g,x,0,z,yaw),stone=new T.MeshStandardMaterial({color:0xb3a087,map:plasterGrain,roughness:.88}),coal=matte(0x171510);
  box(p,0,.06,.36,1.8,.12,.78,stone);box(p,0,.51,.20,1.48,1.02,.41,stone);box(p,0,.55,.422,.94,.80,.025,coal);
  box(p,0,1.08,.24,1.78,.13,.55,cream);box(p,0,1.20,.14,1.61,.08,.34,stone);
  box(p,0,1.028,.479,1.63,.018,.039,matte(0xcab38a));
  for(const sx of [-1,1]){
    box(p,sx*.61,.53,.429,.13,.94,.09,cream);
    box(p,sx*.61,.52,.483,.075,.67,.018,stone);
    for(let i=0;i<4;i++)box(p,sx*.61+(i-1.5)*.019,.53,.49,.007,.62,.012,cream);
    box(p,sx*.40,.207,.52,.035,.26,.025,coal);
  }
  box(p,0,.115,.55,.80,.036,.37,coal);
  for(let i=0;i<7;i++)box(p,(i-3)*.108,.135,.64,.025,.041,.20,coal);
  for(let i=0;i<3;i++){
    const log=cone(p,(i-1)*.041,.185+i*.05,.57,.036,.044,.52-i*.08,darkWood,9);
    log.rotation.z=(i%2?.31:-.20)+Math.PI/2;
  }
  for(let i=0;i<5;i++){
    const ember=orb(p,(i-2)*.093,.238,.625,.031,.016,.024,matte(i%2?0xbf5d30:0x6f2c1c));
    ember.rotation.z=i*.27;
  }
  candle(p,-.59,1.25,.19,.16);candle(p,.59,1.25,.19,.15);
}
function wall(g,colliders,room,side,open) {
  const {x,z,accent}=room;
  const {dx,dz,yaw,length}=wallSides[side],wx=x+dx,wz=z+dz,p=group(g,wx,0,wz,yaw);
  const plaster=new T.MeshStandardMaterial({color:room.wall,map:plasterGrain,bumpMap:plasterGrain,bumpScale:.026,roughness:.94});
  const panel=matte(new T.Color(room.wall).multiplyScalar(.64).getHex()),molding=matte(accent);
  function run(mid,w){
    // Each room supplies its own inward face. Shared walls must not extend
    // into the neighboring room and hide that room's lettering or frames.
    plane(p,mid,1.65,.001,w,3.3,plaster);box(p,mid,.45,.017,w,.87,.048,panel);
    box(p,mid,.08,.049,w,.12,.046,trim);box(p,mid,.9,.06,w,.051,.052,molding);box(p,mid,3.11,.063,w,.09,.09,trim);box(p,mid,3.18,.069,w,.036,.086,molding);
    box(p,mid,.872,.064,w,.019,.054,trim);box(p,mid,3.072,.065,w,.027,.069,molding);
    const panes=Math.max(1,Math.round(w/1.32));
    for(let i=0;i<panes;i++){
      const cx=mid-w/2+w*(i+.5)/panes,pw=w/panes-.13;
      for(const y of [.19,.77])box(p,cx,y,.051,pw,.021,.022,trim);
      for(const sx of [-1,1])box(p,cx+sx*pw/2,.48,.051,.024,.58,.022,trim);
    }
    const mx=wx+Math.cos(yaw)*mid,mz=wz-Math.sin(yaw)*mid;
    const horizontal=Math.abs(Math.cos(yaw)),depthwise=Math.abs(Math.sin(yaw));
    colliders.push({x:mx,z:mz,w:horizontal*w/2+depthwise*.065,d:depthwise*w/2+horizontal*.065,wall:true});
  }
  if(!open){run(0,length);return;}
  const halfDoor=1.10,sideLength=length/2-halfDoor;
  run(-(halfDoor+sideLength/2),sideLength);run(halfDoor+sideLength/2,sideLength);
  plane(p,0,2.97,.001,2.25,.65,plaster);
  for(const sx of [-1,1]){
    box(p,sx*1.10,1.30,.04,.125,2.6,.23,trim);box(p,sx*1.045,1.29,.152,.030,2.58,.037,gold);
    box(p,sx*1.14,.12,.085,.19,.24,.23,trim);
  }
  box(p,0,2.64,.057,2.39,.14,.27,trim);box(p,0,2.57,.176,2.12,.027,.044,gold);
  box(p,0,.018,.03,2.14,.035,.20,gold);
  if(open.to>open.from)panelSign(p,0,2.96,.012,0,1.48,.20,[rooms[open.to].name]);
}

const avatarTile=32, avatarInset=4, avatarAtlas=256;
const avatarParts=['head','coat','sleeve','breeches','stocking','skirt','hat'];
const avatarGeometries=new Map();
const avatarMaterials=new WeakMap();

function avatarBox(parent,material,part,x,y,z,w,h,d){
  if(!avatarGeometries.has(part)){
    const geometry=boxGeo.clone(),uv=geometry.attributes.uv;
    const row=avatarParts.indexOf(part);
    for(let i=0;i<uv.count;i++){
      const face=Math.floor(i/4);
      const u=(face*avatarTile+avatarInset+uv.getX(i)*24)/avatarAtlas;
      const v=1-(row*avatarTile+avatarInset+(1-uv.getY(i))*24)/avatarAtlas;
      uv.setXY(i,u,v);
    }
    avatarGeometries.set(part,geometry);
  }
  return shape(parent,avatarGeometries.get(part),material,x,y,z,w,h,d);
}

function avatarMaterial(outfit){
  if(avatarMaterials.has(outfit))return avatarMaterials.get(outfit);
  const c=canvas(avatarAtlas,avatarAtlas),ctx=c.getContext('2d');
  const hex=(color,shade=1)=>new T.Color(color).multiplyScalar(shade).getStyle();
  const coat=hex(outfit.coat),deepCoat=hex(outfit.coat,.57),lightCoat=hex(outfit.coat,1.25);
  const shirt=hex(outfit.shirt),trimColor=hex(outfit.trim),shadowTrim=hex(outfit.trim,.68);
  const skin=hex(outfit.skin),skinShade=hex(outfit.skin,.69),skinLight=hex(outfit.skin,1.19);
  const hair=hex(outfit.hair),hairLight=hex(outfit.hair,1.54);
  const shoes='#342820';
  const hatColor=outfit.hat==='bonnet'?shirt:outfit.hat==='officer'?coat:deepCoat;
  const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  function face(part,index,color,paint=()=>{}){
    ctx.save();
    ctx.translate(index*avatarTile+avatarInset,avatarParts.indexOf(part)*avatarTile+avatarInset);
    rect(color,-4,-4,32,32);
    paint(index);
    ctx.restore();
  }
  const everyFace=(part,color,paint)=>{
    for(let index=0;index<6;index++)face(part,index,color,paint);
  };
  everyFace('head',skin,(side)=>{
    if(side===2||side===5){
      rect(hair,-4,-4,32,side===2?32:26);
      rect(hairLight,3,3,15,2);rect(hairLight,6,7,11,1);
      if(side===5){rect(hair,8,21,8,3);rect(skinShade,0,22,24,2);}
      return;
    }
    if(side===3)return;
    rect(hair,-4,-4,32,9);
    if(side!==4){
      const ear=side===0?14:5;
      rect(hair,side===0?-4:10,4,18,14);
      rect(skinLight,ear,11,4,6);rect(skinShade,ear+1,13,2,3);
      return;
    }
    rect(hair,0,4,3,8);rect(hair,21,4,3,7);
    rect(hair,3,4,5,3);rect(hair,8,4,5,2);rect(hairLight,4,1,11,2);
    for(const x of [5,15]){
      rect(hair,x,9,4,1);rect('#f5e6d1',x,11,4,2);rect('#302820',x+1,11,2,2);
      rect(skinShade,x-1,16,4,1);
    }
    rect(skinLight,11,13,2,3);rect(skinShade,11,16,3,1);rect('#684437',10,19,5,1);
  });
  everyFace('coat',coat,(side)=>{
    if(side===2||side===3)return;
    rect(lightCoat,1,2,2,19);rect(deepCoat,21,3,2,21);
    if(side===5){
      rect(deepCoat,11,5,2,18);rect(trimColor,9,3,6,1);
      if(outfit.apron||outfit.skirt){
        rect(shadowTrim,0,19,24,2);rect(trimColor,9,18,6,4);
      }
    }
    if(side!==4)return;
    rect(shirt,7,0,10,3);rect(shirt,9,3,6,4);rect(shirt,11,7,2,5);
    rect(trimColor,6,1,2,5);rect(trimColor,16,1,2,5);
    rect(trimColor,8,5,2,4);rect(trimColor,14,5,2,4);
    if(outfit.apron){
      rect(shadowTrim,4,11,16,13);rect(trimColor,5,12,14,12);
      rect(shirt,5,12,14,1);rect(shadowTrim,13,17,5,4);rect(shirt,13,17,5,1);
    }else{
      rect(deepCoat,11,10,2,14);
      for(const y of [11,14,17,20]){rect(trimColor,9,y,1,1);rect(trimColor,14,y,1,1);}
      rect(shadowTrim,3,17,4,1);rect(shadowTrim,17,17,4,1);
      if(outfit.skirt){rect(shadowTrim,0,20,24,4);rect(trimColor,0,20,24,2);}
    }
  });
  everyFace('sleeve',coat,(side)=>{
    if(side===3){rect(skin,-4,-4,32,32);return;}
    if(side===2){
      if(outfit.hat==='officer')rect(trimColor,-4,-4,32,32);
      return;
    }
    rect(lightCoat,3,2,3,12);rect(deepCoat,19,4,2,12);
    if(outfit.hat==='officer'){
      rect(trimColor,0,0,24,4);rect(shadowTrim,2,4,20,1);
    }
    rect(deepCoat,0,15,24,2);rect(trimColor,0,16,24,2);rect(shirt,0,18,24,2);
    rect(skin,-4,20,32,8);rect(skinShade,17,22,5,2);
    rect(shirt,3,16,3,1);
  });
  everyFace('breeches',deepCoat,(side)=>{
    if(side!==2&&side!==3){rect(coat,4,0,5,24);rect(lightCoat,4,2,2,17);}
  });
  everyFace('stocking',shirt,(side)=>{
    if(side===2)return;
    rect(shadowTrim,3,2,3,13);
    rect(shoes,-4,15,32,13);
    if(side===4){rect(trimColor,9,16,6,3);rect(shoes,11,17,2,1);}
  });
  everyFace('skirt',coat,(side)=>{
    if(side===2||side===3)return;
    for(const x of [3,9,15,21]){rect(deepCoat,x,0,2,22);rect(lightCoat,x-1,0,1,22);}
    rect(shadowTrim,0,21,24,1);rect(trimColor,0,22,24,1);
  });
  everyFace('hat',hatColor,(side)=>{
    if(side===2||side===3)return;
    rect(shadowTrim,0,19,24,5);rect(trimColor,0,19,24,2);
    if(side===4&&outfit.hat!=='cap'){rect(trimColor,11,12,3,6);rect(shirt,12,13,1,2);}
  });
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.NearestFilter;
  const material=new T.MeshStandardMaterial({map,roughness:.9});
  avatarMaterials.set(outfit,material);
  return material;
}

export function buildAvatar(holder,outfit) {
  const p=group(holder),material=avatarMaterial(outfit);
  const part=(g,key,x,y,z,w,h,d)=>avatarBox(g,material,key,x,y,z,w,h,d);
  const boot=matte(0x342820,.78);
  part(p,'coat',0,1.065,0,.39,.60,.233);
  part(p,'head',0,1.521,.004,.295,.301,.274);
  if(outfit.hat==='bonnet'){
    part(p,'hat',0,1.666,-.04,.321,.11,.256);
    part(p,'hat',0,1.622,.080,.332,.044,.152);
  }else if(outfit.hat==='cap'){
    part(p,'hat',0,1.670,-.014,.300,.091,.259);
    part(p,'hat',0,1.631,.059,.324,.033,.237);
  }else{
    part(p,'hat',0,1.649,0,.384,.035,.329);
    part(p,'hat',0,1.693,-.022,.288,.091,.230);
    part(p,'hat',0,1.676,.106,.302,.057,.066);
  }

  const legs=[],shins=[],arms=[];
  for(const side of [-1,1]){
    const leg=group(p,side*.096,.77,0),shin=group(leg,0,-.35,0);
    const arm=group(p,side*.265,1.343,0);
    legs.push(leg);shins.push(shin);arms.push(arm);
    arm.rotation.z=side*.13;
    part(arm,'sleeve',0,-.233,0,.132,.512,.140);
    part(leg,'breeches',0,-.177,0,.163,.359,.166).visible=!outfit.skirt;
    part(shin,'stocking',0,-.176,0,.145,.361,.144);
    box(shin,0,-.372,.040,.151,.096,.226,boot);
  }
  let standingSkirt,seatedSkirt;
  if(outfit.skirt){
    standingSkirt=part(p,'skirt',0,.46,0,.432,.66,.315);
    seatedSkirt=group(p);
    part(seatedSkirt,'skirt',0,.71,.162,.434,.218,.458);
    part(seatedSkirt,'skirt',0,.46,.352,.437,.339,.131);
    seatedSkirt.visible=false;
  }
  return {mesh:p,arms,legs,shins,standingSkirt,seatedSkirt};
}

function seatedPose(avatar,seated) {
  avatar.legs.forEach(leg=>{leg.rotation.x=seated?-1.42:0;});
  avatar.shins.forEach(shin=>{shin.rotation.x=seated?1.42:0;shin.scale.y=seated?1.18:1;});
  avatar.arms.forEach((arm,i)=>{
    arm.rotation.x=seated?-.49:0;
    arm.rotation.z=(i===0?-1:1)*(seated?.015:.13);
  });
  if(avatar.standingSkirt){
    avatar.standingSkirt.visible=!seated;
    avatar.seatedSkirt.visible=seated;
  }
  avatar.mesh.position.y=seated?-.23:0;
}

const doors=[{east:1},{west:0,east:2},{west:1,north:3},{south:2,west:4},{east:3,west:5},{east:4}];
const wallSides={north:{dx:0,dz:-3,yaw:0,length:8},south:{dx:0,dz:3,yaw:Math.PI,length:8},east:{dx:4,dz:0,yaw:-Math.PI/2,length:6},west:{dx:-4,dz:0,yaw:Math.PI/2,length:6}};
export function guidePlacement(index,side,offset,requestedWidth){
  const {x,z}=rooms[index],{dx,dz,yaw,length}=wallSides[side];
  const end=length/2-.23,opening=side in doors[index],doorEdge=1.32;
  const left=opening&&offset>=0?doorEdge:-end,right=opening&&offset<0?-doorEdge:end;
  const width=Math.min(requestedWidth,right-left),center=T.MathUtils.clamp(offset,left+width/2,right-width/2);
  return {x:x+dx+Math.cos(yaw)*center+Math.sin(yaw)*.023,z:z+dz-Math.sin(yaw)*center+Math.cos(yaw)*.023,yaw,width,center,left,right};
}
const spawn=[[-1.75,.58,-Math.PI/2],[6.51,.72,-Math.PI/2],[14.03,.47,-Math.PI/2],[16.35,-4.52,1.86],[9.79,-5.35,Math.PI/2],[1.97,-5.42,Math.PI/2]];
const visitorSeats={
  2:{room:1,x:7.06,z:-.49,yaw:Math.PI/2,exit:[6.42,-.49]},
  3:{room:1,x:8.08,z:-1.70,yaw:0,exit:[6.96,-1.64]},
  5:{room:1,x:10.72,z:1.9,yaw:Math.PI,exit:[10.72,1.03],royal:true},
  21:{room:5,x:-.89,z:-5.35,yaw:Math.PI,exit:[.10,-5.37]},
  22:{room:3,x:13.43,z:-3.38,yaw:Math.PI,exit:[13.43,-4.27]}
};

export function createMuseum(container,onState,onPick=()=>{},onLookFallback=()=>{},{touch=false,onContextLost=()=>{}}={}) {
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:touch?'default':'high-performance'});
  renderer.setClearColor(0x28231c);
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24;
  container.append(renderer.domElement);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.055,43),architecture=group(scene),people=group(scene);
  scene.add(new T.HemisphereLight(0xffecd2,0x847162,1.13));
  const front=new T.DirectionalLight(0xffe2bd,.88);front.position.set(4,7,4);scene.add(front);
  const bounce=new T.DirectionalLight(0xdde3ee,.42);bounce.position.set(-4,2,-5);scene.add(bounce);
  const floors={oak:new T.MeshStandardMaterial({map:floorTexture(false),roughness:.68}),dark:new T.MeshStandardMaterial({map:floorTexture(true),roughness:.72})};
  const rugs={rust:wovenTexture('#572d27','#bf9860','#a9614a'),green:wovenTexture('#2c4239','#a98c5e','#768572'),plum:wovenTexture('#3c2a37','#b29167','#8f5b59')};
  const colliders=[],spots=[],cast=[];
  const queuedPhotos=rooms.map(()=>[]),queuePhoto=queuedPhotos.map(queue=>load=>queue.push(load));
  const addCollider=(x,z,w,d)=>colliders.push({x,z,w,d});
  function spot(zone,type,id,x,z,label,target=[x,1.25,z,.37]){
    const p=group(scene,x,.031,z);
    const ping=shape(p,new T.RingGeometry(.16,.184,32),new T.MeshBasicMaterial({color:0xe8c37b,side:T.DoubleSide,transparent:true,opacity:.8}),0,0,0,1,1,1);ping.rotation.x=-Math.PI/2;
    const dot=box(p,0,.012,0,.096,.014,.096,gold);dot.rotation.y=Math.PI/4;
    const [tx,ty,tz,radius]=target;
    spots.push({zone,type,id,x,z,label,ping,node:p,shape:new T.Sphere(v(tx,ty,tz),touch?radius*1.18:radius)});
  }
  const lookAt=new T.Vector3(),viewFrom=new T.Vector3();
  rooms.forEach((r,index)=>{
    const {x,z}=r;
    box(architecture,x,-.045,z,8,.09,6,floors[r.floor]);
    box(architecture,x,3.31,z,8,.10,6,matte(0xa5957e));
    for(const side of ['north','south','east','west'])wall(architecture,colliders,r,side,side in doors[index]?{from:index,to:doors[index][side]}:null);
    chandelier(architecture,x,z);
    const light=new T.PointLight(index===2?0xffeed6:0xffd39b,[22,30,23,25,21,26][index],6.7,2);light.position.set(x-.42,2.53,z+.30);scene.add(light);
    if(index!==2)rug(architecture,x,z,5.0,3.4,index===1?rugs.rust:index===4?rugs.plum:rugs.green);
  });

  panelSign(architecture,-3.98,1.58,.42,Math.PI/2,.73,.20,['更衣处']);
  chair(architecture,-3.22,-1.07,Math.PI/2,{wide:true});addCollider(-3.22,-1.07,.32,.85);
  sconce(architecture,2.62,-2.91,0);sconce(architecture,-3.46,-2.91,0);
  spot(0,'wardrobe',0,-2.9,.5,'换装',[ -3.85,1.62,.42,.55]);

  hearth(architecture,8.5,-2.83,0);addCollider(8.5,-2.63,.91,.68);
  panelSign(architecture,8.5,2.24,-2.98,0,1.76,.30,['韦普兰克家族的客厅陈设','牌桌、侧椅与双人长椅']);
  sconce(architecture,6.87,-2.88,0);sconce(architecture,10.1,-2.88,0);
  cardTable(architecture,8.08,-.44,.02);addCollider(8.08,-.44,.53,.53);
  for(const id of [2,3,5]){
    const {x,z,yaw,royal}=visitorSeats[id],wide=id===3;
    chair(architecture,x,z,yaw,{wide,royal});
    addCollider(x,z,wide?.86:royal?.39:.29,wide?.33:royal?.38:.32);
  }
  const mechanism=cardTable(architecture,5.73,1.96,.12,{dual:true});addCollider(5.73,1.96,.55,.52);
  panelSign(architecture,5.73,1.56,2.97,Math.PI,1.39,.24,['两用游戏桌','纸牌与西洋双陆棋']);
  panelSign(architecture,10.72,1.56,2.97,Math.PI,1.42,.24,['法国宫廷游戏厅','圣克卢扶手椅']);
  box(architecture,10.72,.028,1.9,1.2,.052,1.05,trim);
  const furniture=[[1,8.10,.40,8.08,.69,-.44,.54],[2,6.75,-.48,7.06,.64,-.49,.41],[3,7.55,-1.01,8.08,.62,-1.70,.50],[4,5.73,1.15,5.73,.72,1.96,.53],[5,10.72,1.04,10.72,.64,1.90,.50]];
  for(const [id,x,z,tx,ty,tz,r] of furniture)spot(1,'art',id,x,z,exhibits[id-1].name,[tx,ty,tz,r]);

  // Follow the south wall from the entrance, then the east wall toward the north doorway.
  const cases=[
    [6,13.49,2.35,Math.PI,1.12],[7,16.48,2.35,Math.PI,.90],[8,17.96,2.35,Math.PI,.91],
    [9,19.15,.94,-Math.PI/2,1.20],[10,19.15,-.62,-Math.PI/2,.85],[11,19.15,-2.14,-Math.PI/2,.85]
  ];
  cases.forEach(([id,x,z,yaw,w])=>{
    galleryCase(architecture,id,x,z,yaw,w,.76,queuePhoto[2]);
    addCollider(x,z,yaw===-Math.PI/2?.38:w/2,yaw===-Math.PI/2?w/2:.38);
    const reach=id===9?1.04:.86;
    spot(2,'art',id,x+Math.sin(yaw)*reach,z+Math.cos(yaw)*reach,exhibits[id-1].name,[x,1.21,z,id===9?.57:.45]);
  });
  const timelineWall=guidePlacement(2,'north',-2.53,2.44);
  wallTimeline(architecture,timelineWall);
  cardTable(architecture,13.90,-1.76,0,{game:true});addCollider(13.90,-1.76,.86,.54);
  panelSign(architecture,13.90,1.25,-2.98,0,1.03,.24,['翻牌辨花色','复制牌体验']);
  spot(2,'memory',0,13.90,-.89,'翻牌辨花色',[13.90,.78,-1.76,.49]);
  spot(2,'timeline',0,12.59,-2.04,'纸牌时间轴',[timelineWall.x,2.25,timelineWall.z,1.03]);
  box(architecture,15.13,.68,2.02,1.02,.08,.60,warmWood);
  for(const sx of [-1,1])for(const sz of [-1,1])box(architecture,15.13+sx*.41,.34,2.02+sz*.237,.054,.68,.054,woodEdge);
  for(let i=0;i<4;i++)box(architecture,14.87+i*.096,.728,1.99,.07,.009,.12,cream);
  addCollider(15.13,2.02,.53,.29);

  const portraits=[[12,13.96,1.64,-8.979,0,.83,.95,.584,.686],[13,16.03,1.67,-8.978,0,1.32,1.13,.984,.791]];
  portraits.forEach(([id,x,y,z,yaw,w,h,iw,ih])=>{
    frame(architecture,id,x,y,z,yaw,w,h,id===13,iw,ih,queuePhoto[3]);
    spot(3,'art',id,x+Math.sin(yaw)*.91,z+Math.cos(yaw)*.91,exhibits[id-1].name,[x,y,z,Math.max(.32,Math.max(w,h)*.49)]);
  });
  const alcove=[[14,19.49,-7.32,-1.21,.64,.46,.335,.208],[15,19.49,-5.58,-1.91,.50,.55,.186,.228]];
  const linen=matte(0xa88966);
  for(const [id,x,z,yaw,w,h,iw,ih] of alcove){
    const wing=group(architecture,x,0,z,yaw);
    box(wing,0,1.32,0,1.62,2.64,.16,linen);
    box(wing,0,.11,.082,1.63,.21,.062,warmWood);
    box(wing,0,2.58,.090,1.64,.064,.063,trim);
    for(const side of [-1,1])box(wing,side*.78,1.37,.091,.030,2.40,.032,trim);
    frame(wing,id,0,1.54,.09,0,w,h,false,iw,ih,queuePhoto[3]);
    addCollider(x,z,.36,.78);
    spot(3,'art',id,x+Math.sin(yaw)*.79,z+Math.cos(yaw)*.79,exhibits[id-1].name,[x+Math.sin(yaw)*.14,1.54,z+Math.cos(yaw)*.14,.38]);
  }
  galleryCase(architecture,16,12.83,-7.83,Math.PI/2,.74,.61,queuePhoto[3]);
  addCollider(12.83,-7.83,.32,.38);
  spot(3,'art',16,13.59,-7.83,exhibits[15].name,[12.83,1.25,-7.83,.40]);
  sconce(architecture,14.48,-8.87,0);sconce(architecture,17.55,-8.87,0);
  const bench=visitorSeats[22];
  chair(architecture,bench.x,bench.z,bench.yaw,{wide:true});addCollider(bench.x,bench.z,.86,.33);
  spot(3,'bench',22,bench.x,bench.z-.93,'在长椅上坐下',[bench.x,.64,bench.z,.78]);

  const prints=[[17,10.24,1.57,-8.979,0,.58,.48,.273,.211],[18,7.98,1.60,-8.979,0,.69,.58,.394,.29],[19,7.62,1.60,-3.022,Math.PI,.80,.66,.385,.307],[20,5.43,1.64,-8.979,0,.61,.75,.29,.425]];
  prints.forEach(([id,x,y,z,yaw,w,h,iw,ih])=>{
    frame(architecture,id,x,y,z,yaw,w,h,id===19,iw,ih,queuePhoto[4]);
    spot(4,'art',id,x,z+Math.cos(yaw)*.91,exhibits[id-1].name,[x,y,z,Math.max(.32,Math.max(w,h)*.49)]);
  });

  panelSign(architecture,3.978,1.65,-7.93,-Math.PI/2,1.18,.26,['Cassino 体验桌','从练习回合开始']);
  cardTable(architecture,-.89,-6.25,0,{game:true});addCollider(-.89,-6.25,.86,.54);
  chair(architecture,-.89,-7.16,0);addCollider(-.89,-7.16,.30,.32);
  const gameSeat=visitorSeats[21];
  chair(architecture,gameSeat.x,gameSeat.z,gameSeat.yaw);addCollider(gameSeat.x,gameSeat.z,.30,.32);
  chair(architecture,2.54,-8.34,0,{wide:true});addCollider(2.54,-8.34,.86,.31);
  sconce(architecture,-3.86,-7.19,Math.PI/2);sconce(architecture,-3.86,-4.80,Math.PI/2);
  spot(5,'cassino',0,.42,-6.21,'和亨利打 Cassino',[-.89,.83,-6.13,.61]);
  wallCopy(architecture,0,2.49,-3.024,Math.PI,5.9,.50,reprise.title,[]);
  for(const [index,id] of reprise.ids.entries()){
    const x=2.49-index*1.66;
    frame(architecture,id,x,1.67,-3.025,Math.PI,1.01,.63,false,.83,.49,queuePhoto[5]);
    spot(5,'art',id,x,-3.86,exhibits[id-1].name,[x,1.66,-3.20,.45]);
  }

  const guides=[
    ['north',-.05,4.80,1.76,2.08],['south',-.25,3.35,1.93,2.05],
    ['south',.36,5.65,1.46,2.30,.29],['south',2.57,2.44,1.90,2.07,.96],
    ['south',-2.11,2.73,1.98,2.02],['north',-.05,6.52,1.91,2.05]
  ];
  guides.forEach(([side,offset,w,h,height,markerOffset=0],i)=>{
    const {x,z,yaw,width}=guidePlacement(i,side,offset,w);
    const note=routeNotes[i],paragraphs=i===5?closingText:note.paragraphs;
    wallCopy(architecture,x,height,z,yaw,width,h,rooms[i].name,paragraphs,{subtitle:note.title,next:note.next,prominent:i===0||i===5,centerHeading:i===0});
    spot(i,'room',i,x+Math.sin(yaw)*1.03+markerOffset,z+Math.cos(yaw)*1.03,i===5?'读展览结语':'读本厅导言',[x,height-.095,z,i===5?1.1:.54]);
  });
  const overview=routeNotes[0].overview;
  const introSide=guidePlacement(0,'south',-.40,5.80);
  wallCopy(architecture,introSide.x,2.06,introSide.z,introSide.yaw,introSide.width,1.89,overview.title,overview.paragraphs);
  spot(0,'overview',0,introSide.x,introSide.z-1.03,'读展览介绍',[introSide.x,2.04,introSide.z,1.05]);
  characters.forEach((person,id)=>{
    const actor=buildAvatar(people,outfits[person.outfit]);
    actor.mesh.position.set(person.x,0,person.z);actor.mesh.rotation.y=person.yaw;
    if(person.seated){
      if(person.room!==5){chair(architecture,person.x,person.z,person.yaw);addCollider(person.x,person.z,.29,.28);}
      seatedPose(actor,true);
    }
    else addCollider(person.x,person.z,.17,.17);
    if(person.activity==='cards')for(let c=0;c<3;c++)box(actor.arms[1],-.023+c*.019,-.472,.079,.033,.057,.007,cream).rotation.z=(c-1)*.15;
    if(person.activity==='work')box(actor.arms[1],.008,-.481,.083,.016,.109,.016,woodEdge).rotation.x=.55;
    cast.push(actor);
    const side=person.seated?1.0:0;
    spot(person.room,'npc',id,person.x+Math.sin(person.yaw+side)*.65,person.z+Math.cos(person.yaw+side)*.65,person.name,[person.x,person.seated?.96:1.25,person.z,.37]);
  });

  let active=false,avatar=null,yaw=0,pitch=.15,room=0,near=null,paused=false,focusTime=performance.now(),zoom=2.55,walk=0;
  let seated=null,tableOpen=false,yawGoal=0,pitchGoal=.15,view='third',cameraDistance=2.55;
  let aimed=null,lockRequested=false,softLook=false,lookCursor=null,edgeTurn=0;
  const pos=v(0,0,0),keys=new Set(),visited=new Set([0]);
  const blocked=(x,z,margin)=>colliders.some(c=>Math.abs(c.x-x)<c.w+margin&&Math.abs(c.z-z)<c.d+margin);
  const pickRoom=()=>rooms.findIndex(r=>Math.abs(r.x-pos.x)<4.003&&Math.abs(r.z-pos.z)<3.003);
  function state(){
    if(active){
      for(const load of queuedPhotos[room].splice(0))load();
      if(room+1<rooms.length)for(const load of queuedPhotos[room+1].splice(0))load();
    }
    onState({room,near,aimed,freeLook:isFreeLook(),visited:new Set(visited),x:pos.x,z:pos.z,seated:Boolean(seated),tableOpen,view});
  }
  function outfit(index){
    const facing=avatar?.mesh.rotation.y??yaw+Math.PI;
    if(avatar)people.remove(avatar.mesh);
    avatar=buildAvatar(people,outfits[index]);avatar.mesh.position.copy(pos);avatar.mesh.rotation.y=facing;
    seatedPose(avatar,Boolean(seated));
  }
  function jump(index){
    seated=null;
    aimed=null;releaseLook();
    const [x,z,angle]=spawn[index];pos.set(x,0,z);yaw=yawGoal=angle;pitch=pitchGoal=view==='first'?0:.15;room=index;near=null;visited.add(index);keys.clear();
    if(avatar){avatar.mesh.position.copy(pos);avatar.mesh.rotation.y=yaw+Math.PI;}
    if(avatar)seatedPose(avatar,false);
    cameraPosition(true);state();
  }
  function sit(id){
    if(!active)return false;
    const seat=visitorSeats[id];
    if(!seat)return false;
    const {x,z,yaw:angle,exit:[exitX,exitZ]}=seat;
    if(room!==seat.room)jump(seat.room);
    seated={exitX,exitZ};keys.clear();aimed=null;releaseLook();pos.set(x,0,z);yaw=yawGoal=angle-Math.PI;pitch=pitchGoal=.25;
    avatar.mesh.position.copy(pos);avatar.mesh.rotation.y=angle;seatedPose(avatar,true);
    cameraPosition(true);state();return true;
  }
  function stand(){
    if(!seated)return;
    pos.set(seated.exitX,0,seated.exitZ);seated=null;
    avatar.mesh.position.copy(pos);seatedPose(avatar,false);state();
  }
  function cameraPosition(immediate=false,dt=0){
    const dx=Math.sin(yaw),dz=Math.cos(yaw);
    if(view==='first'){
      avatar.mesh.visible=false;
      const height=seated?1.26:1.58;
      camera.position.set(pos.x,height,pos.z);
      lookAt.set(pos.x-dx*Math.cos(pitch),height-Math.sin(pitch),pos.z-dz*Math.cos(pitch));
      camera.lookAt(lookAt);
      return;
    }
    let clearance=seated?Math.min(zoom,2):zoom;
    const pivot=seated?1.15:1.43;
    const elevation=pitch+.08,horizontal=Math.cos(elevation);
    for(let step=.16;step<=clearance;step+=.08){
      const x=pos.x+dx*step*horizontal,z=pos.z+dz*step*horizontal;
      if(colliders.some(c=>c.wall&&Math.abs(c.x-x)<c.w+.14&&Math.abs(c.z-z)<c.d+.14)){
        clearance=Math.max(.10,step-.08);break;
      }
    }
    cameraDistance=immediate||clearance<cameraDistance?clearance:T.MathUtils.lerp(cameraDistance,clearance,1-Math.exp(-dt*14));
    const distance=cameraDistance*horizontal;
    viewFrom.set(pos.x+dx*distance,T.MathUtils.clamp(pivot+Math.sin(elevation)*cameraDistance,.59,2.88),pos.z+dz*distance);
    camera.position.copy(viewFrom);
    avatar.mesh.visible=distance>.56;
    lookAt.set(pos.x-dx*.46,pivot-Math.sin(pitch)*.46,pos.z-dz*.46);camera.lookAt(lookAt);
  }
  let viewWidth=0,viewHeight=0,viewRatio=0;
  function resize(){
    const {clientWidth:width,clientHeight:height}=container;
    if(!width||!height)return;
    const ratio=scenePixelRatio(width,height,touch);
    if(width===viewWidth&&height===viewHeight&&ratio===viewRatio)return;
    viewWidth=width;viewHeight=height;viewRatio=ratio;
    camera.aspect=width/height;camera.fov=width<height?72:60;camera.updateProjectionMatrix();
    renderer.setDrawingBufferSize(width,height,ratio);
  }
  window.addEventListener('resize',resize);resize();
  window.visualViewport?.addEventListener('resize',resize);
  const surface=renderer.domElement,ray=new T.Raycaster(),screen=new T.Vector2(),hit=new T.Vector3();let pointer=null;
  surface.addEventListener('webglcontextlost',onContextLost,{once:true});
  const supportsLook=typeof surface.requestPointerLock==='function';
  function isLookLocked(){return document.pointerLockElement===surface;}
  function isFreeLook(){return isLookLocked()||softLook;}
  function pick(e){
    if(e){
      const bounds=surface.getBoundingClientRect();
      if(!bounds.width||!bounds.height)return null;
      screen.set((e.clientX-bounds.left)/bounds.width*2-1,1-(e.clientY-bounds.top)/bounds.height*2);
    }else screen.set(0,0);
    camera.updateMatrixWorld();
    ray.setFromCamera(screen,camera);
    let selected=null,closest=Infinity;
    for(const marker of spots){
      if(marker.zone!==room||Math.hypot(marker.x-pos.x,marker.z-pos.z)>2.35)continue;
      if(!ray.ray.intersectSphere(marker.shape,hit))continue;
      const distance=ray.ray.origin.distanceTo(hit);
      if(distance<closest){selected=marker;closest=distance;}
    }
    return selected;
  }
  function aim(dx,dy,sensitivity){
    yaw=yawGoal=yaw-dx*sensitivity;
    pitch=pitchGoal=T.MathUtils.clamp(pitch+dy*sensitivity*.73,view==='first'?-.98:-.47,view==='first'?1.13:.76);
  }
  function centerView(){
    if(!avatar)return;
    const target=avatar.mesh.rotation.y-Math.PI;
    yawGoal=yaw+Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));pitchGoal=seated?.25:view==='first'?0:.15;
  }
  function setView(mode){
    if(!active||(mode!=='first'&&mode!=='third')||mode===view)return;
    view=mode;
    pitch=pitchGoal=T.MathUtils.clamp(pitch,mode==='first'?-.98:-.47,mode==='first'?1.13:.76);
    yawGoal=yaw;cameraPosition(true);state();
  }
  function endDrag(){pointer=null;surface.classList?.remove('is-dragging');}
  function resetLookCursor(){lookCursor=null;edgeTurn=0;}
  function releaseLook(){
    lockRequested=false;
    if(isLookLocked())document.exitPointerLock();
    if(softLook){
      softLook=false;aimed=null;resetLookCursor();state();
    }
  }
  function lookFailed(){
    if(!lockRequested)return;
    lockRequested=false;
    if(!active||paused)return;
    softLook=true;resetLookCursor();endDrag();surface.classList?.remove('can-pick');state();
    onLookFallback();
  }
  function toggleLook(){
    if(isFreeLook()){releaseLook();return;}
    if(!active||paused||lockRequested)return;
    lockRequested=true;
    if(!supportsLook){lookFailed();return;}
    try{surface.requestPointerLock()?.catch(lookFailed);}catch{lookFailed();}
  }
  document.addEventListener('pointerlockchange',()=>{
    if(isLookLocked()&&(!lockRequested||!active||paused)){releaseLook();return;}
    lockRequested=false;aimed=null;resetLookCursor();endDrag();keys.clear();
    surface.classList?.remove('can-pick');
    if(active)state();
  });
  document.addEventListener('pointerlockerror',lookFailed);
  document.addEventListener('mousemove',e=>{
    if(active&&!paused&&isLookLocked())aim(e.movementX,e.movementY,.0042);
  });
  surface.addEventListener('contextmenu',event=>{if(active)event.preventDefault();});
  surface.addEventListener('pointerdown',e=>{
    if(!active||paused||isFreeLook()||pointer||(e.button!==0&&e.button!==2))return;
    yawGoal=yaw;pitchGoal=pitch;
    pointer={id:e.pointerId,button:e.button,x:e.clientX,y:e.clientY,moved:false};
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener('pointermove',e=>{
    if(!active||paused||isLookLocked())return;
    if(softLook&&e.pointerType==='mouse'){
      if(lookCursor)aim(e.clientX-lookCursor.x,e.clientY-lookCursor.y,.0042);
      lookCursor={x:e.clientX,y:e.clientY};
      const bounds=surface.getBoundingClientRect(),x=e.clientX-bounds.left,margin=Math.min(34,bounds.width*.1);
      const right=margin?T.MathUtils.clamp((x-bounds.width+margin)/margin,0,1):0;
      const left=margin?T.MathUtils.clamp((margin-x)/margin,0,1):0;
      edgeTurn=right-left;
      return;
    }
    if(pointer&&pointer.id===e.pointerId){
      const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
      if(pointer.moved||Math.hypot(dx,dy)>5){
        aim(dx,dy,.0042);pointer.moved=true;pointer.x=e.clientX;pointer.y=e.clientY;
        surface.classList?.add('is-dragging');
      }
    }else if(e.pointerType==='mouse'){
      surface.classList?.toggle('can-pick',Boolean(pick(e)));
    }
  });
  surface.addEventListener('pointerup',e=>{
    if(!active||paused)return;
    if(isFreeLook()){
      if(e.button===2)releaseLook();
      else if(e.button===0){const target=pick();if(target)onPick(target);}
      return;
    }
    if(!pointer||pointer.id!==e.pointerId)return;
    const clicked=!pointer.moved&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<=5;
    const button=pointer.button;
    endDrag();
    if(!clicked)return;
    if(button===2)toggleLook();
    else{const target=pick(e);if(target)onPick(target);}
  });
  for(const name of ['pointercancel','lostpointercapture'])surface.addEventListener(name,e=>{if(pointer?.id===e.pointerId)endDrag();});
  surface.addEventListener('pointerleave',()=>{resetLookCursor();surface.classList?.remove('can-pick');});
  surface.addEventListener('wheel',e=>{
    if(!active||paused||e.ctrlKey||view!=='third')return;
    e.preventDefault();
    const delta=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?240:1);
    zoom=T.MathUtils.clamp(zoom+delta*.0045,1.35,3.5);
  },{passive:false});
  function onBlur(){keys.clear();endDrag();releaseLook();}
  window.addEventListener('blur',onBlur);
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frameId,drawTime=-Infinity;
  function tick(now){
    const dt=Math.min((now-focusTime)/1000,.034);focusTime=now;
    if(active){
      const previous=room,old=near,previousAim=aimed;
      if(!paused){
        if(softLook&&edgeTurn){yaw-=edgeTurn*dt*.65;yawGoal=yaw;}
        if(keys.has('q'))yawGoal+=dt*1.45;if(keys.has('e-rotate'))yawGoal-=dt*1.45;
        const damping=reduceMotion?1:1-Math.exp(-dt*24);
        yaw=T.MathUtils.lerp(yaw,yawGoal,damping);pitch=T.MathUtils.lerp(pitch,pitchGoal,damping);
        const forward=Number(keys.has('w'))-Number(keys.has('s')),side=Number(keys.has('d'))-Number(keys.has('a'));
        if(seated&&(forward||side))stand();
        if(forward||side){
          const norm=Math.hypot(forward,side),speed=(keys.has('shift')?3.45:2.20)*dt/norm;
          const dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*speed,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*speed;
          if(!blocked(pos.x+dx,pos.z,.22))pos.x+=dx;if(!blocked(pos.x,pos.z+dz,.22))pos.z+=dz;
          const face=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(face-avatar.mesh.rotation.y),Math.cos(face-avatar.mesh.rotation.y));
          avatar.mesh.rotation.y+=delta*Math.min(1,dt*13);walk+=dt*10;
        }
        if(!seated){
          const swing=forward||side?Math.sin(walk)*.42:0;
          avatar.legs.forEach((leg,i)=>{leg.rotation.x=T.MathUtils.lerp(leg.rotation.x,swing*(i?1:-1),.27);});
          avatar.arms.forEach((arm,i)=>{arm.rotation.x=T.MathUtils.lerp(arm.rotation.x,swing*(i?-1:1)*.71,.24);});
          avatar.mesh.position.copy(pos);
        }
        const next=pickRoom();if(next>=0){room=next;visited.add(room);}
        let best=1.29;near=null;
        for(const spot of spots){
          if(spot.zone!==room)continue;
          const dx=spot.shape.center.x-pos.x,dz=spot.shape.center.z-pos.z;
          const forwardDot=(-dx*Math.sin(yaw)-dz*Math.cos(yaw))/Math.max(.001,Math.hypot(dx,dz));
          const score=Math.hypot(spot.x-pos.x,spot.z-pos.z)+Math.max(0,.29-forwardDot*.29);
          if(score<best){best=score;near=spot;}
        }
      }
      cameraPosition(false,dt);
      aimed=!paused&&isFreeLook()?pick():null;
      if(room!==previous||old!==near||previousAim!==aimed)state();
    }
    for(const marker of spots){marker.node.visible=active&&marker===near&&!seated;marker.ping.scale.setScalar(!reduceMotion?1.09+Math.sin(now*.005)*.09:1);}
    characters.forEach((person,index)=>{
      const actor=cast[index];
      if(reduceMotion)return;
      const breath=Math.sin(now*.002+index),gesture=Math.sin(now*.0014+index*1.7);
      if(person.activity==='cards'){
        actor.arms[0].rotation.x=-.56+breath*.045;
        actor.arms[1].rotation.x=-.72-Math.max(0,gesture)**2*.43;
        actor.arms[1].rotation.z=.14+gesture*.12;
      }else if(person.activity==='work'){
        actor.arms[0].rotation.x=-.46;
        actor.arms[1].rotation.x=-.65+breath*.16;
        actor.arms[1].rotation.z=.25+gesture*.19;
        actor.mesh.rotation.x=.07+gesture*.024;
      }else if(person.activity==='observe'){
        actor.mesh.rotation.y=person.yaw+gesture*.21;
        actor.arms[1].rotation.x=-.16-Math.max(0,gesture)*.20;
      }else{
        actor.mesh.rotation.y=person.yaw+gesture*.17;
        actor.arms[0].rotation.x=-.12-Math.max(0,gesture)*.30;
      }
    });
    const target=tableOpen?-1.64:0;
    mechanism.leaf.rotation.x=reduceMotion?target:T.MathUtils.lerp(mechanism.leaf.rotation.x,target,.11);
    if(active&&(!touch||now-drawTime>=1000/40)){
      renderer.render(scene,camera);
      drawTime=now;
    }
    if(active)frameId=requestAnimationFrame(tick);
  }
  return {
    enter(i,index=0,history=[]){
      outfit(i);
      if(!active){active=true;history.forEach(room=>visited.add(room));jump(index);frameId=requestAnimationFrame(tick);}
    },jump,outfit,sit,stand,
    toggleTable(){if(!active)return null;if(room!==1)jump(1);tableOpen=!tableOpen;pos.set(5.75,0,1.06);yaw=yawGoal=Math.PI;pitch=pitchGoal=.38;seated=null;avatar.mesh.position.copy(pos);avatar.mesh.rotation.y=0;seatedPose(avatar,false);cameraPosition(true);state();return tableOpen;},
    setView,centerView,toggleLook,releaseLook,
    pause(flag){paused=flag;keys.clear();endDrag();if(flag){releaseLook();yawGoal=yaw;pitchGoal=pitch;}},key(name,down){if(down&&!paused)keys.add(name);else keys.delete(name);},
    dispose(){
      active=false;onBlur();cancelAnimationFrame(frameId);
      window.removeEventListener('resize',resize);window.removeEventListener('blur',onBlur);
      window.visualViewport?.removeEventListener('resize',resize);
      renderer.dispose();surface.remove();
    }
  };
}

let objectRenderer;
function getObjectRenderer(){
  if(!objectRenderer){
    objectRenderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
    objectRenderer.toneMapping=T.ACESFilmicToneMapping;
    objectRenderer.toneMappingExposure=1.38;
    objectRenderer.setClearColor(0x000000,0);
  }
  return objectRenderer;
}
function objectLights(scene){
  scene.add(new T.HemisphereLight(0xfff2e1,0xac8b73,2.05));
  const light=new T.DirectionalLight(0xffe8cb,2.05);light.position.set(-4,5,6);scene.add(light);
}
function grip(holder,outfit,side,{paper=false,fingersHidden=false}={}){
  const hand=group(holder),material=avatarMaterial(outfit);
  const skin=matte(outfit.skin,.8),crease=matte(new T.Color(outfit.skin).multiplyScalar(.77).getHex(),.85);
  const palm=v(side*.018,-.045,.017),elbow=v(side*.248,-.69,.28);
  const direction=palm.clone().sub(elbow),center=palm.clone().lerp(elbow,.5);
  const sleeve=avatarBox(hand,material,'sleeve',center.x,center.y,center.z,.162,direction.length()+.051,.119);
  sleeve.quaternion.setFromUnitVectors(v(0,-1,0),direction.normalize());
  if(!fingersHidden){
    const fingers=box(hand,side*.012,.017,paper?-.011:-.016,.113,.097,.044,skin);
    fingers.rotation.x=paper?-.28:-.49;
    for(const x of [-.025,.006,.036])box(hand,x,.018,.013,.006,.031,.007,crease);
  }
  box(hand,-side*.043,.018,.040,.046,.101,.045,skin).rotation.z=side*.40;
  return hand;
}

function disposePreviewGeometry(scene){
  const shared=new Set([boxGeo,sphereGeo,...avatarGeometries.values()]);
  scene.traverse(node=>{
    if(node.geometry&&!shared.has(node.geometry))node.geometry.dispose();
  });
}

export function mountDeckGrip(container,outfit){
  try{
    const render=getObjectRenderer(),scene=new T.Scene(),camera=new T.OrthographicCamera(-.62,.25,.12,-.69,.01,10);
    objectLights(scene);
    const hand=grip(scene,outfit,-1,{paper:true,fingersHidden:true});hand.rotation.z=-.19;
    camera.position.set(0,0,3);camera.lookAt(0,0,0);
    render.setDrawingBufferSize(348,324,Math.min(devicePixelRatio||1,2.5));render.render(scene,camera);
    const image=document.createElement('img');image.className='deck-grip';image.alt='';image.draggable=false;image.src=render.domElement.toDataURL();
    container.querySelector('.hand-fan').prepend(image);
    disposePreviewGeometry(scene);
  }catch{return;}
}

export function mountObjectPreview(container,item,outfit){
  let render;
  try{render=getObjectRenderer();}catch{return null;}
  const scene=new T.Scene(),holder=group(scene),object=group(holder),camera=new T.PerspectiveCamera(35,1,.05,12);
  const surface=render.domElement;
  const {id}=item,paper=id>5&&id!==11;
  let visible=true,pointer=null,scale=1,tilt=0;
  objectLights(scene);
  const hands=[-1,1].map(side=>grip(holder,outfit,side,{paper}));
  container.append(surface);surface.tabIndex=0;surface.setAttribute('aria-label','旋转藏品，可用方向键');
  const on= new AbortController();
  function draw(){
    if(!visible)return;
    const {clientWidth:width,clientHeight:height}=container;
    if(!width||!height)return;
    if(camera.aspect!==width/height){
      camera.aspect=width/height;camera.updateProjectionMatrix();
    }
    const ratio=Math.min(devicePixelRatio||1,2.5);
    if(surface.width!==Math.floor(width*ratio)||surface.height!==Math.floor(height*ratio))render.setDrawingBufferSize(width,height,ratio);
    const distance=(camera.aspect<1.25?3.66:3.14)/scale;
    camera.position.set(0,Math.sin(tilt)*distance,Math.cos(tilt)*distance);
    camera.lookAt(0,paper?-.06:-.12,0);
    render.render(scene,camera);
  }
  let model;
  if(id===1||id===4){
    const table=cardTable(object,0,0,0,{dual:id===4});model=table.mesh;
    if(table.leaf)table.leaf.rotation.x=-.61;
  }else if(id===2||id===3||id===5){
    model=chair(object,0,0,0,{wide:id===3,royal:id===5});
  }else if(id===11){
    model=group(object);
    orb(model,0,-.08,0,.48,.29,.46,red);
    orb(model,0,.16,0,.24,.12,.23,red);
    const band=shape(model,new T.TorusGeometry(.198,.031,10,38),gold,0,.167,0,1,1,1);band.rotation.x=Math.PI/2;
    for(let i=0;i<10;i++){
      const angle=i*Math.PI/5;
      orb(model,Math.sin(angle)*.454,-.06,Math.cos(angle)*.436,.035,.064,.036,gold);
    }
  }else{
    model=group(object);
    const face=photo(model,id,0,0,.024,1.18,1.11,{onLoad:()=>{
      placePaper(face.scale.x,face.scale.y);draw();
    }});
    const backing=box(model,0,0,0,1.214,1.144,.043,id===12||id===13?warmWood:cream);
    function placePaper(width,height){
      backing.scale.x=width+.032;backing.scale.y=height+.032;
      hands.forEach((hand,i)=>{
        const side=i*2-1;
        hand.position.set(side*(width*.37),-height*.50-.039,.016);
        hand.rotation.z=-side*.09;
      });
    }
    placePaper(1.18,1.11);
  }
  for(const child of [...model.children])if(child.userData.groundShadow){child.geometry.dispose();model.remove(child);}
  if(!paper){
    const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(v(0,0,0)),center=bounds.getCenter(v(0,0,0));
    const ratio=(id===11?.77:1.05)/Math.max(size.x,size.y,size.z);
    const radius=Math.max(.57,Math.hypot(size.x,size.z)*ratio*.5+.034),top=-.36;
    model.position.set(-center.x,-bounds.min.y,-center.z);
    object.scale.setScalar(ratio);object.position.y=top;
    cone(holder,0,top-.042,0,radius,radius*.974,.073,warmWood,64);
    cone(holder,0,top-.009,0,radius*.963,radius*.963,.018,textile(0x3d3931),64);
    hands.forEach((hand,i)=>{
      const side=i*2-1;
      hand.position.set(side*radius*.70,top-.119,radius*.72+.055);
      hand.rotation.y=side*.36;hand.rotation.z=-side*.17;
    });
  }
  function reset(){object.rotation.y=paper?0:-.32;holder.rotation.set(0,0,0);tilt=paper?0:.24;scale=1;draw();}
  function zoom(direction){scale=T.MathUtils.clamp(scale+direction*.13,.74,1.38);draw();}
  function rotate(dx,dy){
    if(paper){
      holder.rotation.y=T.MathUtils.clamp(holder.rotation.y+dx*.012,-1.33,1.33);
      holder.rotation.x=T.MathUtils.clamp(holder.rotation.x+dy*.012,-.66,.66);
    }else{
      object.rotation.y+=dx*.012;
      tilt=T.MathUtils.clamp(tilt-dy*.009,-.10,.72);
    }
    draw();
  }
  function listen(name,handler,options={}){surface.addEventListener(name,handler,{...options,signal:on.signal});}
  listen('pointerdown',event=>{
    if(event.button!==0||pointer)return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY};surface.setPointerCapture(event.pointerId);
  });
  listen('pointermove',event=>{
    if(pointer?.id!==event.pointerId)return;
    rotate(event.clientX-pointer.x,event.clientY-pointer.y);pointer.x=event.clientX;pointer.y=event.clientY;
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(type,event=>{if(pointer?.id===event.pointerId)pointer=null;});
  listen('wheel',event=>{if(!event.ctrlKey){event.preventDefault();zoom(-Math.sign(event.deltaY));}},{passive:false});
  listen('keydown',event=>{
    const delta={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,-15],ArrowDown:[0,15]}[event.key];
    if(delta){event.preventDefault();rotate(...delta);}
  });
  const resize=new ResizeObserver(draw);resize.observe(container);reset();
  return {zoom,reset,dispose(){
    visible=false;resize.disconnect();on.abort();surface.remove();
    disposePreviewGeometry(scene);
  }};
}

export function outfitPreviews(elements){
  let render;
  try{render=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});}
  catch{return;}
  render.setDrawingBufferSize(140,170,Math.min(devicePixelRatio||1,2.5));render.setClearColor(0x000000,0);render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.30;
  const camera=new T.PerspectiveCamera(33,140/170,.1,20);camera.position.set(1.43,1.40,3.04);camera.lookAt(0,.88,0);
  elements.forEach((target,i)=>{
    const stage=new T.Scene();stage.add(new T.HemisphereLight(0xfff0d4,0x75634b,2));const key=new T.DirectionalLight(0xffe4b6,2.0);key.position.set(2,3,3);stage.add(key);
    buildAvatar(stage,outfits[i]);render.render(stage,camera);
    target.width=render.domElement.width;target.height=render.domElement.height;target.getContext('2d').drawImage(render.domElement,0,0);
  });
  render.dispose();render.forceContextLoss();
  return true;
}
