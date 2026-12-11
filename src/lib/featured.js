const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={measured:'Measured',target:'Design target',note:'Employment'};
const query=`*[_id == "homePage"][0]{heading,sectionLabel,"featuredWork":featuredWork[]->{title,summary,dateLabel,dateTime,evidenceStatus,focusAreas,"slug":slug.current}}`;
export async function loadFeatured(env=process.env){return querySanity(query,env);}
export async function querySanity(query,env=process.env){
 if(!env.CONTENT_SOURCE||env.CONTENT_SOURCE==='local')return null;
 if(env.CONTENT_SOURCE!=='sanity')throw Error('Unknown CONTENT_SOURCE');
 const {SANITY_PROJECT_ID:p,SANITY_DATASET:d,SANITY_READ_TOKEN:token}=env;
 if(!/^[a-z0-9]+$/.test(p||'')||!/^[a-z0-9_-]+$/.test(d||''))throw Error('Invalid Sanity configuration');
 if(!token?.trim())throw Error('SANITY_READ_TOKEN is missing; load the Viewer token before building');
 const url=new URL(`https://${p}.api.sanity.io/v2025-02-19/data/query/${d}`);url.searchParams.set('query',query);url.searchParams.set('perspective','published');
 const res=await fetch(url,{headers:token?{Authorization:`Bearer ${token}`}:{},signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error(`Sanity query failed: ${res.status}`);return (await res.json()).result;
}
export function renderFeatured(data,routes){
 const text=v=>{if(typeof v!=='string'||!v.trim())throw Error('Missing featured text');return escape(v)};
 if(!data||!Array.isArray(data.featuredWork)||!data.featuredWork.length)throw Error('Missing featured work');
 const seen=new Set();const entries=data.featuredWork.map(p=>{if(!p||!/^[-a-z0-9]+$/.test(p.slug)||!routes.has(`work/${p.slug}.html`)||seen.has(p.slug)||!Object.hasOwn(labels,p.evidenceStatus)||!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(p.dateTime)||!Array.isArray(p.focusAreas)||!p.focusAreas.length)throw Error('Invalid featured case study');seen.add(p.slug);return `<a class="entry" href="/work/${p.slug}.html"><div><time datetime="${text(p.dateTime)}">${text(p.dateLabel)}</time><br><span class="tag ${p.evidenceStatus}">${labels[p.evidenceStatus]}</span></div><div><h3>${text(p.title)}</h3><p>${text(p.summary)}</p></div><span class="meta">${p.focusAreas.map(text).join('<br>')}</span></a>`;}).join('\n');
 return `<section class="section" aria-labelledby="work-heading"><div class="section-head"><p class="index-no">${text(data.sectionLabel)}</p><h2 id="work-heading">${text(data.heading)}</h2></div><div class="entry-list">${entries}</div><p><a href="/work.html">All case notes</a></p></section>`;
}
