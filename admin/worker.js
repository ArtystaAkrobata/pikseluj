// Pikseluj Admin — Cloudflare Worker, no third-party analytics.
const FAMILY_URL = "https://artystaakrobata.github.io/pikseluj/";
const TRAFFIC_TABLE = "CREATE TABLE IF NOT EXISTS daily_link_counts (day TEXT NOT NULL, channel TEXT NOT NULL CHECK (channel IN ('link','qr')), count INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0), PRIMARY KEY(day,channel))";
const EVENTS = ["visit","install","standalone","drawing","minigame","map","collection","magic","qr"];
const LABELS = {visit:"Otwarcia w przeglądarce",install:"Wykryte instalacje",standalone:"Uruchomienia z ikony",drawing:"Ukończone rysunki",minigame:"Wejścia do minigier",map:"Wejścia na mapę",collection:"Wejścia do kolekcji",magic:"Magiczne piksele",qr:"Otwarcia z QR"};
const HEADERS = {"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY"};
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function response(body,status=200,headers={}) {return new Response(body,{status,headers:{...HEADERS,...headers}})}
function day() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(x=>[x.type,x.value]));
  return p.year+"-"+p.month+"-"+p.day;
}
function shift(d,n) {const t=new Date(d+"T00:00:00Z");t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)}
function origins(env) {
  // Map exact HTTPS origins to family/commercial. Never infer edition from user input.
  try {return JSON.parse(env.APP_ORIGINS || '{"https://artystaakrobata.github.io":"family"}')} catch {return {}}
}
async function auth(req,env) {
  if(typeof env.ADMIN_PASSWORD!=="string"||env.ADMIN_PASSWORD.length<24)return false;
  const h=req.headers.get("Authorization")||"";
  if(!h.startsWith("Basic ")||h.length>2048)return false;
  let input;try{input=atob(h.slice(6))}catch{return false}
  const hash=async s=>new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
  const [a,b]=await Promise.all([hash(input),hash("admin:"+env.ADMIN_PASSWORD)]);
  let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
const css = `*{box-sizing:border-box}body{margin:0;background:#f2f5ef;color:#173b2c;font:16px system-ui,sans-serif}main{max-width:980px;margin:auto;padding:20px}header{background:#163e2e;color:white;padding:22px;border-radius:20px}h1{font-size:27px;margin:6px 0}h2{font-size:19px;margin:22px 0 12px}.muted{opacity:.8;font-size:13px}form{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0;align-items:end}label{display:grid;gap:4px}select,button{font:inherit;padding:10px;border:1px solid #c8d8ca;border-radius:10px;background:white;color:#163e2e}button{background:#24664a;color:white;font-weight:700}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px}.tile,.panel{background:white;border:1px solid #dce5dc;border-radius:15px;padding:15px}.value{font-size:30px;font-weight:800;margin-top:8px}.barrow{display:grid;grid-template-columns:52px 1fr 40px;gap:8px;align-items:center;margin:8px 0;font-size:12px}.track{background:#e8efe7;height:12px;border-radius:8px;overflow:hidden}.bar{height:100%;background:#4b9b70;border-radius:8px}a{color:inherit}footer{margin:20px 0;font-size:13px;line-height:1.55}.chart{max-height:440px;overflow:auto}@media(max-width:480px){main{padding:12px}.grid{grid-template-columns:1fr 1fr}.tile{padding:12px}.value{font-size:26px}}`;
function page(title,body){return '<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#163e2e"><title>'+esc(title)+'</title><style>'+css+'</style></head><body><main>'+body+'</main></body></html>'}
function html(body,status=200){return response(page("Pikseluj Admin",body),status,{"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"})}
// Daily cleanup: keep at most 365 calendar days including today in live tables.
async function pruneStats(env){
  if(!env.DB)throw new Error("Missing DB binding");
  const cutoff=shift(day(),-364);
  await env.DB.prepare(TRAFFIC_TABLE).run();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM daily_counts WHERE day < ?").bind(cutoff),
    env.DB.prepare("DELETE FROM daily_link_counts WHERE day < ?").bind(cutoff)
  ]);
}
export default {async scheduled(controller,env,ctx){
  await pruneStats(env);
},async fetch(req,env) {
  const url=new URL(req.url);
  // Public sharing routes: count the actual HTTP request, without client-side tracking.
  // Never record IP, headers, query strings, cookies or unique identifiers in D1.
  if(url.pathname==="/otworz" || url.pathname==="/qr"){
    if(!["GET","HEAD"].includes(req.method))return response("Method not allowed",405);
    const channel=url.pathname==="/qr"?"qr":"link";
    if(req.method==="GET" && env.DB && env.BASIC_TRAFFIC_ENABLED==="yes"){
      try {
        await env.DB.prepare("INSERT INTO daily_link_counts(day,channel,count) VALUES (?,?,1) ON CONFLICT(day,channel) DO UPDATE SET count=count+1").bind(day(),channel).run();
      } catch {} // Analytics failures must not block access to the game.
    }
    return response(null,302,{"Location":FAMILY_URL,"X-Robots-Tag":"noindex, nofollow"});
  }
  if(url.pathname==="/event"){
    if(req.method!=="POST")return response("Method not allowed",405);
    const origin=req.headers.get("Origin")||"";
    const edition=Object.hasOwn(origins(env),origin)?origins(env)[origin]:null;
    if(!["family","commercial"].includes(edition))return response("Forbidden",403);
    const cors={"Access-Control-Allow-Origin":origin,"Vary":"Origin"};
    if(!env.DB)return response("Not configured",503,cors);
    if(!req.headers.get("Content-Type")?.toLowerCase().startsWith("text/plain"))return response("Unsupported media",415,cors);
    // Only a short fixed event name; reject oversized bodies without storing them.
    const reader=req.body?.getReader();if(!reader)return response("Invalid",400,cors);
    let bytes=0, event="";const dec=new TextDecoder();
    try {while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>32){await reader.cancel();return response("Invalid",400,cors)}event+=dec.decode(value,{stream:true})}event+=dec.decode()}catch{return response("Invalid",400,cors)}
    if(!EVENTS.includes(event))return response("Invalid",400,cors);
    try {await env.DB.prepare("INSERT INTO daily_counts(day, edition, event, count) VALUES (?, ?, ?, 1) ON CONFLICT(day, edition, event) DO UPDATE SET count=count+1").bind(day(),edition,event).run();return response(null,204,cors)}catch{return response("Unavailable",503,cors)}
  }
  if(url.pathname!=="/" && url.pathname!=="/admin")return response("Not found",404);
  if(req.method!=="GET")return response("Method not allowed",405);
  if(typeof env.ADMIN_PASSWORD!=="string" || !env.ADMIN_PASSWORD) return response("Konfiguracja A1: brak sekretu ADMIN_PASSWORD w aktywnej wersji.",503);
  if(env.ADMIN_PASSWORD.length<24) return response("Konfiguracja A2: sekret nie spełnia wymogu długości.",503);
  if(!await auth(req,env))return response("Pikseluj Admin — zaloguj się.",401,{"WWW-Authenticate":'Basic realm="Pikseluj Admin", charset="UTF-8"'});
  if(!env.DB)return html("<h1>Brak połączenia z bazą</h1><p>Dodaj binding DB w Cloudflare.</p>",503);
  const days=[7,30,90,365].includes(Number(url.searchParams.get("days")))?Number(url.searchParams.get("days")):30;
  const edition=["family","commercial","all"].includes(url.searchParams.get("edition"))?url.searchParams.get("edition"):"family";
  const end=day(),start=shift(end,1-days);
  let cleanupFailed=false;
  try {await pruneStats(env)}catch{cleanupFailed=true}
  let rows;
  try {rows=(await env.DB.prepare("SELECT day,event,SUM(count) AS count FROM daily_counts WHERE day BETWEEN ? AND ? AND (?='all' OR edition=?) GROUP BY day,event ORDER BY day").bind(start,end,edition,edition).all()).results}catch{return html("<h1>Baza niedostępna</h1><p>Sprawdź binding DB i tabelę daily_counts.</p>",503)}
  let basicReady=false, linkCount=0, qrCount=0;
  try {
    await env.DB.prepare(TRAFFIC_TABLE).run();
    const basic=(await env.DB.prepare("SELECT channel,SUM(count) AS count FROM daily_link_counts WHERE day BETWEEN ? AND ? GROUP BY channel").bind(start,end).all()).results;
    for(const row of basic){if(row.channel==="link")linkCount=Number(row.count);if(row.channel==="qr")qrCount=Number(row.count)}
    basicReady=true;
  }catch{}
  const number=n=>n.toLocaleString("pl-PL");
  const basicTile=(name,value)=>'<article class="tile"><div class="muted">'+name+'</div><div class="value">'+number(value)+'</div></article>';
  const enabled=env.BASIC_TRAFFIC_ENABLED==="yes";
  const basicSection='<h2>Podstawowy ruch serwerowy</h2><p class="muted">Wersja rodzinna · żądania nowych linków, bez identyfikowania użytkowników. Nie wymagamy dodatkowej zgody na analitykę w aplikacji.</p>'+
    (edition==="commercial"?'<div class="panel">Brak pomiaru linków wersji komercyjnej.</div>':
    (!basicReady?'<div class="panel">Błąd odczytu liczników ruchu.</div>':
    '<div class="grid">'+basicTile("Łącznie otwarcia linków",linkCount+qrCount)+basicTile("Zwykłe linki",linkCount)+basicTile("Linki QR",qrCount)+'</div>'))+
    (!enabled?'<p class="muted">Pomiar nieaktywny — po sprawdzeniu prywatności ustaw BASIC_TRAFFIC_ENABLED na yes w Cloudflare.</p>':'')+
    '<p class="muted">Adres do udostępniania: <a href="/otworz" rel="noreferrer">/otworz</a> · adres dla QR: <a href="/qr" rel="noreferrer">/qr</a>. Otwarcie tych linków może zwiększyć licznik, także przez Ciebie. Stary adres aplikacji omija te liczniki. Boty i ponowne otwarcia mogą zawyżać wyniki; nie liczymy samych skanów ani instalacji.</p>';
  const totals=Object.fromEntries(EVENTS.map(e=>[e,0])), opens={};
  for(const row of rows){if(!EVENTS.includes(row.event))continue;totals[row.event]+=Number(row.count);if(["visit","standalone"].includes(row.event))opens[row.day]=(opens[row.day]||0)+Number(row.count)}
  const max=Math.max(1,...Object.values(opens));let bars="";
  for(let i=0;i<days;i++){const d=shift(start,i),n=opens[d]||0;bars+='<div class="barrow"><span>'+esc(d.slice(8)+"."+d.slice(5,7))+'</span><div class="track"><div class="bar" style="width:'+Math.round(n/max*100)+'%"></div></div><b>'+n+'</b></div>'}
  const tiles=EVENTS.map(e=>'<article class="tile"><div class="muted">'+LABELS[e]+'</div><div class="value">'+totals[e].toLocaleString("pl-PL")+'</div></article>').join("");
  const opt=(value,label,selected)=>'<option value="'+value+'"'+(value===selected?' selected':'')+'>'+label+'</option>';
  return html('<header><div class="muted">PRYWATNY PANEL • PIKSELUJ</div><h1>Statystyki aplikacji</h1><div>'+start+' — '+end+' · czas polski</div></header><form><label>Wersja<select name="edition">'+opt("family","Rodzinna",edition)+opt("commercial","Komercyjna",edition)+opt("all","Obie",edition)+'</select></label><label>Okres<select name="days">'+[7,30,90,365].map(d=>opt(d,d===365?"12 miesięcy":d+" dni",days)).join("")+'</select></label><button>Odśwież</button></form>'+(cleanupFailed?'<p role="alert">Nie udało się usunąć starszych statystyk. Sprawdź bazę danych.</p>':'')+basicSection+'<h2>Szczegółowe statystyki za zgodą rodzica</h2><div class="grid">'+tiles+'</div><h2>Otwarcia w czasie (za zgodą)</h2><section class="panel chart">'+bars+'</section><footer>To liczniki zdarzeń, nie liczba unikalnych osób. Wykryte instalacje są niepełne. Uruchomienia offline nie są liczone. Nie zapisujemy identyfikatorów, imion, zdjęć ani adresów IP w tabeli statystyk. Dane od momentu aktywacji pomiaru. Wersja panelu 1.1 — retencja roczna. Limit bieżącej bazy: 365 dni; kopie odtworzeniowe D1 mogą zachować usunięte rekordy przez okres Time Travel.</footer>');
}};
