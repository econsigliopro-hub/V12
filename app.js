
let players = []; // {name, emoji}
let currentMode = 'soft';
let selectedGame = null;
let currentGame = null;
let score = {};
let sipMultiplier = { soft:1, hot:2, spicy:3 };
let shotInterval = 90;
let shotLeft = shotInterval;
let purpleStack = [];

const NEVER = window.__SPICY_NEVER || [];
const TRUTH = window.__SPICY_TRUTH || [];
const DARE  = window.__SPICY_DARE  || [];
const PURPLE_DECK = Array.from({length:52}, (_,i)=>({ id: i+1, face:`card_${i+1}.svg` }));

const pages = {
  players: document.getElementById('page-players'),
  modes:   document.getElementById('page-modes'),
  games:   document.getElementById('page-games'),
  play:    document.getElementById('page-play'),
  end:     document.getElementById('page-end')
};
const splash = document.getElementById('splash');
const app   = document.getElementById('app');
const bgm   = document.getElementById('bgm');
const sfxShot=document.getElementById('sfxShot');
const sfxWin = document.getElementById('sfxWin');

// Splash logic (auto + button)
document.addEventListener("DOMContentLoaded", ()=>{
  const enterBtn = document.getElementById("enterBtn");
  function closeSplash(){
    if (!splash.classList.contains("hidden")) {
      splash.classList.add("fade-out");
      setTimeout(()=>{ splash.style.display="none"; app.classList.remove('hidden'); }, 800);
      try{ bgm.volume=0.32; bgm.play(); }catch(e){}
    }
  }
  setTimeout(closeSplash, 1800);
  enterBtn?.addEventListener("click", closeSplash);
});

document.getElementById('backBtn').addEventListener('click', ()=>{
  if(pages.play.classList.contains('active')) showPage('games');
  else if(pages.games.classList.contains('active')) showPage('modes');
  else if(pages.modes.classList.contains('active')) showPage('players');
});
document.getElementById('toggleTheme').addEventListener('click', ()=>document.body.classList.toggle('theme-neon'));
document.getElementById('toggleMusic').addEventListener('click', ()=>{ if(bgm.paused) bgm.play(); else bgm.pause(); });

// Players
document.getElementById('addPlayer').addEventListener('click', ()=>{
  const inp = document.getElementById('playerName');
  const emo = document.getElementById('playerEmoji');
  const name = inp.value.trim();
  const emoji = (emo.value.trim() || '😀').slice(0,2);
  if(!name) return;
  players.push({name, emoji});
  score[name]=0;
  inp.value=''; emo.value='😀';
  renderPlayers();
});
function renderPlayers(){
  const wrap = document.getElementById('playersList'); wrap.innerHTML='';
  players.forEach((p,i)=>{
    const el = document.createElement('div'); el.className='chip'; el.textContent = `${p.emoji} ${p.name}`;
    el.title='Supprimer'; el.onclick=()=>{ players.splice(i,1); delete score[p.name]; renderPlayers(); };
    wrap.appendChild(el);
  });
}
document.getElementById('continueToModes').addEventListener('click', ()=>{
  if(players.length<2){ alert('Ajoute au moins 2 joueurs'); return; }
  showPage('modes');
});

// Modes
document.querySelectorAll('#page-modes .card-btn').forEach(btn=>{
  btn.addEventListener('click', ()=>{ currentMode = btn.dataset.mode; showPage('games'); });
});

// Games
document.querySelectorAll('#page-games .game-card').forEach(card=>{
  card.addEventListener('click', ()=>{
    document.querySelectorAll('#page-games .game-card').forEach(c=>c.classList.remove('selected'));
    card.classList.add('selected');
    selectedGame = card.dataset.game;
  });
});
document.getElementById('startSelected').addEventListener('click', ()=>{
  if(!selectedGame){ alert('Choisis un jeu'); return; }
  currentGame = selectedGame;
  startGame();
});

// Play
const cardEl = document.getElementById('card');
document.getElementById('nextCard').addEventListener('click', drawCard);
document.getElementById('refuseCard').addEventListener('click', refuseCard);
cardEl.addEventListener('click', drawCard);

// End
document.getElementById('backHome').addEventListener('click', ()=>{
  showPage('players');
});

function showPage(id){
  Object.values(pages).forEach(p=>p.classList.remove('active'));
  pages[id].classList.add('active');
}

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function randPlayer(){ return players[Math.floor(Math.random()*players.length)] }

function startGame(){
  showPage('play');
  renderMiniScore();
  shotLeft = shotInterval; updateShotTimer();
  if(currentGame==='purple'){ purpleStack = shuffle(PURPLE_DECK.slice()); }
  setCardText('Clique pour tirer');
}

function renderMiniScore(){
  const el = document.getElementById('scoreMini');
  el.textContent = players.map(p=>`${p.emoji} ${p.name}: ${score[p.name]||0}`).join(' • ');
}

function setCardText(text){
  cardEl.classList.remove('flip');
  cardEl.innerHTML = `<div class="card-text">${text}</div>`;
}
function setCardImage(src){
  cardEl.classList.add('flip');
  setTimeout(()=>{ cardEl.innerHTML = `<img src="${src}" class="card-face" alt="carte" />`; }, 180);
}

function drawCard(){
  if(currentGame==='never'){
    const txt = NEVER[Math.floor(Math.random()*NEVER.length)];
    const target = randPlayer();
    setCardText(`${target.emoji} ${target.name}, ${txt}`);
    addScore(target.name, 1);
  }
  else if(currentGame==='truth'){
    if(Math.random()<0.5){
      const t = TRUTH[Math.floor(Math.random()*TRUTH.length)];
      const target = randPlayer();
      setCardText(`Vérité pour ${target.emoji} ${target.name} : ${t}`);
      addScore(target.name, 1);
    }else{
      const d = DARE[Math.floor(Math.random()*DARE.length)].replace('{player}', randPlayer().name);
      const target = randPlayer();
      setCardText(`Action pour ${target.emoji} ${target.name} : ${d}`);
      addScore(target.name, 2);
    }
  }
  else if(currentGame==='purple'){
    if(purpleStack.length===0) purpleStack = shuffle(PURPLE_DECK.slice());
    const c = purpleStack.pop();
    setCardImage(c.face);
  }
  renderMiniScore();
}

function refuseCard(){
  const pen = Math.max(2, Math.min(7, (sipMultiplier[currentMode]||1)*2));
  const who = randPlayer();
  setCardText(`${who.emoji} ${who.name} REFUSE → ${pen} gorgées !`);
  addScore(who.name, -1);
  renderMiniScore();
}

function addScore(name, pts){
  score[name] = (score[name]||0) + pts;
  if(pts>0){ try{ sfxWin.currentTime=0; sfxWin.play(); }catch(e){} }
}

function updateShotTimer(){
  const el = document.getElementById('shotIn');
  el.textContent = shotLeft;
  if(shotLeft<=0){
    try{ sfxShot.currentTime=0; sfxShot.play(); }catch(e){}
    setCardText('SHOT TIME 🍻 — tout le monde boit !');
    shotLeft = shotInterval;
  }
  setTimeout(()=>{ shotLeft--; updateShotTimer(); }, 1000);
}
