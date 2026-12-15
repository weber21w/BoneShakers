/* Explicit live integration test: two browsers, real ROM and public Room.
 * Creates two temporary guest sessions. No credentials/tokens are logged. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=process.env.BONE_PUBLIC_OUTPUT||'/tmp/bone-public-test';fs.mkdirSync(OUT,{recursive:true});
const syms={};for(const line of cp.execFileSync('avr-nm',['-S',path.join(ROOT,'default/BoneShakers.elf')],{encoding:'utf8'}).split('\n')){const v=line.trim().split(/\s+/);if(v.length>=3)syms[v.at(-1)]=parseInt(v[0],16)&65535;}
const dis=cp.execFileSync('avr-objdump',['-d',path.join(ROOT,'default/BoneShakers.elf')],{encoding:'utf8'});
const getters={};for(const name of ['Status','LocalPlayer','HostPlayer','HumanMask','Joining']){const m=dis.match(new RegExp('<BoneNet_'+name+'>:\\n([\\s\\S]*?)(?=\\n\\n)'));const a=m&&m[1].match(/lds\s+r\d+,\s*0x([0-9A-Fa-f]+)/);assert(a,name);getters[name]=parseInt(a[1],16);}
const ranges={};for(const name of ['raceStats','playerPositions','boneShots','skullMines','weaponPickupRespawn','battleBalloons','battlePopTimer']){const line=cp.execFileSync('avr-nm',['-S',path.join(ROOT,'default/BoneShakers.elf')],{encoding:'utf8'}).split('\n').find(l=>l.endsWith(' '+name));ranges[name]=[syms[name],parseInt(line.trim().split(/\s+/)[1],16)];}
const rom=fs.readFileSync(path.join(ROOT,'dist/BONESHKR.UZE'));
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--mute-audio','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 const pages=[],contexts=[],errors=[],events=[];let closes=0;
 const state=p=>p.evaluate(()=>readBoneState());
 async function tap(p,key){await p.locator('canvas').click({position:{x:200,y:180}});await p.keyboard.press(key,{delay:300});await p.waitForTimeout(180);}
 async function boot(){
  const context=await browser.newContext({viewport:{width:1100,height:850}});contexts.push(context);const p=await context.newPage();pages.push(p);
  p.on('pageerror',e=>errors.push(String(e)));p.on('websocket',ws=>ws.on('close',()=>closes++));
  await p.goto(process.env.BONE_PUBLIC_URL||'https://uzenet.us/try/',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.Module?.ready,null,{timeout:60000});
  await p.evaluate(({syms,getters,ranges})=>{
   window.readBoneState=()=>{const b=a=>Module._web_read_sram(a),w=a=>b(a)|(b(a+1)<<8),signed=a=>{let v=w(a);return v>=32768?v-65536:v;};return {state:w(syms.gameState),race:w(syms.raceTimer),frame:w(syms.linkFrame),online:b(syms.onlineMode),slot:b(syms.localPlayerId),net:b(getters.Status),local:b(getters.LocalPlayer),host:b(getters.HostPlayer),humans:b(getters.HumanMask),joining:b(getters.Joining),title:b(syms.titleSelection),menu:b(syms.multiplayerSelection),player:Module.uzenetPlayerName||'',cars:Array.from({length:4},(_,i)=>({x:signed(syms.players+31*i),z:signed(syms.players+31*i+2),speed:b(syms.players+31*i+11)}))};};
   window.boneCheckpoints=[];
   window.bonePackets=[];
   const trace=(direction,p)=>{if(!p||p.length<48)return;const n=p[4];if(![11,12,0x8a,0x8b,0x8c].includes(n))return;bonePackets.push({direction,type:n,peer:p[5],sender:p[22],id:(p[18]|p[19]<<8|p[20]<<16|p[21]<<24)>>>0,channel:p[24],total:p[25],offset:p[26],count:p[27],epoch:p[30]|p[31]<<8});if(bonePackets.length>1200)bonePackets.shift();};
   const send=Module.uzenetPacket;Module.uzenetPacket=(kind,bytes)=>{if(kind===2)trace('out',bytes);return send(kind,bytes);};
   const receive=Module._web_net_receive;Module._web_net_receive=(kind,n)=>{if(kind===2)trace('in',HEAPU8.slice(Module._web_net_buffer(),Module._web_net_buffer()+n));return receive(kind,n);};
   setInterval(()=>{const s=readBoneState();if(s.state!==7||s.joining||!s.online)return;let h=2166136261;const add=v=>{h=Math.imul((h^v)>>>0,16777619)>>>0;};for(let i=0;i<4;i++)for(let j=0;j<31;j++)if(j<13||j>=18)add(Module._web_read_sram(syms.players+31*i+j));for(const [a,n] of Object.values(ranges))for(let i=0;i<n;i++)add(Module._web_read_sram(a+i));add(s.race&255);add(s.race>>8);const key=s.frame+':'+s.humans+':'+h.toString(16);if(boneCheckpoints.at(-1)!==key)boneCheckpoints.push(key);if(boneCheckpoints.length>2000)boneCheckpoints.shift();},12);
  },{syms,getters,ranges});
  if(process.env.BONE_PUBLIC_LIBRARY){
   await p.locator('#gameLibrary option[value="39"]').waitFor({state:'attached'});await p.locator('#gameLibrary').selectOption('39');await p.locator('#loadGame').click();
  }else await p.locator('#rom').setInputFiles({name:'BONESHKR.UZE',mimeType:'application/octet-stream',buffer:rom});
  await p.waitForFunction(()=>readBoneState().state===0&&readBoneState().cars[0].x!==0,null,{timeout:20000});
  await p.locator('#guest').click();await p.waitForFunction(()=>document.querySelector('#online').textContent==='Disconnect',null,{timeout:30000});
  return p;
 }
 async function enter(p,course=false){
  let s=await state(p);if(s.state===15){await tap(p,'Enter');await p.waitForFunction(()=>[0,1].includes(readBoneState().state));s=await state(p);}
  if(s.state===0){
   for(let i=0;i<5&&(await state(p)).title!==3;i++)await tap(p,'ArrowUp');
   assert.equal((await state(p)).title,3);await tap(p,'Enter');await p.waitForFunction(()=>readBoneState().state===1);
  }else assert.equal(s.state,1,'Join begins at title or multiplayer menu');
  if((await state(p)).menu!==1)await tap(p,'ArrowDown');await tap(p,'Enter');
  if(course){await p.waitForFunction(()=>readBoneState().state===3,null,{timeout:20000});await tap(p,'Enter');}
  await p.waitForFunction(()=>readBoneState().state===7||readBoneState().state===15,null,{timeout:60000});assert.equal((await state(p)).state,7);
 }
 async function waitRoster(p,humans,host){await p.waitForFunction(({humans,host})=>{const s=readBoneState();return s.state===7&&s.humans===humans&&s.host===host&&!s.joining;},{humans,host},{timeout:20000});}
 async function advance(p,ticks){const before=await state(p);await p.waitForFunction(min=>readBoneState().race>=min,before.race+ticks,{timeout:20000});return await state(p);}
 function record(label,s){events.push({label,...s});console.log(label,JSON.stringify(s));}
 async function reconnect(p){await p.locator('#guest').click();await p.waitForFunction(()=>document.querySelector('#online').textContent==='Disconnect',null,{timeout:30000});await enter(p);}
 try{
  const host=await boot();await enter(host,true);await host.keyboard.down('a');await host.keyboard.down('ArrowLeft');await advance(host,35);await host.keyboard.up('a');await host.keyboard.up('ArrowLeft');record('solo',await state(host));
  const guest=await boot();await enter(guest);for(const p of pages)await waitRoster(p,3,0);
  assert.equal((await state(host)).slot,0);assert.equal((await state(guest)).slot,1);const guestName=(await state(guest)).player;
  await guest.keyboard.down('a');await guest.keyboard.down('ArrowLeft');await advance(guest,30);await guest.keyboard.up('a');await guest.keyboard.up('ArrowLeft');record('two humans',await state(host));
  const beforeDrop=await state(host);await guest.locator('#online').click();
  await waitRoster(host,1,0);const bots=await advance(host,30);assert(bots.race>beforeDrop.race);assert(bots.cars[1].x!==beforeDrop.cars[1].x||bots.cars[1].z!==beforeDrop.cars[1].z,'AI continues the departed guest car');record('guest disconnected; bot driving',bots);
  await guest.waitForFunction(()=>readBoneState().state===15,null,{timeout:16000});await reconnect(guest);for(const p of pages)await waitRoster(p,3,0);
  assert.equal((await state(guest)).slot,1);assert.equal((await state(guest)).player,guestName);assert((await state(guest)).race>=bots.race);record('guest reclaimed original car',await state(guest));
  const hostName=(await state(host)).player;await host.locator('#online').click();await waitRoster(guest,2,1);const migrated=await advance(guest,30);record('host disconnected; survivor elected',migrated);
  await host.waitForFunction(()=>readBoneState().state===15,null,{timeout:16000});await reconnect(host);for(const p of pages)await waitRoster(p,3,1);
  assert.equal((await state(host)).slot,0);assert.equal((await state(host)).player,hostName);assert((await state(host)).race>=migrated.race);record('original host reclaimed car without restart',await state(host));
  await advance(guest,35);
  const checks=await Promise.all(pages.map(p=>p.evaluate(()=>boneCheckpoints)));const common=checks[0].filter(k=>checks[1].includes(k)&&+k.split(':')[0]>migrated.frame+20&&k.split(':')[1]==='3');assert(common.length>=3,'Matching physical-state checkpoints after reconnect: '+common.length);
  for(let i=0;i<pages.length;i++)await pages[i].screenshot({path:path.join(OUT,`race-${i+1}.png`)});
  assert(closes>=2);assert.equal(errors.length,0,errors.join('\n'));
  const result={passed:true,url:process.env.BONE_PUBLIC_URL||'https://uzenet.us/try/',websocket_disconnects:closes,events,matching_checkpoints:common.slice(-8),rom_sha256:require('node:crypto').createHash('sha256').update(rom).digest('hex')};
  fs.writeFileSync(path.join(OUT,'result.json'),JSON.stringify(result,null,2));console.log('PASS public Room/web emulator: both real WebSocket closes, AI takeover, both original guest identities/seats reclaimed, host migration and matching physics');
 }finally{
  for(let i=0;i<pages.length;i++){try{console.log('final browser state',JSON.stringify(await state(pages[i])));fs.writeFileSync(path.join(OUT,`packets-${i+1}.json`),JSON.stringify(await pages[i].evaluate(()=>bonePackets)));await pages[i].screenshot({path:path.join(OUT,`final-${i+1}.png`)});}catch(_) {}}
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
