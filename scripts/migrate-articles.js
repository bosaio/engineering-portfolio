import {readFile} from 'node:fs/promises';
const rows=JSON.parse(await readFile(new URL('../migration/articles.json',import.meta.url),'utf8'));
const {SANITY_PROJECT_ID:p,SANITY_DATASET:d,SANITY_WRITE_TOKEN:token}=process.env;
if(!/^[a-z0-9]+$/.test(p||'')||!/^[a-z0-9_-]+$/.test(d||'')||!token)throw Error('Set project, dataset and temporary Editor token');
const base=`https://${p}.api.sanity.io/v2025-02-19/data/`,headers={Authorization:`Bearer ${token}`,'Content-Type':'application/json'};
const url=new URL(base+'query/'+d);url.searchParams.set('perspective','raw');url.searchParams.set('query','*[_type == "article"]{_id,"slug":slug.current}');
const res=await fetch(url,{headers,signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error(`Query failed ${res.status}`);const docs=(await res.json()).result;const mutations=[];
for(const r of rows){const matches=docs.filter(x=>x.slug===r.slug.current||x._id===r._id||x._id==='drafts.'+r._id);if(matches.length){if(matches.length===1&&matches[0]._id===r._id&&matches[0].slug===r.slug.current){console.log('Already exists:',r._id);continue;}throw Error(`Article conflict: ${r._id}`);}mutations.push({create:r});console.log('Ready:',r._id);}
if(!process.argv.includes('--apply')||!mutations.length)console.log('No changes written.');else{const res=await fetch(base+'mutate/'+d+'?visibility=sync',{method:'POST',headers,body:JSON.stringify({mutations}),signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error(`Migration failed ${res.status}`);console.log('Created',mutations.length,'articles');}
