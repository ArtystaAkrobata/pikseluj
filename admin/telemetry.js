// Pikseluj telemetry client — opt-in, no cookies or device identifiers.
// Load with data-endpoint="https://YOUR-WORKER.workers.dev/event".
// Parent-facing consent UI must call enable() only after informed opt-in.
(() => {
  const script=document.currentScript;
  let endpoint=null,enabled=false,opened=false;
  try {const u=new URL(script?.dataset.endpoint||"");if(u.protocol==="https:"&&u.pathname==="/event")endpoint=u.href}catch{}
  const allowed=new Set(["visit","install","standalone","drawing","minigame","map","collection","magic","qr"]);
  const send=(event)=>{
    if(!enabled||!endpoint||!allowed.has(event)||!navigator.onLine)return;
    try{fetch(endpoint,{method:"POST",headers:{"Content-Type":"text/plain"},body:event,credentials:"omit",referrerPolicy:"no-referrer",keepalive:true}).catch(()=>{})}catch{}
  };
  window.addEventListener("appinstalled",()=>send("install"));
  window.PikselujStats=Object.freeze({
    enable(){
      if(!endpoint)return false;
      enabled=true;
      if(!opened){
        opened=true;
        const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
        send(standalone?"standalone":"visit");
        if(new URLSearchParams(location.search).get("src")==="qr")send("qr");
      }
      return true;
    },
    disable(){enabled=false},
    event(event){if(["drawing","minigame","map","collection","magic"].includes(event))send(event)}
  });
})();
