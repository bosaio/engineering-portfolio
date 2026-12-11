import {readFile} from 'node:fs/promises';
const rows=JSON.parse(await readFile(new URL('../migration/legacy-cases.json',import.meta.url),'utf8'));
const {SANITY_PROJECT_ID:p,SANITY_DATASET:d,SANITY_WRITE_TOKEN:token}=process.env;
if(!/^[a-z0-9]+$/.test(p||'')||!/^[a-z0-9_-]+$/.test(d||'')||!token)throw Error('Set project, dataset and temporary write token');
const base=`https://${p}.api.sanity.io/v2025-02-19/data/`;
const headers={Authorization:`Bearer ${token}`,'Content-Type':'application/json'};
const url=new URL(base+'query/'+d);url.searchParams.set('perspective','raw');url.searchParams.set('query',`*[_id in ${JSON.stringify(rows.flatMap(r=>[r._id,'drafts.'+r._id]))}]{_id,_rev,"slug":slug.current,legacyLayout,body}`);
const res=await fetch(url,{headers,signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error(`Query failed ${res.status}`);const docs=(await res.json()).result;
const mutations=[];
for(const r of rows){const doc=docs.find(x=>x._id===r._id);if(!doc||doc.slug!==r.slug||docs.some(x=>x._id==='drafts.'+r._id))throw Error(`Missing, changed slug or active draft: ${r._id}`);if(doc.legacyLayout?.length){console.log('Already migrated:',r._id);continue;}if(doc.body?.length)throw Error(`Existing body: ${r._id}`);mutations.push({patch:{id:r._id,ifRevisionID:doc._rev,set:{legacyLayout:r.legacyLayout}}});console.log('Ready:',r._id,r.legacyLayout.length,'nodes');}
if(!process.argv.includes('--apply')||!mutations.length){console.log('No changes written.');}else{const res=await fetch(base+'mutate/'+d+'?visibility=sync',{method:'POST',headers,body:JSON.stringify({mutations}),signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error(`Migration failed ${res.status}`);console.log('Migrated',mutations.length,'documents');}
