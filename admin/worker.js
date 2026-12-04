// Pikseluj Admin — Cloudflare Worker, no third-party analytics.
const ADMIN_MANIFEST = {"id":"/admin","name":"Pikseluj Admin","short_name":"Pikseluj Admin","lang":"pl","start_url":"/admin","scope":"/","display":"standalone","theme_color":"#163e2e","background_color":"#f2f5ef","icons":[{"src":"/admin-icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"/admin-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]};
const ADMIN_ICONS = {"/admin-icon-192.png":"iVBORw0KGgoAAAANSUhEUgAAAMAAAADABAMAAACg8nE0AAAAMFBMVEUWPi4kZkr31oX/+N1uwY7M59MAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2wQCTAAAAuUlEQVR42u3a0QmDMBRA0VfpAlnBFVzBsV3BFVzBFfxVIaBNrArnfjUUPLRPkrY0QpIkSVKdPrt1Kr7ivF02V78CAAAAAAAiIr65J9L2kGpXy8kMAADAv/aiI7UHdiczAAAAJXvR7gv7ZAaA83dRt3o8mgEAAHjSp+uUOe/MAAAAXLQXjd4iQKUTrSu+qcwAAAAAAADAS4Dsv9T6kxcaMj8CmAEAACjZi37OXgQAAACAOwBJkiRJtVoAhxwNrh776h0AAAAASUVORK5CYII=","/admin-icon-512.png":"iVBORw0KGgoAAAANSUhEUgAAAgAAAAIABAMAAAAGVsnJAAAAMFBMVEUWPi4kZkr31oX/+N1uwY7M59MAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2wQCTAAACUUlEQVR42u3dwQ2DIBiAUW1cwBW6Qldw7K7ACqzACp68NCGQUIPo+44tMfXlPxkq0yRJkiRJkiRJkiRJkiRJkiRJkiRJkiRJkiRJkkZrrl24DnZjqXLd6+kTAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7tjSeoHS/wiOffvvwrpoAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAICzWq7+A3P7CqIJAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGpr3h9Qe65fNAEAAAAAAAAAAAAAAAAAAADAbZ4HfArfBxMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA9K7b+wRz5xQmEwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD8u+b9AcEEAAAAAAAAAAAAAAAAAAAAAI97HvBb7v2CwQQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZzXXLsydD7h1voFv5vNkAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAICj5v0BV83+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIEmSJEmSJEmSJEmSJEmSJEmSJEmSJEmSJEmSJEmSNFA7YuoPZm+5tssAAAAASUVORK5CYII="};
const ADMIN_CLIENT = "(() => {\n if('serviceWorker' in navigator)navigator.serviceWorker.register('/admin-sw.js',{scope:'/'}).catch(()=>{});\n const toggle=document.getElementById('auto-refresh'), status=document.getElementById('refresh-status'), form=document.getElementById('filters');\n if(!toggle||!status||!form)return;\n let busy=false;\n function eligible(){\n   if(!toggle.checked||document.hidden||form.contains(document.activeElement)||document.getSelection()?.toString())return false;\n   const u=new URL(location.href), f=new FormData(form);\n   return (u.searchParams.get('edition')||'family')===f.get('edition')&&(u.searchParams.get('days')||'30')===f.get('days');\n }\n async function refresh(){\n   if(busy||!eligible())return;\n   busy=true;\n   try{\n     const res=await fetch(location.href,{credentials:'same-origin',cache:'no-store',redirect:'error'});\n     if(!res.ok)throw Error('Refresh failed');\n     const doc=new DOMParser().parseFromString(await res.text(),'text/html'), next=doc.getElementById('stats-data'), date=doc.getElementById('date-range'), current=document.getElementById('stats-data');\n     if(!next||!date||!current)throw Error('Invalid response');\n     if(!eligible()||current.contains(document.activeElement))return;\n     const scrolls=[...current.querySelectorAll('.chart')].map(n=>n.scrollTop);\n     current.replaceWith(document.importNode(next,true));\n     document.querySelectorAll('#stats-data .chart').forEach((n,i)=>n.scrollTop=scrolls[i]||0);\n     document.getElementById('date-range').textContent=date.textContent;\n     status.textContent='Odświeżono: '+new Date().toLocaleTimeString('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit'});\n   }catch{status.textContent='Nie odświeżono — sprawdź połączenie lub zaloguj się ponownie.';}finally{busy=false;}\n }\n toggle.addEventListener('change',()=>{status.textContent=toggle.checked?'Automatyczne odświeżanie co 60 s':'Automatyczne odświeżanie wyłączone';});\n setInterval(refresh,60000);\n document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});\n})();";
const ADMIN_SW = "// Never cache authenticated statistics.\nself.addEventListener('install',()=>self.skipWaiting());\nself.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));\nself.addEventListener('fetch',e=>{\n const r=e.request,u=new URL(r.url);\n if(r.method!=='GET'||r.mode!=='navigate'||u.origin!==self.location.origin||!['/','/admin','/admin/'].includes(u.pathname))return;\n e.respondWith(fetch(r,{cache:'no-store'}).catch(()=>new Response('Pikseluj Admin wymaga internetu. Połącz się z siecią i odśwież stronę.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}})));\n});";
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
const css = `.refresh-line{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:-8px 0 16px}.refresh-line label{display:flex;gap:6px;align-items:center;font-size:13px}.refresh-line input{accent-color:#24664a;width:17px;height:17px}.brandline{display:flex;align-items:center;gap:10px}.brandline img{width:42px;height:42px;border-radius:10px}.legend{display:flex;gap:12px;flex-wrap:wrap;margin:8px 0}.legend span::before{content:"";display:inline-block;width:10px;height:10px;margin-right:5px;border-radius:2px;background:#24664a}.legend span.qr::before{background:#d7a24f}.stack{display:flex;height:100%}.stack span{height:100%;display:block}.stack .qr{background:#d7a24f}.stack .link{background:#24664a}.chart-title{margin:14px 0 6px;font-size:15px}*{box-sizing:border-box}body{margin:0;background:#f2f5ef;color:#173b2c;font:16px system-ui,sans-serif}main{max-width:980px;margin:auto;padding:20px}header{background:#163e2e;color:white;padding:22px;border-radius:20px}h1{font-size:27px;margin:6px 0}h2{font-size:19px;margin:22px 0 12px}.muted{opacity:.8;font-size:13px}form{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0;align-items:end}label{display:grid;gap:4px}select,button{font:inherit;padding:10px;border:1px solid #c8d8ca;border-radius:10px;background:white;color:#163e2e}button{background:#24664a;color:white;font-weight:700}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px}.tile,.panel{background:white;border:1px solid #dce5dc;border-radius:15px;padding:15px}.value{font-size:30px;font-weight:800;margin-top:8px}.barrow{display:grid;grid-template-columns:52px 1fr 40px;gap:8px;align-items:center;margin:8px 0;font-size:12px}.track{background:#e8efe7;height:12px;border-radius:8px;overflow:hidden}.bar{height:100%;background:#4b9b70;border-radius:8px}a{color:inherit}footer{margin:20px 0;font-size:13px;line-height:1.55}.chart{max-height:440px;overflow:auto}@media(max-width:480px){main{padding:12px}.grid{grid-template-columns:1fr 1fr}.tile{padding:12px}.value{font-size:26px}}`;
function page(title,body){return '<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#163e2e"><link rel="manifest" href="/admin.webmanifest"><link rel="icon" type="image/png" href="/admin-icon-192.png"><link rel="apple-touch-icon" href="/admin-icon-192.png"><title>'+esc(title)+'</title><style>'+css+'</style></head><body><main>'+body+'</main><script src="/admin-client.js" defer></script></body></html>'}
function html(body,status=200){return response(page("Pikseluj Admin",body),status,{"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; connect-src 'self'; img-src 'self'; manifest-src 'self'; worker-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"})}
function publicPage(title,body,head=false){
 const html='<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>'+esc(title)+'</title><style>*{box-sizing:border-box}body{margin:0;background:#f2f5ef;color:#173b2c;font:16px/1.6 system-ui,sans-serif}main{max-width:620px;margin:20px auto;padding:24px}header{font-weight:800;color:#24664a;letter-spacing:.05em}h1{font-size:28px;line-height:1.2}h2{font-size:19px}a{color:#18583e;overflow-wrap:anywhere}.go{display:block;text-align:center;padding:14px 18px;background:#24664a;color:white;font-weight:800;text-decoration:none;border-radius:12px;margin:20px 0}.notice{font-size:14px;border-top:1px solid #c9d8c9;padding-top:12px}ol{padding-left:24px}</style></head><body><main><header>PIKSELUJ</header>'+body+'</main></body></html>';
 return response(head?null:html,200,{"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'","X-Robots-Tag":"noindex, nofollow"});
}
const PUBLIC_PRIVACY="<h1>Prywatność liczników wejść Pikseluj</h1><p><strong>W skrócie:</strong> liczymy wyświetlenia dwóch wspólnych stron wejściowych, nie osoby. Nie sprawdzamy, kto gra, nie zapisujemy historii dziecka i nie używamy tych liczników do reklam.</p><p>Administratorem jest Adrian Kalinowski (ARTYSTA AKROBATA), kontakt: <a href=\"mailto:Kael87.ak@gmail.com\">Kael87.ak@gmail.com</a>.</p><h2>Jak działa pomiar?</h2><p>Jeśli pomiar jest aktywny, żądanie strony powitalnej lub strony z instrukcją instalacji zwiększa zbiorczy licznik. W bazie pozostają wyłącznie dzień, rodzaj strony i liczba żądań. Nie używamy w tym celu cookies, identyfikatorów, skryptów śledzących ani parametrów przypisanych do osoby. Nie zapisujemy w tabeli IP, nagłówków ani pełnych adresów URL. Powtórne otwarcia i automatyczne żądania mogą zwiększać liczbę.</p><h2>Cel i podstawa prawna</h2><p>Chcemy wiedzieć, czy materiały udostępniające Pikseluj są przydatne i czy warto rozwijać aplikację. W zakresie, w jakim obsługa tego pomiaru obejmuje dane osobowe, przewidzianą podstawą jest prawnie uzasadniony interes administratora (art. 6 ust. 1 lit. f RODO), po udokumentowaniu oceny. Nie wykorzystujemy tych danych do profilowania, reklam, decyzji dotyczących dzieci ani łączenia aktywności.</p><h2>Możesz ominąć pomiar</h2><p>Używaj bezpośrednio <a href=\"https://artystaakrobata.github.io/pikseluj/\">adresu aplikacji</a>, który omija liczniki stron wejściowych. Wejście do gry jest bezpłatne i nie zależy od zgody na statystyki. Szczegółowa analityka jest odrębnym, dobrowolnym ustawieniem dla rodzica w aplikacji. Ominięcie liczników nie cofa wcześniejszego zliczenia żądania.</p><h2>Dostawcy i przechowywanie</h2><p>Cloudflare obsługuje strony wejściowe i bazę D1, a GitHub Pages udostępnia samą grę. Dostawcy mogą przetwarzać adresy IP i inne dane techniczne potrzebne do dostarczania i zabezpieczania usług. GitHub informuje, że rejestruje IP odwiedzających Pages ze względów bezpieczeństwa. Usługi mogą wiązać się z przetwarzaniem poza EOG. Cloudflare publikuje umowę powierzenia i standardowe klauzule umowne: <a href=\"https://www.cloudflare.com/cloudflare-customer-dpa/\">DPA i zabezpieczenia transferu</a>; zobacz też <a href=\"https://www.cloudflare.com/privacypolicy/\">prywatność Cloudflare</a> i <a href=\"https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement\">prywatność GitHub</a>. Zbiorcze liczniki są przechowywane 365 dni w bieżącej bazie; kopie odtworzeniowe D1 do 7 dni w planie darmowym, do 30 dni w płatnym. Okresy dotyczące danych technicznych dostawców wynikają z ich zasad, nie z tego harmonogramu.</p><h2>Twoje prawa</h2><p>W zakresie przewidzianym przez RODO przysługuje prawo dostępu, sprostowania, usunięcia i ograniczenia danych, a w stosownych przypadkach przeniesienia i wycofania zgody. Masz prawo wnieść sprzeciw wobec przetwarzania opartego na uzasadnionym interesie. Napisz do administratora. Zbiorczych liczników nie można przypisać konkretnej osobie. Możesz złożyć skargę do <a href=\"https://uodo.gov.pl/\">Prezesa UODO</a>. Nie wymagamy podawania danych do pomiaru, nie podejmujemy zautomatyzowanych decyzji dotyczących osób.</p><p><a class=\"go\" href=\"https://artystaakrobata.github.io/pikseluj/\">Przejdź do Pikseluj</a></p>";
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
  if(url.pathname==="/admin.webmanifest"||url.pathname==="/admin-client.js"||url.pathname==="/admin-sw.js"||Object.hasOwn(ADMIN_ICONS,url.pathname)){
    if(!["GET","HEAD"].includes(req.method))return response("Method not allowed",405);
    const icon=ADMIN_ICONS[url.pathname], manifest=url.pathname==="/admin.webmanifest";
    const body=icon?Uint8Array.from(atob(icon),c=>c.charCodeAt(0)):manifest?JSON.stringify(ADMIN_MANIFEST):url.pathname==="/admin-sw.js"?ADMIN_SW:ADMIN_CLIENT;
    return response(req.method==="HEAD"?null:body,200,{"Content-Type":icon?"image/png":manifest?"application/manifest+json; charset=utf-8":"text/javascript; charset=utf-8","X-Robots-Tag":"noindex, nofollow","Service-Worker-Allowed":"/"});
  }
  // Ordinary requests for two distinct pages, with no tracking script, identifier or extra device access.
  if(url.pathname==="/prywatnosc"){
    if(!["GET","HEAD"].includes(req.method))return response("Method not allowed",405);
    return publicPage("Pikseluj – prywatność",PUBLIC_PRIVACY,req.method==="HEAD");
  }
  if(url.pathname==="/otworz" || url.pathname==="/qr"){
    if(!["GET","HEAD"].includes(req.method))return response("Method not allowed",405);
    const channel=url.pathname==="/qr"?"qr":"link";
    const active=env.BASIC_TRAFFIC_ENABLED==="yes";
    if(req.method==="GET" && env.DB && active){
      try {
        await env.DB.prepare("INSERT INTO daily_link_counts(day,channel,count) VALUES (?,?,1) ON CONFLICT(day,channel) DO UPDATE SET count=count+1").bind(day(),channel).run();
      } catch {} // The app remains accessible if statistics fail.
    }
    const intro=channel==="qr"?'<h1>Jak zainstalować Pikseluj?</h1><ol><li>Naciśnij przycisk poniżej i otwórz grę w Chrome.</li><li>Naciśnij trzy kropki w prawym górnym rogu Chrome.</li><li>Wybierz „Zainstaluj aplikację” lub „Dodaj do ekranu głównego” i potwierdź.</li></ol><p>Na iPhonie/iPadzie otwórz grę w Safari, wybierz Udostępnij, a następnie Dodaj do ekranu początkowego.</p>':'<h1>Witaj w Pikseluj!</h1><p>Rysuj piksele w zeszycie, odkrywaj krainy i graj w minigry. Możesz korzystać z gry także bez instalowania jej na telefonie.</p>';
    const notice='<p class="notice">'+(active?'Ta strona ma zbiorczy licznik żądań.':'Licznik tej strony jest obecnie wyłączony.')+' Nie zapisujemy identyfikatorów ani adresów IP w tabeli liczników. Dostawcy obsługują dane techniczne połączenia. <a href="/prywatnosc">Prywatność, kontakt i prawo sprzeciwu</a>. Aby w przyszłości ominąć licznik, zapisz bezpośredni adres gry.</p>';
    return publicPage(channel==="qr"?"Pikseluj – instalacja":"Pikseluj – powitanie",intro+notice+'<a class="go" href="'+FAMILY_URL+'">Otwórz Pikseluj</a>',req.method==="HEAD");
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
  if(url.pathname!=="/" && url.pathname!=="/admin" && url.pathname!=="/admin/")return response("Not found",404);
  if(req.method!=="GET")return response("Method not allowed",405);
  if(typeof env.ADMIN_PASSWORD!=="string" || !env.ADMIN_PASSWORD) return response("Konfiguracja A1: brak sekretu ADMIN_PASSWORD w aktywnej wersji.",503);
  if(env.ADMIN_PASSWORD.length<24) return response("Konfiguracja A2: sekret nie spełnia wymogu długości.",503);
  if(!await auth(req,env))return response("Pikseluj Admin — zaloguj się.",401,{"WWW-Authenticate":'Basic realm="Pikseluj Admin", charset="UTF-8"'});
  if(!env.DB)return html("<h1>Brak połączenia z bazą</h1><p>Dodaj binding DB w Cloudflare.</p>",503);
  const period=["1","yesterday","7","30","90","365"].includes(url.searchParams.get("days"))?url.searchParams.get("days"):"30";
  const days=period==="yesterday"?1:Number(period);
  const edition=["family","commercial","all"].includes(url.searchParams.get("edition"))?url.searchParams.get("edition"):"family";
  const today=day(),end=period==="yesterday"?shift(today,-1):today,start=shift(end,1-days);
  let cleanupFailed=false;
  try {await pruneStats(env)}catch{cleanupFailed=true}
  let rows;
  try {rows=(await env.DB.prepare("SELECT day,event,SUM(count) AS count FROM daily_counts WHERE day BETWEEN ? AND ? AND (?='all' OR edition=?) GROUP BY day,event ORDER BY day").bind(start,end,edition,edition).all()).results}catch{return html("<h1>Baza niedostępna</h1><p>Sprawdź binding DB i tabelę daily_counts.</p>",503)}
  let basicReady=false, linkCount=0, qrCount=0; const trafficByDay=Object.create(null);
  try {
    await env.DB.prepare(TRAFFIC_TABLE).run();
    const basic=(await env.DB.prepare("SELECT day,channel,SUM(count) AS count FROM daily_link_counts WHERE day BETWEEN ? AND ? GROUP BY day,channel ORDER BY day").bind(start,end).all()).results;
    for(const row of basic){
      if(!["link","qr"].includes(row.channel))continue;
      const n=Number(row.count);
      if(row.channel==="link")linkCount+=n;else qrCount+=n;
      (trafficByDay[row.day]??={link:0,qr:0})[row.channel]+=n;
    }
    basicReady=true;
  }catch{}
  const number=n=>n.toLocaleString("pl-PL");
  const basicTile=(name,value)=>'<article class="tile"><div class="muted">'+name+'</div><div class="value">'+number(value)+'</div></article>';
  const enabled=env.BASIC_TRAFFIC_ENABLED==="yes";
  const peak=Math.max(1,...Object.values(trafficByDay).map(x=>x.link+x.qr));
  let trafficBars="";
  for(let i=0;i<days;i++){
    const d=shift(start,i),v=trafficByDay[d]||{link:0,qr:0};
    trafficBars+='<div class="barrow"><span>'+esc(d.slice(8)+"."+d.slice(5,7))+'</span><div class="track" role="img" aria-label="'+esc(d+": linki "+v.link+", QR "+v.qr)+'"><div class="stack"><span class="link" style="width:'+100*v.link/peak+'%"></span><span class="qr" style="width:'+100*v.qr/peak+'%"></span></div></div><b>'+number(v.link+v.qr)+'</b></div>';
  }
  const trafficChart=edition!=="commercial"&&basicReady?'<h3 class="chart-title">Zainteresowanie aplikacją · otwarcia linków</h3><div class="legend muted"><span>Zwykłe linki</span><span class="qr">Linki QR</span></div><section class="panel chart" aria-label="Dzienne otwarcia linków">'+trafficBars+'</section>':'';
  const basicSection='<h2>Podstawowy ruch serwerowy</h2><p class="muted">Wersja rodzinna · żądania strony powitalnej i strony instrukcji instalacji. Liczniki nie identyfikują osób i są niezależne od ustawienia szczegółowej analityki w aplikacji.</p>'+
    (edition==="commercial"?'<div class="panel">Brak pomiaru linków wersji komercyjnej.</div>':
    (!basicReady?'<div class="panel">Błąd odczytu liczników ruchu.</div>':
    '<div class="grid">'+basicTile("Łącznie otwarcia linków",linkCount+qrCount)+basicTile("Zwykłe linki",linkCount)+basicTile("Linki QR",qrCount)+'</div>'))+
    (!enabled?'<p class="muted">Pomiar nieaktywny — włącz BASIC_TRAFFIC_ENABLED na yes dopiero po zatwierdzeniu oceny prywatności.</p>':'')+
    '<p class="muted">Adres do udostępniania: <a href="/otworz" rel="noreferrer">/otworz</a> · adres dla QR: <a href="/qr" rel="noreferrer">/qr</a>. Otwarcie tych linków może zwiększyć licznik, także przez Ciebie. Stary adres aplikacji omija te liczniki. Boty i ponowne otwarcia mogą zawyżać wyniki; nie liczymy samych skanów ani instalacji. <a href="/prywatnosc" rel="noreferrer">Informacja o prywatności</a>.</p>';
  const totals=Object.fromEntries(EVENTS.map(e=>[e,0])), opens={};
  for(const row of rows){if(!EVENTS.includes(row.event))continue;totals[row.event]+=Number(row.count);if(["visit","standalone"].includes(row.event))opens[row.day]=(opens[row.day]||0)+Number(row.count)}
  const max=Math.max(1,...Object.values(opens));let bars="";
  for(let i=0;i<days;i++){const d=shift(start,i),n=opens[d]||0;bars+='<div class="barrow"><span>'+esc(d.slice(8)+"."+d.slice(5,7))+'</span><div class="track"><div class="bar" style="width:'+Math.round(n/max*100)+'%"></div></div><b>'+n+'</b></div>'}
  const tiles=EVENTS.map(e=>'<article class="tile"><div class="muted">'+LABELS[e]+'</div><div class="value">'+totals[e].toLocaleString("pl-PL")+'</div></article>').join("");
  const opt=(value,label,selected)=>'<option value="'+value+'"'+(value===selected?' selected':'')+'>'+label+'</option>';
  return html('<header><div class="brandline"><img src="/admin-icon-192.png" alt=""><div><strong>Pikseluj Admin</strong><div class="muted">PRYWATNY PANEL</div></div></div><h1>Statystyki aplikacji</h1><div id="date-range">'+start+' — '+end+' · czas polski</div></header><form id="filters"><label>Wersja<select name="edition">'+opt("family","Rodzinna",edition)+opt("commercial","Komercyjna",edition)+opt("all","Obie",edition)+'</select></label><label>Okres<select name="days">'+[["1","Dzisiaj"],["yesterday","Wczoraj"],["7","7 dni"],["30","30 dni"],["90","90 dni"],["365","12 miesięcy"]].map(([v,label])=>opt(v,label,period)).join("")+'</select></label><button>Odśwież</button></form><div class="refresh-line"><label><input id="auto-refresh" type="checkbox" checked> Auto co 60 s</label><span id="refresh-status" class="muted" role="status">Automatyczne odświeżanie co 60 s</span></div><div id="stats-data">'+(cleanupFailed?'<p role="alert">Nie udało się usunąć starszych statystyk. Sprawdź bazę danych.</p>':'')+basicSection +trafficChart+'<h2>Szczegółowe statystyki za zgodą rodzica</h2><div class="grid">'+tiles+'</div><h2>Otwarcia w czasie (za zgodą)</h2><section class="panel chart">'+bars+'</section></div><footer>To liczniki zdarzeń, nie liczba unikalnych osób. Wykryte instalacje są niepełne. Uruchomienia offline nie są liczone. Nie zapisujemy identyfikatorów, imion, zdjęć ani adresów IP w tabeli statystyk. Dane od momentu aktywacji pomiaru. Wersja panelu 1.3 — jawne strony wejściowe i informacja o prywatności. Limit bieżącej bazy: 365 dni; kopie odtworzeniowe D1 mogą zachować usunięte rekordy przez okres Time Travel.</footer>');
}};
