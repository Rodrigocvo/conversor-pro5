
// --------------- Helpers ---------------
const $=q=>document.querySelector(q); const $$=q=>Array.from(document.querySelectorAll(q));
const timeBar=$('#timeBar'); const baseInp=$('#baseAmount');

function br(n){return new Intl.NumberFormat('pt-BR',{maximumFractionDigits:6}).format(n)}
function parseBR(v){return parseFloat(v.replace(/\./g,'').replace(',', '.'))||0}

// --------------- Data ---------------
const FIAT_OPEN_API='https://open.er-api.com/v6/latest';
const BINANCE='https://api.binance.com/api/v3/ticker/price';

async function ticker(sym){ const r=await fetch(`${BINANCE}?symbol=${sym}`); if(!r.ok) throw 0; return parseFloat((await r.json()).price); }
async function getRates(){
  const [usd,eur]=await Promise.all([
    fetch(`${FIAT_OPEN_API}/USD`).then(r=>r.json()),
    fetch(`${FIAT_OPEN_API}/EUR`).then(r=>r.json())
  ]);
  const R={ BRL:1, USD:usd?.rates?.BRL||0, EUR:eur?.rates?.BRL||0 };
  let usdtbrl; try{ usdtbrl=await ticker('USDTBRL'); } catch{ const inv=await ticker('BRLUSDT'); usdtbrl=1/inv; }
  const map={BTC:'BTCUSDT',ETH:'ETHUSDT',SOL:'SOLUSDT',MATIC:'MATICUSDT',BNB:'BNBUSDT'};
  for(const [k,s] of Object.entries(map)){ const p=await ticker(s); R[k]=p*usdtbrl; }
  return R;
}

// --------------- Conversor ---------------
async function refresh(){
  timeBar.textContent='Atualizando…';
  const amt=parseBR(baseInp.value||'0');
  try{
    const R=await getRates();
    // regra: R[x] = BRL por 1 x → alvo = amt * (R.BRL / R[alvo])
    $('#val-USD').textContent   = br(amt * (R.BRL / R.USD));
    $('#val-BTC').textContent   = br(amt * (R.BRL / R.BTC));
    $('#val-ETH').textContent   = br(amt * (R.BRL / R.ETH));
    $('#val-SOL').textContent   = br(amt * (R.BRL / R.SOL));
    $('#val-MATIC').textContent = br(amt * (R.BRL / R.MATIC));
    $('#val-BNB').textContent   = br(amt * (R.BRL / R.BNB));
    timeBar.textContent='Atualizado: '+ new Date().toLocaleString('pt-BR');
  }catch{ timeBar.textContent='Falha ao atualizar'; }
}

// teclado (home)
function tap(k){
  let v=baseInp.value;
  if(k==='C'){ baseInp.value=''; refresh(); return; }
  if(k==='B'){ baseInp.value=v.slice(0,-1); refresh(); return; }
  if(k===','){ if(!v.includes(',') && !v.includes('.')) baseInp.value=(v||'0')+','; refresh(); return; }
  if(k==='R'){ refresh(); return; }
  if(k==='OP'){ go('calc'); return; }
  baseInp.value=v+k; refresh();
}
$$('.keypad button').forEach(b=>b.addEventListener('click',()=>tap(b.dataset.k||b.textContent.trim())));
baseInp.addEventListener('input',()=>{});
setInterval(refresh,15000);
refresh();

// --------------- Navegação ---------------
function go(name){
  $$('.page').forEach(p=>p.classList.remove('active'));
  const id = name==='conversor'?'page-conversor':name==='graficos'?'page-graficos':name==='scanner'?'page-scanner':name==='minhataxa'?'page-minhataxa' : name==='calc'?'page-calc':'page-conversor';
  document.getElementById(id).classList.add('active');
  $$('.bottom button').forEach(b=>b.classList.toggle('active', b.dataset.nav===name));
}
$$('.bottom button').forEach(b=>b.addEventListener('click',()=>go(b.dataset.nav)));

// --------------- Drawer + Modal ---------------
const drawer=$('#drawer'); const modal=$('#modal');
$('#menuBtn').addEventListener('click',()=>{ drawer.classList.toggle('open'); drawer.setAttribute('aria-hidden', drawer.classList.contains('open')?'false':'true'); });
document.addEventListener('click',(e)=>{ if(drawer.classList.contains('open')){ const inside=drawer.contains(e.target)||e.target.id==='menuBtn'; if(!inside) drawer.classList.remove('open'); } });

function openModal(title,body){ $('#modalTitle').textContent=title; $('#modalBody').innerHTML=body; modal.classList.add('show'); modal.setAttribute('aria-hidden','false'); }
$('#closeModal').addEventListener('click',()=>{ modal.classList.remove('show'); modal.setAttribute('aria-hidden','true'); });

$$('#drawer li').forEach(li=>li.addEventListener('click',()=>{
  const key=li.dataset.open;
  if(key==='widgets')  openModal('Widgets','<p>Configura widgets do aplicativo.</p>');
  if(key==='settings') openModal('Configurações','<p>Moedas na tela, câmbio de destino, precisão, widgets…</p>');
  if(key==='themes')   openModal('Temas','<p>Escolha tema Claro/Escuro.</p>');
  if(key==='feedback') openModal('Enviar a opinião','<p>Envie seu feedback.</p>');
  if(key==='rates')    openModal('Taxas de câmbio','<p>Informações de fontes e spreads.</p>');
  drawer.classList.remove('open');
}));

// --------------- Calculadora ---------------
let calcStr='1'; const calcDisplay=$('#calcDisplay');
function renderCalc(){ calcDisplay.textContent = calcStr; }
function calcKey(k){
  if(k==='C'){ calcStr=''; return renderCalc(); }
  if(k==='B'){ calcStr=calcStr.slice(0,-1); return renderCalc(); }
  if(k==='~'){ if(calcStr.startsWith('-')) calcStr=calcStr.slice(1); else calcStr='-'+calcStr; return renderCalc(); }
  if(k===','){ if(!/[,\.][^,\.]*$/.test(calcStr)) calcStr+=(calcStr? ',':'0,'); return renderCalc(); }
  if(['+','-','*','/','%'].includes(k)){ if(!calcStr) calcStr='0'; calcStr+=k; return renderCalc(); }
  calcStr+=k; renderCalc();
}
$$('.calc-pad button').forEach(bt=>{ const k=bt.getAttribute('data-c'); if(!k) return; bt.addEventListener('click',()=>calcKey(k)); });
$('#okCalc').addEventListener('click',()=>{ const val=parseBR(calcStr.replace('%','')); if(!isNaN(val)){ baseInp.value = new Intl.NumberFormat('pt-BR',{maximumFractionDigits:6}).format(val); refresh(); } go('conversor'); });
$('#backCalc').addEventListener('click',()=>go('conversor'));
