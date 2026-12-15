const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
app.use(express.static(path.join(__dirname, "public")));
app.get("/", (_, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.get("/healthz", (_, res) => res.status(200).send("ok"));

const rooms = new Map(), queue = [];
const W=960,H=540,GRAVITY=1150,WIN_SCORE=5;
const upgrades=[
["ROAR OF MEHDI","MYTHIC POWER","Unleash a shockwave roar that blasts your rival backwards.","roar"],
["FIST OF KENZI","MYTHIC POWER","Grow to THREE TIMES your normal size for a short time. Heavy hits!","giant"],
["HEAVY ROUNDS","WEAPON","Your projectiles deal 35% more damage.","heavy"],
["RAPID FIRE","WEAPON","Shoot much faster.","rapid"],
["BOUNCY SHOTS","WEAPON","Projectiles bounce once off the arena edges.","bounce"],
["EXTRA JUMP","MOVEMENT","Jump one extra time before landing.","jump"],
["SPRING LEGS","MOVEMENT","Jump higher and recover faster.","spring"],
["VITALITY","DEFENCE","Increase maximum health by 25.","health"],
["THICK SKIN","DEFENCE","Reduce incoming damage by 20%.","armor"],
["EXPLOSIVE SHOTS","WEAPON","Hits create a powerful knockback burst.","blast"],
["LIFESTEAL","SPECIAL","Recover health when your shots connect.","vamp"],
["GLASS CANNON","RISK / REWARD","Deal double damage, but take 25% more.","glass"]
];
function fighter(id,name){return{id,name,x:id?780:180,y:420,vx:0,vy:0,r:18,hp:100,maxHp:100,damage:16,speed:300,jump:480,gravity:1,cooldown:.38,shot:0,ground:false,jumps:0,extra:0,bounces:0,armor:1,scale:1,giant:0,roar:0,roarCooldown:0,heavy:1,blast:false,vamp:false,flash:0,input:{}}}
function shuffled(a){return [...a].sort(()=>Math.random()-.5)}
function makeRoom(id){return{id,players:[],state:"waiting",round:1,score:[0,0],fighters:[],bullets:[],platforms:[{x:0,y:500,w:960,h:40},{x:105,y:390,w:190,h:17},{x:665,y:390,w:190,h:17},{x:380,y:310,w:200,h:17}],timer:null,last:Date.now()}}
function state(r){return{round:r.round,score:r.score,players:r.fighters.map(p=>({...p,input:undefined})),bullets:r.bullets}}
function startRound(r){r.fighters=r.players.map((s,i)=>fighter(i,s.name));r.bullets=[];r.state="fight";r.last=Date.now();r.players.forEach((p,i)=>io.to(p.id).emit("roundStart",state(r)))}
function roomForSocket(s){return rooms.get(s.data.room)}
function emitState(r){r.players.forEach(p=>io.to(p.id).emit("state",state(r)))}
function draft(r,winner){r.state="draft";r.chosen={};r.players.forEach((p,i)=>{const choices=shuffled(upgrades).slice(0,3).map(u=>({name:u[0],tag:u[1],desc:u[2],kind:u[3]}));io.to(p.id).emit("draft",{cards:choices,winner:i===winner})})}
function finishRound(r,winner){if(r.state!=="fight")return;r.score[winner]++;if(r.score[winner]>=WIN_SCORE){r.state="over";r.players.forEach((p,i)=>io.to(p.id).emit("matchOver",{winner}));return}draft(r,winner)}
function apply(p,k){switch(k){case"roar":p.roar=1;break;case"giant":p.giant=8;break;case"heavy":p.heavy*=1.35;break;case"rapid":p.cooldown*=.7;break;case"bounce":p.bounces++;break;case"jump":p.extra++;break;case"spring":p.jump*=1.2;break;case"health":p.maxHp+=25;p.hp+=25;break;case"armor":p.armor*=.8;break;case"blast":p.blast=true;break;case"vamp":p.vamp=true;break;case"glass":p.heavy*=2;p.armor*=1.25;break}}
function update(r,dt){if(r.state!=="fight")return;const ps=r.fighters;
 for(const p of ps){const input=p.input||{};p.shot=Math.max(0,p.shot-dt);p.roarCooldown=Math.max(0,p.roarCooldown-dt);p.giant=Math.max(0,p.giant-dt);p.scale=p.giant>0?3:1;
 if(input.left&&!input.right)p.vx=-p.speed;else if(input.right&&!input.left)p.vx=p.speed;else p.vx*=Math.pow(.001,dt);
 if(input.jump&&!p.jumpHeld&&(p.ground||p.jumps<p.extra)){p.vy=-p.jump;p.ground=false;p.jumps++}p.jumpHeld=!!input.jump;
 if(input.roar&&p.roar&&p.roarCooldown<=0){p.roar=0;p.roarCooldown=3;const foe=ps[1-p.id];foe.vx+=Math.sign(foe.x-p.x)*650;foe.vy-=220;foe.hp=Math.max(0,foe.hp-8)}
 if(input.shoot&&p.shot<=0){p.shot=p.cooldown;const foe=ps[1-p.id],dx=foe.x-p.x,dy=foe.y-p.y,d=Math.hypot(dx,dy)||1;r.bullets.push({x:p.x+dx/d*24,y:p.y+dy/d*24,vx:dx/d*670,vy:dy/d*670,owner:p.id,r:6,damage:p.damage*p.heavy,bounces:p.bounces,blast:p.blast,life:2})}
 p.vy+=GRAVITY*p.gravity*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.ground=false;
 for(const pl of r.platforms)if(p.x+p.r*p.scale>pl.x&&p.x-p.r*p.scale<pl.x+pl.w&&p.y+p.r*p.scale>=pl.y&&p.y+p.r*p.scale-p.vy*dt<=pl.y&&p.vy>=0){p.y=pl.y-p.r*p.scale;p.vy=0;p.ground=true;p.jumps=0}
 p.x=Math.max(p.r*p.scale,Math.min(W-p.r*p.scale,p.x));
 }
 for(let i=r.bullets.length-1;i>=0;i--){const b=r.bullets[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;let remove=b.life<=0||b.x<0||b.x>W||b.y<0||b.y>H;
 for(const p of ps)if(p.id!==b.owner&&Math.hypot(p.x-b.x,p.y-b.y)<p.r*p.scale+b.r){p.hp-=b.damage*p.armor;p.vx+=Math.sign(b.vx)*(b.blast?260:190);p.vy-=b.blast?170:85;if(ps[b.owner].vamp)ps[b.owner].hp=Math.min(ps[b.owner].maxHp,ps[b.owner].hp+5);remove=true}
 if(remove)r.bullets.splice(i,1)}
 if(ps[0].hp<=0||ps[1].hp<=0||ps[0].y>H+65||ps[1].y>H+65){finishRound(r,ps[0].hp<=0||ps[0].y>H+65?1:0);return}
}
io.on("connection",socket=>{
 socket.on("createRoom",data=>{const code=(data.code||Math.random().toString(36).slice(2,7)).toUpperCase();if(rooms.has(code)){socket.emit("waiting",{message:"That room code is already in use."});return}const r=makeRoom(code);rooms.set(code,r);r.players.push({id:socket.id,name:String(data.name||"Player").slice(0,16)});socket.join(code);socket.data.room=code;socket.emit("waiting",{message:"Room "+code+" created. Share the code with a friend."});socket.emit("roomCreated",{code})});
 socket.on("joinQueue",data=>{const code=(data.code||"").toUpperCase();if(code){const r=rooms.get(code);if(!r||r.players.length!==1){socket.emit("waiting",{message:"Room not found or already full."});return}joinRoom(socket,r,data.name);return}const r=[...rooms.values()].find(x=>x.state==="waiting"&&x.players.length===1);if(r){joinRoom(socket,r,data.name);return}const room=makeRoom(Math.random().toString(36).slice(2,7).toUpperCase());rooms.set(room.id,room);room.players.push({id:socket.id,name:String(data.name||"Player").slice(0,16)});socket.join(room.id);socket.data.room=room.id;socket.emit("waiting",{message:"Searching for an opponent… Your room is "+room.id})});
 function joinRoom(s,r,name){r.players.push({id:s.id,name:String(name||"Player").slice(0,16)});s.join(r.id);s.data.room=r.id;r.state="fight";startRound(r);r.players.forEach((p,i)=>io.to(p.id).emit("matchFound",{playerId:i,opponent:r.players[1-i].name,state:state(r)}))}
 socket.on("input",input=>{const r=roomForSocket(socket);if(!r||r.state!=="fight")return;const p=r.players.find(x=>x.id===socket.id);if(!p)return;const f=r.fighters[r.players.indexOf(p)];f.input={left:!!input.left,right:!!input.right,jump:!!input.jump,shoot:!!input.shoot,roar:!!input.roar}});
 socket.on("chooseCard",data=>{const r=roomForSocket(socket);if(!r||r.state!=="draft")return;const idx=r.players.findIndex(p=>p.id===socket.id);if(idx<0||r.chosen?.[idx])return;apply(r.fighters[idx],data.kind);r.chosen=r.chosen||{};r.chosen[idx]=true;if(Object.keys(r.chosen).length===2){r.chosen=null;r.round++;r.fighters.forEach(p=>{p.x=p.id?780:180;p.y=420;p.vx=p.vy=0;p.hp=Math.min(p.maxHp,p.hp+15)});r.bullets=[];r.state="fight";r.last=Date.now();r.players.forEach(p=>io.to(p.id).emit("roundStart",state(r)))}});
 socket.on("disconnect",()=>{const r=roomForSocket(socket);if(!r)return;r.players.forEach(p=>{if(p.id!==socket.id)io.to(p.id).emit("opponentLeft")});rooms.delete(r.id)});
});
setInterval(()=>{for(const r of rooms.values())if(r.state==="fight"){const now=Date.now(),dt=Math.min(.03,(now-r.last)/1000);r.last=now;update(r,dt);emitState(r)}},1000/60);
const PORT=process.env.PORT||3000;server.listen(PORT,"0.0.0.0",()=>console.log("ROAR server running on http://localhost:"+PORT));
