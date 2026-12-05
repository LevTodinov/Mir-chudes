
const W=1536,H=1024, canvas=document.getElementById('scene'),ctx=canvas.getContext('2d'),imgs={};
const names=['Дом исследователя','Волшебный сад','Мастерская','Обсерватория','Дерево чудес'];
const KEY='mir-chudes-progress-v1';
const questions=[
{q:'Что нужно растению для роста?',a:['Свет и вода','Камни и песок','Только темнота'],correct:0,fact:'Свет помогает растению создавать питательные вещества, а вода нужна для жизни.'},
{q:'Какой инструмент помогает найти север?',a:['Лупа','Компас','Часы'],correct:1,fact:'Стрелка компаса помогает определить стороны света.'},
{q:'Что освещает Луну?',a:['Фонарь','Земные города','Солнце'],correct:2,fact:'Луна отражает солнечный свет.'},
{q:'Почему деревья важны для природы?',a:['Они дают пищу и укрытие животным','Они делают камни','Они останавливают все облака'],correct:0,fact:'Деревья помогают множеству живых существ найти пищу и дом.'}
];
function fresh(){return {solved:0,built:1}}
function readProgress(){try{const p=JSON.parse(localStorage.getItem(KEY));if(p&&Number.isInteger(p.solved)&&Number.isInteger(p.built)&&p.solved>=0&&p.solved<=4&&p.built>=1&&p.built<=5&&p.built<=p.solved+1)return p}catch(e){}return fresh()}
let progress=readProgress(), storageOK=true, ready=false, feedback='';
function saveProgress(){try{localStorage.setItem(KEY,JSON.stringify(progress));storageOK=true}catch(e){storageOK=false}}
function stars(){return progress.solved-progress.built+1}
const route=data.layout.routes[0].map(([x,y])=>[x*W,y*H]); let pos=[...route[2]], moving=false, index=2, dir=1, facing=1, last=0, follow=false;
let cam={x:W/2,y:H/2,z:1}, goal={...cam}, mode='overview', target=''; const reduce=window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const statusEl=document.getElementById('status');function say(t){statusEl.textContent=t}
function clamp(v,min,max){return Math.max(min,Math.min(max,v))}function setGoal(x,y,z){goal={x:clamp(x,W/(2*z),W-W/(2*z)),y:clamp(y,H/(2*z),H-H/(2*z)),z}; if(reduce)cam={...goal}}
function setMode(m){mode=m;document.getElementById('overview').classList.toggle('active',m==='overview');document.getElementById('close').classList.toggle('active',m==='close');document.getElementById('overview').setAttribute('aria-pressed',String(m==='overview'));document.getElementById('close').setAttribute('aria-pressed',String(m==='close'));}
function overview(){follow=false;target='';setMode('overview');setGoal(W/2,H/2,1);say('Обзор острова · выбери постройку или отправь Ростика на прогулку.')}
function focus(x,y,n,hero=false){setMode('close');follow=hero;target=n;setGoal(x,y,2.3);say('Исследование · '+n+'. Возвращайся к обзору в любой момент.')}
function focusHero(){focus(pos[0],pos[1]-65,'Ростик и Искра',true)}
function focusBuilding(i){if(i>=progress.built)return;const l=data.layers[i];focus(l.anchor[0],l.y+l.height*.53,names[i])}
function shadow(x,y,rx,ry){ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(23,39,19,.35)');g.addColorStop(1,'rgba(23,39,19,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore()}
function hero(){const [x,y]=pos;shadow(x,y,25,9);const im=imgs[moving?'P02':'P01'],h=moving?79:82,w=h*im.width/im.height;ctx.save();ctx.translate(x,y);ctx.scale(facing,1);ctx.drawImage(im,-w/2,-h,w,h);ctx.restore();const f=imgs.fairy,fh=54,fw=fh*f.width/f.height;ctx.drawImage(f,x+24,y-102,fw,fh)}
function frame(t){let dt=Math.min((t-last)/1000||0,.05);last=t;if(moving){let next=index+dir;if(next<0||next>=route.length){moving=false;document.getElementById('walk').textContent='Прогуляться';say('Ростик завершил прогулку. Можно продолжить исследование.');dir*=-1}else{const [x,y]=route[next],dx=x-pos[0],dy=y-pos[1],d=Math.hypot(dx,dy),step=dt*90;facing=dx<0?-1:1;if(d<=step){pos=[x,y];index=next}else{pos[0]+=dx/d*step;pos[1]+=dy/d*step}}}if(follow)setGoal(pos[0],pos[1]-65,2.3);let a=reduce?1:1-Math.exp(-dt*8);for(let k of ['x','y','z'])cam[k]+=(goal[k]-cam[k])*a;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);ctx.translate(W/2,H/2);ctx.scale(cam.z,cam.z);ctx.translate(-cam.x,-cam.y);ctx.drawImage(imgs.bg,0,0,W,H);const entities=data.layers.slice(0,progress.built).map(l=>({y:l.anchor[1],draw(){shadow(l.anchor[0],l.anchor[1]+4,l.width*.47,15);ctx.drawImage(imgs[l.id],l.x,l.y,l.width,l.height)}}));entities.push({y:pos[1],draw:hero});entities.sort((a,b)=>a.y-b.y).forEach(e=>e.draw());requestAnimationFrame(frame)}
canvas.addEventListener('click',e=>{let r=canvas.getBoundingClientRect(),x=((e.clientX-r.left)*W/r.width-W/2)/cam.z+cam.x,y=((e.clientY-r.top)*H/r.height-H/2)/cam.z+cam.y;if(Math.hypot(x-pos[0],y-pos[1]+40)<65||Math.hypot(x-pos[0]-45,y-pos[1]+75)<40){focusHero();return}let hits=data.layers.map((l,i)=>({l,i})).filter(({l,i})=>i<progress.built&&x>=l.x&&x<=l.x+l.width&&y>=l.y&&y<=l.y+l.height).sort((a,b)=>b.l.anchor[1]-a.l.anchor[1]);if(hits.length)focusBuilding(hits[0].i);else if(mode==='close')setGoal(x,y,2.3),follow=false;});
document.getElementById('overview').onclick=overview;document.getElementById('close').onclick=focusHero;document.getElementById('walk').onclick=()=>{moving=!moving;document.getElementById('walk').textContent=moving?'Остановить':'Прогуляться';if(moving){focusHero();say('Ростик идёт по тестовому маршруту, Искра летит рядом.')}else say('Прогулка приостановлена.')};document.getElementById('reset').onclick=()=>{moving=false;index=2;dir=1;facing=1;pos=[...route[2]];document.getElementById('walk').textContent='Прогуляться';overview()};
const targets=document.getElementById('targets');const buildingButtons=names.map((n,i)=>{let b=document.createElement('button');b.textContent=n;b.onclick=()=>focusBuilding(i);targets.append(b);return b});for(let [n,fn] of [['Ростик и Искра',focusHero],['Причал',()=>focus(.728*W,.75*H,'Причал')]]){let b=document.createElement('button');b.textContent=n;b.onclick=fn;targets.append(b)}
const panel=document.createElement('section');panel.style.cssText='background:#193e51;border:1px solid #47798b;border-radius:16px;padding:14px;margin:12px 0';
panel.setAttribute('aria-label','Задания и развитие острова');
statusEl.after(panel);
document.querySelector('header small').textContent='INT_007 · Первые открытия';
document.title='Мир чудес — INT_007';
const oldNote=document.querySelector('main > p');if(oldNote)oldNote.textContent='Прототип: ответы на вопросы открывают постройки. Сброс камеры не удаляет прогресс. Столкновения и свободное строительство пока не реализованы.';
function addText(tag,t){const e=document.createElement(tag);e.textContent=t;panel.append(e);return e}
function addButton(t,fn){const b=addText('button',t);b.style.margin='4px';b.disabled=!ready;b.onclick=fn;return b}
function renderProgress(){
 panel.replaceChildren();
 addText('h2','⭐ Звёзды открытий: '+stars()+' · Постройки: '+progress.built+'/5');
 addText('p', 'Искра: '+(progress.built===5?'Ты открыл все постройки!':stars()>0?'У нас есть звезда! Построим новый объект?':'Ответь на вопрос и получи звезду открытия.'));
 const msg=addText('p',feedback||'');msg.setAttribute('role','status');
 if(stars()>0&&progress.built<5){const i=progress.built;addButton('Построить: '+names[i]+' · ⭐ 1',()=>{if(!ready||stars()<1||progress.built!==i)return;progress.built++;feedback='Открыто: '+names[i]+'!';saveProgress();renderProgress();focusBuilding(i)})}
 else if(progress.solved<questions.length){const i=progress.solved,q=questions[i];addText('h2',q.q);q.a.forEach((a,j)=>addButton(a,()=>{if(!ready||progress.solved!==i||stars()>0)return;if(j===q.correct){progress.solved++;feedback='Верно! +1 ⭐ '+q.fact;saveProgress()}else feedback='Попробуй ещё раз!';renderProgress()}))}
 else addText('p','Все четыре открытия завершены.');
 if(!storageOK)addText('p','Сохранение недоступно: прогресс останется только до закрытия страницы.');
 addButton('Начать заново',()=>{if(!confirm('Удалить игровой прогресс и начать заново?'))return;progress=fresh();feedback='';saveProgress();document.getElementById('reset').click();renderProgress()});
 buildingButtons.forEach((b,i)=>{b.hidden=i>=progress.built;b.disabled=!ready||i>=progress.built});
}
renderProgress();
const required=['bg',...data.layers.map(l=>l.id),'P01','P02','fairy'];
const controls=document.querySelectorAll('.controls button, .targets button'); controls.forEach(b=>b.disabled=true);
function load(k){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{imgs[k]=im;resolve()};im.onerror=()=>reject(new Error(k));im.src=assets[k];});}
Promise.all(required.filter(k=>k!=='P02').map(load)).then(()=>load('P02').catch(()=>{imgs.P02=imgs.P01})).then(()=>{if(!ctx)throw new Error('Canvas');canvas.style.display='block';document.getElementById('fallback').style.display='none';overview();frame(performance.now());controls.forEach(b=>b.disabled=false);ready=true;renderProgress();}).catch(e=>{canvas.style.display='none';document.getElementById('fallback').style.display='block';say('Не удалось загрузить сцену: '+e.message+'. Обновите страницу.');console.error(e)});
