// Run only in Cloudflare Workers Builds; never print API token or settings.
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const base=JSON.parse(readFileSync(new URL('./wrangler.json',import.meta.url),'utf8'));
const account=process.env.CLOUDFLARE_ACCOUNT_ID||base.account_id;
const token=process.env.CLOUDFLARE_API_TOKEN;
if(!token || account!==base.account_id)throw Error('Missing build authorization or unexpected Cloudflare account. No deployment performed.');
const res=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+'/workers/scripts/pikseluj-admin/settings',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});
if(!res.ok)throw Error('Cannot read existing Worker bindings (HTTP '+res.status+'). No deployment performed.');
const data=await res.json();
if(!data.success||!Array.isArray(data.result?.bindings))throw Error('Invalid Worker settings. No deployment performed.');
const bindings=data.result.bindings;
const db=bindings.filter(b=>b.name==='DB'&&b.type==='d1');
const id=db[0]?.database_id||db[0]?.id;
if(db.length!==1||typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw Error('Existing D1 binding DB not found. No deployment performed.');
if(!bindings.some(b=>b.name==='ADMIN_PASSWORD'&&b.type==='secret_text'))throw Error('Existing admin secret not found. No deployment performed.');
if(bindings.some(b=>!['plain_text','json','secret_text'].includes(b.type)&&!(b.type==='d1'&&b.name==='DB')))throw Error('Unexpected resource binding; review configuration before deployment.');
base.d1_databases[0].database_id=id;
const date=data.result.compatibility_date;
if(date&&/^\d{4}-\d{2}-\d{2}$/.test(date))base.compatibility_date=date;
if(Array.isArray(data.result.compatibility_flags))base.compatibility_flags=data.result.compatibility_flags;
const config='wrangler.deploy.generated.json';
writeFileSync(config,JSON.stringify(base,null,2),{flag:'wx',mode:0o600});
try{
  const result=spawnSync('npx',['--yes','wrangler@4','deploy','--config',config,'--keep-vars'],{stdio:'inherit',env:process.env});
  if(result.error||result.status!==0)throw Error('Wrangler deployment failed.');
}finally{unlinkSync(config);}
