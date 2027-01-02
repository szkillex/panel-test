// 対戦の簡易シミュレーター。ダメージは @smogon/calc (MIT) の Champions モードで計算する。
const Engine=(()=>{
const G=calc.Generations.get(0),toId=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
const spOf=n=>G.species.get(toId(n)),mvOf=n=>{const m=G.moves.get(toId(n));if(m&&!m.category)m.category='Status';return m},itOf=n=>n?G.items.get(toId(n)):null;
const ST=['hp','atk','def','spa','spd','spe'];
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const HEAL={Recover:.5,Roost:.5,'Slack Off':.5,Synthesis:.5,Moonlight:.5,'Morning Sun':.5,'Soft-Boiled':.5,'Milk Drink':.5,'Shore Up':.5,Rest:1,'Strength Sap':.4,'Pain Split':.25,Wish:.4};
const BOOST={'Swords Dance':{atk:2},'Dragon Dance':{atk:1,spe:1},'Calm Mind':{spa:1,spd:1},'Nasty Plot':{spa:2},'Iron Defense':{def:2},'Bulk Up':{atk:1,def:1},'Quiver Dance':{spa:1,spd:1,spe:1},'Shell Smash':{atk:2,spa:2,spe:2,def:-1,spd:-1},Agility:{spe:2},'Rock Polish':{spe:2},'Shift Gear':{atk:1,spe:2},Coil:{atk:1,def:1},'Cosmic Power':{def:1,spd:1},Curse:{atk:1,def:1,spe:-1},'Tail Glow':{spa:3},'Hone Claws':{atk:1},Growth:{atk:1,spa:1},'Victory Dance':{atk:1,def:1,spe:1},'Acid Armor':{def:2},Amnesia:{spd:2},'Cotton Guard':{def:3},'Belly Drum':{atk:6},'Clangorous Soul':{atk:1,def:1,spa:1,spd:1,spe:1},'No Retreat':{atk:1,def:1,spa:1,spd:1,spe:1}};
const STATUS={'Will-O-Wisp':'brn','Thunder Wave':'par',Toxic:'tox',Yawn:'slp',Spore:'slp','Sleep Powder':'slp',Hypnosis:'slp','Stun Spore':'par',Glare:'par','Nuzzle':'par'};
const SELF={'Draco Meteor':{spa:-2},Overheat:{spa:-2},'Leaf Storm':{spa:-2},'Fleur Cannon':{spa:-2},'Close Combat':{def:-1,spd:-1},'Armor Cannon':{def:-1,spd:-1},'Headlong Rush':{def:-1,spd:-1},Superpower:{atk:-1,def:-1},'Make It Rain':{spa:-1},'Clanging Scales':{def:-1},'Hammer Arm':{spe:-1},'Dragon Ascent':{def:-1,spd:-1},'Flame Charge':{spe:1},'Scale Shot':{spe:1,def:-1},'Trailblaze':{spe:1},'Power-Up Punch':{atk:1},'Torch Song':{spa:1},'Aqua Step':{spe:1},'Rapid Spin':{spe:1},'Ice Hammer':{spe:-1},'Aura Wheel':{spe:1}};
const FOE={'Mystical Fire':{spa:-1},'Rock Tomb':{spe:-1},'Icy Wind':{spe:-1},'Spirit Break':{spa:-1},'Lunge':{atk:-1},'Snarl':{spa:-1},'Electroweb':{spe:-1},'Breaking Swipe':{atk:-1},'Bulldoze':{spe:-1},'Low Sweep':{spe:-1},'Drum Beating':{spe:-1},'Mud Shot':{spe:-1},'Acid Spray':{spd:-2},'Chilling Water':{atk:-1},'Bitter Malice':{atk:-1},'Lumina Crash':{spd:-2},'Grav Apple':{def:-1}};
const PIVOT=new Set(['U-turn','Volt Switch','Flip Turn','Parting Shot','Teleport','Chilly Reception','Baton Pass']);
const HAZ={'Stealth Rock':'sr','Ceaseless Edge':'sp','Spikes':'sp','Stone Axe':'sr'};
const PHAZE=new Set(['Whirlwind','Roar','Dragon Tail','Circle Throw']);
const PROT=new Set(['Protect','Detect','King’s Shield',"King's Shield",'Spiky Shield','Baneful Bunker','Burning Bulwark']);
const WMOVE={'Rain Dance':'Rain','Sunny Day':'Sun',Snowscape:'Snow','Chilly Reception':'Snow',Sandstorm:'Sand'},WAB={'Sand Stream':'Sand',Drizzle:'Rain',Drought:'Sun','Snow Warning':'Snow','Orichalcum Pulse':'Sun'},TAB={'Grassy Surge':'Grassy','Psychic Surge':'Psychic','Electric Surge':'Electric','Misty Surge':'Misty'};
const SEC={Scald:['brn',.3],'Lava Plume':['brn',.3],Flamethrower:['brn',.1],'Fire Blast':['brn',.1],'Heat Wave':['brn',.1],'Sacred Fire':['brn',.5],'Infernal Parade':['brn',.3],'Fire Punch':['brn',.1],'Flare Blitz':['brn',.1],'Blaze Kick':['brn',.1],Nuzzle:['par',1],Discharge:['par',.3],Thunder:['par',.3],Thunderbolt:['par',.1],'Body Slam':['par',.3],'Force Palm':['par',.3],'Bounce':['par',.3],'Sludge Bomb':['psn',.3],'Gunk Shot':['psn',.3],'Poison Jab':['psn',.3],'Barb Barrage':['psn',.5],'Malignant Chain':['tox',.5],'Mortal Spin':['psn',1]};
const FLN={'Fake Out':1,'Rock Slide':.3,'Iron Head':.3,'Air Slash':.3,'Icicle Crash':.3,Waterfall:.2,'Dark Pulse':.2,'Zen Headbutt':.2,'Dragon Rush':.2,'Triple Arrows':.3,Headbutt:.3};
const FIRST=new Set(['First Impression','Fake Out']);
const megaOf=(n,it)=>{const i=itOf(it);if(!i||!i.megaStone)return null;const f=i.megaStone[n]||i.megaStone[n.replace(/-Bond$/,'')];return f||null};
// 連続技などのダメージ表記を合計の [最小,最大] にそろえる
function minmax(d){if(typeof d==='number')return[d,d];if(!Array.isArray(d)||!d.length)return[0,0];if(Array.isArray(d[0])){let a=0,b=0;for(const x of d){a+=Math.min(...x);b+=Math.max(...x)}return[a,b]}return[Math.min(...d),Math.max(...d)]}
// どくどくだま・かえんだまは、持たせた本人の状態異常として扱う
const orbSt=(it,t,ab)=>it==='Toxic Orb'&&!t.some(x=>/Poison|Steel/.test(x))&&ab!=='Immunity'?'tox':it==='Flame Orb'&&!t.includes('Fire')&&!/Water Veil|Water Bubble/.test(ab||'')?'brn':'';
function build(set,full){const f=megaOf(set.sp,set.item)||(full&&set.sp==='Aegislash-Shield'?'Aegislash-Blade':set.sp),s=spOf(f);const o={level:50,nature:set.nature||'Serious',item:set.item||undefined,evs:Object.fromEntries(ST.map((k,i)=>[k,set.ev[i]||0])),ability:f!==set.sp&&!/^Aegislash/.test(f)?(s.abilities&&s.abilities[0])||undefined:set.ability};if(o.ability==='')delete o.ability;const orb=orbSt(set.item,s.types,o.ability);if(orb)o.status=orb;if(o.ability==='Slow Start')o.abilityOn=true;if(set.fallen)o.alliesFainted=set.fallen;if(set.tc){o.overrides={types:[set.tc,'???']};if(/Protean|Libero/.test(o.ability||''))o.ability='Pressure'}const p=new calc.Pokemon(G,f,o);if(!full&&p.rawStats)p.originalCurHP=Math.max(1,Math.floor(p.maxHP()*.7));return p}
const OH=()=>2,FIX={'Super Fang':h=>h/2,"Nature's Madness":h=>h/2,'Ruination':h=>h/2,Endeavor:(h,a)=>Math.max(0,h-a),'Sheer Cold':OH,Fissure:OH,'Horn Drill':OH,Guillotine:OH};
const fixT=(mv,D)=>{const t=mvOf(mv).type;let e=1;for(const x of D.types)e*=G.types.get(t.toLowerCase()).effectiveness[x]??1;return e>0&&!(mv==='Sheer Cold'&&D.types.includes('Ice'))&&!(mv==='Fissure'&&D.ability==='Levitate')&&!(FIX[mv]===OH&&D.ability==='Sturdy')};
function hit(att,def,mv,field){if(FIX[mv])return fixT(mv,def)?[1,1]:[0,0];try{const m=new calc.Move(G,mv,{ability:att.ability,item:att.item,species:att.name,...(mv==='Last Respects'&&att.alliesFainted?{overrides:{basePower:50+50*att.alliesFainted}}:{})});if(mv==='Fake Out'&&/Orb$/.test(att.item||'')&&att.status){att=att.clone();att.status=''}if(m.category==='Status'||(!m.bp&&!m.basePowerCallback&&m.category==='Status'))return[0,0];const r=calc.calculate(G,att,def,m,field);const x=minmax(r.damage);return[x[0]/def.maxHP(),x[1]/def.maxHP()]}catch(e){return[0,0]}}
const pick=(L,r)=>{let t=0;for(const x of L)t+=x[1];r*=t;for(const x of L){r-=x[1];if(r<=0)return x[0]}return L[L.length-1][0]};
// 使用率の特性には、メガシンカした後の特性も混ざっている。メガシンカ前には持てないものを外す
const MEGAAB={Houndoom:['Solar Power','Flash Fire'],Aggron:['Filter','Sturdy'],Eelektross:['Eelevate','Levitate'],Beedrill:['Adaptability','Swarm'],Altaria:['Pixilate','Natural Cure'],Hawlucha:['No Guard','Unburden'],Pyroar:['Fire Mane','Unnerve'],Alakazam:['Trace','Magic Guard'],Feraligatr:['Dragonize','Sheer Force'],Pinsir:['Aerilate','Moxie'],Ampharos:['Mold Breaker','Static'],Manectric:['Intimidate','Lightning Rod'],Camerupt:['Sheer Force','Solid Rock'],Sharpedo:['Strong Jaw','Speed Boost'],Glalie:['Refrigerate','Inner Focus'],Steelix:['Sand Force','Sturdy'],Aerodactyl:['Tough Claws','Pressure']};
const abL=sp=>{const U=DATA.mon[sp],z=MEGAAB[sp],L=(U?.a||[]).filter(x=>!z||x[0]!==z[0]);return L.length?L:[[z?z[1]:'',1]]},abOf=(o,i)=>megaOf(o.sp,i||'')?o.ability||(DATA.mon[o.sp].a[0]||[''])[0]:o.ability&&!(MEGAAB[o.sp]||[])[0]?.includes(o.ability)?o.ability:abL(o.sp)[0][0];
// 相手の型の候補を、使用率と判明済みの情報から1つ引く
const parseSpread=s=>{const[a,b]=s.split(':');return{nature:a,ev:b.split('/').map(Number)}};
const FREE=/^(U-turn|Flip Turn|Foul Play|Body Press|Rapid Spin|Knock Off|Dragon Tail|Volt Switch|Fake Out|Circle Throw|Nuzzle|Mystical Fire|Icy Wind|Counter|Mirror Coat|Metal Burst|Endeavor|Super Fang|Seismic Toss|Night Shade|Explosion|Final Gambit)$/;
const suit=(e,n)=>{const m=M(n);if(!m||m.st||FREE.test(n))return 1;const k=m.phys?1:3,q=m.phys?3:1,up=m.phys?/Adamant|Naughty|Lonely|Brave/:/Modest|Mild|Rash|Quiet/,dn=m.phys?/Modest|Timid|Bold|Calm/:/Adamant|Jolly|Impish|Careful/;return e.ev[k]>=10||up.test(e.nature)?1:e.ev[q]>=20?(m.pri>0?.4:.12):dn.test(e.nature)?.3:1};
const suitW=(s,mv)=>{const e=parseSpread(s);let x=1;for(const n of mv||[])x*=suit(e,n);return x};
function seen(o,n,prev){o.w??={};const C=['Choice Scarf','Choice Band','Choice Specs'],mul=(i,x)=>o.w['i:'+i]=(o.w['i:'+i]??1)*x;if(prev&&prev!==n)C.forEach(i=>mul(i,.02));const m=M(n);if(m&&m.st&&!/Trick|Switcheroo/.test(n)){mul('Assault Vest',.02);if(!/^(Healing Wish|Memento|Lunar Dance|Parting Shot|Sleep Talk)$/.test(n))C.forEach(i=>mul(i,.15))}}
function sampleSet(o,noStone){const U=DATA.mon[o.sp];if(!U)return{sp:o.sp,ability:'',item:'',nature:'Serious',ev:[32,0,0,0,0,32],moves:[]};
 const w=o.w||{};let items=U.i;if(o.item)items=[[o.item,1]];else if(noStone){const f=items.filter(x=>!megaOf(o.sp,x[0]));items=f.length?f:[['',1]]}
 let item,sJ=null;if(w.J){const L=[];for(const i of items)for(const x of U.s)L.push([[i[0],x[0]],i[1]*x[1]*(w['i:'+i[0]]??1)*(w['s:'+x[0]]??1)*(w.J[x[0]+'|'+i[0]]??1)*suitW(x[0],o.moves)+1e-12]);const r=pick(L,Math.random());item=r[0];sJ=[r[1]]}
 else item=pick(items.map(x=>[x[0],x[1]*(w['i:'+x[0]]??1)]),Math.random());
 const ph=x=>{const e=parseSpread(x[0]);return e};
 const sp=ph(sJ||[pick(U.s.map(x=>[x[0],x[1]*(w['s:'+x[0]]??1)*suitW(x[0],o.moves)+1e-9]),Math.random())]);
 const mv=[...(o.moves||[])].slice(0,4),left=U.m.filter(x=>!mv.includes(x[0])).map(x=>[...x]);
 const av=/Assault Vest|Choice/.test(item);
 while(mv.length<4&&left.length){const c=left.map(x=>{const st=mvOf(x[0])?.category==='Status'&&!/Trick/.test(x[0]);return[x[0],Math.pow(x[1],1.6)*(av&&st?.02:1)*suit(sp,x[0])]});const m=pick(c,Math.random());mv.push(m);left.splice(left.findIndex(x=>x[0]===m),1)}
 return{sp:o.sp,item,ability:o.ability||pick(megaOf(o.sp,item)&&U.a.length?U.a:abL(o.sp),Math.random()),nature:sp.nature,ev:sp.ev,moves:mv}}
const _field=(f,d)=>new calc.Field({gameType:'Singles',weather:f.weather||undefined,terrain:f.terrain||undefined,...(d?{defenderSide:{isReflect:!!d.ref,isLightScreen:!!d.ls,isAuroraVeil:!!d.av}}:{})});
// 1体分の準備
function prep(set){const a=build(set,true),b=build(set,false),S=a.stats||a.rawStats;const it=set.item||'';
 const scarf=it==='Choice Scarf'?1.5:1;
 return{set,full:a,part:b,stance:/^Aegislash/.test(set.sp),hpMax:a.maxHP(),spe:a.rawStats.spe*scarf,types:a.types,ability:a.ability||'',item:it,sash:it==='Focus Sash',lefto:it==='Leftovers'||(it==='Black Sludge')||a.ability==='Poison Heal',sitrus:it==='Sitrus Berry',helm:it==='Rocky Helmet',choice:/^Choice/.test(it),lo:it==='Life Orb',av:it==='Assault Vest',wp:it==='Weakness Policy',scarf:it==='Choice Scarf',stone:!!(itOf(it)&&itOf(it).megaStone),balloon:it==='Air Balloon',
 fly:a.types.includes('Flying')||a.ability==='Levitate'||it==='Air Balloon',srm:G.types?rockMul(a.types):1,mold:a.ability,orb:orbSt(it,a.types,a.ability)}}
const rockMul=t=>{let m=1;for(const x of t)m*=G.types.get('rock').effectiveness[x]??1;return m};
function mkMove(n){const m=mvOf(n);if(!m)return null;const acc=(DATA.mv[n]&&DATA.mv[n][1])||0;return{n,m,acc:acc?acc/100:1,st:m.category==='Status',phys:m.category==='Physical',pri:m.priority||0,drain:m.drain?m.drain[0]/m.drain[1]:0,rec:m.recoil?m.recoil[0]/m.recoil[1]:0,contact:!!(m.flags&&m.flags.contact)}}
const MC={};const M=n=>MC[n]||(MC[n]=mkMove(n));
const PRI={'Extreme Speed':2,'First Impression':2,'Fake Out':3,'Sucker Punch':1,'Aqua Jet':1,'Shadow Sneak':1,'Bullet Punch':1,'Mach Punch':1,'Ice Shard':1,'Quick Attack':1,'Vacuum Wave':1,'Jet Punch':1,'Thunderclap':1,'Accelerock':1,'Grassy Glide':0,Protect:4,'Dragon Tail':-6,'Circle Throw':-6,Whirlwind:-6,Roar:-6,'Trick Room':-7,Avalanche:-4,Teleport:-6,'Water Shuriken':1,Feint:2,'Upper Hand':3,Detect:4,"King's Shield":4,'Spiky Shield':4,'Baneful Bunker':4,Endure:4,'Wide Guard':3,'Follow Me':2,'Helping Hand':5,Counter:-5,'Mirror Coat':-5,'Focus Punch':-3,'Beak Blast':-3};
const pri=(mon,mv,s)=>{let p=PRI[mv.n]||0;if(mv.n==='Grassy Glide'&&s.gr)p+=1;if(mon.ability==='Prankster'&&mv.st)p+=1;if(mon.ability==='Gale Wings'&&mv.m.type==='Flying'&&s.hp>=1)p+=1;return p};
const bm=x=>x>=0?(2+x)/2:2/(2-x);
// ダメージ表: T[side][i][j][move] = [満タン時の最小,最大, 減っている時の最小,最大]
const HC=new Map(),sk=p=>p.sk??=[p.set.sp,p.set.item,p.set.ability,p.set.nature,p.set.ev,p.set.fallen||0,p.set.tc||''].join();
function hitC(a,d,n,f,ka,kd,full){const k=ka+'|'+kd+'|'+n+'|'+(f.weather||'')+(f.terrain||'')+(full?'F':'');let v=HC.get(k);if(!v){v=hit(a,d,n,f);if(HC.size>60000)HC.clear();HC.set(k,v)}return v}
function tables(A,B,field){const mk=(X,Y)=>X.map(x=>Y.map(y=>{const o={};for(const n of x.set.moves){const mv=M(n);if(!mv||mv.st)continue;const p=hitC(x.full,y.part,n,field,sk(x),sk(y)),f=/Multiscale|Shadow Shield|Tera Shell/.test(y.ability)?hitC(x.full,y.full,n,field,sk(x),sk(y),1):p;o[n]=[f[0],f[1],p[0],p[1]]}return o}));return[mk(A,B),mk(B,A)]}
const fresh=(m,h)=>({hp:h??1,b:{atk:0,def:0,spa:0,spd:0,spe:0},st:m.orb||'',sash:m.sash,berry:m.sitrus,lock:null,out:false,tox:0,slp:0,dis:/Disguise/.test(m.ability),bal:m.balloon});
function speed(m,s,f,tw){let v=m.spe*bm(s.b.spe);if(s.noit&&m.scarf)v/=1.5;if(s.st==='par')v*=.5;if(tw)v*=2;if(f.weather==='Rain'&&m.ability==='Swift Swim'||f.weather==='Sun'&&m.ability==='Chlorophyll'||f.weather==='Sand'&&m.ability==='Sand Rush'||f.weather==='Snow'&&m.ability==='Slush Rush')v*=2;return v}
const wmul=(t,W,d,mv)=>W==='Sun'?t==='Fire'?1.5:t==='Water'?.5:1:W==='Rain'?t==='Water'?1.5:t==='Fire'?.5:1:W==='Sand'&&!mv.phys&&d.types.includes('Rock')||W==='Snow'&&mv.phys&&d.types.includes('Ice')?1/1.5:1,tmul=(t,T,a)=>!a.fly&&(T==='Grassy'&&t==='Grass'||T==='Psychic'&&t==='Psychic'||T==='Electric'&&t==='Electric')?1.3:1;
const tEff=(t,D)=>{let e=1;for(const x of D)e*=G.types.get(t.toLowerCase())?.effectiveness[x]??1;return e};
function dmg(w,side,mvn,avg){const S=w.s[side],O=w.s[1-side],i=S.a,j=O.a,t=w.T[side][i][j][mvn];if(!t)return 0;const mv=M(mvn),a=S.m[i],d=O.m[j];if(FIX[mvn])return t[1]>0?FIX[mvn](d.hp,a.hp*S.p[i].hpMax/O.p[j].hpMax):0;const fl=d.hp>=1?0:2;let x=avg?(t[fl]+t[fl+1])/2:t[fl]+(t[fl+1]-t[fl])*Math.random();
 let ab=mvn==='Body Press'?a.b.def:mvn==='Foul Play'?d.b.atk:mv.phys?a.b.atk:a.b.spa,db=mv.phys||/Psyshock|Secret Sword/.test(mvn)?d.b.def:d.b.spd;
 if(mvn==='Last Respects'||S.p[i].ability==='Supreme Overlord'){const f0=S.p[i].set.fallen||0,f=S.m.filter(m=>m.hp<=0).length+(S.dead||0);if(f>f0)x*=mvn==='Last Respects'?(1+f)/(1+f0):(1+.1*f)/(1+.1*f0)}
 if(mvn==='Avalanche'&&!avg&&O.moved&&O.last&&M(O.last)&&!M(O.last).st)x*=2;
 if(O.p[j].stance&&O.moved&&O.last&&M(O.last)&&!M(O.last).st)x*=2.1;
 if(O.p[j].ability==='Unaware')ab=0;if(S.p[i].ability==='Unaware')db=0;x*=bm(ab)/bm(db);
 if(a.st==='brn'&&S.p[i].orb!=='brn'&&mv.phys&&mvn!=='Facade'&&S.p[i].ability!=='Guts')x*=.5;
 {const B=w.base||w.f,ty=mv.m.type;if(w.f.weather!==B.weather)x*=wmul(ty,w.f.weather,O.p[j],mv)/wmul(ty,B.weather,O.p[j],mv);if((w.f.terrain||'')!==(B.terrain||''))x*=tmul(ty,w.f.terrain,S.p[i])/tmul(ty,B.terrain,S.p[i]);if(w.f.terrain==='Psychic'&&!O.p[j].fly&&pri(S.p[i],mv,a)>0)x=0;if(d.noit&&O.p[j].av&&!mv.phys)x*=1.5}
 if(O.scr>0&&S.p[i].ability!=='Infiltrator')x*=.5;
 if(O.p[j].item==='Air Balloon'&&!d.bal&&mv.m.type==='Ground')x=Math.max(x,.35);
 return x}
function eff(w,side,mvn){const mv=M(mvn);return dmg(w,side,mvn,true)*mv.acc}
function bestHit(w,side){let b=0;const S=w.s[side];for(const n of S.p[S.a].set.moves)b=Math.max(b,eff(w,side,n));return b}
function legal(w,side){const S=w.s[side],p=S.p[S.a],s=S.m[S.a];let L=p.set.moves.filter(n=>M(n));if(s.enc>0&&s.encM&&L.includes(s.encM))L=[s.encM];if(s.lock&&p.choice&&!s.noit)L=L.filter(n=>n===s.lock);if(S.taunt>0||p.item==='Assault Vest')L=L.filter(n=>!M(n).st);L=L.filter(n=>!FIRST.has(n)||!s.out);const R=L.map(n=>({k:'m',n}));if(!L.length)R.push({k:'m',n:'Struggle'});return R}
const bench=S=>S.m.map((m,i)=>i).filter(i=>i!==S.a&&S.m[i].hp>0);
function switchVal(w,side,i){const S=w.s[side],o=S.a;S.a=i;const v=bestHit(w,side)*.9-bestHit(w,1-side)+S.m[i].hp*.3;S.a=o;return v}
// 仮想の対戦で学習した手の選び方。行動ごとの特徴から点を付ける
const NP=30,PB=new Float32Array(NP*8);let PN=typeof MODEL==='undefined'?null:MODEL.pol;const setPol=n=>{PN=n},PH=new Float32Array(64);
function pnet(X,o){const{a,ab,c,s0,n1}=PN;let z=X[o]*s0;for(let j=0;j<n1;j++)PH[j]=ab[j];for(let i=0;i<NP;i++){const v=X[o+i];if(v)for(let j=0;j<n1;j++)PH[j]+=v*a[i*n1+j]}for(let j=0;j<n1;j++)if(PH[j]>0)z+=PH[j]*c[j];return z}
function pfeat(w,side){const S=w.s[side],O=w.s[1-side],me=S.a,p=S.p[me],s=S.m[me],q=O.m[O.a],f=O.p[O.a],R=polL(w,side,true),bn=w.nosw?[]:bench(S),A=[],X=PB;X.fill(0);const inc=Math.min(1.3,bestHit(w,1-side)/s.hp),fast=speed(p,s,w.f,S.tw)>speed(f,q,w.f,O.tw)!==!!w.tr,die=inc>=1&&!fast?1:0;let tot=0,bo=0,fb=0;for(const x of R)if(x[0].k==='m')tot+=x[1];bo=s.b.atk+s.b.spa+s.b.spe+(s.b.def+s.b.spd)*.5;fb=q.b.atk+q.b.spa+q.b.spe;let k=0,sh=null;
 for(const[a,v]of R){if(a.k==='s'){sh=[a.i,v];continue}const o=k*NP;A[k++]=a;X[o]=Math.log(v/tot+1e-4);const mv=a.n==='Struggle'?null:M(a.n);if(!mv)continue;const n=a.n,Q=pri(p,mv,s);
  if(!mv.st){const d=dmg(w,side,n,true)/q.hp,K=d>=1;X[o+2]=Math.min(1.2,d)*mv.acc;X[o+3]=K?mv.acc:0;X[o+4]=K&&(fast||Q>0)?mv.acc:0;X[o+28]=SELF[n]&&Object.values(SELF[n]).some(x=>x<0)&&!K?1:0;X[o+29]=p.choice&&!s.noit?1-Math.min(1,d):0}
  else X[o+7]=die;X[o+9]=0;if(BOOST[n]){X[o+8]=1;X[o+9]=1-Math.min(1,inc);X[o+10]=bo/3}if(HEAL[n]!==undefined){X[o+11]=1;X[o+12]=1-s.hp;X[o+13]=inc}if(HAZ[n]||n==='Toxic Spikes')X[o+14]=O[HAZ[n]]?0:bench(O).length/2;if(STATUS[n])X[o+15]=1;if(PROT.has(n))X[o+16]=1;if(n==='Substitute')X[o+17]=1;if(PIVOT.has(n)&&bn.length){X[o+18]=1;X[o+19]=Math.min(1,inc)}if(mv.st)X[o+20]=1;if(Q>0)X[o+5]=die}
 for(const i of bn){const o=k*NP;A[k++]={k:'s',i};const h=S.m[i],P=S.p[i];X[o]=sh&&sh[0]===i?Math.log(sh[1]/tot+1e-3):Math.log(1e-3);X[o+1]=1;X[o+6]=die;S.a=i;X[o+21]=Math.min(1.2,bestHit(w,side)/q.hp);X[o+22]=Math.min(1.3,bestHit(w,1-side)/h.hp);X[o+23]=speed(P,h,w.f,S.tw)>speed(f,q,w.f,O.tw)!==!!w.tr?1:0;S.a=me;X[o+24]=h.hp;X[o+25]=bo/3;X[o+26]=fb/3;X[o+27]=S.sr?P.srm*.5:0;X[o+5]=inc}
 return{A,X,n:k}}
// どちらの側も同じ考え方で手を選ぶ
function policy(w,side){if(PN){const{A,X,n}=pfeat(w,side);let mx=-1e9,t=0;const z=new Array(n);for(let i=0;i<n;i++){z[i]=pnet(X,i*NP)*(PN.k||1);if(z[i]>mx)mx=z[i]}for(let i=0;i<n;i++)t+=z[i]=Math.exp(z[i]-mx);let r=Math.random()*t,i=0;while((r-=z[i])>0&&i<n-1)i++;return A[i]}return polL(w,side)}
function polL(w,side,raw){const S=w.s[side],O=w.s[1-side],p=S.p[S.a],s=S.m[S.a],q=O.m[O.a];const inc=bestHit(w,1-side);const mine=speed(p,s,w.f,S.tw),his=speed(O.p[O.a],q,w.f,O.tw),fast=mine>his;const L=[];let best=0;
 for(const a of legal(w,side)){if(a.n==='Struggle'){L.push([a,.2]);continue}const mv=M(a.n);let v=.02;
  if(!mv.st){const d=dmg(w,side,a.n,true),k=Math.min(d,q.hp);best=Math.max(best,k);v=k*mv.acc*1.6;if(d>=q.hp)v+=(fast||pri(p,mv,s)>0?1.6:.8)*mv.acc;if(SELF[a.n]&&d<q.hp&&(SELF[a.n].spa||0)<0)v*=.85;if(PIVOT.has(a.n)&&bench(S).length)v+=.12+(inc>.5?.2:0);if(HAZ[a.n]&&!O[HAZ[a.n]])v+=.15}
  else if(BOOST[a.n]){const now=s.b.atk+s.b.spa+s.b.def*.5+s.b.spe*.5;v=inc<s.hp*.55&&now<4?.75*(s.hp):.05}
  else if(HEAL[a.n]!==undefined){v=s.hp<.65&&inc<HEAL[a.n]*.95?.95*(1-s.hp)+.25:.01;if(a.n==='Rest'&&s.hp>.4)v=.01}
  else if(HAZ[a.n])v=O[HAZ[a.n]]?.005:(bench(O).length?.32*bench(O).length*(inc>=s.hp&&!fast?.3:1):.01);
  else if(STATUS[a.n])v=q.st||w.imm(1-side,STATUS[a.n])?.005:STATUS[a.n]==='brn'?(O.p[O.a].full.rawStats.atk>O.p[O.a].full.rawStats.spa?.6:.2):.4;
  else if(PROT.has(a.n))v=p.lefto&&!S.prot?.3:.04;
  else if(a.n==='Substitute')v=s.sub>0||s.hp<=.26?.005:inc<.25?.45:.06;
  else if(a.n==='Leech Seed')v=q.seed||O.p[O.a].types.includes('Grass')?.005:.45;
  else if(a.n==='Toxic Spikes')v=O.ts>=2?.005:.2*bench(O).length;
  else if(a.n==='Tailwind')v=S.tw?.005:.3;else if(a.n==='Trick Room')v=fast===!w.tr?.05:.6;
  else if(WMOVE[a.n]&&w.f.weather===WMOVE[a.n])v=.005;
  else if(a.n==='Taunt')v=O.p[O.a].set.moves.some(n=>M(n)&&M(n).st)&&!O.taunt?.28:.02;
  else if(a.n==='Encore')v=O.last&&M(O.last)&&M(O.last).st?.5:.08;
  else if(a.n==='Destiny Bond')v=fast&&inc>=s.hp?.8:.05;
  else if(/Reflect|Light Screen|Aurora Veil/.test(a.n))v=S.scr?.01:.5;
  else if(a.n==='Trick'||a.n==='Switcheroo')v=.15;
  else if(PHAZE.has(a.n))v=q.b.atk+q.b.spa+q.b.def>0?.6:.12;
  L.push([a,Math.pow(v,2.2)+1e-4])}
 const bn=bench(S);if(bn.length&&!w.nosw){const cur=best*.9-inc+s.hp*.3;let bi=-1,bv=-9;for(const i of bn){const v=switchVal(w,side,i);if(v>bv){bv=v;bi=i}}const adv=bv-cur;const p0=clamp((adv-.35)*.45,0,.5)*(inc>=s.hp&&fast&&best>=q.hp?.1:1);let t=0;for(const x of L)t+=x[1];if(p0>0&&bi>=0)L.push([{k:'s',i:bi},t*p0/(1-p0)])}
 if(raw)return L;return pick(L,Math.random())}
function hurt(w,side,x){const S=w.s[side],p=S.p[S.a],s=S.m[S.a];if(x<=0||s.hp<=0)return;if(x>=s.hp&&s.hp>=1&&(s.sash&&!s.noit||p.ability==='Sturdy')){s.hp=.005;s.sash=false}else s.hp-=x;if(s.hp>0&&s.hp<=.5&&s.berry&&!s.noit){s.hp=Math.min(1,s.hp+.25);s.berry=false}if(s.hp<0)s.hp=0}
function enter(w,side,i){const S=w.s[side],o=S.m[S.a];if(S.p[S.a].ability==='Regenerator'&&o.hp>0)o.hp=Math.min(1,o.hp+.33);if(S.p[S.a].ability==='Natural Cure')o.st='';o.b={atk:0,def:0,spa:0,spd:0,spe:0};o.lock=null;o.out=false;o.tox=0;S.a=i;S.taunt=0;S.last=null;S.db=false;o.sub=0;o.seed=false;o.cu=0;o.enc=0;const p=S.p[i],s=S.m[i];s.gr=w.f.terrain==='Grassy'&&!p.fly;if(S.ts&&!p.fly){if(p.types.includes('Poison'))S.ts=0;else if(!s.st&&!p.types.includes('Steel')&&!w.imm(side,'tox')&&p.item!=='Heavy-Duty Boots')s.st=S.ts>1?'tox':'psn'}if(p.item!=='Heavy-Duty Boots'&&p.ability!=='Magic Guard'){if(S.sr)hurt(w,side,.125*p.srm);if(S.sp&&!p.fly)hurt(w,side,[0,.125,.167,.25][S.sp])}
 if(s.hp>0)setAb(w,side,p);
 if(s.hp>0&&p.ability==='Intimidate'&&!(w.s[1-side].m[w.s[1-side].a].sub>0)){const O=w.s[1-side],t=O.m[O.a];if(!/Clear Body|Inner Focus|Oblivious|White Smoke|Hyper Cutter|Own Tempo|Scrappy|Mirror Armor|Good as Gold|Guard Dog/.test(O.p[O.a].ability))drop(O,{atk:-1})}}
function setW(w,x){if(w.f.weather!==x)w.f={...w.f,weather:x};w.wt=5}
function setAb(w,side,p){if(WAB[p.ability]&&w.f.weather!==WAB[p.ability])setW(w,WAB[p.ability]);if(TAB[p.ability]&&w.f.terrain!==TAB[p.ability]){w.f={...w.f,terrain:TAB[p.ability]};w.tt=5;for(const S of w.s)S.m[S.a].gr=TAB[p.ability]==='Grassy'&&!S.p[S.a].fly}}
// 相手に能力を下げられた時。まけんき、かちき、あまのじゃくも見る
function drop(O,b){const p=O.p[O.a],s=O.m[O.a];if(/Clear Body|White Smoke|Full Metal Body|Mirror Armor/.test(p.ability)||s.sub>0)return;boost(s,b,p.ability==='Contrary');if(p.ability==='Defiant')boost(s,{atk:2});if(p.ability==='Competitive')boost(s,{spa:2})}
const boost=(s,b,c)=>{for(const k in b)s.b[k]=clamp(s.b[k]+(c?-b[k]:b[k]),-6,6)};
function replace(w,side){const S=w.s[side],b=bench(S);if(!b.length)return false;if(NET&&w.vr&&b.length>1&&w.s[1-side].m[w.s[1-side].a].hp>0){let bi=b[0],bv=-9;for(const i of b){const x=clone(w);x.vr=false;enter(x,side,i);let v=val(x);if(side)v=1-v;if(v>bv){bv=v;bi=i}}enter(w,side,bi);if(S.m[S.a].hp<=0)return replace(w,side);return true}let bi=b[0],bv=-9;for(const i of b){const v=switchVal(w,side,i)+Math.random()*.15;if(v>bv){bv=v;bi=i}}enter(w,side,bi);if(S.m[S.a].hp<=0)return replace(w,side);return true}
function useMove(w,side,n){const S=w.s[side],O=w.s[1-side],p=S.p[S.a],s=S.m[S.a],mv=n==='Struggle'?null:M(n);if(s.hp<=0||O.m[O.a].hp<=0)return;S.db=false;if(S.fl){S.fl=false;return}
 if(s.st==='slp'){if(s.slp-->0&&n!=='Sleep Talk')return;s.st=''}
 if(s.st==='par'&&Math.random()<.125)return;
 if(!mv){hurt(w,1-side,.1);hurt(w,side,.25);return}
 const foe=O.p[O.a],q=O.m[O.a];S.last=n;s.out=true;if(p.choice&&!s.noit)s.lock=n;
 if(PROT.has(n)){S.prot=S.prot===1&&Math.random()<.67?1:2;return}if(O.prot===2&&!(mv.st&&(BOOST[n]||HEAL[n]!==undefined||HAZ[n])))return;
 if(mv.st){
  if(BOOST[n]){if(n==='Rest')return;if(n==='Belly Drum'){if(s.hp<=.5)return;s.hp-=.5}boost(s,BOOST[n],p.ability==='Contrary');return}
  if(HEAL[n]!==undefined){if(n==='Rest'){s.hp=1;s.st='slp';s.slp=p.item==='Chesto Berry'&&!s.used?0:2;if(p.item==='Chesto Berry'){s.st='';s.used=1}}else if(n==='Pain Split'){const h=(s.hp*p.hpMax+q.hp*foe.hpMax)/2;s.hp=Math.min(1,h/p.hpMax);q.hp=Math.min(1,h/foe.hpMax)}else s.hp=Math.min(1,s.hp+HEAL[n]);return}
  if(n==='Substitute'){if(s.hp>.25&&!(s.sub>0)){s.hp-=.25;s.sub=.25}return}
  if(WMOVE[n]){setW(w,WMOVE[n]);if(n==='Chilly Reception'&&bench(S).length)replace(w,side);return}
  if(n==='Tailwind'){S.tw=4;return}if(n==='Trick Room'){w.tr=w.tr?0:5;return}
  if(n==='Toxic Spikes'){const T=foe.ability==='Magic Bounce'?S:O;T.ts=Math.min(2,(T.ts||0)+1);return}
  if(n==='Defog'){for(const T of[S,O])T.sr=T.sp=T.ts=0;O.scr=0;return}
  if(HAZ[n]){if(foe.ability==='Magic Bounce'){S[HAZ[n]]=1;return}O[HAZ[n]]=HAZ[n]==='sp'?Math.min(3,(O.sp||0)+1):1;return}
  if(Math.random()>mv.acc)return;
  if(q.sub>0&&!/Taunt|Encore|Whirlwind|Roar|Parting Shot|Haze|Reflect|Screen|Veil|Destiny|Teleport|Baton/.test(n))return;if(n==='Leech Seed'){if(!foe.types.includes('Grass')&&foe.ability!=='Magic Bounce'&&foe.ability!=='Good as Gold')q.seed=true;return}if(n==='Charm'){drop(O,{atk:-2});return}
  if(STATUS[n]){if(foe.ability==='Magic Bounce'||foe.ability==='Good as Gold')return;if(!q.st&&!w.imm(1-side,STATUS[n])){q.st=STATUS[n];q.slp=1+(Math.random()<.5)}return}
  if(n==='Taunt'){O.taunt=3;return}if(n==='Encore'){if(O.last&&!(q.enc>0)){q.enc=3;q.encM=O.last}return}
  if(/Reflect|Light Screen|Aurora Veil/.test(n)){S.scr=5;return}if(n==='Destiny Bond'){S.db=true;return}
  if(PIVOT.has(n)){if(n==='Parting Shot')drop(O,{atk:-1,spa:-1});if(bench(S).length)replace(w,side);return}
  if(PHAZE.has(n)){const b=bench(O);if(b.length)enter(w,1-side,b[Math.random()*b.length|0]);return}
  if(n==='Haze'){boost(s,{},0);for(const k in s.b)s.b[k]=0;for(const k in q.b)q.b[k]=0}
  return}
 if((n==='Sucker Punch'||n==='Thunderclap')&&(O.moved||O.act&&(O.act.k==='s'||M(O.act.n)&&M(O.act.n).st)))return;
 if(Math.random()>mv.acc)return;
 let d=dmg(w,side,n,false);if(d>0&&Math.random()<1/24)d*=1.5;
 const sb=q.sub>0&&d>0&&foe.ability!=='x'&&S.p[S.a].ability!=='Infiltrator'&&!(mv.m.flags&&mv.m.flags.sound);if(sb){const k=Math.min(q.sub,d);q.sub-=d;if(q.sub<1e-6)q.sub=0;if(mv.drain)s.hp=Math.min(1,s.hp+k*foe.hpMax/p.hpMax*mv.drain);if(mv.rec&&!/Rock Head|Magic Guard/.test(p.ability))hurt(w,side,k*foe.hpMax/p.hpMax*mv.rec);if(p.lo&&!s.noit&&p.ability!=='Sheer Force'&&p.ability!=='Magic Guard')hurt(w,side,.1);if(s.hp>0&&SELF[n])boost(s,SELF[n],p.ability==='Contrary');if(n==='Explosion'||n==='Self-Destruct'||n==='Misty Explosion')s.hp=0;if(PIVOT.has(n)&&s.hp>0&&bench(S).length)replace(w,side);return}
 if(d>0&&q.dis){q.dis=false;hurt(w,1-side,.125);d=0}if(d>0&&q.bal)q.bal=false;
 const h0=q.hp;hurt(w,1-side,d);const done=h0-q.hp;
 if(mv.drain)s.hp=Math.min(1,s.hp+done*foe.hpMax/p.hpMax*mv.drain);
 if(mv.rec&&!/Rock Head|Magic Guard/.test(p.ability))hurt(w,side,done*foe.hpMax/p.hpMax*mv.rec);
 if(p.lo&&!s.noit&&done>0&&!/Sheer Force|Magic Guard/.test(p.ability))hurt(w,side,.1);
 if(mv.contact&&d>0){if(foe.helm&&!q.noit)hurt(w,side,1/6);if(/Flame Body/.test(foe.ability)&&!s.st&&Math.random()<.3&&!w.imm(side,'brn'))s.st='brn';if(/^Static$/.test(foe.ability)&&!s.st&&Math.random()<.3&&!w.imm(side,'par'))s.st='par';if(/Rough Skin|Iron Barbs/.test(foe.ability))hurt(w,side,1/8)}
 if(n==='Explosion'||n==='Self-Destruct'||n==='Misty Explosion')s.hp=0;
 if(q.hp<=0&&O.db){s.hp=0}
 if(q.hp<=0&&/Moxie|Chilling Neigh/.test(p.ability))boost(s,{atk:1});if(q.hp<=0&&p.ability==='Battle Bond'&&!s.bb){s.bb=1;boost(s,{atk:1,spa:1,spe:1})}
 if(q.hp>0&&done>0){const t=mv.m.type,A=foe.ability;if(A==='Stamina')boost(q,{def:1});if(A==='Weak Armor'&&mv.phys)boost(q,{def:-1,spe:2});if(A==='Justified'&&t==='Dark'||A==='Thermal Exchange'&&t==='Fire')boost(q,{atk:1});if(A==='Toxic Debris'&&mv.phys)S.ts=Math.min(2,(S.ts||0)+1);if(foe.wp&&!q.noit&&tEff(t,foe.types)>1){boost(q,{atk:2,spa:2});q.noit=true}if(FLN[n]&&!O.moved&&!/Inner Focus|Shield Dust/.test(A)&&Math.random()<FLN[n])O.fl=true}
 if(s.hp>0&&SELF[n]&&d>0)boost(s,SELF[n],p.ability==='Contrary');
 if(q.hp>0&&d>0){if(FOE[n])drop(O,FOE[n]);const e=SEC[n];if(e&&Math.random()<e[1]&&!q.st&&p.ability!=='Sheer Force'&&!w.imm(1-side,e[0]==='psn'?'tox':e[0]))q.st=e[0]}
 if(HAZ[n]&&d>0)O[HAZ[n]]=1;if(n==='Knock Off'&&d>0&&!foe.stone)q.noit=true;if(/^(Rapid|Mortal) Spin$/.test(n)&&d>0){S.sr=S.sp=S.ts=0;s.seed=false}
 if(q.hp>0&&d>0&&PHAZE.has(n)){const b=bench(O);if(b.length)enter(w,1-side,b[Math.random()*b.length|0])}
 if(foe.ability==='Emergency Exit'&&h0>.5&&q.hp<=.5&&q.hp>0&&O.m[O.a]===q&&bench(O).length){replace(w,1-side);O.act=null;return}
 if(PIVOT.has(n)&&d>0&&s.hp>0&&bench(S).length)replace(w,side)}
function endTurn(w){for(let k=0;k<2;k++){const S=w.s[k],p=S.p[S.a],s=S.m[S.a];if(s.hp>0){if(p.lefto&&!(s.noit&&p.ability!=='Poison Heal'))s.hp=Math.min(1,s.hp+(p.ability==='Poison Heal'?.125:.0625));if(w.f.terrain==='Grassy'&&!p.fly)s.hp=Math.min(1,s.hp+.0625);if(p.ability==='Speed Boost'&&s.out)boost(s,{spe:1});if(s.seed&&p.ability!=='Magic Guard'){const O=w.s[1-k],q=O.m[O.a];if(q.hp>0){const x=Math.min(s.hp,.125);hurt(w,k,.125);q.hp=Math.min(1,q.hp+x*p.hpMax/O.p[O.a].hpMax)}}if(s.cu&&p.ability!=='Magic Guard')hurt(w,k,.25);if(s.st==='psn'&&!/Poison Heal|Magic Guard/.test(p.ability))hurt(w,k,.125);if(s.enc>0)s.enc--;if(s.st==='brn'&&p.ability!=='Magic Guard')hurt(w,k,.0625);if(s.st==='tox'&&!/Poison Heal|Magic Guard/.test(p.ability))hurt(w,k,Math.min(.4,.0625*++s.tox));if(w.f.weather==='Sand'&&!p.types.some(t=>/Rock|Ground|Steel/.test(t))&&!/Sand|Magic Guard|Overcoat/.test(p.ability))hurt(w,k,.0625)}if(S.taunt)S.taunt--;if(S.scr)S.scr--;S.prot=S.prot===2?1:0;if(S.tw)S.tw--;S.fl=false;S.moved=false;S.act=null}if(w.tr>0)w.tr--;if(w.tt>0&&--w.tt===0){w.f={...w.f,terrain:''};for(const S of w.s)for(const m of S.m)m.gr=false}
 w.t++;if(w.wt>0&&--w.wt===0)w.f={...w.f,weather:''}}
const alive=S=>S.m.some(m=>m.hp>0);
function turn(w,a,b){const act=[a,b];w.s[0].act=a;w.s[1].act=b;w.s[0].fl=w.s[1].fl=false;for(let k=0;k<2;k++)if(act[k].k==='s')enter(w,k,act[k].i);
 const sp=[0,1].map(k=>speed(w.s[k].p[w.s[k].a],w.s[k].m[w.s[k].a],w.f,w.s[k].tw)),pr=[0,1].map(k=>act[k].k==='m'&&M(act[k].n)?pri(w.s[k].p[w.s[k].a],M(act[k].n),w.s[k].m[w.s[k].a]):0);
 let o=pr[0]!==pr[1]?(pr[0]>pr[1]?[0,1]:[1,0]):sp[0]===sp[1]?(Math.random()<.5?[0,1]:[1,0]):sp[0]>sp[1]!==!!w.tr?[0,1]:[1,0];
 for(const k of o)if(act[k].k==='m'){const S=w.s[k];if(S.m[S.a].hp>0&&S.actor!==S.a&&act[k].from!==undefined&&act[k].from!==S.a)continue;useMove(w,k,act[k].n);S.moved=true}
 endTurn(w);for(let k=0;k<2;k++)if(w.s[k].m[w.s[k].a].hp<=0)replace(w,k)}
function score(w){const A=alive(w.s[0]),B=alive(w.s[1]);if(!B)return A?1:.5;if(!A)return 0;const v=k=>w.s[k].m.reduce((t,m)=>t+(m.hp>0?.45+m.hp*.55:0),0);return 1/(1+Math.exp(-2.6*(v(0)-v(1))))}
const clone=w=>({...w,s:w.s.map(S=>({...S,m:S.m.map(m=>({...m,b:{...m.b}}))}))});
function roll(w,a,b,max){const x=clone(w);turn(x,{...a,from:a.k==='m'?x.s[0].a:undefined},{...b,from:b.k==='m'?x.s[1].a:undefined});let n=0;while(n++<max&&alive(x.s[0])&&alive(x.s[1])){const p=policy(x,0),q=policy(x,1);turn(x,{...p,from:p.k==='m'?x.s[0].a:undefined},{...q,from:q.k==='m'?x.s[1].a:undefined})}return NET?val(x):score(x)}
// 場面を数字にする。0側から見た並びで、控えは残りHPの多い順
const NF=138,FB=new Float32Array(NF);
function info(p){if(p.inf)return p.inf;const m=p.set.moves,L=m.filter(n=>M(n)&&!M(n).st);return p.inf={L,P:L.filter(n=>(PRI[n]||0)>0||n==='Grassy Glide'||p.ability==='Gale Wings'),h:m.some(n=>HEAL[n]!==undefined)?1:0,b:m.some(n=>BOOST[n])?1:0}}
function feat(w,x){const o0=ordr(w.s[0]),o1=ordr(w.s[1]),O=[o0,o1],a0=w.s[0].a,a1=w.s[1].a;let k=0;
 for(const i of o0)for(const j of o1){const A=w.s[0].m[i],B=w.s[1].m[j];if(A.hp<=0||B.hp<=0){x[k++]=0;x[k++]=0;x[k++]=.5;x[k++]=0;x[k++]=0;continue}
  w.s[0].a=i;w.s[1].a=j;const p=w.s[0].p[i],q=w.s[1].p[j];let d=0,e=0,pd=0,pe=0;const I=info(p),J=info(q);for(const n of I.L){const v=eff(w,0,n);if(v>d)d=v}for(const n of J.L){const v=eff(w,1,n);if(v>e)e=v}for(const n of I.P)if(pri(p,M(n),A)>0&&dmg(w,0,n,true)>=B.hp)pd=1;for(const n of J.P)if(pri(q,M(n),B)>0&&dmg(w,1,n,true)>=A.hp)pe=1;
  const s=speed(p,A,w.f,w.s[0].tw),t=speed(q,B,w.f,w.s[1].tw);x[k++]=Math.min(1.5,d/B.hp);x[k++]=Math.min(1.5,e/A.hp);x[k++]=s===t?.5:(s>t)!==!!w.tr?1:0;x[k++]=pd;x[k++]=pe}
 w.s[0].a=a0;w.s[1].a=a1;
 for(let z=0;z<2;z++){const S=w.s[z];for(const i of O[z]){const m=S.m[i],p=S.p[i],I=info(p),v=m.hp>0;x[k++]=v?m.hp:0;x[k++]=v?1:0;x[k++]=v&&m.st==='brn'?1:0;x[k++]=v&&m.st==='par'?1:0;x[k++]=v&&(m.st==='tox'||m.st==='psn')?p.orb==='tox'?-.5:1:0;x[k++]=v&&m.st==='slp'?1:0;x[k++]=v&&m.sash&&m.hp>=1&&!m.noit?1:0;x[k++]=v?I.h:0;x[k++]=v?I.b:0;x[k++]=v&&(p.lefto||m.berry)&&!m.noit?1:0}
  const m=S.m[S.a],p=S.p[S.a],b=m.b;x[k++]=b.atk/3;x[k++]=b.def/3;x[k++]=b.spa/3;x[k++]=b.spd/3;x[k++]=b.spe/3;x[k++]=m.sub>0?1:0;x[k++]=m.lock&&p.choice&&!m.noit?1:0;x[k++]=m.seed?1:0;x[k++]=S.taunt>0?1:0;
  x[k++]=S.sr?1:0;x[k++]=(S.sp||0)/3;x[k++]=(S.ts||0)/2;x[k++]=S.scr>0?1:0;x[k++]=S.tw>0?1:0}
 const W=w.f.weather;x[k++]=W==='Sun'?1:0;x[k++]=W==='Rain'?1:0;x[k++]=W==='Sand'?1:0;x[k++]=W==='Snow'?1:0;x[k++]=w.tr?1:0;return x}
const ordr=S=>{const a=S.a;let b=(a+1)%3,c=(a+2)%3;if(S.m.length<3){const r=[a];for(let i=0;i<3;i++)if(i!==a)r.push(i);return r}if(S.m[c].hp>S.m[b].hp||S.m[c].hp===S.m[b].hp&&S.p[c].spe>S.p[b].spe){const t=b;b=c;c=t}return[a,b,c]};
// 仮想の対戦で学習した、場面の勝ちやすさ
let NET=typeof MODEL==='undefined'?null:MODEL.net;const H1=new Float32Array(256),H2=new Float32Array(256);
function setNet(n){if(!n){NET=null;return}NET=n}
function net(x){const{a,b,c,ab,bb,cb,n1,n2}=NET;for(let j=0;j<n1;j++)H1[j]=ab[j];for(let i=0;i<NF;i++){const v=x[i];if(v===0)continue;const o=i*n1;for(let j=0;j<n1;j++)H1[j]+=v*a[o+j]}for(let j=0;j<n2;j++)H2[j]=bb[j];for(let i=0;i<n1;i++){const v=H1[i];if(v<=0)continue;const o=i*n2;for(let j=0;j<n2;j++)H2[j]+=v*b[o+j]}let z=cb;for(let j=0;j<n2;j++)if(H2[j]>0)z+=H2[j]*c[j];return z}
function val(w){const A=alive(w.s[0]),B=alive(w.s[1]);if(!B)return A?1:.5;if(!A)return 0;return 1/(1+Math.exp(-net(feat(w,FB))))}
function look(w,a,b){const x=clone(w);turn(x,{...a,from:a.k==='m'?x.s[0].a:undefined},{...b,from:b.k==='m'?x.s[1].a:undefined});return val(x)}
const IMM=(p,st)=>{const t=p.types,a=p.ability;if(/Good as Gold|Purifying Salt|Comatose/.test(a))return true;if(st==='brn')return t.includes('Fire')||/Water Bubble|Water Veil|Flash Fire/.test(a)&&a!=='Flash Fire';if(st==='par')return t.includes('Electric')||t.includes('Ground')||a==='Limber';if(st==='tox')return t.includes('Poison')||t.includes('Steel')||a==='Immunity'||a==='Poison Heal';if(st==='slp')return /Insomnia|Vital Spirit|Sweet Veil/.test(a);return false};
// 相手の選出率: 技の通りから各ポケモンの評価を出し、3体選ばれる確率に直す
const selMemo=new Map();
function selection(opp,my){const key=JSON.stringify([opp.map(o=>o.sp),my.map(m=>[m.sp,m.item,m.moves])]);if(selMemo.has(key))return selMemo.get(key);const F=_field({});const mine=my.map(prep);const v=opp.map(o=>{const U=DATA.mon[o.sp];if(!U)return .3;const[n,e]=[parseSpread(U.s[0][0]).nature,parseSpread(U.s[0][0]).ev];const p=prep({sp:o.sp,item:U.i[0]?U.i[0][0]:'',ability:U.a[0]?U.a[0][0]:'',nature:n,ev:e,moves:U.m.slice(0,6).map(x=>x[0])});let t=0;for(const m of mine){let a=0,b=0;for(const x of p.set.moves)if(M(x)&&!M(x).st)a=Math.max(a,hit(p.full,m.part,x,F)[1]);for(const x of m.set.moves)if(M(x)&&!M(x).st)b=Math.max(b,hit(m.full,p.part,x,F)[1]);t+=Math.min(a,1.1)-Math.min(b,1.1)+(p.spe>m.spe?.15:-.15)}return t/mine.length+Math.min(U.u,.3)*1.2});
 const w=v.map(x=>Math.exp(1.8*x));selMemo.set(key,w);if(selMemo.size>20)selMemo.delete(selMemo.keys().next().value);return w}
const need=o=>o.seen||o.active;
function selProb(opp,w){const fixed=opp.filter(need).length,left=Math.min(CAL.left??3,Math.max(0,3-fixed));const c=opp.map(()=>0),N=600;for(let i=0;i<N;i++)for(const j of draw(opp,w,left))c[j]++;return opp.map((o,i)=>need(o)?1:c[i]/N)}
function draw(opp,w,left){const idx=opp.map((o,i)=>i).filter(i=>!need(opp[i])),r=[];while(r.length<left&&idx.length){const j=pick(idx.map(i=>[i,w[i]]),Math.random());r.push(j);idx.splice(idx.indexOf(j),1)}return r}
// st: {my:[{sp,item,ability,nature,ev,moves,hp,status,b,active}], opp:[{sp,seen,active,hp,status,b,item,ability,moves,w}], field}
function world(st,mine,sel,F){const od=st.opp.filter(o=>o.hp<=0).length;const fix=st.opp.map((o,i)=>i).filter(i=>need(st.opp[i]));if(CAL.left!==undefined&&fix.length<3)st={...st,opp:st.opp.slice()};const ids=[...fix,...draw(st.opp,sel,Math.max(0,3-fix.length))].slice(0,3);if(CAL.left!==undefined)ids.slice(fix.length+CAL.left).forEach(i=>st.opp[i]={...st.opp[i],hp:0});let stone=ids.some(i=>st.opp[i].item&&megaOf(st.opp[i].sp,st.opp[i].item));const os=ids.map(i=>{const s=sampleSet(st.opp[i],stone);if(megaOf(s.sp,s.item))stone=true;if(st.opp[i].active){s.fallen=od;s.tc=st.opp[i].tc}return s});const B=os.map(prep);
 const side=(P,src,a,h)=>({p:P,a,m:P.map((p,i)=>{const s=fresh(p,src[i].hp??1);s.st=src[i].status||p.orb||'';if(s.st==='slp')s.slp=1;if(src[i].hp<1){s.sash=false;s.dis=false}if(src[i].hp<=.5)s.berry=false;if(src[i].b&&i===a)Object.assign(s.b,src[i].b);if(src[i].lock)s.lock=src[i].lock;if(src[i].out)s.out=true;if(src[i].cu&&i===a)s.cu=1;return s}),sr:h.sr?1:0,sp:h.sp||0,taunt:0,scr:h.scr||0,tw:0,last:null,prot:0});
 const f=st.field||{};const a0=Math.max(0,st.my.findIndex(m=>m.active)),b0=Math.max(0,ids.findIndex(i=>st.opp[i].active));const osrc=ids.map(i=>st.opp[i]);
 const w={T:null,f:{weather:f.weather||'',terrain:f.terrain||''},t:0,wt:f.weather?4:0,tt:f.terrain?4:0,tr:f.tr?3:0,s:[side(mine,st.my,a0,f.my||{}),side(B,osrc,b0,f.opp||{})]};w.imm=(k,x)=>IMM(w.s[k].p[w.s[k].a],x);w.base=w.f;for(const S of w.s){const m=S.m[S.a];m.gr=w.f.terrain==='Grassy'&&!S.p[S.a].fly}w.T=tables(mine,B,F);w.ids=ids;return w}
// 公開されている対戦の勝ち負けに合わせて、勝率の目盛りを直す
const cal=v=>{v=clamp(v,.001,.999);return 1/(1+Math.pow((1-v)/v,CAL.sc))};
const CAL={ls:.7,w2:[0.4779,0.5055,0.473,-0.0514,-0.0315,-0.0496,-0.3343,0.8229,0.8904,0.7754,0.6565,0.5468,-0.4826,-0.3272,0.5191,-0.9373,0.2452,0.2119,-0.9342,-0.9472,-0.0501,-0.0496,1.5044,-0.5089,0.4623,1.1222,-0.0708,0.1759,0.2119,0.3933,-0.3766,-0.3229,1.6224,0.4887,1.6404,-0.4646,0.2452,0.1986,1.7773,-0.6352,0.5468,-0.0681,-0.5902,-0.1568,-0.1041,-0.5034,-0.3471,-1.1413,-0.4083,-0.5005,-0.0809,0.0106,-0.1067,-0.0363,0.8837,-2.9116,0.3371,0.7243,-0.1725,0.8629],bc:[0.4891,0.041,0.1201,0.0079,0.2767,1.2473,-0.7285,-0.2427,0.8735,0.7146,-0.126,0.2513,0.4181,-0.0329,-0.7973,0.9588,1.0875,0.5912,-1.1421,1.0358,0.9806,0.6161,-0.4653,0.543,0.1062,-0.576,-0.0744,-0.8314,-0.1141,-0.1131,-0.515,-0.2995,0.035,0.2543,0.2033,-0.268,-0.0327,1.4667,1.3046,0.4955,0.8003,-0.6864,2.0567],dep:2,mix:0,hw:.5,sc:.4,w:[.592,.58,.035,.16,.066,.078,.029,.407,.097,.166,.34,.638,.228,-.217,.099,-.281,.066,-.23,-.183,-.292]};
// 相手の型ごとに、相手の動きを分けて解く。自分は型を知らないので、どの型にも同じ混ぜ方をする
function pprob(w,side,b){const{A,X,n}=pfeat(w,side),z=[];let mx=-1e9,t=0;for(let i=0;i<n;i++){z[i]=pnet(X,i*NP);mx=Math.max(mx,z[i])}for(let i=0;i<n;i++)t+=z[i]=Math.exp(z[i]-mx);return b.map(y=>{const i=A.findIndex(a=>a.k===y.k&&(a.k==='m'?a.n===y.n:a.i===y.i));return i<0?0:z[i]/t})}
// 型ごとに、次のターンもお互いの有力な手どうしで解いてから勝ちやすさを見る
function topk(w,side,k){const{A,X,n}=pfeat(w,side),z=[];for(let i=0;i<n;i++)z.push([pnet(X,i*NP),A[i]]);z.sort((x,y)=>y[0]-x[0]);const m=z[0][0];return z.slice(0,k).filter(x=>x[0]>m-6).map(x=>x[1])}
function solve(M){const n=M.length,m=M[0].length;if(n===1)return Math.min(...M[0]);if(m===1)return Math.max(...M.map(r=>r[0]));const u=new Float64Array(n),v=new Float64Array(m),P=new Float64Array(n),Q=new Float64Array(m);let i=0,j=0;const T=24;for(let t=0;t<T;t++){P[i]++;Q[j]++;for(let a=0;a<n;a++)u[a]+=M[a][j];for(let b=0;b<m;b++)v[b]+=M[i][b];i=0;for(let a=1;a<n;a++)if(u[a]>u[i])i=a;j=0;for(let b=1;b<m;b++)if(v[b]<v[j])j=b}return(u[i]+v[j])/2/T}
function deep(w,a,b,k,d){const x=clone(w);turn(x,{...a,from:a.k==='m'?x.s[0].a:undefined},{...b,from:b.k==='m'?x.s[1].a:undefined});if(!alive(x.s[0])||!alive(x.s[1]))return val(x);const A=topk(x,0,k),B=topk(x,1,k);return solve(A.map(p=>B.map(q=>d>1?deep(x,p,q,2,d-1):look(x,p,q))))}
// 公開対戦の強い人の手から学習した、候補手の点数の特徴
const NQ=NP+10,XQ=new Float32Array(NQ*8),SQ={Spore:0,'Sleep Powder':0,Hypnosis:0,Yawn:0,Sing:0,'Thunder Wave':1,Glare:1,'Stun Spore':1,Nuzzle:1,'Will-O-Wisp':2,Scald:2,Toxic:3,'Baneful Bunker':3};
function qfeat(w,s,acts,F){const f=pfeat(w,s),n=f.n,S=w.s[s],O=w.s[1-s],oo=ordr(O),me=ordr(S),a0=O.a;XQ.fill(0);for(let i=0;i<n;i++){const o=i*NQ;for(let j=0;j<NP;j++)XQ[o+j]=f.X[i*NP+j];const a=f.A[i],e=o+NP;if(a.k==='s'){XQ[e]=a.i===me[1]?1:0;XQ[e+1]=a.i===me[2]?1:0;continue}const m=a.n==='Struggle'?null:M(a.n);if(!m)continue;
 if(!m.st)for(let j=1;j<3;j++){const k=oo[j];if(k===undefined||!O.m[k]||O.m[k].hp<=0)continue;O.a=k;XQ[e+1+j]=Math.min(1.2,dmg(w,s,a.n,true)/O.m[k].hp);O.a=a0}const t=SQ[a.n];if(t!==undefined)XQ[e+4+t]=1;XQ[e+8]=m.pri>0?1:0;XQ[e+9]=1-m.acc}
 if(F instanceof Map){f.A.forEach((a,j)=>{const k=a.k==='m'?a.n:'>'+S.p[a.i].set.sp;let e=F.get(k);if(!e)F.set(k,e=new Float64Array(NQ+1));e[NQ]++;for(let z=0;z<NQ;z++)e[z]+=XQ[j*NQ+z]});return}
 acts.forEach((a,q)=>{const j=f.A.findIndex(b=>b.k===a.k&&(a.k==='m'?b.n===a.n:b.i===a.i));if(j>=0)for(let z=0;z<NQ;z++)F[q][z]+=XQ[j*NQ+z]})}
function bayes(BW,n,hq,mix,hw){const u=new Float64Array(n),ps=new Float64Array(n);let P=new Float64Array(n).fill(1/n);const T=120,Z=BW.map(b=>{const m=b.k.length;let t=0;let u0=1e-9,H=b.k.map(k=>hq[k]||0);for(const x of H)u0+=x;H=H.map((x,j)=>hw*x/u0+(1-hw)*b.h[j]+1e-4);for(const x of H)t+=x;return{M:b.M,m,H:H.map(x=>x/t),v:new Float64Array(m),Q:new Float64Array(m).fill(1/m),s:new Float64Array(m)}});
 for(let it=1;it<=T;it++){const eta=9/Math.sqrt(it),g=new Float64Array(n);for(const z of Z){for(let i=0;i<n;i++){let e=0;const r=z.M[i];for(let j=0;j<z.m;j++)e+=r[j]*z.Q[j];g[i]+=e}}
  for(const z of Z){let mx=-1e9,t=0;for(let j=0;j<z.m;j++){let e=0;for(let i=0;i<n;i++)e+=P[i]*z.M[i][j];z.v[j]-=e;if(z.v[j]>mx)mx=z.v[j]}for(let j=0;j<z.m;j++)t+=z.Q[j]=Math.exp(eta*(z.v[j]-mx));for(let j=0;j<z.m;j++){z.Q[j]/=t;z.s[j]+=z.Q[j]/T}}
  let mx=-1e9,t=0;for(let i=0;i<n;i++){u[i]+=g[i]/Z.length;if(u[i]>mx)mx=u[i]}for(let i=0;i<n;i++)t+=P[i]=Math.exp(eta*(u[i]-mx));for(let i=0;i<n;i++){P[i]/=t;ps[i]+=P[i]/T}}
 const val=Array(n).fill(0);for(const z of Z)for(let i=0;i<n;i++)for(let j=0;j<z.m;j++)val[i]+=(mix*z.s[j]+(1-mix)*z.H[j])*z.M[i][j]/Z.length;return{val,p:[...ps]}}
async function analyze(st,{ms=900,onStep,signal}={}){
 const md=st.my.filter(m=>m.hp<=0).length;st={...st,my:st.my.map(m=>m.active?{...m,fallen:md}:{...m,tc:null})};const F=_field(st.field||{}),mine=st.my.map(prep),sel=selection(st.opp,st.team||st.my);const acts=[];const ai=Math.max(0,st.my.findIndex(m=>m.active)),me=st.my[ai];
 const lk=me.lock&&/^Choice/.test(me.item||'')?me.lock:null;
 for(const n of me.moves)if(M(n)&&(!lk||n===lk)&&!(me.item==='Assault Vest'&&M(n).st)&&!(FIRST.has(n)&&me.out))acts.push({k:'m',n});st.my.forEach((m,i)=>{if(i!==ai&&m.hp>0)acts.push({k:'s',i,sp:m.sp})});
 const W=acts.map(()=>({})),C={},t0=performance.now();let worlds=0,sims=0,last=t0;
 const FQ=acts.map(()=>new Float64Array(NQ));let fq=0,fo1=0;const FO=new Map();const PR=acts.map(()=>0);let PRn=0;const BW=[],dealt=acts.map(()=>[]),took={},spd=[],myS=[];
 while(performance.now()-t0<ms||worlds<(CAL.mw||30)){if(signal&&signal.aborted)return null;const w=world(st,mine,sel,F);worlds++;const O=w.s[1];
  const b=legal(w,1).map(x=>({...x,key:x.n}));for(const i of bench(O))b.push({k:'s',i,key:'>'+O.p[i].set.sp});
  if(CAL.ply&&b.length>(CAL.bk||4)){const v=pprob(w,1,b),ix=b.map((_,i)=>i).sort((x,y)=>v[y]-v[x]).slice(0,CAL.bk||4),bb=ix.map(i=>b[i]);b.length=0;b.push(...bb)}
  if(fo1<40&&(CAL.dbg||CAL.w2)){fo1++;qfeat(w,1,null,FO)}
  if(CAL.wf){CAL.lastActs=acts;CAL.wf(w,acts)}
  // 予測の土台は「その型ならこう動く」を数回試した頻度
  const pr={};for(let r=0;r<6;r++){const x=polL(w,1);const k=x.k==='m'?x.n:'>'+O.p[x.i].set.sp;pr[k]=(pr[k]||0)+1/6}
  if(CAL.bc&&fq<10){fq++;qfeat(w,0,acts,FQ)}
  if(PN&&(CAL.pr||CAL.gate||CAL.bc)&&BW.length<400){const v=pprob(w,0,acts);v.forEach((x,i)=>PR[i]+=x);PRn++}
  const WB=CAL.mix!==null&&BW.length<400?{k:b.map(y=>y.key),M:acts.map(()=>[]),h:PN?pprob(w,1,b):b.map(y=>pr[y.key]||0)}:null;if(WB)BW.push(WB);
  for(const y of b){const c=C[y.key]??={n:0,p:0,mv:y.k==='m'?y.n:null,sw:y.k==='s'?O.p[y.i].set.sp:null};c.n++;c.p+=pr[y.key]||0;
   acts.forEach((a,i)=>{const e=W[i][y.key]??=[0,0];const z=CAL.ply?deep(w,a,y,CAL.k||3,CAL.ply):NET&&!CAL.dep?look(w,a,y):roll(w,a,y,CAL.dep??9);e[0]+=z;e[1]++;sims++;if(WB)WB.M[i].push(z)})}
  if(worlds<=160){spd.push(speed(O.p[O.a],O.m[O.a],w.f,0));for(const n of O.p[O.a].set.moves){const t=w.T[1][O.a][ai][n];if(t){const f=st.my[ai].hp>=1?0:2;(took[n]??=[]).push([t[f],t[f+1]])}}
   acts.forEach((a,i)=>{if(a.k==='m'){const t=w.T[0][ai][O.a][a.n];if(t){const f=O.m[O.a].hp>=1?0:2;dealt[i].push([t[f],t[f+1]])}}})}
  if(performance.now()-last>40){await new Promise(r=>setTimeout(r));last=performance.now();if(onStep)onStep((performance.now()-t0)/ms)}}
 const keys=Object.keys(C);for(const k of keys)C[k].a=C[k].n/worlds,C[k].h=C[k].p/worlds;
 const w=(i,k)=>{const e=W[i][k];return e?NET?e[0]/e[1]:(e[0]+.5)/(e[1]+1):.5};
 let p=acts.map(()=>1/acts.length),q=keys.map(k=>C[k].h+.02*C[k].a);const nq=x=>{const t=x.reduce((a,b)=>a+b,0)||1;return x.map(v=>v/t)};q=nq(q);
 for(let r=0;r<60;r++){const ea=acts.map((_,i)=>keys.reduce((t,k,j)=>t+q[j]*w(i,k),0));const mx=Math.max(...ea);const p2=nq(ea.map(v=>Math.exp(40*(v-mx))));p=p.map((v,i)=>v*.85+p2[i]*.15);
  const eb=keys.map((k,j)=>acts.reduce((t,_,i)=>t+p[i]*w(i,k),0));const mn=Math.min(...eb);const q2=nq(keys.map((k,j)=>(C[k].h+.03*C[k].a)*Math.exp(-5*(eb[j]-mn))));q=q.map((v,j)=>v*.85+q2[j]*.15)}
 // 公開対戦の人の手に合わせて、予測の重みを直す
 const fo=st.opp.find(o=>o.active)||st.opp[0],eb0=keys.map((k,j)=>acts.reduce((t,_,i)=>t+p[i]*w(i,k),0)),mn0=Math.min(...eb0),kr=(L,h)=>L&&L.length?L.reduce((t,x)=>t+(x[0]>=h?1:x[1]<h?0:(x[1]-h)/(x[1]-x[0]||1)),0)/L.length:0;
 const thr=Math.max(0,...acts.map((a,i)=>a.k==='m'?kr(dealt[i],fo.hp??1)*(M(a.n).acc):0)),slow=spd.length?spd.filter(x=>x<speed(mine[ai],{b:{spe:0,...(me.b||{})},st:me.status||''},{weather:(st.field||{}).weather||''},0)).length/spd.length:.5;
 const X=keys.map((k,j)=>{const c=C[k],m=c.mv&&M(c.mv),atk=m&&!m.st,T=took[k],h=me.hp??1,D=T&&T.length?Math.min(1,T.reduce((t,x)=>t+(x[0]+x[1])/2,0)/T.length/h):0,KO=atk?kr(T,h):0,so=c.sw&&st.opp.find(o=>o.sp===c.sw);
  return[Math.log(q[j]+.005),Math.log(c.a+.02),-(eb0[j]-mn0),atk?D:0,KO,c.sw?1:0,c.sw?thr:0,c.sw?thr*slow:0,c.sw?fo.hp??1:0,c.sw&&so&&so.seen?1:0,c.mv&&c.mv===fo.last?1:0,m&&m.st?1:0,m&&m.st?thr*slow:0,m&&m.st&&fo.out?1:0,m&&m.pri>0&&atk?KO:0,m&&PIVOT.has(c.mv)?1:0,m&&PROT.has(c.mv)?1:0,m&&BOOST[c.mv]?1:0,m&&HAZ[c.mv]?1:0,c.sw&&!fo.out?1:0]});
 for(let j=0;j<keys.length&&fo1;j++){const e=FO.get(keys[j]);for(let z=0;z<NQ;z++)X[j].push(e?e[z]/e[NQ]:0)}
 if(CAL.w2&&fo1){const z=X.map(x=>x.reduce((t,v,i)=>t+v*CAL.w2[i],0)),mz=Math.max(...z);q=nq(z.map(v=>Math.exp(v-mz)))}else if(CAL.w){const z=X.map(x=>CAL.w.reduce((t,v,i)=>t+v*x[i],0)),mz=Math.max(...z);q=nq(z.map(v=>Math.exp(v-mz)))}
 let val=acts.map((_,i)=>keys.reduce((t,k,j)=>t+q[j]*w(i,k),0));
 if(BW.length){const r=bayes(BW,acts.length,Object.fromEntries(keys.map((k,j)=>[k,q[j]])),CAL.mix,CAL.hw??.98);val=r.val;p=r.p}const rng=L=>{if(!L.length)return null;const a=L.map(x=>x[0]).sort((x,y)=>x-y),b=L.map(x=>x[1]).sort((x,y)=>x-y);return[a[a.length*.1|0],b[Math.min(b.length-1,b.length*.9|0)]]};
 const foe=st.opp.find(o=>o.active)||st.opp[0];const ko=(L,h)=>L.length?L.reduce((t,x)=>t+(x[0]>=h?1:x[1]<h?0:(x[1]-h)/(x[1]-x[0]||1)),0)/L.length:0;
 const res=acts.map((a,i)=>({...a,fq:FQ[i],pp:PRn?PR[i]/PRn:0,win:val[i],use:p[i],dmg:rng(dealt[i]),ko:ko(dealt[i],foe.hp??1)})).sort((a,b)=>b.win+.015*b.ko-a.win-.015*a.ko);
 if(CAL.bc&&fq){const W=CAL.bc,lg=v=>{v=clamp(v,.001,.999);return Math.log(v/(1-v))};for(const x of res){let z=(CAL.ls||0)*lg(x.win)+W[0]*lg(x.win)+W[1]*x.ko+W[2]*Math.log(x.pp+.002);for(let j=0;j<NQ;j++)z+=W[3+j]*x.fq[j]/fq;x.z=z}res.sort((x,y)=>y.z-x.z)}else if(PRn){const S=x=>x.win+.015*x.ko+(CAL.pr||0)*Math.log(x.pp+.02);res.sort((x,y)=>S(y)-S(x));if(CAL.gate){const t=res.reduce((m,x)=>x.pp>m.pp?x:m);if(res[0].win-t.win<CAL.gate){res.splice(res.indexOf(t),1);res.unshift(t)}}}
 const bi=acts.findIndex(a=>res[0].k===a.k&&(a.k==='m'?a.n===res[0].n:a.i===res[0].i));
 for(const a of res)a.win=cal(a.win);
 const pred=keys.map((k,j)=>({key:k,mv:C[k].mv,sw:C[k].sw,p:q[j],win:cal(w(bi,k)),dmg:C[k].mv&&took[k]?rng(took[k]):null,ko:C[k].mv&&took[k]?ko(took[k],me.hp??1):0})).sort((a,b)=>b.p-a.p);
 spd.sort((a,b)=>a-b);const my=speed(mine[ai],{b:{spe:0,...(me.b||{})},st:me.status||''},{weather:(st.field||{}).weather||''},0);
 const wlist=pred.filter(x=>x.p>=.03);
 return{acts:res,pred,worst:wlist.slice().sort((a,b)=>a.win-b.win)[0]||pred[0],...(CAL.dbg?{keys,X,q}:{}),sel:selProb(st.opp,sel),my:Math.round(my),opp:[Math.round(spd[spd.length*.05|0]||0),Math.round(spd[Math.min(spd.length-1,spd.length*.95|0)]||0)],first:spd.length?spd.filter(x=>x<my).length/spd.length+spd.filter(x=>x===my).length/spd.length/2:.5,worlds,sims}}
// 見せ合い: 自分の6体から3体と先発を選ぶ
async function choose(team,opp,{ms=1200,onStep}={}){const F=_field({}),P=team.map(prep),sel=selection(opp,team);const C=[];for(let a=0;a<team.length;a++)for(let b=0;b<team.length;b++)for(let c=b+1;c<team.length;c++)if(a!==b&&a!==c){const s=[a,b,c].filter(i=>megaOf(team[i].sp,team[i].item)).length;if(s<2)C.push({ids:[a,b,c],w:0,n:0})}
 const t0=performance.now();let last=t0,n=0;const O=opp.map(o=>({...o,seen:false,active:false,hp:1,b:null,status:''}));let pool=C;
 while(performance.now()-t0<ms||n<4){const g=draw(O,sel,3);let stone=false;const S=g.map(i=>{const s=sampleSet(O[i],stone);if(megaOf(s.sp,s.item))stone=true;return prep(s)});const T=tables(P,S,F);
  for(const c of pool){const src=c.ids,mk=(Q,a)=>({p:Q,a,m:Q.map(q=>fresh(q,1)),sr:0,sp:0,taunt:0,scr:0,tw:0,last:null,prot:0});const w={T:[src.map(i=>T[0][i]),T[1].map(r=>src.map(i=>r[i]))],f:{weather:'',terrain:''},t:0,wt:0,s:[mk(src.map(i=>P[i]),0),mk(S,Math.random()*S.length|0)]};w.imm=(k,x)=>IMM(w.s[k].p[w.s[k].a],x);w.base=w.f;setAb(w,0,w.s[0].p[w.s[0].a]);setAb(w,1,w.s[1].p[w.s[1].a]);let k=0;while(k++<11&&alive(w.s[0])&&alive(w.s[1])){const a=policy(w,0),b=policy(w,1);turn(w,{...a,from:a.k==='m'?w.s[0].a:undefined},{...b,from:b.k==='m'?w.s[1].a:undefined})}c.w+=score(w);c.n++}
  n++;if(n===25||n===70)pool=C.slice().sort((a,b)=>b.w/b.n-a.w/a.n).slice(0,n===25?20:8);
  if(performance.now()-last>40){await new Promise(r=>setTimeout(r));last=performance.now();if(onStep)onStep((performance.now()-t0)/ms)}}
 return{best:pool.slice().sort((a,b)=>b.w/b.n-a.w/a.n).map(c=>({ids:c.ids,win:cal(c.w/c.n)})),sel:selProb(O,sel),n}}
// 実際に減ったHPから、相手の持ち物と振り方の重みを更新する
// 振り方と持ち物の組み合わせごとに、見えたダメージや行動順の起こりやすさを掛ける
const PC=new Map();function pset(sp,ab,s,i,mv){const k=[sp,ab,s,i,mv].join('|');let p=PC.get(k);if(!p){const e=parseSpread(s);p=prep({sp,item:i,ability:ab,nature:e.nature,ev:e.ev,moves:mv?[mv]:[]});if(PC.size>4000)PC.clear();PC.set(k,p)}return p}
const itemsOf=(o,U)=>o.item?[[o.item,1]]:U.i.slice(0,12);
// c は、持ち物の違いをどこまで信じるか。自分の型が推測の時は、振り方の手がかりだけを強く使う（保存済みの記録では、持ち物まで強く動かすと外れが増えた）
function upd(o,U,f0,c){let f=f0;if(c!=null&&c<1&&!o.item){const V={},G={},I=itemsOf(o,U),t=I.reduce((a,x)=>a+x[1],0)||1;for(const s of U.s){const v=V[s[0]]={};let g=0;for(const i of I)g+=i[1]/t*(v[i[0]]=f0(s[0],i[0]));G[s[0]]=g}f=(s,i)=>G[s]>0?G[s]*Math.pow(V[s][i]/G[s],c):0}o.w??={};const J=o.w.J??={};let mx=0;const L=[];for(const s of U.s)for(const i of itemsOf(o,U)){const k=s[0]+'|'+i[0],v=(J[k]??1)*f(s[0],i[0]);L.push([k,v]);if(v>mx)mx=v}if(!(mx>0))return;for(const[k,v]of L)J[k]=Math.max(v/mx,1e-4)}
// 見えた量 x が、計算の範囲 [a,b] からどれだけ離れているか。自分の型が推測の時は、少しの外れは許し、大きく外れた型だけを下げる
function near(x,a,b,sure){const t=CAL.tol??.015,sg=sure?.02:CAL.sg??.03,d=x<a-t?(a-t-x)/Math.max(.05,a):x>b+t?(x-b-t)/Math.max(.05,b):0;return .05/(b-a+2*t)*(d?Math.exp(-d*d/2/sg/sg):1)}
// 自分の能力ポイントがまだ確かめられていない時は、よくある振り方のうち、HPが画面と合うものを重み付きで並べる
const ALT=new Map();function alts(my){if(my.sure===1)return[[prep(my),1]];const k=[my.sp,my.item,my.ability,my.nature,my.ev,my.key,my.hp].join('|');let L=ALT.get(k);if(L)return L;const U=DATA.mon[my.sp];L=[];if(U)for(const[s,p]of U.s){const e=parseSpread(s);if(Math.abs(e.ev[0]-my.ev[0])>2)continue;const q=L.find(q=>q.e.nature===e.nature&&q.e.ev.every((v,i)=>Math.abs(v-e.ev[i])<=4));q?q.p+=p:L.push({e,p})}L.sort((a,b)=>b.p-a.p);L=L.slice(0,4);const t=L.reduce((a,x)=>a+x.p,0);L=t>0?L.map(x=>[prep({...my,nature:x.e.nature,ev:x.e.ev}),x.p/t]):[[prep(my),1]];if(ALT.size>300)ALT.clear();ALT.set(k,L);return L}
function learn(o,my,mvn,frac,dir,field,x){x=x||{};const q0=my.sure===1?.01:CAL.q0??.02;const U=DATA.mon[o.sp];if(!U||!M(mvn)||M(mvn).st||!(frac>0))return;const F=_field(field||{},(field||{})[dir==='deal'?'opp':'my']),mm=alts(my),X={ah:x.ah??1,dh:x.dh??.99,ab:x.ab||{},db:x.db||{},orb:x.orb,dorb:x.dorb,st:x.st,dst:x.dst};
 upd(o,U,(s,i)=>{const p=pset(o.sp,abOf(o,i),s,i,mvn);const back=dir==='deal'&&!(field||{}).raw?(i==='Leftovers'?.0625:0):0;const x=frac+back;let z=0;for(const[m,w]of mm){const r=dir==='deal'?hitX(m,p,mvn,F,X):hitX(p,m,mvn,F,X);z+=w*near(x,r[0],r[1],my.sure===1)}return z+q0},my.sure===1?1:CAL.ic??.15)}
// どちらが先に動いたか
function learnOrder(o,my,oppFirst,field,x){const{a=0,b=1,d=0,ob=null}=x||{};const U=DATA.mon[o.sp];if(!U)return;const f={weather:(field||{}).weather||''},v0={b:{spe:0,...(my.b||{})},st:my.status||''},mine=speed(prep(my),v0,f,0);
 upd(o,U,(s,i)=>{const v=speed(pset(o.sp,abOf(o,i),s,i,''),{b:{spe:0,...(ob||o.b||{})},st:o.status||''},f,0),c=v===mine?.5:(v>mine)===oppFirst?1:oppFirst&&i==='Quick Claw'?.2:.03;return(1-d)*(a+b*c)+d*.5})}
// 自分の技が分からなくても、自分の技は4つと分かっているので、減らした量と合う技を均して型を絞る。合う技の名前も返す
function learnDeal(o,my,C,frac,field,x,d){x=x||{};const U=DATA.mon[o.sp];if(!U||!(frac>0)||!C.length)return[];const fl=field||{},F=_field(fl,fl.opp),mm=alts(my),X={ah:x.ah??1,dh:x.dh??.99,ab:x.ab||{},db:x.db||{},orb:x.orb,dorb:x.dorb,st:x.st,dst:x.dst},t=CAL.tol??.015,V={},R={},N={};let mx=0;for(const[s,ps]of U.s)for(const[i,pi]of itemsOf(o,U)){const q=parseSpread(s),e=q.ev,k0=[q.nature,e[0],e[2],e[4],i,e[1]].join();let z=V[k0];if(z===undefined){z=.02;for(const[n,w0]of C)for(const[m,w1]of mm){const w=w0*w1,r=hitX(m,pset(o.sp,abOf(o,i),s,i,''),n,F,X);const v=w*near(frac,r[0],r[1],my.sure===1);z+=v;if(frac>=r[0]-t&&frac<=r[1]+t)N[n]=(N[n]||0)+v*ps*pi}V[k0]=z}R[s+'|'+i]=z;if(z>mx)mx=z}if(mx>.02)upd(o,U,(s,i)=>(1-d)*R[s+'|'+i]/mx+d,my.sure===1?1:CAL.ic??.15);return Object.entries(N).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
// 技が分からなくても、受けた量から型を絞る。技の候補 C=[[技,重み]] をならして見る。d は、当てにならない割合
function learnTake(o,my,C,frac,field,d){if(!my.sure)d=Math.max(d,.4);const U=DATA.mon[o.sp];if(!U||!(frac>0)||!C.length)return;const F=_field(field||{},(field||{}).my),m=prep(my),R={},V={},t=CAL.tol??.015;let mx=0;for(const[s]of U.s)for(const[i]of itemsOf(o,U)){const q=parseSpread(s),e=q.ev,k0=[q.nature,e[1],e[2],e[3],e[5],i].join();let z=V[k0];if(z===undefined){z=.02;for(const[n,w]of C){if(w<.01)continue;const r=hit(pset(o.sp,abOf(o,i),s,i,n).full,m.part,n,F);if(frac>=r[0]-t&&frac<=r[1]+t)z+=w*.05/(r[1]-r[0]+2*t)}V[k0]=z}R[s+'|'+i]=z;if(z>mx)mx=z}upd(o,U,(s,i)=>(1-d)*R[s+'|'+i]/mx+d)}
const post=(o,k)=>{const U=DATA.mon[o.sp];if(!U)return[];const w=o.w||{},a=U[k].reduce((t,x)=>t+x[1],0);let L;if(w.J){const I=o.item?[[o.item,1]]:U.i,m={};for(const s of U.s)for(const i of I){const v=s[1]*i[1]*(w['i:'+i[0]]??1)*(w['s:'+s[0]]??1)*(w.J[s[0]+'|'+i[0]]??1)*suitW(s[0],o.moves),z=k==='s'?s[0]:i[0];m[z]=(m[z]||0)+v}L=k==='s'||k==='i'&&!o.item?U[k].map(x=>[x[0],m[x[0]]||0]):U[k].map(x=>[x[0],x[1]])}else L=U[k].map(x=>[x[0],x[1]*(w[k+':'+x[0]]??1)*(k==='s'?suitW(x[0],o.moves):1)]);const b=L.reduce((t,x)=>t+x[1],0)||1;return L.map(x=>[x[0],x[1]*a/b]).sort((x,y)=>y[1]-x[1])};
// 1体ずつ向かい合った時の、与えるダメージと受けるダメージ。相手の型は多い順の組み合わせに重みを付けて並べる
function likely(o){const S=post(o,'s').filter(x=>x[1]>0).slice(0,8),I=o.item?[[o.item,1]]:post(o,'i').filter(x=>x[1]>0).slice(0,4),L=[];for(const s of S)for(const i of I.length?I:[['',1]]){const e=parseSpread(s[0]);L.push([{sp:o.sp,item:i[0],ability:abOf(o,i[0]),nature:e.nature,ev:e.ev,moves:[],fallen:o.fallen,tc:o.active?o.tc:null},s[1]*i[1]])}L.sort((a,b)=>b[1]-a[1]);const k=L.slice(0,16),t=k.reduce((a,x)=>a+x[1],0)||1;return k.map(x=>[prep(x[0]),x[1]/t])}
const factor=(mv,x,y,ab,db,burn)=>{if(mv.n==='Foul Play')ab=0;let f=bm(y.ability==='Unaware'?0:ab)/bm(x.ability==='Unaware'?0:db);if(burn&&mv.phys&&mv.n!=='Facade'&&x.ability!=='Guts')f*=.5;return f};
// 能力の変化は、数字でも {atk,def,spa,spd} でも受け取る
const bo=(b,k)=>b&&typeof b==='object'?b[k]||0:b||0;
// 相手のありそうな型をならべて、先に動ける割合を出す
function order(my,me,o,field){const f={weather:(field||{}).weather||''},v=(p,x)=>speed(p,{b:{spe:0,...((x||{}).b||{})},st:(x||{}).status||''},f,0),mine=Math.floor(v(prep(my),me)),L=likely(o).map(([p,w])=>[Math.floor(v(p,o)),w]);let first=0;for(const[y,w]of L)first+=w*(mine>y?1:mine===y?.5:0);const K=L.filter(x=>x[1]>.02).map(x=>x[0]);return{first,mine,lo:Math.min(...K),hi:Math.max(...K)}}
const CRIT=new Set(['Aeroblast','Air Cutter','Aqua Cutter','Attack Order','Blaze Kick','Crabhammer','Cross Chop','Cross Poison','Drill Run','Esper Wing','Ivy Cudgel','Karate Chop','Leaf Blade','Night Slash','Poison Tail','Psycho Cut','Razor Leaf','Razor Wind','Sky Attack','Slash','Snipe Shot','Spacial Rend','Stone Edge','Shadow Claw','Triple Arrows']);const bst=(b,k)=>typeof b==='number'?{[k]:b}:{...(b||{})};
// 2〜5回当たる技は、少ない時と多い時の両方を見る
function hitX(A,D,n,F,x){if(FIX[n])return fixT(n,D.full)?[1,1]:[0,0];try{const a=A.full.clone(),d=(x.dh>=1&&!D.stance?D.full:D.part).clone(),phys=M(n).phys;a.boosts={...a.boosts,...bst(x.ab,phys?'atk':'spa')};d.boosts={...d.boosts,...bst(x.db,phys?'def':'spd')};a.originalCurHP=Math.max(1,Math.round(a.maxHP()*Math.min(1,x.ah)));d.originalCurHP=Math.max(1,Math.round(d.maxHP()*Math.min(1,x.dh)));if(x.burn&&!a.status)a.status='brn';if((x.orb===undefined?n==='Fake Out':!x.orb)&&!x.burn&&/^(Toxic|Flame) Orb$/.test(a.item||''))a.status='';if(x.dorb===0&&/^(Toxic|Flame) Orb$/.test(d.item||''))d.status='';if(x.st&&!a.status)a.status=x.st;if(x.dst&&!d.status)d.status=x.dst;if(/^(Explosion|Self-Destruct|Misty Explosion|Mind Blown)$/.test(n)&&(d.ability==='Damp'&&!/Mold Breaker|Teravolt|Turboblaze/.test(a.ability||'')||a.ability==='Damp'))return[0,0];if(F.terrain==='Psychic'&&a.ability==='Gale Wings'&&M(n).m.type==='Flying'&&x.ah>=1&&!D.fly)return[0,0];
 // 急所ランクが3以上なら、必ず急所に当たる（ネギを持ったネギガナイトなど）
 const cr=(mvOf(n).critRatio>1||CRIT.has(n)?1:0)+(a.item==='Leek'&&/^(Farfetch|Sirfetch)/.test(a.name)?2:0)+(/^(Scope Lens|Razor Claw)$/.test(a.item||'')?1:0)+(a.ability==='Super Luck'?1:0);
 const mh=mvOf(n).multihit,V=Array.isArray(mh)?(a.ability==='Skill Link'?[mh[1]]:a.item==='Loaded Dice'&&mh[1]===5?[4,5]:mh):[0],one=h=>{const m=new calc.Move(G,n,{ability:a.ability,item:a.item,species:a.name,...(cr>2?{isCrit:true}:{}),...(h?{hits:h}:{}),...(n==='Last Respects'&&a.alliesFainted?{overrides:{basePower:50+50*a.alliesFainted}}:{})});return minmax(calc.calculate(G,a,d,m,F).damage)};const p=one(V[0]),q=V.length>1?one(V[V.length-1]):p;return[p[0]/d.maxHP(),q[1]/d.maxHP()]}catch(e){if(CAL.dbg)throw e;return[0,0]}}
function sheet(my,o,opt){const fl=opt.field||{},FD=_field(fl,fl.opp),FT=_field(fl,fl.my),m=prep({...my,fallen:opt.mf,tc:opt.mt}),L=likely({...o,fallen:opt.of}),wq=(V,q)=>{const a=[...V].sort((x,y)=>x[0]-y[0]);let t=0;for(const x of a){t+=x[1];if(t>=q-1e-9)return x[0]}return a[a.length-1][0]};
 const row=(n,deal,p)=>{const mv=M(n);if(!mv)return null;if(mv.st)return{n,p,st:true};const lo=[],hi=[];let k=0,all=1,any=0;const R=[];for(const[y,w]of L){const A=deal?m:y,D=deal?y:m,h=Math.max(.001,(deal?opt.oh:opt.mh)-((deal?opt.osr:opt.msr)&&D.item!=='Heavy-Duty Boots'?.125*D.srm:0)),d=hitX(A,D,n,deal?FD:FT,{ah:deal?opt.mh:opt.oh,dh:h,ab:deal?opt.ma:opt.oa,db:deal?opt.od:opt.md,burn:deal?opt.mburn:opt.oburn,orb:deal?opt.mst?1:opt.morb:o.status?1:opt.oorb,dorb:deal?o.status?1:opt.oorb:opt.mst?1:opt.morb,st:deal?opt.mst:o.status,dst:deal?o.status:opt.mst}),z=FIX[n]&&d[1]?FIX[n](h,(deal?opt.mh:opt.oh)*A.hpMax/D.hpMax):null,a=z??d[0],b=z??d[1];lo.push([a,w]);hi.push([b,w]);k+=w*(a>=h?1:b<h?0:(b-h)/(b-a||1));R.push([a,b,h,w])}
  const lab=c=>{let s=0,t=0;for(const[a,b,h,w]of R){if(a*c>=h)s+=w;if(b*c>=h)t+=w}return[s,t]};let hits=0,sure=false;for(let c=1;c<=4;c++){const[s,t]=lab(c);if(s>=.98){hits=c;sure=true;break}if(t>.02){hits=c;break}}
  return{n,p,lo:wq(lo,.1),hi:wq(hi,.9),min:Math.min(...lo.map(x=>x[0])),max:Math.max(...hi.map(x=>x[0])),k,hits,sure}};
 const known=(o.moves||[]).map(n=>[n,0]),rest=known.length<4?post(o,'m').filter(x=>!(o.moves||[]).includes(x[0])):[];
 return{deal:my.moves.map(n=>row(n,true)).filter(Boolean),take:[...known,...rest].slice(0,10).map(x=>row(x[0],false,x[1])).filter(Boolean)}}
// 素早さの実数値: 無振り、準速、最速、スカーフ
function speeds(sp,item){const f=megaOf(sp,item)||sp,g=(n,e)=>new calc.Pokemon(G,f,{level:50,nature:n,evs:{spe:e}}).rawStats.spe,U=DATA.mon[sp];const mx=g('Timid',32);return{mega:f!==sp,none:g('Serious',0),semi:g('Serious',32),max:mx,scarf:f===sp&&(U.i.find(x=>x[0]==='Choice Scarf')||[0,0])[1]>.01||item==='Choice Scarf'?Math.floor(mx*1.5):0}}
const realSpeed=s=>Math.floor(prep(s).spe);
const defaultSet=n=>{const U=DATA.mon[n];if(!U)return null;const e=parseSpread(U.s[0][0]);return{sp:n,item:U.i[0]?U.i[0][0]:'',ability:U.a[0]?U.a[0][0]:'',nature:e.nature,ev:e.ev,moves:U.m.slice(0,4).map(x=>x[0])}};
const shift=(n,ab)=>/Protean|Libero/.test(ab||'')&&M(n)?M(n).m.type:null;
return{alts,learnDeal,suitW,likely,abL,abOf,hitX,WAB,TAB,WMOVE,FOE,_:{feat,setPol,pfeat,NP,look,net,val,setNet,NF,info,prep,sampleSet,tables,fresh,world,roll,turn,policy,alive,score,clone,legal,bench,dmg,eff,bestHit,speed,pri,M,IMM,selection,draw,megaOf,FIX,setAb,_field,need,enter,HEAL,STATUS},CAL,seen,shift,sheet,order,speeds,realSpeed,BOOST,SELF,HAZ,PIVOT,PRI,learnOrder,learnTake,analyze,choose,learn,post,parseSpread,defaultSet,megaOf,spOf,mvOf,itOf,types:n=>spOf(n)?.types||[],G}})();
