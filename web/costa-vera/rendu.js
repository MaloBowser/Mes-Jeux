"use strict";

let picture;
function setupPicture(){
  if(!renderer.capabilities.isWebGL2) return;
  const frame=new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    colorSpace:T.SRGBColorSpace,
    samples:touchMode?0:Math.min(2,renderer.capabilities.maxSamples)
  });
  const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const pixel=new T.Vector2();
  const shader=new T.ShaderMaterial({
    defines:{GLOW_SAMPLES:touchMode?4:8},
    depthTest:false,depthWrite:false,
    uniforms:{frameColor:{value:frame.texture},depth:{value:frame.depthTexture},pixel:{value:pixel},
      clip:{value:new T.Vector2(camera.near,camera.far)}},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D frameColor,depth;
      uniform vec2 pixel,clip;
      varying vec2 coord;
      float distanceAt(vec2 p){
        float d=texture2D(depth,p).x;
        return clip.x/(1.-d*(1.-clip.x/clip.y));
      }
      // Opposite samples cancel the slope of a flat surface.
      float slope(vec2 p,float z,float radius){
        float dz=(z-distanceAt(p))/radius;
        return clamp(dz,-1.,1.)*(1.-smoothstep(1.2,3.8,abs(dz)));
      }
      float crease(vec2 stepUV,float z,float radius){
        float s=slope(coord+stepUV,z,radius)+slope(coord-stepUV,z,radius);
        return max(s-.05,0.);
      }
      void main(){
        vec3 col=texture2D(frameColor,coord).rgb;
        float z=distanceAt(coord);
        if(z<75.){
          float radius=clamp(z*.024,.06,.65);
          vec2 stride=vec2(pixel.x/pixel.y,1.)*radius/z*.72;
          float shade=crease(stride*vec2(1.,0.),z,radius)+crease(stride*vec2(0.,1.),z,radius);
          shade+=crease(stride*vec2(.55,.55),z,radius)+crease(stride*vec2(.55,-.55),z,radius);
          col*=1.-min(.46,shade*.155)*(1.-smoothstep(35.,75.,z));
        }
        vec3 glow=vec3(0.);
        for(int i=0;i<GLOW_SAMPLES;i++){
          float a=float(i)*2.4;
          vec2 d=vec2(cos(a),sin(a))*pixel*(2.+float(i)*1.3);
          vec3 sampleColor=texture2D(frameColor,coord+d).rgb;
          glow+=max(sampleColor-.5,0.);
        }
        col+=glow*(.32/float(GLOW_SAMPLES));
        float lum=dot(col,vec3(.2126,.7152,.0722));
        col=mix(vec3(lum),col,1.08);
        col=col*(1.12*col+.49)/(col+.55);
        col*=1.-.52*dot(coord-.5,coord-.5);
        gl_FragColor=vec4(max(col,0.),1.);
        #include <colorspace_fragment>
      }`
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
  picture={screen,eye,frame,pixel};
}
function drawWorld(world){
  if(!picture) return renderer.render(world,camera);
  const {screen,eye,frame,pixel}=picture;
  const {width,height}=renderer.domElement;
  frame.setSize(width,height);
  pixel.set(1/width,1/height);
  renderer.setRenderTarget(frame);
  renderer.render(world,camera);
  renderer.setRenderTarget(null);
  renderer.render(screen,eye);
}

const decal=new T.PlaneGeometry(1,1);
function streetReflections(horizon,atlas){
  const map=texture(1024,(c,n)=>{
    c.drawImage(horizon,0,0,n,n);
    const tile=atlas.width/2;
    for(let i=0;i<16;i++){
      if(i%4===0) continue;
      const height=[0,195,338,246][i%4];
      c.drawImage(atlas,i%2*tile,Math.floor(i/2)%2*tile,tile,tile,
        i*64,n/2-height,64,height);
    }
    c.fillStyle="#242731";
    c.fillRect(0,n/2,n,n/2);
  });
  map.mapping=T.EquirectangularReflectionMapping;
  return map;
}

function roadWear(){
  const map=texture(1024,c=>{
    for(const s of [-1,1]){
      c.save();
      c.translate(512,512);
      c.scale(1,s);
      for(const lane of [174,322,502]){
        const shade=c.createLinearGradient(0,lane-70,0,lane+70);
        shade.addColorStop(0,"#080e1900");
        shade.addColorStop(.5,"#080e1952");
        shade.addColorStop(1,"#080e1900");
        c.fillStyle=shade;
        c.fillRect(-512,lane-70,1024,140);
      }
      for(let i=0;i<500;i++){
        c.fillStyle=i%3?"#080f2011":"#ecddc10c";
        c.fillRect(Math.random()*1024-512,Math.random()*512,Math.random()*50,Math.random()*5+1);
      }
      for(let x=-325;x<400;x+=650){
        c.fillStyle="#151c27";
        c.fillRect(x,476,21,32);
        c.fillStyle="#727881";
        for(let j=1;j<21;j+=3)c.fillRect(x+j,478,1,28);
      }
      c.restore();
    }
  });
  return new T.MeshStandardMaterial({map,transparent:true,depthWrite:false});
}

function windowLights(kind,repeat){
  const count=kind===1?10:4;
  const cols=kind===1?6:4;
  const map=texture(256,(c,n)=>{
    c.fillStyle="#000";
    c.fillRect(0,0,n,n);
    c.scale(n/cols,n/count);
    for(let i=0;i<cols;i++) for(let j=0;j<count;j++){
      if(Math.random()<.58)continue;
      c.fillStyle=["#ffb566","#94c8fb","#ffe3ae","#dd9258"][(i+j*3)%4];
      c.globalAlpha=.35+Math.random()*.65;
      const margin=kind===1?.04:.17;
      for(let k=0;k<2;k++) c.fillRect(i+margin+k*(.52-margin),j+margin,.48-margin,.94-2*margin);
    }
  });
  map.repeat.y=repeat;
  return map;
}

const falloff=texture(128,c=>{
  const fade=c.createRadialGradient(64,64,0,64,64,64);
  fade.addColorStop(0,"#ffffffff");
  fade.addColorStop(.36,"#ffffff82");
  fade.addColorStop(1,"#ffffff00");
  c.fillStyle=fade;
  c.fillRect(0,0,128,128);
});
const pool=new T.MeshBasicMaterial({map:falloff,color:0xffb76b,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
const halo=pool.clone();
halo.side=T.DoubleSide;
function lampLight(root,x,z){
  const patch=part(root,decal,pool,x,.14,z,15,19);
  patch.rotation.x=-pi/2;
  patch.castShadow=false;
  for(const angle of [0,pi/2]){
    const bulb=part(root,decal,halo,x,5.86,z,3.8,3.8);
    bulb.rotation.y=angle;
    bulb.castShadow=false;
  }
}

