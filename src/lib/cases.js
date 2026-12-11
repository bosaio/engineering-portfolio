import {renderLegacy} from './legacy.js';
import {querySanity,renderFeatured} from './featured.js';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const caseQuery=`*[_type == "caseStudy"] | order(dateTime desc, _id asc){_id,title,summary,dateLabel,dateTime,evidenceStatus,focusAreas,"slug":slug.current,detailTitle,lede,body,workSummary,legacyLayout}`;
export function renderBody(body){
 if(!Array.isArray(body)||!body.length)throw Error('Case study requires body content');
 return body.map(b=>{
  if(b._type==='codeBlock')return `<pre class="model"><code>${esc(b.code??'')}</code></pre>`;
  if(b._type!=='block'||b.listItem||!Array.isArray(b.children))throw Error('Unsupported case study block');
  const tag={normal:'p',h2:'h2',h3:'h3',blockquote:'blockquote'}[b.style||'normal'];if(!tag)throw Error('Unsupported block style');
  const content=b.children.map(s=>{if(s._type!=='span'||typeof s.text!=='string')throw Error('Invalid span');let out=esc(s.text);for(const mark of s.marks||[]){const t={strong:'strong',em:'em',code:'code'}[mark];if(!t)throw Error('Unsupported mark');out=`<${t}>${out}</${t}>`;}return out;}).join('');return `<${tag}>${content}</${tag}>`;
 }).join('\n');
}
export async function loadCases(){return querySanity(caseQuery);}
export function applyCases(pages,cases,featured){
 if(!Array.isArray(cases)||!cases.length)throw Error('No published case studies');
 const legacy=new Map(pages.filter(p=>p.route.startsWith('work/')).map(p=>[p.route,p]));
 const work=pages.find(p=>p.route==='work.html');const seen=new Set();const entries=[];
 const oldEntries=new Map([...work.main.matchAll(/<a class="entry" href="\/work\/([a-z0-9-]+)\.html">[\s\S]*?<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>[\s\S]*?<\/a>/g)].map(m=>[m[1],{title:m[2],summary:m[3]}]));
 for(const c of cases){
  if(!c||typeof c.slug!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.slug)||seen.has(c.slug))throw Error(`Invalid or duplicate case slug: ${c?.slug}`);seen.add(c.slug);
  const route=`work/${c.slug}.html`;const old=legacy.get(route);
  try {renderFeatured({heading:'Work',sectionLabel:'Work',featuredWork:[c]},new Set([route]));}catch(e){throw Error(`${c.slug}: ${e.message}`);}
  if(c.legacyLayout?.length){
   if(!old)throw Error(`Legacy layout only supported for original cases: ${c.slug}`);
   old.main=renderLegacy(c.legacyLayout);
  }else if(c.body?.length){
   const title=esc(c.detailTitle||c.title), summary=esc(c.lede||c.summary);
   const head=work.head.replace(/<title>.*?<\/title>/,()=>`<title>${title}</title>`).replace(/(<meta name="description" content=")[^"]*/,(_,a)=>a+summary).replace(/(<meta property="og:title" content=")[^"]*/,(_,a)=>a+title).replace(/(<meta property="og:description" content=")[^"]*/,(_,a)=>a+summary).replace('og:type" content="website','og:type" content="article');
   const main=`<main id="main"><div class="wrap"><header class="page-hero"><p class="crumb"><a href="/work.html">Work</a> · Case note</p><h1>${title}</h1><p class="lede">${summary}</p></header><div class="layout"><article class="prose">${renderBody(c.body)}</article><aside class="sidecard"><p class="meta">${esc(c.dateLabel)}</p><p>${c.focusAreas.map(esc).join(' · ')}</p><p><a href="/work.html">All case notes</a></p></aside></div></div></main>`;
   const page={...work,route,head,main,active:'work'};if(old)pages[pages.indexOf(old)]=page;else pages.push(page);
  }else if(!old)throw Error(`${c.slug}: publish a nonempty case study body before building`);
  const label={measured:'Measured',target:'Design target',note:'Employment'}[c.evidenceStatus];
  entries.push(`<a class="entry" href="/${route}"><div><time datetime="${esc(c.dateTime)}">${esc(c.dateLabel)}</time><br><span class="tag ${c.evidenceStatus}">${label}</span></div><div><h3>${old&&!c.body?.length?oldEntries.get(c.slug)?.title||esc(c.title):esc(c.title)}</h3><p>${c.workSummary?esc(c.workSummary):old&&!c.body?.length?oldEntries.get(c.slug)?.summary||esc(c.summary):esc(c.summary)}</p></div><span class="meta">Read the note</span></a>`);
 }
 for(const [route] of legacy)if(!seen.has(route.slice(5,-5)))throw Error(`Missing published legacy case: ${route}`);
 const pattern=/<div class="entry-list">[\s\S]*?<\/a>\s*<\/div>/;if(!pattern.test(work.main))throw Error('Missing Work listing');work.main=work.main.replace(pattern,()=>`<div class="entry-list">${entries.join('\n')}</div>`);
 const routes=new Set(pages.map(p=>p.route));const home=pages.find(p=>p.route==='index.html');const hp=/<section class="section" aria-labelledby="work-heading">[\s\S]*?<\/section>/;if(!hp.test(home.main))throw Error('Missing featured section');home.main=home.main.replace(hp,()=>renderFeatured(featured,routes));
}
