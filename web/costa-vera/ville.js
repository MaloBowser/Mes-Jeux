"use strict";

const T = THREE;
const pi = Math.PI;
const blocks=9, outer=(blocks-1)*32, edge=outer+48;
const roads=Array.from({length:blocks+1},(_,i)=>i*64-outer-32);
const worldSize=32000, mapWidth=worldSize+1200;
const wrap=value=>value-worldSize*Math.floor(value/worldSize+.5);
const doors=[], bins=[],parks=[];
const iku={name:"IKU",type:"Mobilier",x:112,z:119,color:"#04796f"};
const hospital={name:"Hôpital des Palmes",type:"Hôpital",x:-112,z:183,color:"#16868a"};
const petShop={name:"Animalerie Moustache",type:"Animalerie",x:176,z:87,color:"#167666"};
const places = [
  {name:"Bungalow des Palmes", type:"Résidence", x:144, z:87, color:"#62d8bd"},
  {name:"Loft des Docks", type:"Résidence", x:-80, z:23, color:"#ca7757"},
  {name:"Villa Azur", type:"Résidence", x:80, z:-105, color:"#5ca2df"},
  {name:"Sol Café", type:"Restauration", x:80, z:87, color:"#ec6040"},
  {name:"Mercado", type:"Épicerie", x:-16, z:-41, color:"#20ab7f"},
  {name:"Studio 88", type:"Vêtements", x:-144, z:87, color:"#c459aa"},
  {name:"Nova Motors", type:"Garage", x:16, z:23, color:"#4683d8"},
  {name:"Le Phare", type:"Livraisons", x:-80, z:151, color:"#e99332"},
  {name:"Playa Hôtel", type:"Taxi", x:144, z:-41, color:"#d0a136"},
  {name:"Parc Sierra", type:"Jardin public", x:-144, z:-105, color:"#519d63"},
  {name:"Marina Sol", type:"Port de plaisance", x:272, z:215, color:"#298ab0"},
  {name:"Jardin Luna", type:"Grande roue", x:-208, z:-233, color:"#d97db2"},
  {name:"Radio Pacífico", type:"Studio radio", x:-272, z:215, color:"#965ecc"},
  {name:"Hôtel Mirador", type:"Hôtel", x:208, z:-233, color:"#db903c"},
  {name:"Collège des Flots",type:"École",x:-80,z:-169,color:"#347b9c"},
  {name:"Lycée des Arts",type:"École",x:144,z:151,color:"#be6a35"},
  {name:"Collège du Sud",type:"École",x:-208,z:87,color:"#27927b"},
  {name:"Lycée Horizon",type:"École",x:80,z:-233,color:"#765495"},
  {name:"Marché du port",type:"Épicerie",x:208,z:151,color:"#319270"},
  {name:"Maison Lune",type:"Vêtements",x:-208,z:-41,color:"#af649c"},
  {name:"Pizza Bella",type:"Restauration",x:-144,z:215,color:"#c94732"},
  {name:"Boulangerie Alba",type:"Restauration",x:16,z:-169,color:"#d98a42"},
  {name:"Ocean Garage",type:"Garage",x:-208,z:-169,color:"#3976ca"},
  {name:"Café Arco",type:"Restauration",x:208,z:23,color:"#c6662d"},
  {name:"Épicerie du parc",type:"Épicerie",x:-16,z:215,color:"#18795b"},
  {name:"Atelier Soleil",type:"Vêtements",x:144,z:-169,color:"#be456d"},
  {name:"Aéroport Est",type:"Aéroport",x:312,z:-137,color:"#1974a7"},
  {name:"Aéroport Ouest",type:"Aéroport",x:-312,z:-137,color:"#1974a7"},
  {name:"Armurerie Ion",type:"Armurerie",x:112,z:23,color:"#876bd0"},
  {name:"Armurerie Nova",type:"Armurerie",x:-112,z:-41,color:"#876bd0"},
  {name:"Temple du couchant",type:"Temple",x:-240,z:-105,color:"#bf7e32"},
  {name:"Temple de l’aube",type:"Temple",x:240,z:87,color:"#bf7e32"},
  iku,
  {name:"Roc BTP Est",type:"BTP",x:144,z:-137,color:"#b9571d"},
  {name:"Roc BTP Ouest",type:"BTP",x:-176,z:119,color:"#b9571d"},
  hospital,petShop
];
const profiles = [
  {name:"Nico", shirt:"#14736f", skin:"#bc7b55"},
  {name:"Alma", shirt:"#df2938", skin:"#bd805f"},
  {name:"Eli", shirt:"#ed991c", skin:"#744331"}
];
const distance = (a,b) => Math.hypot(wrap(a.x-b.x),wrap(a.z-b.z));
const clamp = (v,lo,hi) => Math.max(lo,Math.min(v,hi));
const obstacles = [];
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(62,1,.06,1100);
const sun = new T.DirectionalLight(0xffe1ad,2);
const ambient = new T.HemisphereLight(0xfffaff,0xb5a6ac,1.6);
let renderer, sky, beacon, lights, sea, environment, reflections;
const traffic = [], walkers = [];
const cube = new T.BoxGeometry();
const round = new T.SphereGeometry(1,14,10);
const paint = new Map();

function material(color) {
  if (color.isMaterial) return color;
  if (!paint.has(color)) paint.set(color,new T.MeshStandardMaterial({color}));
  return paint.get(color);
}

function part(parent,shape,color,x,y,z,w=1,h=1,d=1) {
  const mesh = new T.Mesh(shape,material(color));
  mesh.position.set(x,y,z);
  mesh.scale.set(w,h,d);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
const box = (g,c,x,y,z,w,h,d) => part(g,cube,c,x,y,z,w,h,d);
const oval = (g,c,x,y,z,w,h,d) => part(g,round,c,x,y,z,w,h,d);
function group(parent,x=0,y=0,z=0) {
  const g = new T.Group();
  g.position.set(x,y,z);
  parent.add(g);
  return g;
}

function texture(size,draw,repeat=1) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d"),size);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(repeat,repeat);
  map.anisotropy = 4;
  return map;
}

function surface(base,repeat,tiles=false) {
  const map = texture(512,(c,n)=>{
    c.fillStyle = base;
    c.fillRect(0,0,n,n);
    for(let i=0;i<58000;i++){
      c.fillStyle = i%2 ? "#ffffff11" : "#00000017";
      c.fillRect(Math.random()*n,Math.random()*n,2,2);
    }
    if(tiles) {
      c.fillStyle = "#30293a4d";
      for(let i=0;i<n;i+=128){
        c.fillRect(0,i,n,2);
        c.fillRect(i,0,2,n);
      }
    }
  },repeat);
  return new T.MeshStandardMaterial({map});
}

function solid(x,z,w,d,height) {
  obstacles.push({x,z,halfX:w/2,halfZ:d/2,height});
}
function obstacleAt(x,z,radius,y=0){
  return obstacles.find(b=>y<b.height && Math.abs(x-b.x)<b.halfX+radius && Math.abs(z-b.z)<b.halfZ+radius);
}
function blocked(x,z,radius,y=0) {
  return (y===0 && !onLand(x,z,radius)) || !!obstacleAt(x,z,radius,y);
}

// Group repeating scenery by mesh and material to limit draw calls.
function batch(root,target=scene) {
  root.updateMatrixWorld();
  const buckets = new Map();
  root.traverse(m=>{
    if(!m.isMesh) return;
    let key = m.geometry.id+"-"+m.material.id;
    // Let the camera cull distant palm crowns by neighbourhood.
    if(m.geometry===leafGeometry){
      const xyz=m.matrixWorld.elements;
      key+="/"+Math.floor(xyz[12]/128)+"/"+Math.floor(xyz[14]/128);
    }
    if(!buckets.has(key)) buckets.set(key,[]);
    buckets.get(key).push(m);
  });
  for(const meshes of buckets.values()){
    const first = meshes[0];
    const instances = new T.InstancedMesh(first.geometry,first.material,meshes.length);
    meshes.forEach((m,i)=>{
      instances.setMatrixAt(i,m.matrixWorld);
      let parent=m.parent;
      while(parent && !parent.userData.door) parent=parent.parent;
      if(parent) parent.userData.door.parts.push({instances,i,matrix:m.matrixWorld,leaf:m.userData.leaf,slat:m.userData.slat});
    });
    instances.castShadow = first.castShadow;
    instances.receiveShadow = true;
    target.add(instances);
  }
}

function makeSky() {
  sky = new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{panorama:{value:environment},day:{value:1},sunDir:{value:new T.Vector3()}},
    vertexShader:`
      varying vec3 v;
      void main(){
        v=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 v;
      uniform sampler2D panorama;
      uniform float day;
      uniform vec3 sunDir;
      void main(){
        vec3 dir=normalize(v);
        float h=pow(max(0.,dir.y),.52);
        float dusk=1.-smoothstep(.0,.56,sunDir.y);
        vec3 low=mix(vec3(.81,.9,1.),vec3(1.,.51,.3),dusk);
        vec3 high=mix(vec3(.06,.4,.76),vec3(.11,.18,.46),dusk);
        vec2 uv=vec2(atan(dir.z,dir.x)/6.283185+.5,asin(dir.y)/3.141593+.5);
        vec3 clouds=pow(texture2D(panorama,uv).rgb,vec3(.4545));
        float horizonFade=smoothstep(-.04,.12,dir.y);
        float seam=smoothstep(0.,.04,min(uv.x,1.-uv.x));
        vec3 skyColor=mix(low,high,h);
        skyColor=mix(skyColor,clouds,(.43+.47*dusk)*horizonFade*seam);
        vec3 night=mix(vec3(.09,.15,.25),vec3(.012,.024,.075),h);
        float moon=max(0.,dot(dir,-sunDir));
        night+=vec3(.7,.82,1.)*(smoothstep(.99965,.99979,moon)+.24*pow(moon,190.));
        vec3 col=mix(night,skyColor,day);
        float d=max(0.,dot(dir,sunDir));
        col+=vec3(1.,.63,.32)*(pow(d,16.)*.38+pow(d,440.)*.5+smoothstep(.9994,.9996,d));
        gl_FragColor=vec4(pow(max(col,0.),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`
  });
  const dome = new T.Mesh(new T.SphereGeometry(800,32,24),sky);
  dome.frustumCulled=false;
  dome.onBeforeRender=()=>dome.position.copy(camera.position);
  scene.add(dome,ambient,sun,sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:300});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .035;
  sun.shadow.bias = -.00025;
  scene.fog = new T.FogExp2(0xffdeba,.006);
}

function daylight(minutes,pos) {
  scene.fog.density=.006-.0044*clamp((pos.y||0)/82,0,1);
  const angle = (minutes/720-.5)*pi;
  const elevation = Math.sin(angle);
  const brightness = clamp(elevation*3+.4,0,1);
  const dir = sky.uniforms.sunDir.value.set(-Math.cos(angle),elevation,-.32).normalize();
  sky.uniforms.day.value = brightness;
  sun.target.position.set(Math.round(pos.x),0,Math.round(pos.z));
  sun.position.copy(sun.target.position).addScaledVector(dir,130);
  sun.intensity = brightness*3.1;
  sun.color.setRGB(1,.54+elevation*.42,.36+elevation*.54);
  ambient.intensity = .65+brightness*.74;
  ambient.color.setRGB(.45+.55*brightness,.63+.34*brightness,1);
  scene.fog.color.set(0x152440).lerp(new T.Color(elevation<.4?0xffc399:0xc2e2f5),brightness);
  lights.color.set(0xffe1a3).multiplyScalar(1.8-brightness);
  const night=1-clamp(elevation*3+.18,0,1);
  pool.visible=halo.visible=night>0;
  pool.opacity=night*.27;
  halo.opacity=night*.32;
  for(const mat of upperWalls.values()) mat.emissiveIntensity=night*1.35;
  sea.map.offset.x = minutes*.002;
  sea.bumpMap.offset.y = minutes*.005;
}

const shopSigns=new Map();
function enamel(name,color,script=false){
  const key=name+color+script;
  if(shopSigns.has(key)) return shopSigns.get(key);
  const canvas=document.createElement("canvas");
  canvas.width=768;canvas.height=128;
  const c=canvas.getContext("2d");
  c.fillStyle=color;c.fillRect(0,0,768,128);
  const varnish=c.createLinearGradient(0,0,0,128);
  varnish.addColorStop(0,"#ffffff40");
  varnish.addColorStop(.24,"#0a1d3650");
  varnish.addColorStop(1,"#081729bc");
  c.fillStyle=varnish;c.fillRect(0,0,768,128);
  c.lineWidth=3;c.strokeStyle="#f1ca86";c.strokeRect(7,7,754,114);
  for(const x of [38,730]){
    c.save();c.translate(x,64);c.scale(1,1.8);c.rotate(pi/4);
    c.fillStyle="#ffd994";c.fillRect(-6,-6,12,12);
    c.restore();
  }
  c.font=script?'italic bold 86px "Brush Script MT", "Segoe Script", Georgia, serif':'bold 74px "Trebuchet MS", Arial, sans-serif';
  c.textAlign="center";c.textBaseline="middle";
  const label=script?name:name.toUpperCase();
  const metrics=c.measureText(label);
  const y=64+(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
  c.fillStyle="#09172f";c.fillText(label,385,y+5,642);
  c.fillStyle="#cd9241";c.fillText(label,384,y+2,642);
  c.fillStyle="#fffae5";c.fillText(label,384,y,642);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const signMaterial=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xaaaaaa,roughness:.43});
  shopSigns.set(key,signMaterial);
  return signMaterial;
}
const lettering=new Map();
const ivoryLetters=new T.MeshStandardMaterial({color:0xfff0cc,emissive:0xc2a674,roughness:.36,flatShading:true});
function reliefBoard(parent,name,color,x,y,z,w,h,d){
  const [aspect,positions,indices]=reliefSigns[name];
  if(!lettering.has(name)){
    const bytes=data=>Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.BufferAttribute(new Int16Array(bytes(positions)),3,true));
    geometry.setIndex(new T.BufferAttribute(new Uint16Array(bytes(indices)),1));
    geometry.computeVertexNormals();
    lettering.set(name,geometry);
  }
  const board=box(parent,enamel("",color),x,y,z,w,h,d);
  const width=clamp(.72*aspect*h/w,.49,.82);
  part(board,lettering.get(name),ivoryLetters,0,0,.62,width/2,.36,.13);
}
function sign(parent,place) {
  if(reliefSigns[place.name]) return reliefBoard(parent,place.name,place.color,0,3.8,7.27,8.5,1.45,.32);
  box(parent,enamel(place.name,place.color),0,3.8,7.27,8.5,1.45,.32);
}

const upperWalls=new Map();
function shopFront(g,door,kind,named){
  const tone=["#bc4e35","#33745b","#3a5774"][kind];
  if(!named){
    box(g,enamel(door.name,tone,kind===0),0,3.75,7.23,7.8,.99,.14);
  }
  for(const s of [-1,1]){
    for(const dx of [1.73,4.38,6.99]) box(g,"#223b3b",s*dx,1.56,7.11,.08,3,.13);
    box(g,lights,s*4.34,2.88,7.21,5.27,.042,.08);
    if(kind===2) continue;
    for(let i=0;i<9;i++){
      const x=s*(2.01+i*.59),c=i%2?tone:"#f6e8bc";
      box(g,c,x,3.05,7.9,.594,.09,1.67).rotation.x=.17;
      box(g,c,x,2.79,8.7,.594,.28,.076);
    }
  }
}
function building(root,x,z,place,facades,shops) {
  const g = group(root,x,0,z);
  const random = Math.abs(Math.sin(x*232+z*13));
  const central = Math.hypot(x,z)<104;
  let kind = central ? (random>.42?1:2) : (random>.6?3:0);
  let floors = central ? 4+Math.floor(random*12) : 1+Math.floor(random*4);
  if(place){
    const i = places.indexOf(place);
    kind = [0,2,3,3,0,2,1,2,0,0,3,0,2,1][i] ?? (place.type==="École"?2:i%4);
    floors = [0,3,1,0,1,2,0,1,6,0,1,0,3,11][i] ?? (place.type==="École"?2:place.type==="Temple" || place.island?0:1);
    g.rotation.y = 0;
  } else if (z%64===16 || z%64===-48) g.rotation.y = pi;
  const color = place?.color || ["#dbc3a6","#b7cbd4","#935946","#eae6d8"][kind];
  const height = 4.5+floors*3.4;
  solid(x,z,15.4,14.4,height);
  const storefront=addDoor(g,x,z,place,random,color);
  const door=doors.at(-1);
  door.parts=[];
  door.wall=obstacles.at(-1);
  door.height=height;
  door.wall.door=g.userData.door=door;
  box(g,shops[storefront],0,1.67,0,15.05,3.31,14.06);
  box(g,color,0,3.74,0,15,.9,14);
  box(g,"#f7f0dd",0,4.22,0,15.7,.32,14.7);
  for(const dx of [-4.3,4.3]){
    if(storefront<2 || !place && random<.6) continue;
    box(g,color,dx,3.12,7.42,5.4,.15,1.1).rotation.x=.15;
  }
  if(!place && random>.35){
    for(const side of [-1,1]){
      box(g,"#d1c6b7",side*5,.39,7.65,4.2,.6,.83);
      box(g,"#487a3f",side*5,.93,7.65,4,.63,.79);
      solid(x+side*5,z+Math.cos(g.rotation.y)*7.65,4.2,.83,1.3);
      obstacles.at(-1).door=door;
    }
  }
  if(place===iku){
    box(g,"#124540",0,6,0,15.38,3.54,14.4);
    for(let i=-14;i<=14;i++) box(g,"#22746a",i*.52,6,7.25,.13,3.5,.18);
    box(g,"#fdb251",0,4.27,7.32,15.55,.18,.5);
    box(g,ikuSign(),0,6.12,7.43,9.3,2.7,.2);
    for(const s of [-1,1]){
      box(g,"#143933",s*4.44,1.58,7.1,5.64,2.98,.14);
      box(g,"#ebbc82",s*4.44,1.58,7.21,5.31,2.63,.12);
      box(g,"#5b3325",s*4.44,.36,7.44,5.4,.4,.58);
      for(const dx of [-1.7,-.85,0,.85,1.7]) box(g,"#bd7843",s*4.44+dx,1.66,7.34,.08,2.57,.14);
      box(g,lights,s*4.44,2.92,7.44,5.27,.065,.08);
    }
    return;
  }
  if(storefront<3) shopFront(g,door,storefront,!!place);
  if(place?.type==="BTP") yardStock(g,-6.5,8.2);
  if(place===hospital){
    box(g,"#f1ffff",0,6.1,7.23,15.2,3.43,.34);
    box(g,"#0b8387",0,6.1,7.48,2.4,.74,.18);
    box(g,"#0b8387",0,6.1,7.5,.74,2.4,.18);
    for(const s of [-1,1]) for(let i=0;i<3;i++) box(g,"#366977",s*(2.85+i*1.72),6.1,7.44,1.56,1.89,.16);
    sign(g,place);
    return;
  }
  if(place) sign(g,place);
  for(const s of [-1,1]){
    box(g,"#f7f0dd",s*7.26,1.76,7.13,.34,3.54,.32);
    if(floors) box(g,"#f3eadc",s*7.32,4.25+floors*1.7,7,.28,floors*3.4,.28);
  }
  if(floors){
    const key=kind+"-"+floors;
    if(!upperWalls.has(key)){
      const map=facades[kind].clone();
      map.repeat.y=floors/(kind===1?10:4);
      map.needsUpdate=true;
      const emissiveMap=windowLights(kind,map.repeat.y);
      upperWalls.set(key,new T.MeshStandardMaterial({map,emissiveMap,emissive:0xffffff}));
    }
    const upper=upperWalls.get(key);
    box(g,upper,0,4.25+floors*1.7,0,15,floors*3.4,14);
    if(kind===1){
      for(const dx of [-5,-2.5,0,2.5,5]) box(g,metal,dx,4.25+floors*1.7,7.04,.073,floors*3.4,.15);
      for(let j=1;j<floors;j++) box(g,"#3b545d",0,4.25+j*3.4,7.04,15,.14,.18);
    } else for(let j=0;j<floors;j++){
      const y=4.42+j*3.4;
      for(const dx of [-4.6,4.6]){
        box(g,"#f3eadc",dx,y,7.51,3.86,.19,1.3);
        box(g,"#385868",dx,y+.43,8.07,3.72,.53,.09);
        if((j+kind+Math.sign(dx))%3===0){
          box(g,"#a95b37",dx,y+.71,8.17,1.43,.31,.32);
          box(g,"#567f45",dx,y+.978,8.18,1.52,.32,.38);
        }
        box(g,metal,dx,y+1.04,8.07,3.83,.07,.12);
        for(const s of [-1,1]) box(g,metal,dx+s*1.84,y+.55,8.06,.07,1,.08);
      }
    }
    box(g,"#f3eadc",0,height-.15,0,15.45,.36,14.45);
    box(g,"#99a5a9",-3,height+.55,2,3,1.1,2);
  }
  if(place===places[0] || place?.island){
    const roof = part(g,new T.ConeGeometry(1,1,4),"#945542",0,5.35,0,11.8,2.4,10.8);
    door.roof=roof.geometry;
    roof.rotation.y=pi/4;
    for(const dx of [-7,7]) box(g,"#fff8ed",dx,2,7.7,.32,4,.32);
  }
}

const trunk=new T.CylinderGeometry(.13,.21,1,10);
const bark=new T.MeshStandardMaterial({map:texture(128,c=>{
  c.fillStyle="#89644c";
  c.fillRect(0,0,128,128);
  for(let i=0;i<128;i+=8){
    c.fillStyle="#4a332b";
    c.fillRect(0,i,128,2);
    c.fillStyle="#be9370";
    c.fillRect(0,i+2,128,1);
  }
},2)});
function palm(root,x,z,h,leaf) {
  const tree = group(root,x,0,z);
  part(tree,trunk,bark,0,h/2,0,1,h,1).rotation.z=.055;
  solid(x,z,.4,.4,h);
  for(let i=0;i<11;i++){
    const angle=i*2.4;
    const frond=part(tree,leaf,i%2?"#39784b":"#639343",-.026*h,h,0,1,1,1);
    frond.rotation.order="YXZ";
    frond.rotation.y=angle;
    frond.rotation.x=i*.105-.4;
  }
}

function palmLeaf(){
  const points=[];
  for(let i=0;i<23;i++){
    const t=i/23, z=3.45*t, y=4*t-5.3*t*t;
    const width=.64*Math.sin(t*pi);
    for(const s of [-1,1]){
      points.push(0,y,z,s*width,y-.28,z+.4,0,y+.13-.42*t,z+.22);
      points.push(s*width,y-.28,z+.4,s*width*.94,y-.19,z+.27,0,y+.13-.42*t,z+.22);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geo.computeVertexNormals();
  for(const c of ["#39784b","#639343"]) material(c).side=T.DoubleSide;
  return geo;
}

function landmarks(root){
  const wheel=group(root,-208,13,-241);
  for(const s of [-1,1]){
    box(wheel,"#374862",s*3,-6,0,.68,14,.8).rotation.z=s*.46;
    part(wheel,new T.TorusGeometry(11,.18,8,64),"#f3d9c6",0,0,s*.7);
  }
  for(let i=0;i<16;i++){
    const angle=i*pi/8, x=Math.sin(angle)*11, y=Math.cos(angle)*11;
    box(wheel,"#c0d0e6",x/2,y/2,0,.11,11,.16).rotation.z=-angle;
    box(wheel,i%2?"#f0503b":"#42aacf",x,y-.45,0,1.8,1,1.9);
    box(wheel,"#293745",x,y+.38,0,1.65,.85,1.8);
    box(wheel,lights,x,y+.86,0,1.9,.12,2);
  }
  solid(-208,-241,22,2,24);
  for(let i=0;i<3;i++){
    const mast=group(root,-272+i*4-4,14,208);
    box(mast,"#dedee5",0,6,0,.23,12,.23);
    box(mast,lights,0,12,0,.35,.3,.35);
    for(let k=0;k<5;k++) box(mast,"#c53543",0,2*k,0,.26,.95,.26);
  }
  for(let i=-3;i<=3;i++){
    const boat=group(root,316,-.9,149+i*14);
    oval(boat,"#eee9df",0,0,0,5,1.15,1.55);
    box(boat,"#554334",0,5.3,0,.11,11,.11);
    const sail=new T.Shape();
    sail.moveTo(0,1);
    sail.lineTo(0,10.6);
    sail.lineTo(4,1);
    const cloth=material(i%2?"#fff1c8":"#e96442");
    cloth.side=T.DoubleSide;
    part(boat,new T.ShapeGeometry(sail),cloth,0,0,0).rotation.y=.8;
  }
}

const leafGeometry=palmLeaf();
function city(atlas,storeImage) {
  const shops = [0,1,2,3].map(i=>{
    const map=texture(1024,(c,n)=>{
      const h=storeImage.height/4;
      c.drawImage(storeImage,0,h*i+4,storeImage.width,h-8,0,0,n,n);
    });
    return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0x777777});
  });
  const root = new T.Group();
  const leaf = leafGeometry;
  const facades = [0,1,2,3].map(i=>texture(512,(c,n)=>{
    const w=atlas.width/2;
    c.drawImage(atlas,i%2*w+2,Math.floor(i/2)*w+2,w-4,w-4,0,0,n,n);
  }));
  lights = new T.MeshBasicMaterial();
  sea = surface("#168ba6",Math.round((worldSize+2400)/25));
  sea.envMap=environment;
  sea.roughness=.21;
  sea.bumpMap=texture(256,c=>{
    for(let i=0;i<1300;i++){
      c.fillStyle=i%3?"#868686":"#fff";
      c.fillRect(Math.random()*256,Math.random()*256,Math.random()*21,1);
    }
  },sea.map.repeat.x);
  sea.bumpMap.colorSpace=T.NoColorSpace;
  sea.bumpScale=.12;
  box(root,sea,0,-1.7,0,worldSize+2400,1,worldSize+2400).castShadow=false;
  transportLinks(root,facades,shops);
  box(root,surface("#d6ba88",42),0,-.7,0,2*edge+6,1.2,2*edge+6);
  box(root,surface("#484b51",72),0,-.09,0,2*edge-18,.18,2*edge-18);
  const wear=roadWear();
  const paving = surface("#bdb9ac",8,true);
  for(let x=-outer;x<=outer;x+=64){
    for(let z=-outer;z<=outer;z+=64){
      box(root,paving,x,.04,z,51,.1,51);
      streetBin(x+1,z+24);
      for(const side of [-1,1]){
        for(const y of [.42,.59,.76,.93]) box(root,"#a36840",x+side*22.2,y,z, .13,.135,3.1);
        for(const dx of [21.64,21.82,22]) box(root,"#b87e4c",x+side*dx,.48,z,.16,.1,3.1);
        for(const dz of [-1.23,1.23]) box(root,"#24363b",x+side*21.85,.29,z+dz,.47,.42,.13);
        box(root,"#dfd8bf",x+side*25.39,.097,z,.22,.077,51);
        box(root,"#dfd8bf",x,.097,z+side*25.39,51,.077,.22);
      }
      for(const dx of [-16,16]) for(const dz of [-16,16]){
        const bx=x+dx, bz=z+dz;
        const place=places.find(p=>p.x===bx && p.z===bz+7);
        if(place===places[9] || place===places[11] || (!place && ((bx*7+bz*3)%11===0 || (Math.abs(x)===outer && dx===16)))){
          if(rides.some(r=>r.model===tank && r.x===bx && r.z===bz)){
            box(root,"#76828a",bx,.1,bz,17,.03,17);
            for(const s of [-1,1]) box(root,"#ffbe56",bx+s*2.7,.125,bz,.14,.02,10);
            continue;
          }
          parks.push({x:bx,z:bz});
          box(root,"#74a154",bx,.1,bz,17,.03,17);
          for(const s of [-1,1]){
            box(root,"#d1b68c",bx,.13,bz,1.65,.018,17).rotation.y=s*pi/4;
            for(let j=0;j<7;j++){
              const px=bx+s*(4+j*.48),pz=bz-2.8+j*.9;
              oval(root,j%2?"#446d38":"#627f35",px,.44,pz,.9,.61,1.07);
              oval(root,j%2?"#f19d49":"#df637c",px,.99,pz,.4,.18,.46);
            }
          }
          for(const s of [-1,1]) palm(root,bx+s*5,bz,6,leaf);
        } else building(root,bx,bz,place,facades,shops);
      }
      for(const s of [-1,1]){
        palm(root,x+s*24,z+s*10,6+(x+z+320)%5,leaf);
        palm(root,x-s*8,z+s*24,7,leaf);
        const lampZ=x===outer && z===64 && s===1?68:z-s*12;
        box(root,"#424854",x+s*24,3,lampZ,.14,6,.14);
        box(root,"#424854",x+s*25.55,6,lampZ,3.2,.15,.19);
        box(root,lights,x+s*27,5.9,lampZ,1.1,.11,.46);
        lampLight(root,x+s*27,lampZ);
      }
    }
  }
  for(const r of roads){
    for(let t=-outer;t<=outer;t+=64){
      for(const turn of [0,pi/2]){
        const g=group(root,turn?r:t,.019,turn?t:r);
        g.rotation.y=turn;
        const tireMarks=part(g,decal,wear,0,-.012,0,51,13);
        tireMarks.rotation.x=-pi/2;
        tireMarks.castShadow=false;
        for(const s of [-1,1]){
          box(g,"#f4f1de",0,0,6*s,51,.015,.11);
          box(g,"#eeb753",0,0,.14*s,47,.015,.085);
          for(let j=-5;j<=5;j++) box(g,"#e8e4da",23*s,0,j,2.4,.02,.53);
        }
      }
    }
    for(const s of [-1,1]) palm(root,r+6,s*(edge-6),8,leaf);
  }
  streetServices(root);
  landmarks(root);
  buildIslands(root,facades,shops);
  batch(root);
  for(const p of places){
    const ring = new T.Mesh(new T.RingGeometry(1.1,1.28,40),new T.MeshBasicMaterial({color:p.color,side:T.DoubleSide}));
    ring.rotation.x=-pi/2;
    ring.position.set(p.x,.13,p.z+1.6);
    scene.add(ring);
  }
  beacon = part(scene,new T.ConeGeometry(.65,1.12,6),new T.MeshBasicMaterial({color:0xffba39}),0,3,0);
  beacon.rotation.x=pi;
  beacon.castShadow=false;
}

// Build a continuous surface through successive elliptical cross sections.
// Each row gives the longitudinal position, half-width, lower and upper edges.
function shell(rows,vertical=false,power=.52){
  const vertices=[],uv=[],indices=[];
  const sides=vertical?16:32;
  const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),power);
  rows.forEach(([axis,width,bottom,top],i)=>{
    for(let j=0;j<=sides;j++){
      const angle=2*pi*j/sides;
      const x=width*curve(Math.sin(angle));
      const height=(bottom+top+(top-bottom)*curve(Math.cos(angle)))/2;
      if(vertical) vertices.push(x,axis,height);
      else vertices.push(x,height,axis);
      uv.push(j/sides,i/(rows.length-1));
      if(i && j){
        const a=i*(sides+1)+j, b=a-sides-1;
        if(vertical) indices.push(b-1,b,a,a,a-1,b-1);
        else indices.push(b-1,a-1,a,a,b,b-1);
      }
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const chassis=shell([
  [-2.32,0,.49,.5],[-2.31,.61,.32,.6],[-2.24,.88,.22,.71],[-2.07,.97,.18,.79],
  [-1.52,1.015,.17,.91],[-1.16,.997,.17,.94],[-.85,.961,.17,.93],
  [-.15,.95,.16,.905],[.61,.979,.16,.93],[1.23,1.035,.17,1.01],
  [1.71,1.02,.18,1.015],[2.12,.96,.21,.97],[2.23,.87,.28,.91],
  [2.26,.69,.34,.82],[2.27,0,.56,.58]
],false,.36);
const windshield=shell([
  [-1.26,.78,.74,.85],[-1.08,.87,.759,.95],[-.39,.803,.79,1.353],
  [-.2,.793,.8,1.412],[.45,.82,.83,1.41],[.75,.846,.84,1.365],
  [1.58,.87,.86,.985],[1.72,.8,.82,.9]
],false,.56);
const roof=shell([
  [-.38,.67,1.29,1.36],[-.25,.737,1.31,1.43],[.38,.742,1.33,1.45],
  [.7,.73,1.305,1.405],[.86,.655,1.24,1.33]
]);
const tire=new T.CylinderGeometry(1,1,1,32);
const rim=new T.TorusGeometry(.255,.018,8,32);
const rubber=new T.TorusGeometry(.302,.062,10,32);
const redLamp=new T.MeshBasicMaterial({color:0xff2621});
const whiteLamp=new T.MeshBasicMaterial({color:0xfff6df});
const metal=new T.MeshStandardMaterial({color:0xbac0c9,metalness:.63,roughness:.27});
let plate,windows;

function car(color,police=false,style=0) {
  const g=group(scene);
  const body=new T.MeshPhysicalMaterial({color,envMap:reflections,envMapIntensity:1.75,roughness:.23,metalness:.4,clearcoat:1,clearcoatRoughness:.08});
  const black="#11151d";
  if(!windows){
    windows=new T.MeshStandardMaterial({color:"#354960",envMap:reflections,envMapIntensity:1.55,roughness:.09,metalness:.72});
    metal.envMap=environment;
    plate=new T.MeshBasicMaterial({map:texture(256,c=>{
      c.fillStyle="#fff6d8";
      c.fillRect(0,0,256,256);
      c.fillStyle="#172238";
      c.scale(1,2.4);
      c.font="bold 60px Arial";
      c.fillText("CV  742",20,76,216);
    })});
  }
  g.userData={body,wheels:[],flash:[]};
  contactShadow(g,1.72,3.2);
  part(g,chassis,body,0,0,0);
  const cabin=group(g);
  if(style===1 || police) cabin.scale.set(1,1.065,1.12);
  part(cabin,windshield,windows,0,0,0);
  part(cabin,roof,police?black:body,0,0,0);
  box(g,black,0,.59,2.254,1.61,.28,.05);
  box(g,plate,0,.575,2.29,.49,.17,.02);
  box(g,black,0,.282,2.18,1.65,.105,.15);
  box(g,black,0,.4,-2.305,1.23,.2,.04);
  for(const y of [.35,.42,.49]) box(g,metal,0,y,-2.334,1.16,.014,.025);
  box(g,plate,0,.424,-2.357,.46,.14,.02);
  box(g,redLamp,0,.735,2.283,.73,.021,.022);
  box(g,metal,0,.817,2.253,.16,.055,.034);
  box(g,black,0,.234,-2.24,1.7,.058,.15);
  for(const s of [-1,1]){
    const pillar=box(cabin,body,s*.767,1.12,-.726,.068,.081,.955);
    pillar.rotation.set(-.56,-s*.145,0);
    box(cabin,black,s*.81,1.1,.38,.045,.53,.093).rotation.z=s*.147;
    const rear=box(cabin,body,s*.777,1.137,1.116,.122,.14,1.045);
    rear.rotation.set(.45,s*.15,0);
    box(g,black,s*.957,.277,0,.049,.119,1.97);
    box(g,metal,s*.958,.799,.38,.033,.036,.19);
    box(g,metal,s*.965,.313,0,.034,.027,1.94);
    box(g,whiteLamp,s*.86,.637,-2.22,.043,.117,.05);
    box(g,redLamp,s*.87,.37,2.17,.155,.037,.04);
    oval(g,body,s*.997,1,-.69,.144,.064,.109);
    oval(g,windows,s*1.013,1,-.633,.113,.048,.077);
    box(g,black,s*.65,.64,-2.257,.57,.157,.052).rotation.y=-s*.32;
    box(g,whiteLamp,s*.65,.653,-2.29,.51,.063,.042).rotation.y=-s*.32;
    box(g,black,s*.621,.717,2.244,.59,.185,.07).rotation.y=s*.14;
    for(const y of [.683,.751]){
      box(g,redLamp,s*.628,y,2.285,.547,.038,.034).rotation.y=s*.14;
    }
    for(const d of [.57,.735]){
      part(g,tire,metal,s*d,.307,2.227,.079,.185,.079).rotation.x=pi/2;
      part(g,tire,black,s*d,.307,2.322,.062,.015,.062).rotation.x=pi/2;
    }
    for(const z of [-1.44,1.44]){
      const hub=group(g,s*1.003,.37,z);
      hub.rotation.y=s*pi/2;
      part(hub,tire,"#101217",0,0,-.074,.373,.227,.373).rotation.x=pi/2;
      part(hub,rubber,"#181920",0,0,.014);
      part(hub,rim,metal,0,0,.049);
      const wheel=group(hub,0,0,.05);
      for(let j=0;j<5;j++) box(wheel,metal,0,0,0,.029,.49,.022).rotation.z=j*pi/5;
      part(wheel,tire,black,0,0,.014,.073,.04,.073).rotation.x=pi/2;
      g.userData.wheels.push({wheel,s});
    }
    if(police){
      const lamp=new T.MeshBasicMaterial();
      box(g,lamp,s*.32,1.63,0,.63,.15,.32);
      box(g,black,s*.97,.588,0,.03,.44,1.8);
      g.userData.flash.push(lamp);
    } else if(style===0){
      box(g,black,s*.62,1.067,1.96,.07,.217,.22);
    }
  }
  if(!police && style===0){
    box(g,body,0,1.178,1.965,1.914,.064,.28).rotation.x=.075;
    box(g,redLamp,0,1.17,2.114,.69,.024,.021);
  }
  if(style===2) g.scale.set(.93,.98,.85);
  return g;
}

function roll(g,meters){
  for(const {wheel,s} of g.userData.wheels) wheel.rotation.z+=s*meters/.37;
}

let shade;
function contactShadow(g,w,d){
  if(!shade){
    const map=texture(128,c=>{
      const gradient=c.createRadialGradient(64,64,5,64,64,64);
      gradient.addColorStop(0,"#000b");
      gradient.addColorStop(.52,"#0007");
      gradient.addColorStop(1,"#0000");
      c.fillStyle=gradient;
      c.fillRect(0,0,128,128);
    });
    shade=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  }
  const shadow=part(g,new T.PlaneGeometry(2*w,2*d),shade,0,.046,0);
  shadow.rotation.x=-pi/2;
  shadow.castShadow=false;
}

const torso=shell([
  [.88,.174,-.135,.139],[.92,.201,-.14,.152],[.951,.192,-.133,.148],
  [1,.19,-.129,.135],[1.05,.184,-.117,.13],[1.15,.183,-.128,.128],
  [1.32,.224,-.15,.132],[1.397,.24,-.141,.112],[1.448,.214,-.106,.094],
  [1.49,.112,-.083,.076],[1.497,.073,-.074,.07]
],true,.8);
const face=shell([
  [1.532,.044,-.125,-.04],[1.56,.078,-.14,.051],[1.61,.099,-.145,.097],
  [1.676,.116,-.143,.121],[1.737,.113,-.128,.127],[1.81,.088,-.078,.098],
  [1.835,0,0,0]
],true,.88);
const thigh=shell([
  [-.482,.071,-.071,.078],[-.441,.081,-.089,.084],[-.392,.08,-.09,.076],
  [-.343,.088,-.087,.079],[-.182,.096,-.118,.104],[-.061,.108,-.126,.123],
  [.033,.098,-.11,.105]
],true,.87);
const calf=shell([
  [-.396,.065,-.068,.068],[-.36,.068,-.067,.072],[-.335,.06,-.063,.068],
  [-.16,.077,-.064,.098],[-.088,.078,-.075,.086],[.01,.074,-.073,.078]
],true,.85);
const sleeve=shell([
  [-.309,.065,-.067,.065],[-.286,.073,-.082,.071],[-.151,.083,-.087,.082],
  [-.027,.085,-.093,.079],[.035,.069,-.079,.062],[.062,.019,-.053,.03]
],true,.94);
const forearm=shell([
  [-.272,.04,-.04,.04],[-.214,.045,-.044,.045],[-.121,.056,-.052,.06],
  [-.056,.065,-.064,.069],[.034,.058,-.064,.061]
],true,.96);
let tropicalPrint;
function shirtPrint(){
  if(!tropicalPrint) tropicalPrint=texture(512,(c,n)=>{
    c.fillStyle="#aaaeb6";c.fillRect(0,0,n,n);
    c.fillStyle="#faf6dc";
    for(let i=0;i<38;i++){
      c.save();
      c.translate(i*137%n,i*311%n);
      c.rotate(i*2.39);
      for(let j=0;j<7;j++){
        for(const s of [-1,1]){
          c.beginPath();
          c.ellipse(s*(12-j),j*8,3,21-j,s*.61,0,2*pi);
          c.fill();
        }
      }
      c.restore();
    }
  });
  return tropicalPrint;
}

function person(index,shirt,officer=false) {
  const g=group(scene);
  const skin=profiles[index].skin;
  const printed=index===0 && !officer;
  const clothes=new T.MeshStandardMaterial({color:shirt,map:printed?shirtPrint():null});
  const dark=officer?"#142336":index===1?"#242432":"#293448", hair="#251b1b";
  const jacket=part(g,torso,clothes,0,0,0);
  if(index===1) jacket.scale.x=.89;
  oval(g,dark,0,.892,0,.195,.122,.136);
  contactShadow(g,.46,.48);
  oval(g,skin,0,1.518,0,.068,.107,.076);
  part(g,face,skin,0,0,0);
  oval(g,hair,0,1.782,.011,.126,.086,.146);
  oval(g,hair,0,1.718,.077,.113,.123,.075);
  if(officer){
    oval(g,dark,0,1.802,0,.144,.073,.157);
    oval(g,dark,0,1.763,-.138,.118,.016,.104);
    box(g,"#131c27",0,1.274,.108,.379,.297,.091);
    box(g,"#fff4cf",0,1.327,.158,.23,.043,.012);
    box(g,"#deb954",.111,1.35,-.131,.046,.062,.025);
  } else if(index===1){
    oval(g,hair,0,1.79,.138,.074,.07,.111);
    oval(g,hair,0,1.604,.197,.068,.23,.064).rotation.x=-.22;
    box(g,"#efe3c4",0,1.22,-.144,.012,.435,.009);
  } else if(index===2){
    oval(g,clothes,0,1.391,.12,.193,.139,.108);
    for(let i=0;i<16;i++) oval(g,hair,.092*Math.sin(i),1.812,.104*Math.cos(i),.047,.063,.05);
  } else {
    oval(g,"#fff2dc",0,1.328,-.111,.087,.169,.049);
    box(g,dark,0,1.687,-.15,.057,.011,.012);
  }
  for(const s of [-1,1]){
    oval(g,skin,s*.112,1.659,0,.023,.039,.025);
    oval(g,"#efe7dc",s*.047,1.675,-.134,.024,.01,.009);
    oval(g,hair,s*.047,1.675,-.142,.009,.01,.008);
    oval(g,hair,s*.05,1.7,-.134,.031,.006,.008);
    if(printed) oval(g,windows,s*.058,1.679,-.141,.058,.039,.019);
    if(index===1) oval(g,metal,s*.121,1.62,0,.014,.026,.015);
    if(index===2) box(g,"#eedac7",s*.049,1.346,-.151,.009,.192,.009);
  }
  oval(g,skin,0,1.645,-.142,.02,.034,.021);
  oval(g,"#864239",0,1.597,-.143,.034,.006,.007);
  const limbs=[];
  for(const s of [-1,1]){
    const leg=group(g,.099*s,.911,0);
    part(leg,thigh,dark,0,0,0);
    const shin=group(leg,0,-.441,0);
    part(shin,calf,dark,0,0,0);
    oval(shin,"#eee9df",0,-.394,-.051,.081,.064,.147);
    oval(shin,"#b6b4af",0,-.44,-.051,.084,.026,.15);
    box(shin,dark,s*.075,-.391,-.041,.014,.021,.104).rotation.x=.26;
    const arm=group(g,(index===1 ? .203 : .227)*s,1.38,0);
    arm.rotation.z=s*.094;
    part(arm,sleeve,clothes,0,0,0);
    const elbow=group(arm,0,-.287,0);
    part(elbow,forearm,printed || officer?skin:clothes,0,0,0);
    oval(elbow,skin,0,-.317,0,.045,.086,.054);
    oval(elbow,skin,-s*.029,-.302,-.039,.019,.045,.021);
    if(s===1) part(elbow,tire,metal,0,-.234,0,.052,.043,.053);
    limbs.push({leg,arm,elbow,shin,s});
  }
  g.userData={limbs,clothes,jacket};
  return g;
}

function stride(g,phase,power,punch=0){
  g.userData.jacket.rotation.y=Math.sin(phase)*power*.1+punch*.27;
  for(const {leg,arm,elbow,shin,s} of g.userData.limbs){
    const swing=Math.sin(phase)*power*s;
    leg.rotation.x=swing*.72;
    arm.rotation.x=-swing*.61-.11;
    elbow.rotation.x=.29+power*.56;
    shin.rotation.x=-Math.max(0,Math.cos(phase)*s)*power*.88;
    if(punch && s===-1){
      arm.rotation.x=1.48*punch;
      elbow.rotation.x=.25+Math.sin(pi*punch)*1.18;
    }
  }
}

function populate(){
  for(let i=0;i<roads.length*4;i++){
    const lane=roads[i%roads.length];
    const dir=i<roads.length*2?1:-1;
    const mesh=car(["#d5e0e6","#436782","#d7a747","#753532","#283547"][i%5],false,i%3);
    traffic.push({mesh,originalHeight:mesh.scale.y,lane,dir,horizontal:Math.floor(i/roads.length)%2===0,t:(i*131)%(edge*2-12)-edge+6,speed:7+i%5});
  }
  const shirts=["#3b5978","#eebca7","#f2eedf","#393744","#b4384d","#629561","#e6a438"];
  for(let i=0;i<blocks*blocks;i++) for(let j=0;j<3;j++){
    const mesh=person((i+j)%3,shirts[(i+2*j)%shirts.length]);
    mesh.scale.setScalar(.93+((i+j)%5)*.035);
    walkers.push({mesh,x:i%blocks*64-outer,z:Math.floor(i/blocks)*64-outer,t:(i*39+j*62)%192,down:0});
  }
}
function animateCity(dt,pos){
  for(const bin of bins) bin.mesh.visible=distance(bin,pos)<100;
  for(const a of traffic){
    if(a.taken) continue;
    if(a.damage){skid(a,dt);continue}
    const offset=a.lane+(a.horizontal?1:-1)*a.dir*3;
    const ahead=p=>a.dir*((a.horizontal?p.x:p.z)-a.t);
    const inLane=p=>ahead(p)>0 && ahead(p)<5.2 && Math.abs((a.horizontal?p.z:p.x)-offset)<2;
    if(a.stop>0) a.stop-=dt;
    if(a.forced>0) a.forced-=dt;
    a.stopped=a.stop>0 || inLane(pos) || rides.some(r=>!r.pos.stored && inLane(r.pos)) || traffic.some(b=>{
      if(b===a || b.taken) return false;
      const p=b.mesh.position;
      if(b.damage || a.horizontal===b.horizontal) return inLane(p);
      if(a.horizontal) return false;
      return ahead(p)>3.8 && ahead(p)<5.4 && Math.abs(p.x-offset)<7;
    });
    const travel=a.stopped?0:a.speed*dt;
    a.t+=a.dir*travel;
    if(Math.abs(a.t)>edge-3) a.t=-a.dir*(edge-3);
    a.mesh.position.set(a.horizontal?a.t:offset,0,a.horizontal?offset:a.t);
    a.mesh.rotation.y=a.horizontal ? -pi/2*a.dir : a.dir>0 ? pi : 0;
    a.mesh.visible=distance(a.mesh.position,pos)<102;
    if(a.mesh.visible) roll(a.mesh,travel);
  }
  for(const a of walkers){
    if(a.down>0){
      a.down=Math.max(0,a.down-dt);
      const fall=Math.min(1,(3-a.down)*4,a.down*2);
      a.mesh.rotation.x=-fall*pi*.49;
      a.mesh.position.y=.1+.12*fall;
      if(a.down>0) continue;
    }
    a.t=(a.t+dt*1.35)%192;
    const side=Math.floor(a.t/48), t=a.t%48-24;
    const x=a.x+[t,24,-t,-24][side],z=a.z+[-24,t,24,-t][side];
    a.mesh.position.set(x,.1,z);
    a.mesh.rotation.y=-pi/2-side*pi/2;
    a.mesh.visible=distance(a.mesh.position,pos)<44;
    if(a.mesh.visible) stride(a.mesh,a.t*4,.48);
  }
}

function resize(){
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  if(renderer) renderer.setSize(innerWidth,innerHeight);
}
window.addEventListener("resize",resize);
async function buildWorld(){
  if(renderer) return;
  const img = new Image();
  img.src=facadeAtlas;
  const horizon = new Image();
  horizon.src=panorama;
  const storeImage=new Image();
  storeImage.src=shopAtlas;
  await Promise.all([img.decode(),horizon.decode(),storeImage.decode()]);
  environment=new T.Texture(horizon);
  environment.colorSpace=T.SRGBColorSpace;
  environment.mapping=T.EquirectangularReflectionMapping;
  environment.needsUpdate=true;
  reflections=streetReflections(horizon,img);
  renderer = new T.WebGLRenderer({canvas:document.querySelector("#world"),antialias:!touchMode});
  renderer.setPixelRatio(Math.min(touchMode?clamp(Math.sqrt(650000/(innerWidth*innerHeight)),1,1.4):1.35,devicePixelRatio));
  renderer.shadowMap.enabled=shadows;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  resize();
  setupPicture();
  makeSky();
  city(img,storeImage);
  populate();
}

function follow(pos,yaw,pitch,driving){
  const length=room?3.2:driving?currentVehicle().view:4.7;
  const high=driving?currentVehicle().height:1.06;
  const target=new T.Vector3(pos.x,high+(pos.y||0),pos.z);
  if(room?.goods || room?.garage || room?.showroom){
    target.x+=.6*Math.cos(yaw);
    target.z-=.6*Math.sin(yaw);
  }
  const offset=new T.Vector3(Math.sin(yaw),Math.tan(pitch),Math.cos(yaw));
  let arm=length;
  for(let d=.25;d<length;d+=.22){
    const x=target.x+offset.x*d,z=target.z+offset.z*d;
    if(room ? roomBlocked(x,z) : blocked(x,z,.15,target.y+offset.y*d)){
      arm=Math.max(.15,d-.24);
      break;
    }
  }
  if(!driving && arm<2.1){
    player.visible=false;
    camera.position.set(pos.x,target.y+.57,pos.z);
    camera.lookAt(camera.position.clone().sub(offset));
    return;
  }
  camera.position.copy(target).addScaledVector(offset,arm);
  camera.lookAt(target);
}
