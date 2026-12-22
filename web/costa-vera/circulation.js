"use strict";

let shotDelay=0,viewMode=0;
let trial=null;
const targets=[];
function startTrial(){
  const id=rides.findIndex(r=>r.model===tank);
  const r=rides[id];
  trial={ride:game.ride,pos:r.pos,yaw,pitch,shotDelay};
  game.ride=id;game.driving=true;
  r.pos={x:32,z:480,angle:0,fuel:100};
  speed=yaw=viewMode=shotDelay=lookDelay=0;
  pitch=.23;
  if(!targets.length){
    for(const dx of [-5,0,5]){
      const target=group(scene,32+dx,8.9,dx?451:459);
      box(target,metal,0,-1.2,0,.2,2,.2);
      for(let j=0;j<4;j++){
        const radius=1.55-j*.39;
        part(target,tire,j%2?"#ef4e2e":"#fff2dc",0,0,j*.06,radius,.1,radius).rotation.x=pi/2;
      }
      targets.push(target);
    }
  }
  for(const t of targets) t.visible=true;
  $("hud").classList.add("trial");
  dismiss();updateHud();
  notify("Oriente le char · "+(touchMode?"Joystick et Tir":"Q / D et T"));
}
function endTrial(){
  for(const t of targets) t.visible=false;
  for(const s of shots.splice(0)){
    scene.remove(s.ball);s.ball.material.dispose();
  }
  currentVehicle().pos=trial.pos;
  game.driving=false;game.ride=trial.ride;
  yaw=trial.yaw;pitch=trial.pitch;shotDelay=trial.shotDelay;
  trial=null;viewMode=0;
  $("hud").classList.remove("trial");
  releaseTouches();updateHud();
  notify("Fin de l’essai");
}
function aimTrial(dt){
  const turn=down("d","arrowright")-down("q","a","arrowleft") || stick.x;
  transport().angle=clamp(transport().angle-turn*dt*.36,-.4,.4);
  yaw=transport().angle;
  projectiles(dt);
}
const shots=[],sparks=[];
const isTank=()=>game.driving && currentVehicle().model===tank;
function changeView(){
  if(!game.driving) return;
  viewMode=(viewMode+1)%3;
  yaw=transport().angle;lookDelay=0;
  notify(["Vue extérieure","Poste de conduite","Vue du dessus"][viewMode]);
}
function cameraView(){
  const mode=game.driving?viewMode:0;
  const r=currentVehicle();
  if(mode===1) r.mesh.visible=false;
  $("cab").hidden=mode!==1;
  if(!mode){
    follow(game.driving?r.mesh.position:player.position,yaw,pitch,game.driving);
    return;
  }
  const p=r.mesh.position,angle=r.pos.angle;
  const top=mode===2;
  const height=top?r.view*2:r.height+.37;
  const offset=top?r.view*.48:0;
  camera.position.set(p.x+Math.sin(angle)*offset,p.y+height,p.z+Math.cos(angle)*offset);
  camera.rotation.order="YXZ";
  camera.rotation.set(top?-1.27:-.095,angle,0);
  if(!top) drawCockpit();
}
function drawCockpit(){
  const c=$("cab").getContext("2d");
  const w=innerWidth,h=innerHeight;
  if(c.canvas.width!==w || c.canvas.height!==h){
    c.canvas.width=w;c.canvas.height=h;
  }
  c.clearRect(0,0,w,h);
  c.save();
  c.scale(w/1000,h/560);
  c.fillStyle="#101620";
  c.beginPath();
  c.moveTo(0,0);c.lineTo(42,0);c.lineTo(97,412);c.lineTo(903,412);
  c.lineTo(958,0);c.lineTo(1000,0);c.lineTo(1000,560);c.lineTo(0,560);
  c.fill();
  c.fillStyle="#394553";
  c.fillRect(0,410,1000,14);
  c.restore();
  c.save();
  c.translate(w*.5,h*.88);
  const scale=Math.min(w/670,h/480);
  c.scale(scale,scale);
  c.fillStyle="#050d17";c.fillRect(-145,-51,290,102);
  c.textAlign="center";
  c.fillStyle="#8cf4eb";c.font="bold 23px monospace";
  c.fillText(Math.round(Math.abs(speed)*3.6)+" km/h",0,-9);
  c.font="16px monospace";
  c.fillText(currentVehicle().name.toUpperCase()+" · "+Math.ceil(transport().fuel)+" %",0,17);
  for(let i=0;i<10;i++){
    c.fillStyle=i*10<transport().fuel?"#58debc":"#324452";
    c.fillRect(-95+i*19,29,15,5);
  }
  if(!isTank() && currentVehicle().model!==plane && w>h){
    c.strokeStyle="#282e39";c.lineWidth=24;
    c.beginPath();c.arc(-286,82,125,0,2*pi);c.stroke();
  }
  c.restore();
}
function impact(p,color){
  const flash=oval(scene,new T.MeshBasicMaterial({color}),p.x,p.y+.8,p.z,.42,.42,.42);
  sparks.push({flash,time:.36});
}
function wreck(a,dx,dz,force,crushed=false){
  if(a.damage?.crushed) return;
  const p=a.mesh.position;
  impact(p,"#ff9b28");
  a.damage={dx:dx*force,dz:dz*force,life:9,crushed};
  if(crushed) a.mesh.scale.y=.26;
  a.mesh.rotation.z=crushed ? .07 : .15;
}
function skid(a,dt){
  const hit=a.damage,p=a.mesh.position;
  hit.life-=dt;
  const x=p.x+hit.dx*dt,z=p.z+hit.dz*dt;
  if(!blocked(x,z,1.55)){
    p.x=x;p.z=z;
    a.mesh.rotation.y+=dt*(hit.dx+hit.dz)*.12;
  }
  const drag=Math.exp(-2.2*dt);
  hit.dx*=drag;hit.dz*=drag;
  const momentum=Math.hypot(hit.dx,hit.dz);
  if(momentum>2){
    for(const other of traffic){
      if(other===a || other.taken || other.damage || distance(p,other.mesh.position)>3.65) continue;
      wreck(other,hit.dx/momentum,hit.dz/momentum,momentum*.76);
      hit.dx*=-.2;hit.dz*=-.2;
      break;
    }
  }
  if(hit.life<=0){
    a.damage=null;
    a.mesh.scale.y=a.originalHeight;
    a.mesh.rotation.z=0;
    a.t=-a.dir*(edge-4);
  }
}
function crushRide(r){
  r.crushed=9;
  r.originalHeight=r.mesh.scale.y;
  r.mesh.scale.y=.26;
  impact(r.mesh.position,"#ff9b28");
}
function hitPatrol(p,radius,heavy){
  const cop=pursuit[0];
  if(!cop) return false;
  const officer=cop.officer;
  const hitOfficer=officer.visible && !cop.stumble && distance(officer.position,p)<radius+.5;
  const hitCar=heavy && !cop.wrecked && distance(cop,p)<radius+1.9;
  if(!hitCar && !hitOfficer) return false;
  const occupied=!officer.visible;
  if(hitCar){
    cop.wrecked=true;
    cop.mesh.scale.y=.26;
    impact(cop.mesh.position,"#ff9b28");
    if(occupied){
      leavePatrol(cop);
      if(!officer.visible){
        officer.position.set(cop.x,.1,cop.z);
        officer.visible=true;
      }
    }
  }
  if(hitOfficer || occupied){
    cop.stumble=5;
    caught=0;
  }
  alarm(hitCar?"Patrouille immobilisée":"Policier étourdi");
  return true;
}
function tankImpact(p,radius,shot=null){
  let hit=false;
  for(const panel of panels){
    if(panel.open) continue;
    const dx=Math.abs(p.x-panel.x),dz=Math.abs(p.z-panel.z);
    const across=panel.alongX?dz:dx;
    const along=panel.alongX?dx:dz;
    if(across>radius || along>panel.width/2+radius) continue;
    breakFence(panel);
    hit=true;
    if(shot) break;
  }
  if(hit){
    alarm("Clôture brisée");
    if(shot) return true;
  }
  for(const bin of bins){
    if(bin.broken || distance(p,bin)>radius+.41) continue;
    flattenBin(bin);
    game.brokenBins.push(bin.id);
    impact(bin.mesh.position,"#ffbb54");
    if(shot) return true;
  }
  if(shot){
    const parked=rides.find(r=>!r.pos.stored && r!==shot.source && !r.crushed && distance(p,r.pos)<r.radius+radius);
    if(parked){
      crushRide(parked);
      alarm("Véhicule détruit");
      return true;
    }
  }
  if(hitPatrol(p,radius,true) && shot) return true;
  for(const g of guards){
    if(!g.mesh.visible || g.down || distance(p,g)>radius+.4) continue;
    guardHit(g);
    if(shot) return true;
  }
  if(driverOnFoot?.visible && !driverDown && distance(p,driverOnFoot.position)<radius+.4){
    driverDown=3;
    alarm("Conducteur étourdi");
    if(shot) return true;
  }
  for(const a of walkers){
    if(a.down || !a.mesh.visible || distance(p,a.mesh.position)>radius+.4) continue;
    a.down=3;
    alarm("Piéton touché");
    if(shot) return true;
  }
  return false;
}
function trafficHit(v,x,z){
  for(const r of rides){
    if(r.pos.stored || r.pos===v || r.model===boat || r.crushed) continue;
    const gap=distance(r.pos,{x,z});
    if(gap>r.radius+1.6 || gap>=distance(r.pos,v)) continue;
    if(!isTank()){
      if(Math.abs(speed)>4) impact(r.mesh.position,"#ff9b28");
      return true;
    }
    crushRide(r);
    speed*=.83;
  }
  for(const a of traffic){
    const gap=distance(a.mesh.position,{x,z});
    if(a.taken || gap>3.45 || a.damage?.crushed || gap>=distance(a.mesh.position,v)) continue;
    const sign=Math.sign(speed);
    if(isTank() || Math.abs(speed)>4){
      wreck(a,-sign*Math.sin(v.angle),-sign*Math.cos(v.angle),isTank()?2:Math.min(31,Math.abs(speed)*.85),isTank());
    }
    if(isTank()){speed*=.83;continue}
    return true;
  }
  return false;
}

function shoot(){
  if(room || shotDelay>0) return;
  const heavy=isTank();
  const weapon=heavy?{delay:1.55,color:"#ffac39"}:arsenal[game.weapon];
  if(!weapon || game.driving && !heavy) return;
  const p=pos();
  const dx=-Math.sin(p.angle),dz=-Math.cos(p.angle);
  const size=heavy ? .24 : .12;
  const ball=oval(scene,new T.MeshBasicMaterial({color:weapon.color}),p.x,roadHeight(p.x,p.z)+(heavy?1.9:1.33),p.z,size,size,size);
  shotDelay=weapon.delay;
  shots.push({ball,dx,dz,heavy,source:heavy?currentVehicle():null,life:1.5});
}
function projectiles(dt){
  shotDelay-=dt;
  for(const r of rides){
    if(!r.crushed) continue;
    r.crushed-=dt;
    if(r.crushed<=0){
      r.crushed=0;
      r.mesh.scale.y=r.originalHeight;
    }
  }
  for(const spark of [...sparks]){
    spark.time-=dt;
    spark.flash.scale.setScalar(Math.max(0,Math.sin(spark.time*8.7)*1.21));
    if(spark.time<=0){
      scene.remove(spark.flash);
      spark.flash.material.dispose();
      sparks.splice(sparks.indexOf(spark),1);
    }
  }
  for(const shot of [...shots]){
    shot.life-=dt;
    const p=shot.ball.position;
    p.x=wrap(p.x+shot.dx*dt*41);
    p.z=wrap(p.z+shot.dz*dt*41);
    const car=traffic.find(a=>!a.taken && !a.damage?.crushed && distance(p,a.mesh.position)<1.9);

    if(trial){
      const target=targets.find(t=>t.visible && distance(t.position,p)<1.55);
      if(target){
        shot.life=0;
        target.visible=false;
        if(!targets.some(t=>t.visible)){
          notify("Trois sur trois ! Nouvelle série");
          targets.forEach(t=>t.visible=true);
        }
      }
    } else if(blocked(p.x,p.z,.07,p.y)) shot.life=0;
    else if(shot.heavy && tankImpact(p,.38,shot)) shot.life=0;
    else if(car){
      wreck(car,shot.dx,shot.dz,shot.heavy?30:6,shot.heavy);
      if(shot.heavy) alarm("Véhicule touché");
      shot.life=0;
    } else if(!shot.heavy){
      const victim=walkers.find(a=>!a.down && distance(p,a.mesh.position)<.72);
      const guard=guards.find(a=>a.mesh.visible && !a.down && distance(p,a)<.72);
      if(hitPatrol(p,.24,false)) shot.life=0;
      else if(victim){
        victim.down=3;alarm("Piéton touché");shot.life=0;
      } else if(guard){
        guardHit(guard);shot.life=0;
      }
    }
    if(shot.life<=0){
      impact(p,shot.ball.material.color);
      scene.remove(shot.ball);
      shot.ball.material.dispose();
      shots.splice(shots.indexOf(shot),1);
    }
  }
}

