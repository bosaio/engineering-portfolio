import {querySanity} from './featured.js';
import {renderLegacy} from './legacy.js';
import {renderBody} from './cases.js';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={ai:'AI',security:'Security',practice:'Practice',measurement:'Measurement'};
export async function loadArticles(){return querySanity(`{"articles": *[_type == "article"] | order(publishedAt desc, _id asc){...,"slug":slug.current},"featured": *[_id == "homePage"][0].featuredArticles[]->slug.current}`);}
export function applyArticles(pages,data){
 if(!Array.isArray(data?.articles))throw Error('Missing articles');
 const notes=pages.find(p=>p.route==='notes.html'), home=pages.find(p=>p.route==='index.html');const old=new Map(pages.filter(p=>p.route.startsWith('notes/')).map(p=>[p.route,p]));const seen=new Map();
 const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 for(const a of data.articles){
  if(!a||typeof a.slug!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug)||seen.has(a.slug)||!date(a.publishedAt)||a.modifiedAt&&(!date(a.modifiedAt)||a.modifiedAt<a.publishedAt)||!['title','summary','lede','seoDescription'].every(k=>typeof a[k]==='string'&&a[k].trim())||!Array.isArray(a.categories)||!a.categories.length||new Set(a.categories).size!==a.categories.length||!a.categories.every(c=>Object.hasOwn(labels,c)))throw Error(`Invalid article: ${a?.slug}`);
  seen.set(a.slug,a);const route=`notes/${a.slug}.html`;const previous=old.get(route);const template=previous||notes;
  if(a.legacyLayout?.length&&a.body?.length)throw Error('Choose one article body');
  const body=a.legacyLayout?.length?renderLegacy(a.legacyLayout).replace(/(<h1>)[\s\S]*?(<\/h1>)/,(_,x,y)=>x+esc(a.title)+y).replace(/(<p class="lede">)[\s\S]*?(<\/p>)/,(_,x,y)=>x+esc(a.lede)+y):null;
  const words=(body?a.legacyLayout.filter(n=>n.tag==='text').map(n=>n.text).join(' '):a.body?.flatMap(b=>b.children?.map(s=>s.text)||[b.code||'']).join(' ')||'').trim().split(/\s+/).length;
  const display=a.dateLabel||a.publishedAt;const main=body||`<main id="main"><div class="wrap"><header class="page-hero"><p class="crumb"><a href="/notes.html">Notes</a> · ${esc(display)}</p><h1>${esc(a.title)}</h1><p class="lede">${esc(a.lede)}</p></header><div class="layout"><article class="prose">${renderBody(a.body)}</article><aside class="sidecard"><p class="meta">${Math.max(1,Math.ceil(words/220))} min read</p><p>${a.categories.map(c=>labels[c]).join(' · ')}</p>${a.series?`<p>${esc(a.series)}</p>`:''}<p><a href="/notes.html">All notes</a></p></aside></div></div></main>`;
  const ld={'@context':'https://schema.org','@type':'BlogPosting',headline:a.title,description:a.seoDescription,author:{'@type':'Person',name:'Orobosa Omoregie'},datePublished:a.publishedAt,dateModified:a.modifiedAt||a.publishedAt,url:'',articleSection:a.categories.map(c=>labels[c])};
  const head=template.head.replace(/<title>.*?<\/title>/,()=>`<title>${esc(a.title)}</title>`).replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g,(_,p)=>p+esc(a.seoDescription)).replace(/(<meta property="og:title" content=")[^"]*/,(_,p)=>p+esc(a.title)).replace(/(og:type" content=")[^"]*/, '$1article').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,()=>`<script type="application/ld+json">${JSON.stringify(ld).replaceAll('<','\\u003c')}</script>`);
  const page={...template,route,main,head,active:'notes'};if(previous)pages[pages.indexOf(previous)]=page;else pages.push(page);
 }
 for(const route of old.keys())if(!seen.has(route.slice(6,-5)))throw Error(`Missing published legacy article: ${route}`);
 const entry=(a,h=false)=>`<a class="entry" href="/notes/${a.slug}.html"${h?'':` data-tags="${a.categories.join(' ')}"`}><time datetime="${a.publishedAt}">${esc(h?a.homeDateLabel||a.dateLabel||a.publishedAt:a.dateLabel||a.publishedAt)}</time><div><h3>${esc(a.title)}</h3><p>${esc(h?a.homeSummary||a.summary:a.summary)}</p></div><span class="meta">${esc(h?a.homeLabel||a.categories.map(c=>labels[c]).join(' · '):a.categories.map(c=>labels[c]).join(' · '))}</span></a>`;
 const list=/<div class="entry-list">[\s\S]*?<\/a>\s*<\/div>/;if(!list.test(notes.main))throw Error('Missing notes listing');notes.main=notes.main.replace(list,()=>`<div class="entry-list">${[...seen.values()].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).map(a=>entry(a)).join('\n')}</div>`);
 const categories=[...new Set([...seen.values()].flatMap(a=>a.categories))];notes.main=notes.main.replace(/<div class="filters"[\s\S]*?<\/div>/,()=>`<div class="filters" role="group" aria-label="Filter notes"><button type="button" data-filter="all" class="is-active" aria-pressed="true">All</button>${categories.map(c=>`<button type="button" data-filter="${c}" aria-pressed="false">${labels[c]}</button>`).join('')}</div>`);
 const featured=data.featured??['agents-are-a-control-problem','cost-of-a-successful-task','write-the-answer-first'];if(!Array.isArray(featured)||new Set(featured).size!==featured.length||featured.some(s=>!seen.has(s)))throw Error('Invalid featured articles');
 home.main=home.main.replace(/<section class="section" aria-labelledby="notes-heading">[\s\S]*?<\/section>/,section=>section.replace(list,()=>`<div class="entry-list">${featured.map(s=>entry(seen.get(s),true)).join('\n')}</div>`));
}
