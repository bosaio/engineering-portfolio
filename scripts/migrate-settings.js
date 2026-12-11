import {readFile} from 'node:fs/promises';
const row=JSON.parse(await readFile(new URL('../migration/settings.json',import.meta.url),'utf8'));
const {SANITY_PROJECT_ID:p,SANITY_DATASET:d,SANITY_WRITE_TOKEN:token}=process.env;
if(!/^[a-z0-9]+$/.test(p||'')||!/^[a-z0-9_-]+$/.test(d||'')||!token)throw Error('Set project, dataset and temporary Editor token');
const base=`https://${p}.api.sanity.io/v2025-02-19/data/`,headers={Authorization:`Bearer ${token}`,'Content-Type':'application/json'};
const url=new URL(base+'query/'+d);url.searchParams.set('perspective','raw');url.searchParams.set('query','*[_type == "siteSettings" || _id in ["siteSettings","drafts.siteSettings"]]{_id,_type}');
const res=await fetch(url,{headers,signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error(`Query failed ${res.status}`);const docs=(await res.json()).result;
if(docs.length){if(docs.length===1&&docs[0]._id==='siteSettings'&&docs[0]._type==='siteSettings')console.log('Already exists: siteSettings');else throw Error('Site settings conflict; resolve existing documents or drafts');}else if(!process.argv.includes('--apply'))console.log('Ready: siteSettings. No changes written.');else{const r=await fetch(base+'mutate/'+d+'?visibility=sync',{method:'POST',headers,body:JSON.stringify({mutations:[{create:row}]}),signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(`Migration failed ${r.status}`);console.log('Created siteSettings');}
