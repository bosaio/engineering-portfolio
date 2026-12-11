import {readFile} from 'node:fs/promises';
const row=JSON.parse(await readFile(new URL('../migration/profile.json',import.meta.url),'utf8'));
const {SANITY_PROJECT_ID:p,SANITY_DATASET:d,SANITY_WRITE_TOKEN:token}=process.env;
if(!/^[a-z0-9]+$/.test(p||'')||!/^[a-z0-9_-]+$/.test(d||'')||!token)throw Error('Set project, dataset and temporary Editor token');
const base=`https://${p}.api.sanity.io/v2025-02-19/data/`,headers={Authorization:`Bearer ${token}`,'Content-Type':'application/json'};
const url=new URL(base+'query/'+d);url.searchParams.set('perspective','raw');url.searchParams.set('query','*[_type == "profile" || _id in ["profile","drafts.profile"]]{_id,_type}');
const res=await fetch(url,{headers,signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error(`Query failed ${res.status}`);const docs=(await res.json()).result;
if(docs.length){if(docs.length===1&&docs[0]._id==='profile'&&docs[0]._type==='profile')console.log('Already exists: profile');else throw Error('Profile conflict; resolve existing documents or drafts');}else if(!process.argv.includes('--apply'))console.log('Ready: profile. No changes written.');else{const r=await fetch(base+'mutate/'+d+'?visibility=sync',{method:'POST',headers,body:JSON.stringify({mutations:[{create:row}]}),signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(`Migration failed ${r.status}`);console.log('Created profile');}
