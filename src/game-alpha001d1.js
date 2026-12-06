
const W=1536,H=1024, canvas=document.getElementById('scene'),ctx=canvas.getContext('2d'),imgs={};
const names=['Дом исследователя','Волшебный сад','Мастерская','Обсерватория','Дерево чудес'];
const KEY='mir-chudes-progress-v1';
const questions=[
{q:'Что нужно растению для роста?',a:['Свет и вода','Камни и песок','Только темнота'],correct:0,fact:'Свет помогает растению создавать питательные вещества, а вода нужна для жизни.'},
{q:'Какой инструмент помогает найти север?',a:['Лупа','Компас','Часы'],correct:1,fact:'Стрелка компаса помогает определить стороны света.'},
{q:'Что освещает Луну?',a:['Фонарь','Земные города','Солнце'],correct:2,fact:'Луна отражает солнечный свет.'},
{q:'Почему деревья важны для природы?',a:['Они дают пищу и укрытие животным','Они делают камни','Они останавливают все облака'],correct:0,fact:'Деревья помогают множеству живых существ найти пищу и дом.'}
];
function fresh(){return {solved:0,built:1,discoveries:[],intro:false,finale:false,upgrades:[]}}
function readProgress(){try{const p=JSON.parse(localStorage.getItem(KEY));if(p&&Number.isInteger(p.solved)&&Number.isInteger(p.built)&&p.solved>=0&&p.solved<=4&&p.built>=1&&p.built<=5&&p.built<=p.solved+1)return {...p,discoveries:Array.isArray(p.discoveries)?[...new Set(p.discoveries.filter(x=>Number.isInteger(x)&&x>=1&&x<p.built&&x<=3))]:[],intro:p.intro===true,finale:p.finale===true&&p.built===5&&Array.isArray(p.discoveries)&&[1,2,3].every(x=>p.discoveries.includes(x))}}catch(e){}return fresh()}
let progress=readProgress(), storageOK=true, ready=false, feedback='';
function normalizeUpgrades(){const u=Array.isArray(progress.upgrades)?[...new Set(progress.upgrades.filter(i=>Number.isInteger(i)&&i>=0&&i<progress.built))]:[];progress.upgrades=u.slice(0,progress.discoveries.length+(progress.finale?2:0))}
normalizeUpgrades();
function bonusStars(){return progress.discoveries.length+(progress.finale?2:0)-progress.upgrades.length}
function buildStars(){return progress.solved-progress.built+1}
function islandLevel(){return 1+Math.floor((progress.built-1+progress.discoveries.length+progress.upgrades.length+(progress.finale?1:0))/3)}
const upgradeNames=['Уголок путешественника','Цветочная коллекция','Коллекция компасов','Карта звёздного неба','Сияние хранителя'];
function saveProgress(){try{localStorage.setItem(KEY,JSON.stringify(progress));storageOK=true}catch(e){storageOK=false}}
function stars(){return buildStars()+bonusStars()}
const route=data.layout.routes[0].map(([x,y])=>[x*W,y*H]); let pos=[...route[2]], moving=false, index=2, dir=1, facing=1, last=0, follow=false;
// Connected path graph: only existing authored path segments, no direct shortcuts across water.
const nodes=[],edges=[];
function link(a,b){const w=Math.hypot(nodes[a][0]-nodes[b][0],nodes[a][1]-nodes[b][1]);if(a!==b){edges[a].push([b,w]);edges[b].push([a,w])}}
function node(p){let i=nodes.findIndex(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.1);if(i<0){i=nodes.length;nodes.push(p);edges.push([])}return i}
for(const path of data.layout.routes){let prev=-1;for(const [x,y] of path){const i=node([x*W,y*H]);if(prev>=0)link(prev,i);prev=i}}
let atNode=node(route[2]),walkQueue=[],walkDestination=null,manualWalk=false;
function closestNode(x,y){let i=0;for(let j=1;j<nodes.length;j++)if(Math.hypot(nodes[j][0]-x,nodes[j][1]-y)<Math.hypot(nodes[i][0]-x,nodes[i][1]-y))i=j;return i}
function planPath(start,end){const dist=nodes.map(()=>Infinity),prev=nodes.map(()=>-1),done=new Set();dist[start]=0;while(done.size<nodes.length){let u=-1;for(let i=0;i<nodes.length;i++)if(!done.has(i)&&(u<0||dist[i]<dist[u]))u=i;if(u<0||!Number.isFinite(dist[u]))break;if(u===end)break;done.add(u);for(const [v,w] of edges[u])if(dist[u]+w<dist[v]){dist[v]=dist[u]+w;prev[v]=u}}if(!Number.isFinite(dist[end]))return [];let p=[end];while(p[0]!==start)p.unshift(prev[p[0]]);return p}
function stopWalk(){moving=false;manualWalk=false;walkQueue=[];walkDestination=null;document.getElementById('walk').textContent='Прогуляться'}
function walkTo(dest){if(!ready)return;const start=atNode;const path=planPath(start,dest);if(!path.length)return;walkQueue=path;walkDestination=dest;manualWalk=true;moving=true;document.getElementById('walk').textContent='Остановить';if(mode==='close')follow=true;say('Ростик идёт к выбранной точке.')}
function updateWalk(dt){if(!moving||!walkQueue.length)return;const next=walkQueue[0],p=nodes[next],dx=p[0]-pos[0],dy=p[1]-pos[1],d=Math.hypot(dx,dy),step=dt*115;if(Math.abs(dx)>.01)facing=dx<0?-1:1;if(d<=step){pos=[...p];atNode=next;walkQueue.shift();if(!walkQueue.length){stopWalk();say('Ростик на месте.')}}else{pos[0]+=dx/d*step;pos[1]+=dy/d*step}}
let cam={x:W/2,y:H/2,z:1}, goal={...cam}, mode='overview', target=''; const reduce=window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const statusEl=document.getElementById('status');function say(t){statusEl.textContent=t}
function clamp(v,min,max){return Math.max(min,Math.min(max,v))}function setGoal(x,y,z){goal={x:clamp(x,W/(2*z),W-W/(2*z)),y:clamp(y,H/(2*z),H-H/(2*z)),z}; if(reduce)cam={...goal}}
function setMode(m){mode=m;document.getElementById('overview').classList.toggle('active',m==='overview');document.getElementById('close').classList.toggle('active',m==='close');document.getElementById('overview').setAttribute('aria-pressed',String(m==='overview'));document.getElementById('close').setAttribute('aria-pressed',String(m==='close'));}
function overview(){closeActivity();follow=false;target='';setMode('overview');setGoal(W/2,H/2,1);say('Обзор острова · выбери постройку или отправь Ростика на прогулку.')}
function focus(x,y,n,hero=false){closeActivity();setMode('close');follow=hero;target=n;setGoal(x,y,2.3);say('Исследование · '+n+'. Возвращайся к обзору в любой момент.')}
function focusHero(){focus(pos[0],pos[1]-65,'Ростик и Искра',true)}
function focusBuilding(i){if(i>=progress.built)return;const l=data.layers[i];focus(l.anchor[0],l.y+l.height*.53,names[i]);showEntry(i)}
function shadow(x,y,rx,ry){ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(23,39,19,.35)');g.addColorStop(1,'rgba(23,39,19,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore()}
function hero(){const [x,y]=pos;shadow(x,y,25,9);const im=imgs[moving?'P02':'P01'],h=moving?79:82,w=h*im.width/im.height;ctx.save();ctx.translate(x,y);ctx.scale(facing,1);ctx.drawImage(im,-w/2,-h,w,h);ctx.restore();const f=imgs.fairy,fh=54,fw=fh*f.width/f.height;ctx.drawImage(f,x+24,y-102,fw,fh)}
const BUILD_MS=1800;let buildFX=null;
function revealScene(){if(typeof showScreen==='function')showScreen('world');requestAnimationFrame(()=>requestAnimationFrame(()=>{const el=document.querySelector('.stage');const y=el.getBoundingClientRect().top+window.scrollY-8;window.scrollTo(0,Math.max(0,y))}))}
function drawBuilding(l,t){
 const fx=buildFX&&buildFX.id===l.id?buildFX:null;
 const p=fx?clamp((t-fx.start)/BUILD_MS,0,1):1;
 const scale=reduce?1:.55+.45*(1-Math.pow(1-p,2));
 shadow(l.anchor[0],l.anchor[1]+4,l.width*.47,15);
 ctx.save();ctx.globalAlpha=reduce?1:Math.min(1,.12+p*1.25);ctx.translate(l.anchor[0],l.anchor[1]);ctx.scale(scale,scale);ctx.drawImage(imgs[l.id],l.x-l.anchor[0],l.y-l.anchor[1],l.width,l.height);ctx.restore();
 if(progress.upgrades.includes(data.layers.indexOf(l))){ctx.save();ctx.fillStyle='#ffdc70';ctx.strokeStyle='#815b2a';ctx.lineWidth=2;const x=l.x+l.width*.84,y=l.y+12;ctx.beginPath();for(let j=0;j<10;j++){const a=j*Math.PI/5-Math.PI/2,rr=j%2?5:11;const xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr;if(j===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy)}ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}
}
function drawBuildFX(t){
 if(!buildFX)return;const p=clamp((t-buildFX.start)/BUILD_MS,0,1);
 if(p>=1){buildFX=null;return}if(reduce)return;
 const l=data.layers.find(x=>x.id===buildFX.id);ctx.save();ctx.globalAlpha=1-p;ctx.strokeStyle='#ffe69a';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(l.anchor[0],l.anchor[1],l.width*(.3+p*.45),12+p*19,0,0,Math.PI*2);ctx.stroke();
 for(let i=0;i<9;i++){let a=i*Math.PI*2/9,x=l.anchor[0]+Math.cos(a)*l.width*(.25+p*.4),y=l.anchor[1]-25-Math.sin(a)*25-p*105;ctx.fillStyle='#ffdc70';ctx.beginPath();ctx.arc(x,y,6*(1-p)+2,0,Math.PI*2);ctx.fill()}ctx.restore();
}
function frame(t){let dt=Math.min((t-last)/1000||0,.05);last=t;updateWalk(dt);if(follow)setGoal(pos[0],pos[1]-65,2.3);let a=reduce?1:1-Math.exp(-dt*8);for(let k of ['x','y','z'])cam[k]+=(goal[k]-cam[k])*a;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);ctx.translate(W/2,H/2);ctx.scale(cam.z,cam.z);ctx.translate(-cam.x,-cam.y);ctx.drawImage(imgs.bg,0,0,W,H);const entities=data.layers.slice(0,progress.built).map(l=>({y:l.anchor[1],draw(){drawBuilding(l,t)}}));entities.push({y:pos[1],draw:hero});entities.sort((a,b)=>a.y-b.y).forEach(e=>e.draw());drawBuildFX(t);if(walkDestination!==null){const p=nodes[walkDestination];ctx.save();ctx.strokeStyle='#fff0a1';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(p[0],p[1],12,6,0,0,Math.PI*2);ctx.stroke();ctx.restore()}requestAnimationFrame(frame)}
canvas.addEventListener('click',e=>{let r=canvas.getBoundingClientRect(),x=((e.clientX-r.left)*W/r.width-W/2)/cam.z+cam.x,y=((e.clientY-r.top)*H/r.height-H/2)/cam.z+cam.y;if(Math.hypot(x-pos[0],y-pos[1]+40)<65||Math.hypot(x-pos[0]-45,y-pos[1]+75)<40){focusHero();return}let hits=data.layers.map((l,i)=>({l,i})).filter(({l,i})=>i<progress.built&&x>=l.x&&x<=l.x+l.width&&y>=l.y&&y<=l.y+l.height).sort((a,b)=>b.l.anchor[1]-a.l.anchor[1]);if(hits.length)focusBuilding(hits[0].i);else{const i=closestNode(x,y);if(Math.hypot(nodes[i][0]-x,nodes[i][1]-y)<=105){closeActivity();walkTo(i)}else say('Выбери точку рядом с тропинкой.');}});
document.getElementById('overview').onclick=overview;document.getElementById('close').onclick=focusHero;document.getElementById('walk').onclick=()=>{if(moving){stopWalk();say('Прогулка приостановлена.');return}focusHero();walkTo(atNode===node(route[route.length-1])?node(route[0]):node(route[route.length-1]))};document.getElementById('reset').onclick=()=>{stopWalk();index=2;dir=1;facing=1;pos=[...route[2]];atNode=node(route[2]);document.getElementById('walk').textContent='Прогуляться';overview()};
const targets=document.getElementById('targets');const buildingButtons=names.map((n,i)=>{let b=document.createElement('button');b.textContent=n;b.onclick=()=>focusBuilding(i);targets.append(b);return b});for(let [n,fn] of [['Ростик и Искра',focusHero],['Причал',()=>focus(.728*W,.75*H,'Причал')]]){let b=document.createElement('button');b.textContent=n;b.onclick=fn;targets.append(b)}
const uiStyle=document.createElement('style');uiStyle.textContent=`
.stage{isolation:isolate}.game-hud{position:absolute;inset:10px 10px auto;display:flex;justify-content:space-between;align-items:flex-start;gap:6px;pointer-events:none;z-index:2}.hud-chip{display:flex;align-items:center;gap:8px;background:#102e43ed;border:1px solid #d5bf7c;border-radius:14px;padding:7px 10px;box-shadow:0 3px 12px #0003;color:#fff4d0;font-weight:700;font-size:14px;min-height:38px}.hud-star{font-size:23px;color:#ffda69;line-height:1}.hud-chip small{display:block;font-size:10px;color:#d4e5e3;font-weight:500}.hud-progress{min-width:100px}.hud-track{height:5px;border-radius:8px;background:#ffffff30;overflow:hidden;margin-top:5px}.hud-fill{height:100%;background:#79dbc0;transition:width .3s}.hud-toast{position:absolute;top:58px;left:50%;transform:translateX(-50%);z-index:3;background:#183c43f2;border:1px solid #ffdc79;border-radius:18px;padding:9px 14px;text-align:center;color:#fff3bf;font-weight:700;max-width:90%;width:max-content;pointer-events:none;box-shadow:0 4px 18px #0004}.hud-toast[hidden]{display:none}.hud-pop{animation:hud-pop .65s ease-out}@keyframes hud-pop{0%,100%{transform:scale(1)}35%{transform:scale(1.16);box-shadow:0 0 20px #ffcf65}}.quest-panel{background:linear-gradient(140deg,#204c5c,#163a4e);border:1px solid #527f88;border-radius:18px;padding:16px;margin:12px 0}.quest-panel h2{margin:0 0 8px;font-size:18px}.quest-panel p{margin:8px 0}.quest-kicker{color:#ffdc79;font-size:12px;font-weight:700;letter-spacing:.04em}.quest-panel .quest-action{background:#087c80;border-color:#85d9bd}.quest-panel .quest-build{background:#ffda79;color:#263b39;border-color:#fff1b1}.quest-panel .quest-reset{background:transparent;color:#b4d7df;font-size:13px;border-color:#527f88}.quest-panel button{margin:4px;max-width:100%;white-space:normal}.quest-panel .quest-feedback:empty{display:none}.quest-panel .quest-feedback{background:#102e4377;border-radius:10px;padding:10px}.targets button[hidden]{display:none}.hint{max-width:85%}@media(max-width:600px){.game-hud{inset:6px 6px auto}.hud-chip{padding:5px 8px;font-size:12px;min-height:33px;border-radius:10px;gap:5px}.hud-star{font-size:18px}.hud-chip small{font-size:9px}.hud-progress{min-width:80px}.hud-toast{top:48px;font-size:12px;padding:6px 10px}.quest-panel button:not(.quest-reset){display:block;width:100%;margin:7px 0}.quest-panel{padding:12px}}@media(prefers-reduced-motion:reduce){.hud-pop{animation:none}.hud-fill{transition:none}}
`;document.head.append(uiStyle);
const hud=document.createElement('div');hud.className='game-hud';hud.innerHTML='<div class="hud-chip" id="star-chip"><span class="hud-star" aria-hidden="true">★</span><div><small>Звёзды открытий</small><span id="hud-stars" aria-live="polite">0</span></div></div><div class="hud-chip hud-progress"><div style="width:100%"><small>Мой остров</small><span id="hud-built">1 / 5</span><div class="hud-track" aria-hidden="true"><div class="hud-fill" id="hud-fill"></div></div></div></div>';
const toast=document.createElement('div');toast.className='hud-toast';toast.hidden=true;toast.setAttribute('role','status');document.querySelector('.stage').append(hud,toast);
let toastTimer;
function notifyHUD(message,reward=false){playSound(reward?'reward':'build');clearTimeout(toastTimer);toast.textContent=message;toast.hidden=false;toastTimer=setTimeout(()=>{toast.hidden=true},4200);if(reward&&!reduce){const chip=document.getElementById('star-chip');chip.classList.remove('hud-pop');void chip.offsetWidth;chip.classList.add('hud-pop')}}
function updateHUD(){document.getElementById('hud-stars').textContent=stars();document.getElementById('hud-built').textContent=progress.built+' / 5 · Ур. '+islandLevel();document.getElementById('hud-fill').style.width=(progress.built/5*100)+'%'}
const panel=document.createElement('section');panel.className='quest-panel';
panel.setAttribute('aria-label','Задания и развитие острова');
statusEl.after(panel);
document.querySelector('header small').textContent='ALPHA_001d.1 · Голос острова';
document.title='Мир чудес — ALPHA_001d.1';
document.documentElement.dataset.gameVersion='alpha001d1';const oldNote=document.querySelector('main > p');if(oldNote)oldNote.textContent='Прототип: ответы на вопросы открывают постройки. Сброс камеры не удаляет прогресс. Столкновения и свободное строительство пока не реализованы. '+(reduce?'На устройстве включено уменьшение движения: анимации отключены.':'Анимации включены.');
function addText(tag,t){const e=document.createElement(tag);e.textContent=t;panel.append(e);return e}
function addButton(t,fn,kind='quest-action'){const b=addText('button',t);b.className=kind;b.disabled=!ready;b.onclick=fn;return b}
function renderProgress(){
 panel.replaceChildren();
 updateHUD();renderStory();renderEconomy();const kicker=addText('div',progress.built===5?'ОСТРОВ ОТКРЫТ':'ОТКРЫТИЕ '+Math.min(progress.built,4)+' ИЗ 4');kicker.className='quest-kicker';addText('h2',progress.built===5?'Поздравляем, исследователь!':buildStars()>0?'Время строить!':'Задание Искры');
 addText('p', 'Искра: '+(progress.built===5?'Ты открыл все постройки!':buildStars()>0?'У нас есть звезда! Построим новый объект?':'Ответь на вопрос и получи звезду открытия.'));
 const msg=addText('p',feedback||'');msg.setAttribute('role','status');msg.className='quest-feedback';
 if(buildStars()>0&&progress.built<5){const i=progress.built;addButton('Построить: '+names[i]+' · ⭐ 1',()=>{if(!ready||buildStars()<1||progress.built!==i)return;progress.built++;feedback='Открыто: '+names[i]+'!';saveProgress();renderProgress();focusBuilding(i);buildFX={id:data.layers[i].id,start:performance.now()};notifyHUD('Построено: '+names[i]+'!');revealScene()},'quest-build')}
 else if(progress.solved<questions.length){const i=progress.solved,q=questions[i];addText('h2',q.q);q.a.forEach((a,j)=>addButton(a,()=>{if(!ready||progress.solved!==i||buildStars()>0)return;if(j===q.correct){progress.solved++;feedback='Верно! +1 ⭐ '+q.fact;saveProgress();overview();notifyHUD('+1 звезда открытия!',true);revealScene()}else{feedback='Попробуй ещё раз!'}renderProgress()}))}
 else addText('p','Все четыре открытия завершены.');
 if(!storageOK)addText('p','Сохранение недоступно: прогресс останется только до закрытия страницы.');
 addButton('Начать заново',()=>{if(!confirm('Удалить игровой прогресс и начать заново?'))return;progress=fresh();feedback='';closeActivity();buildFX=null;clearTimeout(toastTimer);toast.hidden=true;saveProgress();document.getElementById('reset').click();renderProgress()},'quest-reset');
 buildingButtons.forEach((b,i)=>{b.hidden=i>=progress.built;b.disabled=!ready||i>=progress.built});
}
const activity=document.createElement('section');activity.className='quest-panel';activity.hidden=true;activity.setAttribute('aria-label','Активность постройки');panel.before(activity);
const entry=document.createElement('button');entry.className='quest-action';entry.hidden=true;entry.style.cssText='display:block;margin:8px 0;width:100%;background:#087c80';statusEl.after(entry);
const extraCSS=document.createElement('style');extraCSS.textContent='.quest-panel[hidden],button[hidden]{display:none!important}.activity-visual{font-size:clamp(34px,9vw,66px);text-align:center;min-height:100px;padding:14px;background:#102e4377;border-radius:14px}.activity-buttons{display:flex;flex-wrap:wrap;gap:8px}.activity-buttons button{flex:1 1 120px}.activity-note{color:#ffdc79}.activity-visual svg{max-width:100%;height:auto}';document.head.append(extraCSS);
let selected=-1,activityOpen=false;
function closeActivity(){if(typeof activityOpen==='undefined')return;activityOpen=false;selected=-1;activity.hidden=true;entry.hidden=true}
function showEntry(i){selected=i;entry.hidden=false;entry.textContent='Открыть: '+names[i];entry.onclick=()=>openActivity(i)}
// Lightweight vector interiors; no new raster downloads or changes to island art.
const roomThemes=[
 ['#d6a56c','#77523c','#fce5b5','Дом исследователя'],
 ['#8bcba1','#36785e','#e6f4a8','Волшебный сад'],
 ['#c19a70','#5f4b52','#ffe1a3','Мастерская'],
 ['#435982','#202b50','#c9ddff','Обсерватория'],
 ['#83a96b','#365c49','#ffe398','Дерево чудес']
];
function roomBackdrop(i){
 const [a,b,c]=roomThemes[i];
 const extras=[
 '<rect x="28" y="62" width="82" height="104" rx="8" fill="#79543d"/><path d="M32 95H106M32 130H106" stroke="#e0b782" stroke-width="5"/><g fill="#7ec2a4"><rect x="40" y="70" width="13" height="23"/><rect x="58" y="73" width="12" height="20"/><rect x="75" y="65" width="17" height="28"/></g><rect x="304" y="65" width="55" height="76" rx="26" fill="#a0dce4" stroke="#f1d5a2" stroke-width="6"/><path d="M331 69V137M307 104H355" stroke="#f1d5a2" stroke-width="4"/>',
 '<path d="M0 165V50Q200 -35 400 50V165" fill="#b9e8d8" stroke="#e9f8d8" stroke-width="8"/><path d="M95 18V164M200 4V165M305 18V164M0 95H400" stroke="#e9f8d8" stroke-width="5"/><g fill="#40865a"><circle cx="34" cy="148" r="28"/><circle cx="365" cy="146" r="31"/></g><g fill="#efb765"><circle cx="24" cy="135" r="6"/><circle cx="371" cy="130" r="7"/></g>',
 '<rect x="25" y="45" width="100" height="106" rx="8" fill="#6b554a"/><path d="M43 69H108M43 98H108M43 127H108" stroke="#d7a96e" stroke-width="5"/><g fill="#a4bdc4"><rect x="45" y="77" width="18" height="9" rx="3"/><circle cx="89" cy="115" r="9"/></g><circle cx="333" cy="77" r="31" fill="#e0c58c" stroke="#624e46" stroke-width="7"/><path d="M333 58V77L348 84" stroke="#624e46" stroke-width="4" fill="none"/>',
 '<path d="M26 160V75Q200 -45 374 75V160" fill="#172b50" stroke="#9eacd2" stroke-width="7"/><g fill="#f3e7ad"><circle cx="90" cy="70" r="2"/><circle cx="143" cy="32" r="3"/><circle cx="258" cy="48" r="2"/><circle cx="322" cy="91" r="3"/><circle cx="211" cy="25" r="2"/></g><path d="M308 158L330 105L354 158M325 117L351 72" stroke="#b8c5e0" stroke-width="9" stroke-linecap="round"/>',
 '<g fill="#3c7855"><circle cx="48" cy="60" r="65"/><circle cx="142" cy="23" r="69"/><circle cx="260" cy="20" r="72"/><circle cx="362" cy="70" r="74"/></g><path d="M155 188Q180 123 171 72L205 42L230 79Q213 143 245 188" fill="#92704b" stroke="#b18c5a" stroke-width="5"/><g fill="#d9eeb2"><circle cx="72" cy="85" r="5"/><circle cx="304" cy="62" r="5"/><circle cx="123" cy="43" r="4"/></g>'
 ][i];
 return '<svg class="room-bg" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="room-wall" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient><radialGradient id="room-light"><stop stop-color="'+c+'" stop-opacity=".55"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></radialGradient></defs><rect width="400" height="250" fill="url(#room-wall)"/>'+extras+'<path d="M0 174H400V250H0Z" fill="'+b+'"/><path d="M0 174H400M0 211H400M0 244H400M100 174L68 250M200 174V250M300 174L332 250" stroke="'+c+'" opacity=".22" stroke-width="2"/><ellipse cx="200" cy="150" rx="150" ry="115" fill="url(#room-light)"/><ellipse cx="200" cy="222" rx="105" ry="15" fill="#182c32" opacity=".27"/></svg>';
}
function plantArt(step){
 const leaves=step>=2?'<path d="M100 115Q93 80 100 48" stroke="#4e995c" stroke-width="7" fill="none"/><path d="M100 88Q65 91 63 65Q89 64 100 88M100 73Q128 47 141 66Q127 85 100 83" fill="#77c568"/>':'';
 const flower=step===3?Array.from({length:8},(_,j)=>'<ellipse cx="100" cy="34" rx="9" ry="17" fill="#ffd766" transform="rotate('+j*45+' 100 48)"/>').join('')+'<circle cx="100" cy="48" r="15" fill="#805631"/>':'';
 return '<svg viewBox="0 0 200 160" aria-label="Растение"><ellipse cx="100" cy="146" rx="65" ry="8" fill="#182c32" opacity=".25"/><path d="M58 108L69 143Q100 154 131 143L142 108" fill="#bf8158" stroke="#e3ac78" stroke-width="3"/><ellipse cx="100" cy="108" rx="42" ry="12" fill="#76533c" stroke="#e3ac78" stroke-width="4"/>'+(step===1?'<ellipse cx="100" cy="107" rx="8" ry="5" fill="#e7c58a"/>':'')+leaves+flower+'</svg>';
}
function openActivity(i){
 if(!ready||i<0||i>=progress.built)return;showScreen('activity');selected=i;activityOpen=true;activity.hidden=false;activity.replaceChildren();
 const add=(tag,t,cl)=>{const e=document.createElement(tag);e.textContent=t;if(cl)e.className=cl;activity.append(e);return e};
 const room=add('div','','interior-room');room.innerHTML=roomBackdrop(i);const roomObjects=document.createElement('div');roomObjects.className='room-objects';room.append(roomObjects);const visual=()=>{const v=document.createElement('div');v.className='activity-visual room-object';roomObjects.append(v);return v};const buttons=document.createElement('div');buttons.className='activity-buttons';
 const button=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{if(activityOpen&&selected===i)b.blur(),fn(b)};buttons.append(b);return b};
 const note=add('p','','activity-note');note.setAttribute('role','status');
 const complete=(t)=>{if(!progress.discoveries.includes(i)){progress.discoveries.push(i);saveProgress();renderProgress();notifyHUD('+1 звезда за открытие!',true)}note.textContent=t+' · Записано в дневник!';room.classList.add('room-complete');if(!storageOK)note.textContent+=' Сохранение недоступно.';};
 const heading=add('h2',names[i]);activity.prepend(heading);activity.append(note);
 if(i===0){const v=visual();v.innerHTML='<svg viewBox="0 0 200 130" aria-label="Дневник"><path d="M15 22Q60 8 100 30Q140 8 185 22V112Q140 99 100 120Q60 99 15 112Z" fill="#f9e7bc" stroke="#9b704d" stroke-width="5"/><path d="M100 30V120M34 46L83 52M34 64L83 70M117 52L165 46M117 70L165 64" stroke="#b69b76" stroke-width="3"/></svg>';add('p','Дневник Ростика: открытия и развитие острова.');add('p','Постройки: '+progress.built+' / 5 · Задания: '+progress.solved+' / 4');if(progress.finale)add('p','Титул: Хранитель острова');['Как растёт растение','Как работает компас','Почему светится Луна'].forEach((n,j)=>add('p',(progress.discoveries.includes(j+1)?'✓ ':'○ ')+n));}
 if(i===1){add('p','Посади семечко, полей его и дай ему свет.');const v=visual();let step=0;v.innerHTML=plantArt(step);
 const seed=button('Посадить семечко',()=>{if(step!==0)return;step=1;v.innerHTML=plantArt(step);note.textContent='Семечку нужна вода.';seed.disabled=true;water.disabled=false});
 const water=button('Полить',()=>{if(step!==1)return;step=2;v.innerHTML=plantArt(step);note.textContent='Ростку нужен свет.';water.disabled=true;sun.disabled=false});water.disabled=true;
 const sun=button('Дать свет',()=>{if(step!==2)return;step=3;v.innerHTML=plantArt(step);sun.disabled=true;complete('Растениям нужны вода и свет для роста')});sun.disabled=true;}
 if(i===2){add('p','Поверни стрелку компаса так, чтобы красный конец указывал на север.');const v=visual();let angle=90;const draw=()=>{v.innerHTML='<svg viewBox="0 0 160 160" width="160" aria-label="Компас"><circle cx="80" cy="80" r="61" fill="#e8e4c9" stroke="#bca76b" stroke-width="4"/><g fill="#203b42" font-size="12" text-anchor="middle"><text x="80" y="33">С</text><text x="131" y="84">В</text><text x="80" y="136">Ю</text><text x="29" y="84">З</text></g><g transform="rotate('+angle+' 80 80)"><path d="M80 42L69 80L80 88L91 80Z" fill="#de5353"/><path d="M80 118L69 80L80 72L91 80Z" fill="#36899b"/></g><circle cx="80" cy="80" r="4" fill="#203b42"/></svg>'};draw();
 button('↶ Повернуть',()=>{angle=(angle+270)%360;draw()});button('↷ Повернуть',()=>{angle=(angle+90)%360;draw()});button('Проверить',()=>{if(angle===0)complete('Красный конец стрелки показывает север');else note.textContent='Поверни красный конец к букве С.'});}
 if(i===3){add('p','Передвигай Луну вокруг Земли. Солнце освещает её с одной стороны.');const v=visual();let phase=0;const labels=['Новолуние','Первая четверть','Полнолуние','Последняя четверть'];const seen=new Set();const draw=()=>{seen.add(phase);const a=phase*Math.PI/2,x=145+45*Math.cos(a),y=80+45*Math.sin(a);v.innerHTML='<svg viewBox="0 0 220 160" width="220" aria-label="Солнце, Земля и Луна"><circle cx="23" cy="80" r="17" fill="#ffda69"/><path d="M43 58H205M43 80H205M43 102H205" stroke="#ffda69" opacity=".3"/><circle cx="145" cy="80" r="45" fill="none" stroke="#7ca8af" stroke-dasharray="3 4"/><circle cx="145" cy="80" r="15" fill="#4896c1"/><circle cx="'+x+'" cy="'+y+'" r="9" fill="#65717e"/><path d="M'+x+' '+(y-9)+'a9 9 0 0 0 0 18Z" fill="#fff1bc"/></svg>';note.textContent=labels[(phase+2)%4]+' · '+seen.size+'/4 положений';};draw();button('Переместить Луну',()=>{phase=(phase+1)%4;draw();if(seen.size===4)complete('Луна отражает солнечный свет')});}
 if(i===4){const v=visual();v.innerHTML='<svg viewBox="0 0 200 160" aria-label="Кристалл открытий"><path d="M100 12L145 62L100 142L55 62Z" fill="'+(progress.finale?'#ffdb79':'#9dbeb4')+'" stroke="#fff0c1" stroke-width="4"/><path d="M100 12V142L55 62L145 62" stroke="#fff0c1" fill="none" opacity=".7"/></svg>';add('p','Дерево хранит твои достижения.');add('p','Открытия в постройках: '+progress.discoveries.length+' / 3');add('p',progress.discoveries.length===3?'Все три открытия собраны!':'Посети сад, мастерскую и обсерваторию, чтобы собрать открытия.');}
 if(i===4&&progress.discoveries.length===3&&progress.built===5&&!progress.finale){button('Пробудить Дерево чудес',b=>{if(progress.finale)return;progress.finale=true;saveProgress();b.disabled=true;const gem=room.querySelector('.room-object path');if(gem)gem.setAttribute('fill','#ffdb79');note.textContent='Дерево пробудилось! Ты стал Хранителем острова.';renderProgress();notifyHUD('Глава завершена! +2 звезды',true)})}
 if(i===4&&progress.finale)add('p','Твой титул: Хранитель острова.');
 if(progress.upgrades.includes(i))add('p','Улучшение открыто: '+upgradeNames[i]);
 activity.append(buttons);const close=document.createElement('button');close.textContent='Вернуться к острову';close.onclick=()=>{closeActivity();overview();revealScene()};activity.append(close);activity.scrollTop=0;
}
const story=document.createElement('section');story.className='quest-panel';story.setAttribute('aria-label','Приключение');statusEl.before(story);
const storyStyle=document.createElement('style');storyStyle.textContent='.story-head{display:flex;align-items:center;gap:12px}.story-head img{width:54px;height:54px;object-fit:contain;flex:none}.story-head h2{margin:0}.story-steps{display:flex;gap:5px;margin:12px 0}.story-steps span{height:6px;border-radius:5px;background:#ffffff25;flex:1}.story-steps .done{background:#ffda79}.story-action{background:#087c80;border-color:#85d9bd;width:100%;margin:8px 0!important}.story-label{font-size:12px;color:#ffdc79}.story-check{font-size:13px;color:#b4d7df}';document.head.append(storyStyle);
function storyGoal(){
 if(!progress.intro)return {n:0,title:'Добро пожаловать на остров!',line:'Ростик, когда-то здесь росло Дерево чудес. Давай соберём знания, восстановим остров и пробудим его!',action:'Начать приключение',run:()=>{progress.intro=true;saveProgress();renderProgress()}};
 for(let i=1;i<=3;i++){
  if(progress.built<=i)return {n:i,title:['','Глава 1 · Секрет семечка','Глава 2 · Верный путь','Глава 3 · Загадка Луны'][i],line:'Получи звезду открытия и построй '+names[i]+'.',action:buildStars()>0?'К строительству':'К заданию Искры',run:()=>showScreen('quest')};
  if(!progress.discoveries.includes(i))return {n:i,title:['','Глава 1 · Секрет семечка','Глава 2 · Верный путь','Глава 3 · Загадка Луны'][i],line:['','Узнай, как растут растения.','Разгадай секрет компаса.','Исследуй движение Луны.'][i],action:'Посетить: '+names[i],run:()=>{focusBuilding(i);openActivity(i)}};
 }
 if(progress.built<5)return {n:4,title:'Глава 4 · Дерево чудес',line:'Все три открытия собраны. Осталось построить Дерево чудес.',action:buildStars()>0?'К строительству':'К заданию Искры',run:()=>showScreen('quest')};
 if(!progress.finale)return {n:4,title:'Глава 4 · Дерево чудес',line:'Теперь мы знаем секреты природы, пути и космоса. Пробудим Дерево!',action:'Отправиться к Дереву',run:()=>{focusBuilding(4);openActivity(4)}};
 return {n:5,title:'Хранитель острова',line:'Ты пробудил Дерево чудес! Первое приключение завершено. Улучшай постройки за звёзды и развивай остров.',action:'Открыть дневник',run:()=>{focusBuilding(0);openActivity(0)}};
}
function renderStory(){
 const g=storyGoal();story.replaceChildren();const head=document.createElement('div');head.className='story-head';const icon=document.createElement('img');icon.src=assets.fairy;icon.alt='Искра';const text=document.createElement('div');const label=document.createElement('div');label.className='story-label';label.textContent='ПРИКЛЮЧЕНИЕ · ТАЙНА ОСТРОВА';const title=document.createElement('h2');title.textContent=g.title;text.append(label,title);head.append(icon,text);story.append(head);
 const line=document.createElement('p');line.textContent='Искра: '+g.line;story.append(line);
 const steps=document.createElement('div');steps.className='story-steps';steps.setAttribute('aria-hidden','true');for(let i=0;i<5;i++){const e=document.createElement('span');if(i<g.n)e.className='done';steps.append(e)}story.append(steps);
 const count=document.createElement('div');count.className='story-check';count.textContent='Открытия: '+progress.discoveries.length+' / 3 · '+(progress.finale?'Приключение завершено':'Следуй подсказкам Искры');story.append(count);
 const b=document.createElement('button');b.className='story-action';b.textContent=g.action;b.disabled=!ready;b.onclick=()=>{if(ready)g.run()};story.append(b);
}
const economy=document.createElement('section');economy.className='quest-panel';economy.setAttribute('aria-label','Развитие острова');panel.after(economy);
function renderEconomy(){
 economy.replaceChildren();
 const add=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;economy.append(e);return e};
 add('h2','Развитие острова · Уровень '+islandLevel());
 add('p','⭐ Всего: '+stars()+' · Для строительства: '+buildStars()+' · Для улучшений: '+bonusStars());
 add('p','За первое завершение каждой активности — 1 звезда для улучшений. За финал приключения — ещё 2. Звёзды для строительства защищены от расходования на улучшения.');
 add('p','Улучшения: '+progress.upgrades.length+' / 5');
 names.forEach((name,i)=>{
  if(i>=progress.built)return;
  const b=add('button',progress.upgrades.includes(i)?'✓ '+upgradeNames[i]:name+' · '+upgradeNames[i]+' · ⭐ 1');
  b.disabled=!ready||progress.upgrades.includes(i)||bonusStars()<1;
  b.onclick=()=>{if(!ready||i>=progress.built||progress.upgrades.includes(i)||bonusStars()<1)return;progress.upgrades.push(i);saveProgress();renderProgress();focusBuilding(i);notifyHUD('Улучшение: '+upgradeNames[i]);revealScene()};
 });
}
// Screen-based shell. Keep existing controls and panels; no browser fullscreen API needed.
// Audio only: no character speech. Unlock on trusted click/touchend, then await running state.
const AUDIO_KEY='mir-chudes-audio-v1';
let audioPrefs={effects:true,music:false};
try{const p=JSON.parse(localStorage.getItem(AUDIO_KEY));if(p)for(const k of Object.keys(audioPrefs))if(typeof p[k]==='boolean')audioPrefs[k]=p[k]}catch(e){}
let audioContext=null,musicTimer=null,musicStep=0,audioError='',audioPending=null;
const AudioCtor=window.AudioContext||window.webkitAudioContext;
function persistAudio(){try{localStorage.setItem(AUDIO_KEY,JSON.stringify(audioPrefs))}catch(e){}}
function audioStatus(){const el=document.getElementById('audio-status');if(el)el.textContent=audioError||(!AudioCtor?'Браузер не поддерживает звук.':audioContext&&audioContext.state==='running'?'Аудиодвижок активен. Если тест не слышен, проверь громкость мультимедиа, беззвучный режим и вывод на Bluetooth.':'Звук ещё не запущен. Нажми «Проверить звук».')}
function activateAudio(){
 if(!AudioCtor)return Promise.resolve(false);
 try{
  if(!audioContext||audioContext.state==='closed'){audioContext=new AudioCtor();audioContext.onstatechange=audioStatus}
  if(audioContext.state==='running'){audioError='';audioStatus();return Promise.resolve(true)}
  if(audioPending)return audioPending;
  // resume() must be invoked synchronously inside a user gesture on iOS.
  audioPending=audioContext.resume().then(()=>{audioPending=null;audioError='';audioStatus();return audioContext.state==='running'},()=>{audioPending=null;audioError='Не удалось запустить звук. Нажми «Проверить звук» ещё раз.';audioStatus();return false});
  return audioPending;
 }catch(e){audioError='Не удалось создать аудиодвижок.';audioStatus();return Promise.resolve(false)}
}
const activeTones={effects:new Set(),music:new Set(),test:new Set()};
function silence(group){for(const o of activeTones[group]){try{o.stop()}catch(e){}}activeTones[group].clear()}
function tone(hz,delay,duration,volume,type='sine',group='effects'){if(!audioContext||audioContext.state!=='running')return;try{const t=audioContext.currentTime+delay,o=audioContext.createOscillator(),g=audioContext.createGain();o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(audioContext.destination);activeTones[group].add(o);o.onended=()=>{activeTones[group].delete(o);o.disconnect();g.disconnect()};o.start(t);o.stop(t+duration+.03)}catch(e){audioError='Ошибка воспроизведения.';audioStatus()}}
function playSound(kind){if(!audioPrefs.effects||document.hidden)return;const notes=kind==='reward'?[523.25,659.25,783.99,1046.5]:kind==='build'?[392,523.25,659.25]:[440];notes.forEach((f,i)=>tone(f,i*.12,.32,kind==='tap'?.065:.15,'triangle'))}
function syncMusic(){if(musicTimer!==null){clearInterval(musicTimer);musicTimer=null}silence('music');if(!audioPrefs.music||!audioContext||audioContext.state!=='running'||document.hidden)return;const notes=[261.63,329.63,392,440,392,329.63,293.66,349.23,440,392,349.23,293.66];const tick=()=>{if(!document.hidden){tone(notes[musicStep%notes.length],0,.95,.07,'sine','music');if(musicStep%4===0)tone(130.81,0,1.4,.035,'sine','music');musicStep++}};tick();musicTimer=setInterval(tick,1050)}
function unlockFromGesture(){const wasRunning=audioContext&&audioContext.state==='running';return activateAudio().then(ok=>{if(ok&&!wasRunning&&musicTimer===null)syncMusic();return ok})}
document.addEventListener('touchend',()=>{if(audioPrefs.effects||audioPrefs.music)unlockFromGesture()},{passive:true});
document.addEventListener('click',e=>{if(!(e.target instanceof Element))return;const b=e.target.closest('button:not(:disabled)');if(b&&(audioPrefs.effects||audioPrefs.music))unlockFromGesture().then(ok=>{if(ok&&!b.dataset.audioTest)playSound('tap')})},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(musicTimer!==null){clearInterval(musicTimer);musicTimer=null}for(const k of Object.keys(activeTones))silence(k);if(audioContext)audioContext.suspend().catch(()=>{})}else if(audioContext&&audioContext.state==='running')syncMusic();audioStatus()});
const main=document.querySelector('main'),stage=document.querySelector('.stage'),controlBar=document.querySelector('.controls'),targetHeading=targets.previousElementSibling;
const nav=document.createElement('nav');nav.className='alpha-nav';nav.setAttribute('aria-label','Игровые разделы');
const screens=[['world','🏝','Остров'],['story','✦','Сюжет'],['quest','★','Задания'],['economy','⌂','Развитие']];
const navButtons=new Map();
for(const [id,icon,title] of screens){const b=document.createElement('button');const symbol=document.createElement('span');symbol.className='nav-symbol';symbol.textContent=icon;symbol.setAttribute('aria-hidden','true');const label=document.createElement('span');label.textContent=title;b.append(symbol,label);b.onclick=()=>showScreen(id);nav.append(b);navButtons.set(id,b)}
main.append(nav);
const soundPanel=document.createElement('section');soundPanel.className='quest-panel';soundPanel.hidden=true;soundPanel.setAttribute('aria-label','Настройки звука');main.append(soundPanel);
const audioButton=document.createElement('button');audioButton.className='audio-toggle';audioButton.textContent='♪ Звук';audioButton.setAttribute('aria-label','Настройки звука');audioButton.onclick=()=>{activateAudio();showScreen(screen==='audio'?audioReturn:'audio')};document.querySelector('header').append(audioButton);
let audioReturn='world';
function renderAudioSettings(){soundPanel.replaceChildren();const h=document.createElement('h2');h.textContent='Звук острова';soundPanel.append(h);
 for(const [k,label] of [['effects','Звуки действий и наград'],['music','Фоновая мелодия']]){const row=document.createElement('label');row.className='audio-option';const input=document.createElement('input');input.type='checkbox';input.checked=audioPrefs[k]&&!!AudioCtor;input.disabled=!AudioCtor;input.onchange=()=>{audioPrefs[k]=input.checked;persistAudio();if(!input.checked){silence(k);if(k==='music')syncMusic();return}activateAudio().then(ok=>{if(ok){if(k==='music')syncMusic();else playSound('reward')}})};row.append(input,document.createTextNode(label));soundPanel.append(row)}
 const test=document.createElement('button');test.textContent='▶ Проверить звук';test.dataset.audioTest='1';test.disabled=!AudioCtor;test.onclick=()=>{activateAudio().then(ok=>{if(ok){silence('test');[440,554.37,659.25].forEach((f,i)=>tone(f,i*.28,.36,.19,'triangle','test'))}})};soundPanel.append(test);
 const note=document.createElement('p');note.id='audio-status';note.setAttribute('role','status');soundPanel.append(note);audioStatus();
 const hint=document.createElement('p');hint.textContent='Тест воспроизводит три ноты независимо от настроек. Диалоги персонажей пока только текстовые.';soundPanel.append(hint);
 const close=document.createElement('button');close.textContent='Вернуться в игру';close.onclick=()=>showScreen(audioReturn);soundPanel.append(close);
}
const audioStyle=document.createElement('style');audioStyle.textContent='.audio-toggle{min-height:32px;padding:5px 10px;font-size:12px;border-radius:12px;flex:none}.audio-option{display:flex;align-items:center;gap:12px;padding:12px 4px;min-height:48px;border-bottom:1px solid #ffffff20}.audio-option input{width:24px;height:24px;accent-color:#79dbc0}.audio-toggle:focus-visible{outline:2px solid #ffdc79}';document.head.append(audioStyle);
const worldTools=document.createElement('div');worldTools.className='world-tools';stage.after(worldTools);worldTools.append(controlBar,statusEl,entry);
const toolbarLabels=[['overview','▧','Обзор'],['close','⌖','Ростик'],['walk','▷','Прогулка'],['reset','↺','Сброс']];
for(const [id,icon,label] of toolbarLabels){const b=document.getElementById(id);b.dataset.symbol=icon;b.setAttribute('aria-label',label);if(id==='overview'||id==='close'||id==='reset')b.textContent=label}
const worldHint=document.createElement('div');worldHint.className='world-guide';worldHint.textContent='Коснись тропинки, чтобы идти. Коснись домика, чтобы открыть его.';worldTools.prepend(worldHint);
const canvasSize=()=>{if(stage.hidden)return;const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const scale=Math.min(w/W,h/H);for(const el of [canvas,document.getElementById('fallback')]){el.style.setProperty('width',Math.floor(W*scale)+'px','important');el.style.setProperty('height',Math.floor(H*scale)+'px','important')}};
if(window.ResizeObserver)new ResizeObserver(canvasSize).observe(stage);window.addEventListener('resize',canvasSize);
const shellStyle=document.createElement('style');shellStyle.textContent=`
html,body{height:100%;margin:0}body{overflow:hidden;background:#102e43}main{max-width:none;width:100%;height:100vh;height:100dvh;padding:max(6px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto;gap:6px;overflow:hidden}header{grid-row:1;margin:0;padding:0 4px;min-height:32px}header h1{font-size:18px}header small{font-size:11px}header>small{display:none}.stage{grid-row:2;min-height:0;min-width:0;display:grid;place-items:center;overflow:hidden;background:radial-gradient(ellipse at center,#27576a,#102e43 75%);border:1px solid #47798b;border-radius:16px}.stage canvas,.stage #fallback{display:block;max-width:100%;max-height:100%;touch-action:manipulation}.stage .hint{display:none}.world-tools{grid-row:3;min-width:0;display:flex;flex-direction:column;gap:5px}.world-guide{font-size:11px;text-align:center;color:#c3dfdf}.controls{margin:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}.controls button{min-height:44px;padding:4px 2px;font-size:12px;line-height:1.15}.controls button::before{content:attr(data-symbol);display:block;font-size:18px;color:#ffdc79}.status{min-height:0;margin:0;padding:6px 9px;font-size:12px;line-height:1.25}.alpha-nav{grid-row:4;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}.alpha-nav button{min-width:0;min-height:48px;padding:4px 2px;font-size:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border-radius:14px;background:#224b5b}.nav-symbol{font-size:20px;line-height:1;color:#ffdc79}.alpha-nav button[aria-current=page]{background:#087c80;border-color:#85d9bd;box-shadow:inset 0 0 0 1px #85d9bd55}.quest-panel{grid-row:2 / 4;min-height:0;min-width:0;overflow:auto;overscroll-behavior:contain;margin:0;border-radius:16px;padding:clamp(12px,3vw,24px)}.quest-panel button{min-height:44px}.alpha-entry{min-height:44px!important;margin:0!important}.targets,.alpha-target-heading,.alpha-note{display:none!important}[hidden]{display:none!important}.hud-chip{font-size:12px}.hud-toast{max-width:85%}
@media(orientation:landscape) and (max-height:600px){main{grid-template-columns:minmax(0,1fr) minmax(142px,25%);grid-template-rows:auto minmax(0,1fr);gap:6px}header{grid-column:1 / 3;grid-row:1;min-height:22px}header h1{font-size:15px;display:inline;margin-right:8px}header small{font-size:10px}.stage{grid-column:1;grid-row:2}.world-tools{grid-column:2;grid-row:2;align-self:start;max-height:100%;overflow:auto}.controls{grid-template-columns:repeat(2,minmax(0,1fr))}.controls button{min-height:40px;font-size:11px}.controls button::before{font-size:15px}.world-guide{font-size:10px}.status{font-size:10px}.alpha-nav{grid-column:2;grid-row:2;align-self:end;grid-template-columns:repeat(2,minmax(0,1fr))}.alpha-nav button{min-height:42px;font-size:11px}.nav-symbol{font-size:17px}.world-tools{max-height:calc(100% - 96px)}.quest-panel{grid-column:1;grid-row:2;padding:12px}.game-hud{inset:5px 5px auto}.hud-chip{min-height:28px;padding:4px 6px}.alpha-entry{min-height:40px!important;font-size:12px}}
@media(orientation:portrait) and (max-height:650px){header{min-height:24px}header h1{font-size:15px}.world-guide{display:none}.controls button,.alpha-nav button{min-height:44px}.status{font-size:11px}.alpha-entry{min-height:40px!important}}

`;document.head.append(shellStyle);targetHeading.classList.add('alpha-target-heading');if(oldNote)oldNote.classList.add('alpha-note');entry.classList.add('alpha-entry');
const interiorStyle=document.createElement('style');interiorStyle.textContent=`
.interior-room{position:relative;isolation:isolate;overflow:hidden;border-radius:16px;min-height:180px;aspect-ratio:16/9;border:1px solid #e5d2a455;background:#213e4e;margin:8px 0}.room-bg{position:absolute;width:100%;height:100%;inset:0}.room-objects{position:absolute;inset:0;display:grid;place-items:center}.room-object.activity-visual{display:grid;place-items:center;width:53%;height:92%;min-height:0;padding:0;background:transparent}.room-object svg{width:100%;height:100%;max-height:100%;filter:drop-shadow(0 5px 7px #182c3244)}.room-complete{border-color:#ffdc79;box-shadow:0 0 16px #ffdc7933}.activity-note{min-height:1em}.activity-buttons{margin:8px 0}.activity-buttons button{background:#087c80;border-color:#85d9bd}.activity-buttons button:disabled{opacity:.55}@media(orientation:landscape) and (max-height:600px){.interior-room{aspect-ratio:2.4;min-height:120px;max-height:180px}.room-object.activity-visual{width:42%}}
`;document.head.append(interiorStyle);
let screen='world';
function showScreen(id){if(id==='audio'&&screen!=='audio')audioReturn=screen==='activity'?'world':screen;screen=id;soundPanel.hidden=id!=='audio';if(id==='audio')renderAudioSettings();const world=id==='world';stage.hidden=!world;worldTools.hidden=!world;controlBar.hidden=!world;statusEl.hidden=!world;entry.style.display=world?'block':'none';story.hidden=id!=='story';panel.hidden=id!=='quest';economy.hidden=id!=='economy';activity.hidden=id!=='activity';if(id!=='activity'&&activityOpen){activityOpen=false;if(!world){selected=-1;entry.hidden=true}}for(const [key,b] of navButtons)b.setAttribute('aria-current',key===id||(id==='activity'&&key==='world')?'page':'false');requestAnimationFrame(canvasSize);}
const originalShowEntry=showEntry;
showEntry=function(i){originalShowEntry(i);if(screen!=='world')showScreen('world')};
showScreen(progress.intro?'world':'story');
renderProgress();
const required=['bg',...data.layers.map(l=>l.id),'P01','P02','fairy'];
const controls=document.querySelectorAll('.controls button, .targets button'); controls.forEach(b=>b.disabled=true);
function load(k){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{imgs[k]=im;resolve()};im.onerror=()=>reject(new Error(k));im.src=assets[k];});}
Promise.all(required.filter(k=>k!=='P02').map(load)).then(()=>load('P02').catch(()=>{imgs.P02=imgs.P01})).then(()=>{if(!ctx)throw new Error('Canvas');canvas.style.display='block';document.getElementById('fallback').style.display='none';overview();frame(performance.now());controls.forEach(b=>b.disabled=false);ready=true;renderProgress();}).catch(e=>{canvas.style.display='none';document.getElementById('fallback').style.display='block';say('Не удалось загрузить сцену: '+e.message+'. Обновите страницу.');console.error(e)});
