(()=>{
'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,ground,worldW=5200,camera=0,last=0,started=false,paused=false;
const keys={};
const player={x:260,y:0,w:30,h:48,vx:0,vy:0,onGround:false,hp:100,maxHp:100,coins:0,drops:{},kills:0,xp:0,atk:18,face:1,inv:0,attackT:0,dashT:0,special:0};
let platforms=[], enemies=[], chests=[], particles=[], drops=[], npcs=[];
const colors={plain:{sky:'#9bb5a4',far:'#738e7e',near:'#526e5c',ground:'#7b693f'},forest:{sky:'#718f82',far:'#3c6658',near:'#294a3d',ground:'#4f5838'},cave:{sky:'#3c4c55',far:'#29383e',near:'#1d292e',ground:'#30343a'}};

function resize(){W=canvas.width=innerWidth*devicePixelRatio;H=canvas.height=innerHeight*devicePixelRatio;canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px';ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);W=innerWidth;H=innerHeight;ground=H-145;}resize();addEventListener('resize',resize);
function rnd(a,b){return a+Math.random()*(b-a)}
function area(x){if(x<1700)return 'plain';if(x<3400)return 'forest';return 'cave'}
function init(){
  platforms=[]; enemies=[]; chests=[]; particles=[]; drops=[]; npcs=[];
  platforms.push({x:-100,y:ground,w:worldW+200,h:160});
  // stepped terrain
  [[850,ground-58,220],[1150,ground-105,180],[1500,ground-55,220],[2050,ground-80,200],[2320,ground-130,180],[2700,ground-65,260],[3250,ground-110,210],[3650,ground-75,220],[3980,ground-125,170],[4300,ground-60,230],[4740,ground-115,210]].forEach(p=>platforms.push({x:p[0],y:p[1],w:p[2],h:24}));
  for(let x=500;x<5000;x+=rnd(260,480)){let a=area(x);if(a==='cave')addEnemy(x,ground-65,'bat');else if(a==='forest')addEnemy(x,ground-65,Math.random()<.5?'wolf':'slime');else addEnemy(x,ground-65,Math.random()<.6?'slime':'boar');}
  [730,1750,2100,2900,3600,4200,4850].forEach((x,i)=>chests.push({x,y:ground-36,w:38,h:28,open:false,type:i%3}));
  npcs.push({x:3150,y:ground-54,w:34,h:54});
  player.y=ground-player.h;
}
function addEnemy(x,y,type){const stats={slime:{hp:36,spd:42,w:38,h:28,col:'#89a96d',drop:'Gel'},boar:{hp:58,spd:55,w:44,h:34,col:'#9c6847',drop:'Presa'},wolf:{hp:65,spd:70,w:44,h:32,col:'#718078',drop:'Pele'},bat:{hp:48,spd:82,w:38,h:28,col:'#695e78',drop:'Asa'}};const s=stats[type];enemies.push({...s,type,x,y,vy:0,maxHp:s.hp,dir:Math.random()<.5?-1:1,hit:0,dead:false,baseX:x,range:180});}
init();

addEventListener('keydown',e=>{keys[e.key.toLowerCase()] = true; keys[e.key]=true;if(e.key==='Escape')toggleInventory();if(e.key.toLower||false);});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()] = false;keys[e.key]=false;});
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;const down=e=>{e.preventDefault();keys[k]=true;if(k==='j')attack();};const up=e=>{keys[k]=false};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);});

document.getElementById('startBtn').onclick=()=>{started=true;document.getElementById('titleScreen').classList.add('hide')};
document.getElementById('inventoryBtn').onclick=toggleInventory;document.getElementById('closeInventory').onclick=toggleInventory;
function toggleInventory(){const p=document.getElementById('inventory');p.classList.toggle('hidden');if(!p.classList.contains('hidden'))renderInventory();paused=!p.classList.contains('hidden')};
function toast(t){const e=document.getElementById('toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),1800)}
function attack(){if(!started||player.attackT>0||paused)return;player.attackT=.28;player.special=.12;}

function rectHit(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function update(dt){
  if(!started||paused){dt=0}
  if(player.inv>0)player.inv-=dt;if(player.attackT>0)player.attackT-=dt;if(player.dashT>0)player.dashT-=dt;
  let move=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0);player.vx+=(move*(move?260:0)-player.vx)*Math.min(1,dt*12);
  if(move)player.face=move;
  if((keys.ArrowUp||keys.w||keys[' '])&&player.onGround){player.vy=-520;player.onGround=false}
  if(keys.j||keys.x)attack();
  if(keys.Shift&&player.dashT<=0){player.vx=player.face*540;player.dashT=.55}
  player.vy+=980*dt;player.x+=player.vx*dt;player.y+=player.vy*dt;player.onGround=false;
  player.x=Math.max(20,Math.min(worldW-player.w,player.x));
  platforms.forEach(p=>{if(player.x+player.w>p.x&&player.x<p.x+p.w&&player.y+player.h>=p.y&&player.y+player.h<=p.y+Math.max(35,p.h)&&player.vy>=0){player.y=p.y-player.h;player.vy=0;player.onGround=true}});
  if(player.y>H+200){player.hp-=25;player.x=260;player.y=ground-player.h;player.vy=0}

  enemies.forEach(en=>{if(en.dead)return;en.hit=Math.max(0,en.hit-dt);if(en.type==='bat'){en.y=ground-75+Math.sin(performance.now()/300+en.baseX)*50}else{en.x+=en.dir*en.spd*dt;if(Math.abs(en.x-en.baseX)>en.range)en.dir*=-1}en.vy=(en.vy||0)+980*dt;en.y+=en.vy*dt;platforms.forEach(p=>{if(en.x+en.w>p.x&&en.x<p.x+p.w&&en.y+en.h>=p.y&&en.y+en.h<=p.y+25&&en.vy>=0){en.y=p.y-en.h;en.vy=0}});const d=player.x-en.x;if(Math.abs(d)<280){en.dir=d>0?1:-1;if(en.type==='wolf'||en.type==='boar')en.x+=en.dir*en.spd*.7*dt}if(rectHit(player,en)&&player.inv<=0){player.hp-=10;player.inv=.8;player.vx=(player.x<en.x?-1:1)*180;burst(player.x,player.y,'#ef9b73',5)}});
  if(player.attackT>.08){const hit={x:player.face>0?player.x:player.x-35,y:player.y+8,w:65,h:38};enemies.forEach(en=>{if(!en.dead&&rectHit(hit,en)&&en.hit<=0){en.hp-=player.atk;en.hit=.35;en.x+=player.face*18;burst(en.x,en.y,'#f1d58b',6);if(en.hp<=0){en.dead=true;player.kills++;player.xp=Math.min(100,player.xp+18);player.drops[en.drop]=(player.drops[en.drop]||0)+1;if(Math.random()<.35)drops.push({x:en.x,y:en.y,vx:rnd(-60,60),vy:-180,type:'coin',n:Math.floor(rnd(3,8))});else drops.push({x:en.x,y:en.y,vx:rnd(-60,60),vy:-180,type:'drop',name:en.drop});toast('+'+en.drop)}}});}
  drops.forEach(d=>{d.vy+=600*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;if(d.y>ground-20)d.vy=-Math.abs(d.vy)*.3;if(rectHit(player,{x:d.x-8,y:d.y-8,w:16,h:16})){d.got=true;if(d.type==='coin')player.coins+=d.n;else{player.drops[d.name]=(player.drops[d.name]||0)+1;player.coins+=1}burst(d.x,d.y,'#f4c96a',8)}});drops=drops.filter(d=>!d.got);
  chests.forEach(c=>{if(!c.open&&rectHit(player,{x:c.x-20,y:c.y-10,w:c.w+40,h:c.h+20}))document.getElementById('hint').style.display='flex';else if(!paused){} });
  let hint=false;
  chests.forEach(c=>{if(!c.open&&Math.abs((player.x+player.w/2)-c.x)<45){hint=true;if(keys.e)openChest(c)}});
  npcs.forEach(n=>{if(Math.abs(player.x-n.x)<55){hint=true;if(keys.e)openShop()}});
  document.getElementById('hint').style.display=hint?'flex':'none';
  camera+=(Math.max(0,Math.min(worldW-W,player.x-W*.38))-camera)*Math.min(1,dt*5);
  particles.forEach(p=>{p.vy+=400*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt});particles=particles.filter(p=>p.life>0);
  if(player.hp<=0){player.hp=100;player.x=260;player.y=ground-player.h;toast('Você perdeu forças e voltou à planície')}
  updateHud();
}
function burst(x,y,col,n){for(let i=0;i<n;i++)particles.push({x,y,vx:rnd(-120,120),vy:rnd(-180,-30),life:rnd(.25,.6),col})}
function openChest(c){c.open=true;const coins=25+c.type*15;player.coins+=coins;if(c.type===0)player.drops['Pó Lunar']=(player.drops['Pó Lunar']||0)+1;burst(c.x,c.y,'#f4c96a',12);toast('Baú aberto: +'+coins+' moedas')}

function openShop(){if(!document.getElementById('shop').classList.contains('hidden'))return;const p=document.getElementById('shop');p.classList.remove('hidden');paused=true;renderShop()} 
const shop=[{name:'Espada Afiada',desc:'Ataque +6',icon:'🗡️',cost:30,key:'atk'},{name:'Coração Antigo',desc:'Vida máxima +25',icon:'❤',cost:45,key:'hp'},{name:'Passo Sombrio',desc:'Recarga de dash reduzida',icon:'👟',cost:35,key:'dash'}];
function renderShop(){document.getElementById('shopItems').innerHTML=shop.map((s,i)=>`<div class="shop-item"><span class="icon">${s.icon}</span><div><b>${s.name}</b><small>${s.desc}</small></div><button data-buy="${i}" ${player.coins<s.cost?'disabled':''}>◆ ${s.cost}</button></div>`).join('');document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>buy(+b.dataset.buy));}
function buy(i){const s=shop[i];if(player.coins<s.cost)return;player.coins-=s.cost;if(s.key==='atk')player.atk+=6;if(s.key==='hp'){player.maxHp+=25;player.hp+=25}if(s.key==='dash')player.dashT=Math.max(.25,player.dashT-.12);toast(s.name+' adquirida');renderShop();updateHud();}
document.getElementById('closeShop').onclick=()=>{document.getElementById('shop').classList.add('hidden');paused=false};
function renderInventory(){const items=[...Object.entries(player.drops),['Moedas','x'+player.coins],['Ataque','x'+player.atk]];document.getElementById('inventoryGrid').innerHTML=items.map(([n,v])=>`<div class="slot"><div>${n==='Moedas'?'◆':n==='Ataque'?'🗡️':'◈'}<small>${n}<br>${v}</small></div></div>`).join('')||'<div class="slot">—</div>'}
function updateHud(){document.getElementById('hpBar').style.width=(player.hp/player.maxHp*100)+'%';document.getElementById('hpText').textContent=Math.max(0,Math.ceil(player.hp));document.getElementById('xpBar').style.width=player.xp+'%';document.getElementById('xpText').textContent=player.xp;document.getElementById('coins').textContent=player.coins;document.getElementById('drops').textContent=Object.values(player.drops).reduce((a,b)=>a+b,0);document.getElementById('questBar').style.width=Math.min(100,player.kills/5*100)+'%';if(player.kills>=5)document.getElementById('questText').textContent='Missão concluída';let a=area(player.x);document.querySelector('#areaName b').textContent=a==='plain'?'PLANÍCIE DOURADA':a==='forest'?'FLORESTA SOMBRIA':'CAVERNAS DO ABISMO'}

function draw(){ctx.clearRect(0,0,W,H);const a=area(player.x),c=colors[a];drawSky(c,a);ctx.save();ctx.translate(-camera,0);drawWorld(a,c);drawChests();drawDrops();drawNPC();enemies.forEach(drawEnemy);drawPlayer();particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life*2);ctx.fillStyle=p.col;ctx.fillRect(p.x,p.y,4,4)});ctx.globalAlpha=1;ctx.restore();}
function drawSky(c,a){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,c.sky);g.addColorStop(.75,c.sky);g.addColorStop(1,'#d7c58d');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.fillStyle=c.far;ctx.globalAlpha=.65;for(let i=-1;i<12;i++){let x=i*180-camera*.12%1800;ctx.beginPath();ctx.moveTo(x,ground-155);ctx.lineTo(x+90,ground-290-rnd(0,40));ctx.lineTo(x+180,ground-155);ctx.fill()}ctx.globalAlpha=1;if(a==='plain'){ctx.fillStyle='#f1dda3';ctx.beginPath();ctx.arc(W*.72,125,44,0,7);ctx.fill()}if(a==='forest')for(let i=0;i<30;i++){let x=i*210-camera*.35%210;ctx.fillStyle='#233e35';ctx.beginPath();ctx.moveTo(x,ground-30);ctx.lineTo(x+40,ground-210-(i%3)*25);ctx.lineTo(x+85,ground-30);ctx.fill()}if(a==='cave'){ctx.fillStyle='#172229';ctx.fillRect(0,0,W,100);ctx.fillStyle='#526166';for(let i=0;i<10;i++){ctx.beginPath();ctx.moveTo(i*180-camera*.08%180,0);ctx.lineTo(i*180-camera*.08%180+45,120+(i%3)*30);ctx.lineTo(i*180-camera*.08%180+90,0);ctx.fill()}}}
function drawWorld(a,c){ctx.fillStyle=c.ground;platforms.forEach(p=>{ctx.fillRect(p.x,p.y,p.w,p.h);ctx.fillStyle=a==='forest'?'#708050':a==='cave'?'#4b4a42':'#9a844f';ctx.fillRect(p.x,p.y,p.w,5);ctx.fillStyle=c.ground});ctx.fillStyle=a==='plain'?'#b6a45f':a==='forest'?'#51613d':'#3a4142';ctx.fillRect(0,ground,W+camera,10);if(a==='plain')for(let x=20;x<worldW;x+=85){ctx.fillStyle='#7f9659';ctx.fillRect(x,ground-14,2,14);ctx.beginPath();ctx.ellipse(x,ground-15,5,10,0,0,7);ctx.fill()}if(a==='forest')for(let x=1700;x<3400;x+=130){ctx.fillStyle='#5d7447';ctx.fillRect(x,ground-95,9,95);ctx.fillStyle='#314a35';ctx.beginPath();ctx.arc(x+5,ground-105,48,0,7);ctx.fill()}if(a==='cave')for(let x=3400;x<worldW;x+=220){ctx.fillStyle='#222e32';ctx.beginPath();ctx.moveTo(x,ground);ctx.lineTo(x+55,ground-120);ctx.lineTo(x+110,ground);ctx.fill()}}
function drawPlayer(){const x=player.x,y=player.y;ctx.save();ctx.translate(x+player.w/2,y);ctx.scale(player.face,1);ctx.translate(-player.w/2,0);ctx.fillStyle='#313f43';ctx.fillRect(7,10,18,33);ctx.fillStyle='#b9a87a';ctx.fillRect(9,2,14,13);ctx.fillStyle='#28343a';ctx.fillRect(5,18,25,6);ctx.fillStyle='#c7b58a';ctx.fillRect(10,43,7,5);ctx.fillRect(22,43,7,5);ctx.fillStyle='#1d2b30';ctx.fillRect(0,5,7,32);ctx.fillStyle='#b7a776';ctx.fillRect(-10,20,15,4);ctx.fillStyle='#e0c56f';if(player.attackT>.08){ctx.fillRect(27,13,37,5)}ctx.restore();}
function drawEnemy(e){if(e.dead)return;ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle=e.col;ctx.beginPath();if(e.type==='bat'){ctx.moveTo(0,12);ctx.lineTo(-10,3);ctx.lineTo(7,8);ctx.lineTo(19,3);ctx.lineTo(38,12);ctx.lineTo(28,24);ctx.lineTo(19,18);ctx.lineTo(8,24);ctx.fill()}else if(e.type==='slime'){ctx.ellipse(e.w/2,e.h-8,e.w/2,e.h/2,0,Math.PI,7);ctx.fill();ctx.fillStyle='#26342a';ctx.fillRect(e.w*.28,e.h*.42,4,4);ctx.fillRect(e.w*.62,e.h*.42,4,4)}else if(e.type==='wolf'||e.type==='boar'){ctx.fillRect(5,8,e.w-5,20);ctx.beginPath();ctx.moveTo(e.w-12,8);ctx.lineTo(e.w-3,0);ctx.lineTo(e.w,15);ctx.fill();ctx.fillStyle='#26342a';ctx.fillRect(e.w-8,12,3,3);ctx.fillStyle='#3a3229';ctx.fillRect(8,e.h-5,6,8);ctx.fillRect(e.w-12,e.h-5,6,8)}ctx.restore();if(e.hp<e.maxHp){ctx.fillStyle='#26343a';ctx.fillRect(e.x,e.y-8,e.w,3);ctx.fillStyle='#c56d58';ctx.fillRect(e.x,e.y-8,e.w*(e.hp/e.maxHp),3)}}
function drawChests(){chests.forEach(c=>{ctx.fillStyle=c.open?'#604f3a':'#8d7547';ctx.fillRect(c.x,c.y,c.w,c.h);ctx.fillStyle=c.open?'#3b3429':'#d1b36b';ctx.fillRect(c.x,c.y-8,c.w,10);ctx.fillStyle='#332d25';ctx.fillRect(c.x+c.w/2-2,c.y+8,4,5)})}
function drawDrops(){drops.forEach(d=>{ctx.fillStyle=d.type==='coin'?'#efc963':'#9bc4b2';ctx.beginPath();ctx.arc(d.x,d.y,7,0,7);ctx.fill();ctx.strokeStyle='#fff1b8';ctx.stroke()})}
function drawNPC(){npcs.forEach(n=>{ctx.fillStyle='#5a4d3b';ctx.fillRect(n.x+4,n.y+18,26,36);ctx.fillStyle='#d0aa72';ctx.beginPath();ctx.arc(n.x+17,n.y+12,11,0,7);ctx.fill();ctx.fillStyle='#493d31';ctx.fillRect(n.x+7,n.y-4,20,8);ctx.fillStyle='#f0cf86';ctx.fillRect(n.x-8,n.y+26,50,3)})}
function loop(t){let dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
})();
