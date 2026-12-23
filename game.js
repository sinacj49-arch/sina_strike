const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const save={coins:0,best:0,unlocked:1,quality:'high',muted:false,owned:['s0'],ship:'s0',tut:false,stars:{},up:{dmg:0,rate:0,spd:0,hp:0,shield:0,coin:0,crit:0}};
try{Object.assign(save,JSON.parse(localStorage.getItem('neonShooter')||'{}'))}catch(e){}
const store=()=>{try{localStorage.setItem('neonShooter',JSON.stringify(save))}catch(e){}};
const Q={high:{dpr:2,glow:12,parts:30},medium:{dpr:1.5,glow:6,parts:16},low:{dpr:1,glow:0,parts:8}};
const LEVELS=30,CONT=500,WINGC=75;

const UPS=[
 {k:'dmg',name:'قدرت شلیک',col:'#ff4d6d',desc:'هر گلوله ۱۲٪ قوی‌تر در هر سطح'},
 {k:'rate',name:'سرعت شلیک',col:'#ffd23f',desc:'۵٪ شلیک سریع‌تر در هر سطح'},
 {k:'spd',name:'سرعت حرکت',col:'#00ffa3',desc:'جنگنده ۴٪ سریع‌تر دنبال انگشتت میاد (چابکی)'},
 {k:'hp',name:'جان بیشتر',col:'#ff3ea5',desc:'هر دو سطح یک جان اضافه (تا ۳ جان بیشتر)'},
 {k:'shield',name:'سپر',col:'#00e5ff',desc:'شروع هر دور با سپر؛ هر سطح ۱۰ ثانیه سپر (سطح ۶ = ۶۰ ثانیه)'},
 {k:'coin',name:'سکه‌ی بیشتر',col:'#ffb02e',desc:'۱۰٪ سکه‌ی بیشتر در هر سطح'},
 {k:'crit',name:'ضربه‌ی بحرانی',col:'#b388ff',desc:'۵٪ شانس ضربه‌ی دوبرابر در هر سطح'}
];
const UPCOST=[250,400,650,1000,1600,2600];

let AC=null;const sLast={};
const SND={
 click:[{w:'square',f:700,e:1000,d:.05,v:.05}],
 shoot:[{w:'square',f:900,e:350,d:.06,v:.02}],
 hit:[{w:'triangle',f:320,e:160,d:.05,v:.04}],
 kill:[{w:'sawtooth',f:320,e:60,d:.16,v:.07},{w:'sine',f:1100,e:1700,d:.08,v:.04,t:.05}],
 hurt:[{w:'sawtooth',f:220,e:40,d:.4,v:.12}],
 shield:[{w:'sine',f:500,e:1200,d:.25,v:.08}],
 boss:[{w:'sawtooth',f:90,e:45,d:.9,v:.12},{w:'square',f:180,e:90,d:.6,v:.05,t:.25}],
 bossdie:[{w:'sawtooth',f:260,e:30,d:.8,v:.12},{w:'square',f:520,e:60,d:.6,v:.06,t:.1},{w:'sine',f:900,e:1800,d:.3,v:.05,t:.5}],
 win:[523,659,784,1047].map((f,i)=>({w:'triangle',f:f,e:f*1.01,d:.22,v:.08,t:i*.14})),
 lose:[392,330,262,196].map((f,i)=>({w:'sawtooth',f:f,e:f*.98,d:.28,v:.07,t:i*.2})),
 buy:[{w:'sine',f:800,e:1200,d:.1,v:.07},{w:'sine',f:1200,e:1800,d:.12,v:.07,t:.09}],
 power:[{w:'sine',f:500,e:1500,d:.2,v:.08},{w:'sine',f:800,e:2000,d:.25,v:.07,t:.12}],
 record:[659,880,1175].map((f,i)=>({w:'triangle',f:f,e:f,d:.18,v:.07,t:i*.1}))
};
const MINGAP={shoot:90,hit:60,kill:50,click:30,shield:400};
function snd(type){
  if(save.muted)return;
  try{
    const now=performance.now();
    if(sLast[type]&&now-sLast[type]<(MINGAP[type]||0))return;
    sLast[type]=now;
    if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();
    if(AC.state==='suspended')AC.resume();
    const t=AC.currentTime;
    SND[type].forEach(n=>{
      const st=t+(n.t||0),o=AC.createOscillator(),g=AC.createGain();
      o.type=n.w;o.frequency.setValueAtTime(n.f,st);
      o.frequency.exponentialRampToValueAtTime(Math.max(20,n.e),st+n.d);
      g.gain.setValueAtTime(n.v,st);g.gain.exponentialRampToValueAtTime(.001,st+n.d);
      o.connect(g);g.connect(AC.destination);o.start(st);o.stop(st+n.d+.02);
    });
  }catch(e){}
}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('button'))snd('click')});

let MG=null,musTimer=0,musStep=0,musNext=0,musVol=.3,NB=null;
const NOTE=m=>440*Math.pow(2,(m-69)/12);
const CHORDS=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]];
const BASSN=[45,41,36,43];
function mTone(w,f,t,d,v){
  const o=AC.createOscillator(),g=AC.createGain();
  o.type=w;o.frequency.setValueAtTime(f,t);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);
  o.connect(g);g.connect(MG);o.start(t);o.stop(t+d+.02);
}
function mNoise(t,d,v){
  if(!NB){const n=Math.floor(AC.sampleRate*.2);NB=AC.createBuffer(1,n,AC.sampleRate);const a=NB.getChannelData(0);for(let i=0;i<n;i++)a[i]=Math.random()*2-1}
  const s=AC.createBufferSource(),g=AC.createGain();
  s.buffer=NB;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);
  s.connect(g);g.connect(MG);s.start(t);s.stop(t+d+.02);
}
function mStep(t,s){
  const bar=(s>>4)&3,st=s&15,ch=CHORDS[bar];
  if(st%4===0){
    const o=AC.createOscillator(),g=AC.createGain();
    o.type='sine';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(45,t+.12);
    g.gain.setValueAtTime(.9,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);
    o.connect(g);g.connect(MG);o.start(t);o.stop(t+.18);
  }
  if(st===4||st===12)mNoise(t,.12,.45);
  if(st%4===2)mNoise(t,.04,.2);
  if(st%2===0)mTone('sawtooth',NOTE(BASSN[bar]+(st%4===2?12:0)),t,.18,.3);
  mTone('square',NOTE(ch[(st*2+(st>>2))%3]+12*(1+(st%8>=4?1:0))),t,.1,.1);
  if(bar>=2&&st%8===0)mTone('triangle',NOTE(ch[2]+24),t,.5,.12);
}
function mSched(){
  if(!AC||save.muted)return;
  let n=0;
  while(musNext<AC.currentTime+.3&&n++<8){mStep(musNext,musStep);musNext+=.1171875;musStep=(musStep+1)&63}
}
function musicStart(){
  if(save.muted||musTimer)return;
  try{
    if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();
    if(AC.state==='suspended')AC.resume();
    if(!MG){MG=AC.createGain();MG.connect(AC.destination)}
    MG.gain.value=musVol;musNext=AC.currentTime+.1;musStep=0;musTimer=setInterval(mSched,100);
  }catch(e){}
}
function musicStop(){clearInterval(musTimer);musTimer=0}
function musicVol(v){musVol=v;try{if(MG&&AC)MG.gain.setTargetAtTime(v,AC.currentTime,.25)}catch(e){}}

function wing(n,sx,sy,w,t){
  const r=[[.4,-n*.35],[w,sy],[w*.9,sy+.7],[sx,sy+.5],[t,2.2]];
  return[[0,-n]].concat(r,r.slice().reverse().map(p=>[-p[0],p[1]]));
}
const SH_A=[[0,-2.4],[.5,-.7],[2,1.2],[.6,1],[.45,2],[-.45,2],[-.6,1],[-2,1.2],[-.5,-.7]];
const SH_B=[[0,-2.6],[.4,-1],[2.4,1.6],[.8,1.5],[.4,2.1],[-.4,2.1],[-.8,1.5],[-2.4,1.6],[-.4,-1]];
const SH_C=[[0,-2.5],[.6,-.3],[1.6,.4],[1.2,1.2],[.5,.9],[.3,2.2],[-.3,2.2],[-.5,.9],[-1.2,1.2],[-1.6,.4],[-.6,-.3]];
const PODL=[[-1.4,.2],[-1,.2],[-1,2],[-1.4,2]],PODR=[[1.4,.2],[1,.2],[1,2],[1.4,2]],FIN=[[0,-.4],[.25,1.2],[-.25,1.2]];

const WEAP={
  single:[{dx:0,a:0}],
  double:[{dx:-7,a:0},{dx:7,a:0}],
  triple:[{dx:0,a:0},{dx:0,a:-.2},{dx:0,a:.2}],
  side2:[{dx:-18,a:0},{dx:18,a:0}],
  quad:[{dx:-6,a:0},{dx:6,a:0},{dx:-17,a:0},{dx:17,a:0}],
  fan5:[{dx:0,a:0},{dx:0,a:-.15},{dx:0,a:.15},{dx:0,a:-.3},{dx:0,a:.3}],
  wide3:[{dx:0,a:0},{dx:-18,a:0},{dx:18,a:0}]
};
const WNAME={single:'تک‌تیر',double:'دو تیر موازی',triple:'سه تیر بادبزنی',side2:'دو تیر از بال‌ها',quad:'چهار تیر',fan5:'پنج تیر بادبزنی',wide3:'سه تیر (وسط و دو بال)'};

const SHIPS=[
{id:'s0',name:'نئون آبی',col:'#00e5ff',fl:'#ff8a3e',price:0,poly:[SH_A],eng:[0],w:'single',dmg:1,rate:.22,spd:1,desc:'جنگنده‌ی استاندارد برای شروع؛ تک‌تیر و کنترل راحت.'},
{id:'s1',name:'شعله',col:'#ff8a3e',fl:'#ffe14d',price:300,poly:[SH_B],eng:[-.6,.6],w:'double',dmg:1,rate:.22,spd:1,desc:'بال دلتا و دو موتور؛ دو تیر موازی برای پوشش بیشتر.'},
{id:'s2',name:'زمرد',col:'#00ffa3',fl:'#00e5ff',price:600,poly:[SH_C],eng:[0],w:'triple',dmg:1,rate:.24,spd:1.05,desc:'سه تیر بادبزنی؛ عالی برای دشمنان پراکنده.'},
{id:'s3',name:'شبح بنفش',col:'#b388ff',fl:'#ff3ea5',price:1000,poly:[[[0,-2],[2.6,1.4],[1.6,1.2],[1.1,2],[0,1.3],[-1.1,2],[-1.6,1.2],[-2.6,1.4]]],eng:[-1.1,1.1],w:'double',dmg:1.3,rate:.2,spd:1.1,desc:'بمب‌افکن شبح با بال‌های پهن و ضربه‌ی قوی‌تر.'},
{id:'s4',name:'طلایی',col:'#ffd23f',fl:'#ff4d6d',price:1500,poly:[[[0,-2.8],[.3,-1.2],[2.2,.4],[2.2,1],[.5,.8],[.3,2],[-.3,2],[-.5,.8],[-2.2,1],[-2.2,.4],[-.3,-1.2]]],eng:[0],w:'side2',dmg:1.3,rate:.2,spd:1.1,desc:'دو تیر مستقیم از لبه‌ی بال‌ها به سمت جلو.'},
{id:'s5',name:'توفان',col:'#4dc3ff',fl:'#ffffff',price:2000,poly:[[[-1,-2.4],[-.6,-1],[-.6,1.8],[-1.4,1.8],[-1.4,-1]],[[1,-2.4],[.6,-1],[.6,1.8],[1.4,1.8],[1.4,-1]],[[-1,0],[1,0],[1,.8],[-1,.8]]],eng:[-1,1],w:'wide3',dmg:1.3,rate:.19,spd:1.1,desc:'دو بدنه‌ی موازی و دو موتور؛ شلیک از وسط و هر دو بال.'},
{id:'s6',name:'عقاب',col:'#ff7a59',fl:'#ffd23f',price:2500,poly:[[[0,-2.5],[.4,-1.2],[1,-1.4],[1.1,-.6],[2.8,.6],[2.6,1.2],[.8,.8],[.4,2],[-.4,2],[-.8,.8],[-2.6,1.2],[-2.8,.6],[-1.1,-.6],[-1,-1.4],[-.4,-1.2]]],eng:[-.5,.5],w:'triple',dmg:1.6,rate:.2,spd:1.1,desc:'بال‌های تیز و پیش‌بال‌دار با سه تیر پرقدرت.'},
{id:'s7',name:'خنجر',col:'#e8f1ff',fl:'#00e5ff',price:3000,poly:[[[0,-3],[.25,-1],[.9,1.2],[.25,.9],[.2,2.2],[-.2,2.2],[-.25,.9],[-.9,1.2],[-.25,-1]]],eng:[0],w:'single',dmg:2,rate:.14,spd:1.3,desc:'سبک و چابک؛ تک‌تیر سریع و سنگین.'},
{id:'s8',name:'هیولا',col:'#ff3ea5',fl:'#ffd23f',price:3600,poly:[[[0,-2],[1.4,-1],[1.8,1],[1,2],[-1,2],[-1.8,1],[-1.4,-1]],[[0,-1],[.5,0],[0,.6],[-.5,0]]],eng:[-.8,.8],w:'quad',dmg:1.6,rate:.22,spd:.85,desc:'زره‌پوش سنگین با چهار تیر؛ کندتر ولی قدرتمند.'},
{id:'s9',name:'کهکشان',col:'#8c9bff',fl:'#ff3ea5',price:4200,poly:[[[0,-2.4],[.3,-.8],[.3,1.8],[-.3,1.8],[-.3,-.8]],[[.3,-.4],[2.6,-1.6],[2.6,-1],[.3,.6]],[[-.3,-.4],[-2.6,-1.6],[-2.6,-1],[-.3,.6]]],eng:[-.2,.2],w:'side2',dmg:1.8,rate:.17,spd:1.2,desc:'بال‌های ضربدری و شلیک سریع از دو سمت.'},
{id:'s10',name:'صاعقه',col:'#ffe14d',fl:'#ff8a3e',price:5000,poly:[wing(2.6,.9,1,2,.5)],eng:[-.5,.5],w:'quad',dmg:1.8,rate:.2,spd:1.15,desc:'چهار تیر سریع با موتور تیز؛ مخصوص تمیزکاری.'},
{id:'s11',name:'یخ‌شکن',col:'#9be7ff',fl:'#4dc3ff',price:5800,poly:[wing(2.2,1.2,.6,2.6,.8)],eng:[-.7,.7],w:'wide3',dmg:2,rate:.18,spd:1.1,desc:'بال‌های پهن و سه تیر سنگین.'},
{id:'s12',name:'آتش‌فشان',col:'#ff5a36',fl:'#ffd23f',price:6700,poly:[wing(2.8,.6,1.4,1.8,.3)],eng:[0],w:'fan5',dmg:1.8,rate:.22,spd:1.1,desc:'پنج تیر بادبزنی؛ آتش روی همه‌ی جهت‌ها.'},
{id:'s13',name:'طوفان سرخ',col:'#ff3355',fl:'#ffffff',price:7700,poly:[wing(3,1.4,.8,3,.7)],eng:[-.9,.9],w:'double',dmg:2.4,rate:.14,spd:1.2,desc:'دو تیر خیلی سریع و سنگین.'},
{id:'s14',name:'ماه‌گرفتگی',col:'#c9a0ff',fl:'#6d5bff',price:8800,poly:[wing(2,.8,.2,2.2,.9)],eng:[-.7,.7],w:'side2',dmg:2.4,rate:.16,spd:1.2,desc:'شلیک مستقیم از دو بال با قدرت بالا.'},
{id:'s15',name:'کوسه',col:'#3de0c0',fl:'#ff8a3e',price:10000,poly:[wing(3.2,1.8,1.2,2.4,.4),FIN],eng:[0],w:'quad',dmg:2.6,rate:.16,spd:1.2,desc:'تیغه‌ی اقیانوس؛ چهار تیر و باله‌ی میانی.'},
{id:'s16',name:'عقرب',col:'#ffaa33',fl:'#ff3355',price:11500,poly:[wing(2.4,.5,1,3,.6),FIN],eng:[-.6,.6],w:'fan5',dmg:2.4,rate:.18,spd:1.2,desc:'نیش‌دار و چابک با پنج تیر.'},
{id:'s17',name:'ققنوس',col:'#ff6fd8',fl:'#ffd23f',price:13000,poly:[wing(3,1,1.6,3.2,1.1),FIN],eng:[-1,0,1],w:'fan5',dmg:2.8,rate:.16,spd:1.25,desc:'پنج تیر سنگین، سه موتور و سرعت بالا.'},
{id:'s18',name:'اژدها',col:'#7dff6a',fl:'#ff3ea5',price:15000,poly:[wing(3.4,1.6,.4,2.8,1),PODL,PODR],eng:[-1.2,0,1.2],w:'quad',dmg:3.2,rate:.15,spd:1.25,desc:'چهار تیر پرقدرت و سه موتور.'},
{id:'s19',name:'سلطان نئون',col:'#ffffff',fl:'#00e5ff',price:18000,poly:[wing(3.6,2,1,3.4,1.2),PODL,PODR,FIN],eng:[-1.2,-.5,.5,1.2],w:'fan5',dmg:3.6,rate:.12,spd:1.3,desc:'قوی‌ترین جنگنده؛ چهار موتور و پنج تیر.'}
];
const curShip=()=>SHIPS.find(s=>s.id===save.ship)||SHIPS[0];
function drawShip(c,sh,x,y,u,gb,flame){
  c.lineJoin='round';
  sh.poly.forEach(pg=>{
    c.beginPath();
    pg.forEach((v,i)=>i?c.lineTo(x+v[0]*u,y+v[1]*u):c.moveTo(x+v[0]*u,y+v[1]*u));
    c.closePath();
    c.shadowBlur=0;c.fillStyle=sh.col+'33';c.fill();
    c.strokeStyle=sh.col;c.shadowColor=sh.col;c.shadowBlur=gb;c.stroke();
  });
  let mx=0,my=0,ny=0;
  sh.poly[0].forEach(v=>{if(Math.abs(v[0])>mx){mx=Math.abs(v[0]);my=v[1]}if(v[1]<ny)ny=v[1]});
  const w0=c.lineWidth;
  c.shadowBlur=0;c.strokeStyle='rgba(255,255,255,.45)';c.lineWidth=Math.max(1,w0*.6);
  c.beginPath();c.moveTo(x,y+ny*u*.8);c.lineTo(x,y+1.8*u);
  c.moveTo(x-mx*u*.55,y+my*u*.7);c.lineTo(x-.3*u,y+.1*u);
  c.moveTo(x+mx*u*.55,y+my*u*.7);c.lineTo(x+.3*u,y+.1*u);
  c.stroke();c.lineWidth=w0;
  c.fillStyle='rgba(190,245,255,.8)';c.beginPath();c.ellipse(x,y+ny*u*.3,.26*u,.6*u,0,0,6.2832);c.fill();
  if(flame){
    const fs=flame===true?1:flame;
    const fl=(ex,wd,len,col)=>{
      const fx=x+ex*u;c.fillStyle=col;
      c.beginPath();c.moveTo(fx-wd*u,y+1.9*u);
      c.quadraticCurveTo(fx-wd*u*.6,y+(1.9+len*.55)*u,fx,y+(1.9+len)*u);
      c.quadraticCurveTo(fx+wd*u*.6,y+(1.9+len*.55)*u,fx+wd*u,y+1.9*u);
      c.closePath();c.fill();
    };
    sh.eng.forEach(ex=>{
      const L=(4.4+Math.random()*2)*fs;
      c.shadowColor=sh.fl;c.shadowBlur=gb*1.4;fl(ex,.45,L,sh.fl+'cc');
      c.shadowBlur=0;fl(ex,.3,L*.72,'#ffd9a0dd');
      fl(ex,.16,L*.45,'#ffffff');
    });
  }
}

let G=null,stack=['menu'],raf=0,last=0,dShip=null;
const cv=$('#cv'),cx=cv.getContext('2d');
let CW=360,CH=640,K=1;

function show(id,push=true){
  $$('.screen').forEach(s=>s.classList.toggle('active',s.id===id));
  if(push&&stack[stack.length-1]!==id)stack.push(id);
  refresh();musicVol(id==='game'?.12:.3);
}
function back(){
  if($('#detail').classList.contains('on')){$('#detail').classList.remove('on');return}
  if(stack[stack.length-1]==='game'){if(G&&G.on)pause(true);return}
  if(stack.length>1)stack.pop();
  show(stack[stack.length-1],false);
}
function toMenu(){
  cancelAnimationFrame(raf);G=null;stack=['menu'];
  $('#pauseBox').classList.remove('on');$('#result').classList.remove('on');$('#final').classList.remove('on');$('#cont').classList.remove('on');
  $('#detail').classList.remove('on');$('#bossBar').style.display='none';
  show('menu',false);
}
function btnText(s){return save.ship===s.id?'انتخاب‌شده':save.owned.includes(s.id)?'انتخاب':'خرید ◆ '+s.price}
function shipAction(s){
  if(!save.owned.includes(s.id)){
    if(save.coins<s.price){alert('سکه‌ی کافی نداری');return false}
    save.coins-=s.price;save.owned.push(s.id);snd('buy');
  }
  save.ship=s.id;store();refresh();return true;
}
function openDetail(s){
  dShip=s;$('#detail').classList.add('on');
  const c=$('#dCv'),x=c.getContext('2d');x.clearRect(0,0,240,200);x.lineWidth=3;drawShip(x,s,120,84,20,16,.55);
  $('#dName').textContent=s.name;$('#dName').style.color=s.col;
  $('#dDesc').textContent=s.desc+' | سلاح: '+WNAME[s.w];
  const n=WEAP[s.w].length,pw=Math.min(100,Math.sqrt(s.dmg*n/18)*100),fr=Math.min(100,.12/s.rate*100),sp=Math.min(100,s.spd/1.3*100);
  $('#dStats').innerHTML=[['قدرت',pw],['سرعت شلیک',fr],['سرعت حرکت',sp]].map(a=>'<div class="st"><span>'+a[0]+'</span><div class="bar"><i style="width:'+a[1]+'%"></i></div></div>').join('');
  $('#dBuy').textContent=btnText(s);
}
function buildShop(){
  const box=$('#shopList');box.innerHTML='';
  SHIPS.forEach(s=>{
    const d=document.createElement('div');d.className='card';d.style.setProperty('--c',s.col);
    const c2=document.createElement('canvas');c2.width=180;c2.height=150;
    const x2=c2.getContext('2d');x2.lineWidth=3;drawShip(x2,s,90,52,14,12,.55);
    const n=document.createElement('b');n.textContent=s.name;
    const ic=document.createElement('span');ic.className='i';ic.textContent='ⓘ';
    const b=document.createElement('button');b.textContent=btnText(s);
    if(save.ship===s.id)b.classList.add('sel');
    b.onclick=e=>{e.stopPropagation();shipAction(s)};
    d.onclick=()=>openDetail(s);
    d.append(ic,c2,n,b);box.appendChild(d);
  });
}
function buildUps(){
  const box=$('#upList');box.innerHTML='';
  UPS.forEach(u=>{
    const lv=save.up[u.k]||0,d=document.createElement('div');d.className='up';d.style.setProperty('--c',u.col);
    const t=document.createElement('div');t.className='t';
    t.innerHTML='<b>'+u.name+'</b><small>'+u.desc+'</small><div class="pips">'+[0,1,2,3,4,5].map(i=>'<i class="'+(i<lv?'on':'')+'"></i>').join('')+'</div>';
    const b=document.createElement('button');
    b.textContent=lv>=6?'حداکثر':'◆ '+UPCOST[lv];
    if(lv>=6)b.classList.add('lock');
    b.onclick=()=>{
      const l=save.up[u.k]||0;if(l>=6)return;
      if(save.coins<UPCOST[l]){alert('سکه‌ی کافی نداری');return}
      save.coins-=UPCOST[l];save.up[u.k]=l+1;store();snd('buy');refresh();
    };
    d.append(t,b);box.appendChild(d);
  });
}
function refresh(){
  $$('.coinsTxt').forEach(e=>e.textContent=save.coins);
  $$('.bestTxt').forEach(e=>e.textContent=save.best);
  $$('[data-q]').forEach(b=>b.classList.toggle('sel',b.dataset.q===save.quality));
  $$('#bMute,#sMute').forEach(b=>b.textContent='صدا: '+(save.muted?'خاموش':'روشن'));
  const g=$('#grid');g.innerHTML='';
  for(let i=1;i<=LEVELS;i++){
    const b=document.createElement('button');b.innerHTML='<span>'+i+'</span><small>'+starHTML(save.stars[i]||0)+'</small>';
    if(i>save.unlocked)b.classList.add('lock');else b.onclick=()=>startGame('levels',i);
    g.appendChild(b);
  }
  buildShop();buildUps();
}

$$('[data-go]').forEach(b=>b.onclick=()=>show(b.dataset.go));
$$('[data-back]').forEach(b=>b.onclick=back);
$$('[data-q]').forEach(b=>b.onclick=()=>{save.quality=b.dataset.q;store();refresh()});
$('#btnEndless').onclick=()=>startGame('endless',1);
$('#pauseBtn').onclick=()=>pause(true);
$('#bResume').onclick=()=>pause(false);
const toggleMute=()=>{save.muted=!save.muted;store();if(save.muted)musicStop();else musicStart();refresh()};
$('#bMute').onclick=toggleMute;$('#sMute').onclick=toggleMute;
$('#bMenu').onclick=()=>{if(confirm('سکه‌هایی که جمع کردی برات می‌مونه، ولی پیشرفت این دور از اول شروع می‌شه. برگردیم به منو؟'))toMenu()};
$('#rNext').onclick=()=>startGame('levels',G.level+1);
$('#rRetry').onclick=()=>startGame(G.mode,G.level);
$('#rMenu').onclick=toMenu;
$('#tutBtn').onclick=()=>{$('#tut').classList.remove('on');save.tut=true;store();if(G){G.paused=false;last=performance.now()}};
$('#cYes').onclick=()=>{
  if(!G||!G.dead)return;
  if(save.coins<CONT){alert('سکه‌ی کافی نداری');return}
  save.coins-=CONT;store();snd('buy');
  G.hp=G.maxhp;G.inv=2.5;G.eb=[];G.dead=0;
  G.en.forEach(e=>{if(e.y>330){e.d=1;burst(e.x,e.y,'#ffffff')}});
  ring(G.x,520,.6,80,'#00e5ff');
  G.paused=false;$('#cont').classList.remove('on');last=performance.now();
};
$('#cNo').onclick=()=>{if(!G||!G.dead)return;G.dead=0;$('#cont').classList.remove('on');end(false)};
$('#wingBtn').onclick=()=>{
  if(!G||!G.on||G.paused||G.dead||G.mode!=='levels'||G.wing>0)return;
  if(save.coins<WINGC){alert('سکه‌ی کافی نداری');return}
  save.coins-=WINGC;store();G.wing=30;snd('power');
};
$('#fClose').onclick=()=>{$('#final').classList.remove('on')};
$('#dBuy').onclick=()=>{if(dShip&&shipAction(dShip))openDetail(dShip)};
$('#dClose').onclick=()=>{$('#detail').classList.remove('on')};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(G&&G.on&&!G.paused)pause(true);try{if(AC&&AC.suspend)AC.suspend()}catch(e){}}
  else{try{if(AC&&!save.muted&&AC.resume)AC.resume()}catch(e){}}
});
document.addEventListener('pointerdown',()=>{if(!musTimer)musicStart()});
addEventListener('resize',()=>{if(G)resize()});

function resize(){
  const r=cv.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,Q[save.quality].dpr);
  cv.width=Math.max(1,r.width*d);cv.height=Math.max(1,r.height*d);
  CW=cv.width;CH=cv.height;K=CW/360;
}
function P(x,y,z=0){
  const s=.6+.4*y/600;
  return[CW/2+(x-180)*s*K,70*K+y*(CH-110*K)/600-z*s*K,s*K];
}
function aim(e){
  if(!G)return;
  const r=cv.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*CW,k=.6+.4*520/600;
  G.tx=Math.max(15,Math.min(345,180+(px-CW/2)/(k*K)));
}
cv.addEventListener('pointerdown',aim);
cv.addEventListener('pointermove',aim);

const ET={
  cube:{hp:1,vy:1,col:'#ff3ea5',coin:2,score:10,r:8,shape:'cube'},
  dart:{hp:1,vy:2.2,col:'#ff8a3e',coin:3,score:15,r:7,shape:'tri'},
  wave:{hp:2,vy:1,col:'#00ffa3',coin:3,score:20,r:8,shape:'dia'},
  tank:{hp:5,vy:.6,col:'#b388ff',coin:6,score:40,r:11,shape:'hex'},
  shoot:{hp:3,vy:.9,col:'#ff4d6d',coin:5,score:35,r:9,shape:'star'}
};
const BOSSCOL=['#ff4d6d','#ff8a3e','#ffd23f','#00ffa3','#b388ff'];

function startGame(mode,level){
  const rush=mode==='levels'&&level===LEVELS;
  G={mode,level,rush,on:true,paused:false,x:180,tx:180,hp:3,inv:0,score:0,coins:0,kills:0,
     en:[],bl:[],eb:[],pt:[],t:0,fire:0,spawn:1,hit:0,best0:save.best,rec:false,
     dur:mode==='levels'?(rush?3:50+Math.min(level,25)*4):0,boss:null,bossDone:0,bi:0,nextBoss:0,stars:0,S:curShip(),it:[],itT:10+Math.random()*8,wing:0,wf:0,dead:0,sp:0,rg:[],
     WS:{poly:[SH_A],col:curShip().col,fl:curShip().fl,eng:[0]}};
  const U=save.up;G.dmg=G.S.dmg*(1+.12*U.dmg);G.rate=G.S.rate*(1-.05*U.rate);G.spm=G.S.spd*(1+.04*U.spd);
  G.maxhp=2+Math.ceil(U.hp/2);G.hp=G.maxhp;G.sh=10*U.shield;G.crit=.05*U.crit;
  G.cm=(1+.1*U.coin)*(mode==='endless'?.2:1);G.cf=0;
  if(stack[stack.length-1]!=='game')stack.push('game');
  show('game',false);
  $('#pauseBox').classList.remove('on');$('#result').classList.remove('on');$('#final').classList.remove('on');
  $('#msg').classList.remove('on');$('#cont').classList.remove('on');$('#bossBar').style.display='none';
  $('#wingBtn').style.display=mode==='levels'?'block':'none';
  resize();hud();
  if(!save.tut){G.paused=true;$('#tut').classList.add('on')}
  cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(loop);
}
function pause(on){
  if(!G||!G.on||G.dead)return;
  G.paused=on;$('#pauseBox').classList.toggle('on',on);
  if(!on)last=performance.now();
}
function addCoins(n){
  G.cf+=n*G.cm;const w=Math.floor(G.cf);G.cf-=w;
  if(w>0){save.coins+=w;G.coins+=w;store()}
}
function burst(x,y,c){
  for(let i=0;i<Q[save.quality].parts;i++){
    const a=Math.random()*6.28,v=40+Math.random()*90;
    G.pt.push({x,y,z:10,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:60+Math.random()*60,l:.6,c});
  }
}
function spark(x,y,c,n){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=50+Math.random()*60;G.pt.push({x,y,z:12,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:30+Math.random()*40,l:.3,c})}}
function ring(x,y,l,m,c){G.rg.push({x,y,l,l0:l,m,c})}
let toastT=0;
function toast(t){const m=$('#msg');m.textContent=t;m.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>m.classList.remove('on'),2500)}
function starHTML(n){return'<b class="sy">'+'★'.repeat(n)+'</b>'+'☆'.repeat(3-n)}
function award(n,quiet){
  if(!G||G.mode!=='levels'||n<=G.stars)return;
  G.stars=n;
  if(n>(save.stars[G.level]||0)){save.stars[G.level]=n;store()}
  if(!quiet){toast('ستاره‌ی '+'۰۱۲۳'[n]+' از ۳ دریافت شد!');snd('record')}
}
function lvNow(){return G.mode==='endless'?1+Math.floor(G.t/25):G.level}
function spawnEnemy(){
  const lv=lvNow(),pool=['cube','cube'];
  if(lv>=2)pool.push('dart');
  if(lv>=3)pool.push('wave');
  if(lv>=4)pool.push('tank');
  if(lv>=6)pool.push('shoot');
  const k=pool[Math.floor(Math.random()*pool.length)],d=ET[k];
  G.en.push({k,x:25+Math.random()*310,y:0,hp:d.hp+Math.floor(lv/5),ph:Math.random()*6,f:1+Math.random()});
}
function spawnBoss(bl){
  const hp=40+bl*22;
  G.boss={x:180,y:-40,ty:85,hp,max:hp,ph:0,f:1.2,r:26,lv:bl,col:BOSSCOL[bl%5],sides:6+bl%3};
  $('#bossBar').style.display='block';snd('boss');
  if(!G.rush)award(2);
}
function kill(e){
  const d=ET[e.k];
  G.score+=d.score;G.kills++;addCoins(d.coin);burst(e.x,e.y,d.col);snd('kill');ring(e.x,e.y,.35,26,d.col);
  if(!G.rec&&G.mode==='endless'&&G.best0>0&&G.score>G.best0){
    G.rec=true;snd('record');toast('رکوردت رو شکستی، آفرین!');
  }
}
function killBoss(){
  const B=G.boss;G.boss=null;$('#bossBar').style.display='none';
  for(let i=0;i<4;i++)burst(B.x+(Math.random()-.5)*40,B.y+(Math.random()-.5)*20,B.col);
  G.en.forEach(e=>{if(!e.d){e.d=1;burst(e.x,e.y,'#ffffff')}});
  G.eb=[];G.score+=200;addCoins(40+B.lv*10);snd('bossdie');ring(B.x,B.y,.8,90,B.col);ring(B.x,B.y,.55,60,'#ffffff');
  if(G.rush){if(G.bi>=10)award(1);if(G.bi>=20)award(2)}
  if(G.rush&&G.bi<LEVELS-1){G.bi++;G.hp=Math.min(G.maxhp,G.hp+1);G.nextBoss=2;return}
  end(true);
}
function hurt(){
  if(G.inv>0)return;
  if(G.sh>0){snd('shield');return}
  G.hp--;G.hit=.25;G.inv=1.2;snd('hurt');
  if(G.hp<=0)die();
}
function die(){
  G.paused=true;G.dead=1;
  $('#cText').textContent='سکه‌ی تو: '+save.coins;
  $('#cYes').classList.toggle('lock',save.coins<CONT);
  $('#cont').classList.add('on');
}
function end(win){
  G.on=false;$('#bossBar').style.display='none';
  if(win&&G.mode==='levels')award(3,true);
  if(win&&G.mode==='levels'){addCoins(50*G.level);if(G.level<LEVELS)save.unlocked=Math.max(save.unlocked,G.level+1)}
  const rec=G.mode==='endless'&&G.score>save.best;if(rec)save.best=G.score;store();snd(win?'win':'lose');
  $('#rTitle').textContent=win?'مرحله تمام شد!':(G.mode==='endless'?'پایان بازی':'باختی');
  $('#rText').innerHTML='امتیاز: '+G.score+'<br>سکه‌ی این دور: '+G.coins+(rec&&G.best0>0?'<br>رکورد جدید! آفرین!':'')+(G.mode==='levels'?'<br>ستاره‌ها: '+starHTML(G.stars):'');
  $('#rNext').style.display=(win&&G.mode==='levels'&&G.level<LEVELS)?'block':'none';
  $('#result').classList.add('on');
  if(win&&G.mode==='levels'&&G.level===LEVELS)$('#final').classList.add('on');
  refresh();
}

function loop(t){
  if(!G||!G.on)return;
  const dt=Math.min(.05,(t-last)/1000);last=t;
  if(!G.paused)update(dt);
  draw();raf=requestAnimationFrame(loop);
}
function update(dt){
  G.t+=dt;G.hit=Math.max(0,G.hit-dt);G.inv=Math.max(0,G.inv-dt);if(G.sh>0)G.sh=Math.max(0,G.sh-dt);
  G.x+=(G.tx-G.x)*Math.min(1,dt*12*G.spm);
  G.fire-=dt;
  if(G.fire<=0){
    G.fire=G.rate;snd('shoot');
    WEAP[G.S.w].forEach(w=>G.bl.push({x:G.x+w.dx,y:515,v:-430,vx:w.a*430,dmg:G.dmg*(Math.random()<G.crit?2:1)}));
  }
  G.itT-=dt;
  if(G.itT<=0){G.itT=22+Math.random()*14;if(G.mode==='endless')G.it.push({x:30+Math.random()*300,y:0})}
  G.it.forEach(i=>{
    i.y+=70*dt;
    if(!i.d&&Math.abs(i.x-G.x)<22&&Math.abs(i.y-520)<24){i.d=1;G.wing=30;snd('power')}
  });
  G.it=G.it.filter(i=>!i.d&&i.y<620);
  if(G.wing>0){
    G.wing-=dt;G.wf-=dt;
    if(G.wf<=0){G.wf=G.rate*1.4;[-28,28].forEach(dx=>G.bl.push({x:G.x+dx,y:522,v:-430,vx:0,dmg:G.dmg*.6,w:1}))}
  }
  if(G.mode==='levels'&&!G.rush&&G.t>=G.dur*.5)award(1);
  if(G.mode==='levels'&&!G.boss&&!G.bossDone&&G.t>=G.dur){G.bossDone=1;G.bi=G.rush?1:G.level;spawnBoss(G.bi)}
  if(G.nextBoss>0){G.nextBoss-=dt;if(G.nextBoss<=0)spawnBoss(G.bi)}
  G.spawn-=dt;
  if(G.spawn<=0){
    G.spawn=G.boss?(G.rush?3.5:2.2):(G.mode==='endless'?Math.max(.35,1-G.t/120):Math.max(.5,.95-G.level*.03));
    if(G.mode==='endless'||G.t<G.dur||G.boss)spawnEnemy();
  }
  const base=G.mode==='endless'?40+Math.min(60,G.t*.5):40+Math.min(G.level,22)*5;
  G.en.forEach(e=>{
    const d=ET[e.k];e.ph+=dt*3;
    if(e.k==='shoot'){
      if(e.y<140)e.y+=base*d.vy*dt;else e.x+=Math.sin(e.ph)*30*dt;
      e.f-=dt;
      if(e.f<=0&&e.y>=100){e.f=1.8;G.eb.push({x:e.x,y:e.y+8,vx:0,vy:170})}
    }else{
      e.y+=base*d.vy*dt;
      if(e.k==='wave')e.x+=Math.cos(e.ph*1.3)*70*dt;
      else if(e.k==='cube')e.x+=Math.sin(e.ph)*18*dt;
    }
    e.x=Math.max(15,Math.min(345,e.x));
  });
  const B=G.boss;
  if(B){
    B.ph+=dt;B.y+=(B.ty-B.y)*Math.min(1,dt*2);
    B.x=180+Math.sin(B.ph*.8)*(90+Math.min(60,B.lv*4));
    B.f-=dt;
    if(B.f<=0){
      B.f=Math.max(.7,1.5-B.lv*.05);
      const n=Math.min(9,3+Math.floor(B.lv/3));
      for(let i=0;i<n;i++){const a=(i-(n-1)/2)*.25;G.eb.push({x:B.x,y:B.y+10,vx:Math.sin(a)*160,vy:Math.cos(a)*160})}
    }
  }
  G.bl.forEach(b=>{b.y+=b.v*dt;b.x+=b.vx*dt});
  G.eb.forEach(b=>{
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(!b.d&&Math.abs(b.x-G.x)<13&&Math.abs(b.y-520)<13){b.d=1;hurt()}
  });
  for(const b of G.bl){
    if(b.d)continue;
    for(const e of G.en){
      const r=ET[e.k].r+4;
      if(!e.d&&Math.abs(b.x-e.x)<r&&Math.abs(b.y-e.y)<r){
        b.d=1;e.hp-=b.dmg;
        if(e.hp<=0){e.d=1;kill(e)}else{snd('hit');spark(b.x,b.y,'#ffe14d',3)}
        break;
      }
    }
    if(!b.d&&G.boss&&Math.abs(b.x-G.boss.x)<G.boss.r+6&&Math.abs(b.y-G.boss.y)<G.boss.r+6){
      b.d=1;G.boss.hp-=b.dmg;snd('hit');spark(b.x,b.y,G.boss.col,3);
    }
  }
  if(G.boss&&G.boss.hp<=0)killBoss();
  G.bl=G.bl.filter(b=>!b.d&&b.y>-10&&b.x>-10&&b.x<370);
  G.eb=G.eb.filter(b=>!b.d&&b.y<620&&b.x>-10&&b.x<370);
  G.en=G.en.filter(e=>{
    if(e.d)return false;
    if(e.y>500&&Math.abs(e.x-G.x)<20){hurt();burst(e.x,e.y,'#ffffff');return false}
    if(e.y>600){hurt();return false}
    return true;
  });
  G.sp-=dt;
  if(G.sp<=0){G.sp=.05;if(G.pt.length<160)G.S.eng.forEach(ex=>G.pt.push({x:G.x+ex*8,y:536,z:8,vx:(Math.random()-.5)*20,vy:70+Math.random()*40,vz:15,l:.35,c:G.S.fl}))}
  G.rg.forEach(r=>r.l-=dt);G.rg=G.rg.filter(r=>r.l>0);
  G.pt.forEach(a=>{a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;a.vz-=300*dt;if(a.z<0){a.z=0;a.vz*=-.4}a.l-=dt});
  G.pt=G.pt.filter(a=>a.l>0);
  hud();
}

const ln=(a,b)=>{cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1])};
const poly=a=>{cx.moveTo(a[0][0],a[0][1]);for(let i=1;i<a.length;i++)cx.lineTo(a[i][0],a[i][1]);cx.closePath()};
const glow=(c,b)=>{cx.strokeStyle=c;cx.shadowColor=c;cx.shadowBlur=b};

function hud(){
  $('#hHp').textContent='♥'.repeat(Math.max(0,G.hp))+'♡'.repeat(Math.max(0,G.maxhp-G.hp))+(G.sh>0?' ◈'+Math.ceil(G.sh):'');
  $('#hScore').textContent='امتیاز: '+G.score;
  $('#hCoins').textContent='سکه: '+save.coins;
  const hb=$('#hBest');hb.style.display=G.mode==='endless'?'':'none';hb.textContent='رکورد: '+Math.max(save.best,G.score);
  const wb=$('#wingBtn');wb.classList.toggle('lock',G.wing>0||save.coins<WINGC);
  const hw=$('#hWing');hw.style.display=G.wing>0?'':'none';if(G.wing>0)hw.textContent='همراه: '+Math.ceil(G.wing);
  if(G.mode==='levels'){
    if(G.rush)$('#hMode').textContent=G.bossDone?'باس '+G.bi+' از '+(LEVELS-1):'آماده شو...';
    else $('#hMode').textContent=G.boss?'باس!':'مرحله '+G.level+' ('+Math.min(100,Math.floor(G.t/G.dur*100))+'٪)';
  }else $('#hMode').textContent='بی‌نهایت';
  if(G.boss)$('#bossBar').firstElementChild.style.width=Math.max(0,G.boss.hp/G.boss.max*100)+'%';
}

const FOOT={
  cube:r=>[[-r,-r],[r,-r],[r,r],[-r,r]],
  tri:r=>[[0,r],[r,-r],[-r,-r]],
  dia:r=>[[0,-r],[r,0],[0,r],[-r,0]],
  hex:r=>[0,1,2,3,4,5].map(i=>[Math.cos(i*1.0472)*r,Math.sin(i*1.0472)*r]),
  star:r=>[[0,-r],[.35*r,-.35*r],[r,0],[.35*r,.35*r],[0,r],[-.35*r,.35*r],[-r,0],[-.35*r,-.35*r]]
};
function prism(wx,wy,pts,h,col,gl){
  const b=pts.map(v=>P(wx+v[0],wy+v[1])),t=pts.map(v=>P(wx+v[0],wy+v[1],h));
  cx.shadowBlur=0;cx.fillStyle=col+'38';cx.beginPath();poly(t);cx.fill();
  glow(col,gl);cx.beginPath();poly(b);poly(t);b.forEach((p,i)=>ln(p,t[i]));cx.stroke();
}

function draw(){
  const gl=Q[save.quality].glow*K;
  cx.shadowBlur=0;cx.fillStyle=G.hit>0?'#240a1c':'#070714';cx.fillRect(0,0,CW,CH);
  const g=cx.createRadialGradient(CW/2,CH*.2,10,CW/2,CH*.2,CH*.8);
  g.addColorStop(0,'rgba(140,60,255,.28)');g.addColorStop(.6,'rgba(0,120,200,.10)');g.addColorStop(1,'rgba(7,7,20,0)');
  cx.fillStyle=g;cx.fillRect(0,0,CW,CH);
  if(!G.st){G.st=[];const n=Q[save.quality].parts*2+10;for(let i=0;i<n;i++)G.st.push({x:Math.random()*360,y:Math.random()*600,z:Math.random()})}
  cx.lineWidth=1.5*K;
  G.st.forEach(s=>{
    const y=(s.y+G.t*(40+s.z*180))%600,a=P(s.x,y),b=P(s.x,y+4+s.z*14);
    cx.strokeStyle='rgba(255,255,255,'+(.25+s.z*.6)+')';cx.beginPath();ln(a,b);cx.stroke();
  });
  cx.setLineDash([16*K,22*K]);cx.lineDashOffset=-G.t*180*K;
  cx.strokeStyle='rgba(0,229,255,.18)';cx.beginPath();ln(P(120,0),P(120,600));ln(P(240,0),P(240,600));cx.stroke();
  cx.setLineDash([]);
  glow('#00e5ff',gl);cx.beginPath();ln(P(0,0),P(0,600));ln(P(360,0),P(360,600));cx.stroke();

  G.en.forEach(e=>{
    const d=ET[e.k],h=(e.k==='tank'?20:14)+Math.sin(e.ph*2)*3;
    const ft=FOOT[d.shape](d.r);
    prism(e.x,e.y,ft,h,d.col,gl);
    prism(e.x,e.y,ft.map(v=>[v[0]*.5,v[1]*.5]),h*.55,'#ffffff',0);
    const ey=P(e.x,e.y,h+3);cx.shadowBlur=0;cx.fillStyle=d.col;cx.beginPath();cx.arc(ey[0],ey[1],Math.max(1.5,2.2*ey[2]),0,6.2832);cx.fill();
  });

  const B=G.boss;
  if(B){
    const pts=[];for(let i=0;i<B.sides;i++)pts.push([Math.cos(i*6.2832/B.sides)*B.r,Math.sin(i*6.2832/B.sides)*B.r]);
    prism(B.x,B.y,pts.map(v=>[v[0]*1.3,v[1]*1.3]),8,B.col,gl*.6);
    prism(B.x,B.y,pts,26,B.col,gl*1.3);
    const inn=[0,1,2,3].map(k=>[Math.cos(B.ph*2+k*1.5708)*11,Math.sin(B.ph*2+k*1.5708)*11]);
    prism(B.x,B.y,inn,36,'#ffffff',gl);
    const ns=3+Math.floor(B.lv/6);
    for(let i=0;i<ns;i++){const a=B.ph*1.5+i*6.2832/ns;prism(B.x+Math.cos(a)*(B.r+18),B.y+Math.sin(a)*(B.r+18)*.6,FOOT.cube(5),12,B.col,gl*.7)}
    const be=P(B.x,B.y,42),pu=1+.25*Math.sin(B.ph*6);
    cx.shadowBlur=gl;cx.shadowColor='#ffffff';cx.fillStyle='#ffffff';cx.beginPath();cx.arc(be[0],be[1],4*be[2]*pu,0,6.2832);cx.fill();
  }

  G.eb.forEach(b=>{
    const q=P(b.x,b.y,12),tr=P(b.x-b.vx*.06,b.y-b.vy*.06,12),r=Math.max(4,6.5*q[2]);
    cx.lineWidth=r*.9;glow('#ff1f4b',gl*1.5);cx.beginPath();ln(tr,q);cx.stroke();
    cx.shadowBlur=gl;cx.shadowColor='#ff1f4b';cx.fillStyle='#ff2a4a';cx.beginPath();cx.arc(q[0],q[1],r,0,6.2832);cx.fill();
    cx.shadowBlur=0;cx.fillStyle='#ffe3e8';cx.beginPath();cx.arc(q[0],q[1],r*.42,0,6.2832);cx.fill();
  });
  cx.lineWidth=1.5*K;

  cx.lineWidth=3.6*K;glow(G.S.fl,gl*1.2);cx.beginPath();
  G.bl.forEach(b=>{if(!b.w)ln(P(b.x,b.y,12),P(b.x,b.y+18,12))});cx.stroke();
  glow('#7dff6a',gl*1.2);cx.lineWidth=3*K;cx.beginPath();
  G.bl.forEach(b=>{if(b.w)ln(P(b.x,b.y,12),P(b.x,b.y+14,12))});cx.stroke();
  cx.lineWidth=1.4*K;cx.strokeStyle='#ffffff';cx.shadowBlur=0;cx.beginPath();
  G.bl.forEach(b=>ln(P(b.x,b.y+1,12),P(b.x,b.y+(b.w?10:13),12)));cx.stroke();
  cx.lineWidth=1.5*K;

  G.it.forEach(i=>{
    const q=P(i.x,i.y,12),r=14*q[2];
    glow('#7dff6a',gl);cx.fillStyle='rgba(125,255,106,.14)';cx.beginPath();cx.arc(q[0],q[1],r,0,6.2832);cx.fill();cx.stroke();
    cx.lineWidth=1.5*K;drawShip(cx,G.WS,q[0],q[1]-r*.05,q[2]*4.2,gl*.5,false);
    cx.shadowBlur=0;cx.strokeStyle='rgba(255,255,255,.6)';cx.beginPath();cx.arc(q[0],q[1],r*.78,3.6,4.5);cx.stroke();
  });
  const p=P(G.x,520,10),u=p[2]*8;
  cx.lineWidth=1.5*K;
  cx.globalAlpha=(G.inv>0&&Math.floor(G.t*12)%2)?.4:1;
  drawShip(cx,G.S,p[0],p[1],u,gl*1.2,true);
  cx.globalAlpha=1;
  if(G.sh>0&&(G.sh>3||Math.floor(G.t*8)%2)){glow('#00e5ff',gl);cx.beginPath();cx.arc(p[0],p[1],u*3.4,0,6.2832);cx.stroke()}
  if(G.wing>0){
    cx.globalAlpha=(G.wing<5&&Math.floor(G.t*8)%2)?.35:1;
    [-28,28].forEach(dx=>{const q=P(G.x+dx,530,10);cx.lineWidth=1.2*K;drawShip(cx,G.WS,q[0],q[1],q[2]*3.6,gl*.8,true)});
    cx.globalAlpha=1;cx.lineWidth=1.5*K;
  }

  G.rg.forEach(r=>{const f=1-r.l/r.l0,q=P(r.x,r.y,10);cx.globalAlpha=Math.max(0,1-f);glow(r.c,gl);cx.lineWidth=2.2*K;cx.beginPath();cx.arc(q[0],q[1],r.m*f*q[2],0,6.2832);cx.stroke()});
  cx.globalAlpha=1;cx.lineWidth=1.5*K;
  cx.shadowBlur=0;
  G.pt.forEach(a=>{
    const s=P(a.x,a.y,a.z);cx.globalAlpha=Math.max(0,a.l/.6);cx.fillStyle=a.c;
    cx.fillRect(s[0]-1.5*K,s[1]-1.5*K,3*K,3*K);
  });
  cx.globalAlpha=1;
}

const bg=document.createElement('canvas');bg.id='bg';$('#menu').prepend(bg);
const bx=bg.getContext('2d');let bw=0,bh=0;
const bcubes=[],bstars=[];
for(let i=0;i<9;i++)bcubes.push({x:Math.random(),y:Math.random(),s:10+Math.random()*16,v:.02+Math.random()*.04,r:Math.random()*6,c:i%3===0?'#ffb02e':'#ff3ea5'});
for(let i=0;i<50;i++)bstars.push({x:Math.random(),y:Math.random(),v:.03+Math.random()*.1});

function bgLoop(ts){
  requestAnimationFrame(bgLoop);
  if(!$('#menu').classList.contains('active'))return;
  const r=bg.getBoundingClientRect();
  if(r.width!==bw||r.height!==bh){bw=r.width;bh=r.height;bg.width=bw;bg.height=bh}
  const t=ts/1000;
  bx.shadowBlur=0;bx.globalAlpha=1;bx.fillStyle='#070714';bx.fillRect(0,0,bw,bh);
  const g=bx.createRadialGradient(bw/2,bh*.75,10,bw/2,bh*.75,bh*.7);
  g.addColorStop(0,'rgba(0,229,255,.25)');g.addColorStop(.5,'rgba(120,60,255,.14)');g.addColorStop(1,'rgba(7,7,20,0)');
  bx.fillStyle=g;bx.fillRect(0,0,bw,bh);
  bx.fillStyle='#fff';
  bstars.forEach(s=>{const y=((s.y+t*s.v)%1)*bh;bx.globalAlpha=.3+s.v*5;bx.fillRect(s.x*bw,y,1.5,1.5+s.v*20)});
  bx.globalAlpha=1;bx.lineWidth=2;
  bcubes.forEach(c=>{
    const y=((c.y+t*c.v)%1)*bh,x=c.x*bw+Math.sin(t+c.r)*14,s=c.s;
    bx.strokeStyle=c.c;bx.shadowColor=c.c;bx.shadowBlur=10;
    bx.beginPath();bx.rect(x,y,s,s);bx.rect(x+s*.4,y-s*.4,s,s);
    [[0,0],[s,0],[0,s],[s,s]].forEach(p=>{bx.moveTo(x+p[0],y+p[1]);bx.lineTo(x+p[0]+s*.4,y+p[1]-s*.4)});
    bx.stroke();
  });
  const cs=curShip(),jx=bw/2,jy=bh*.8+Math.sin(t*1.6)*8,u=Math.min(bw,bh)/17;
  bx.strokeStyle='#ffe14d';bx.shadowColor='#ffe14d';bx.shadowBlur=8;bx.beginPath();
  for(let k=0;k<4;k++){const y=jy-((t*280+k*90)%jy);bx.moveTo(jx,y);bx.lineTo(jx,y-14)}
  bx.stroke();
  bx.strokeStyle=cs.col;bx.shadowColor=cs.col;bx.shadowBlur=14;bx.lineWidth=1.5;
  bx.beginPath();bx.ellipse(jx,bh*.8+u*3.8,u*3.2,u*.7,0,0,6.2832);bx.stroke();
  bx.lineWidth=2;drawShip(bx,cs,jx,jy,u,18,.5);
  bx.shadowBlur=8;bx.shadowColor=cs.col;bx.fillStyle=cs.col;bx.font='bold 15px Tahoma';bx.textAlign='center';bx.fillText(cs.name,jx,bh*.97);
}
requestAnimationFrame(bgLoop);

refresh();
