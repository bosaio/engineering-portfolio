import {querySanity} from './featured.js';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text=v=>{if(typeof v!=='string'||!v.trim())throw Error('Missing profile text');return esc(v);};
const list=v=>{if(!Array.isArray(v)||!v.length)throw Error('Missing profile collection');return v;};
const href=v=>{if(typeof v!=='string'||!(/^(?:\/[a-z0-9-]+(?:\/[a-z0-9-]+)*\.html|https:\/\/[^\s<>"']+)$/i.test(v)))throw Error('Unsafe profile link');if(v.startsWith('https:')){const u=new URL(v);if(u.username||u.password)throw Error('Unsafe profile link');}return esc(v);};
export const loadProfile=()=>querySanity('*[_id == "profile" && _type == "profile"][0]');
export function applyProfile(pages,p){
 if(!p)throw Error('Missing published profile; run profile migration');
 const page=pages.find(x=>x.route==='about.html');if(!page)throw Error('Missing About template');
 const paragraph=x=>`<p>${list(x.spans).map(s=>{if(typeof s.text!=='string')throw Error('Invalid profile span');return s.href?`<a href="${href(s.href)}">${esc(s.text)}</a>`:esc(s.text);}).join('')}</p>`;
 const sections=list(p.sections).map(s=>`<h2>${text(s.heading)}</h2>${list(s.paragraphs).map(paragraph).join('')}`).join('');
 const metrics=list(p.metrics).map(m=>`<div class="metric"><b>${text(m.value)}</b><span>${text(m.description)}</span></div>`).join('');
 const questions=list(p.questions).map(q=>`<details${q.expanded===true?' open':''}><summary>${text(q.question)}</summary><p>${text(q.answer)}</p></details>`).join('');
 const timeline=list(p.timeline).map(r=>{if(!['experience','education'].includes(r.kind)||!/^\d{4}(?:-\d{2})?(?:\/\d{4}(?:-\d{2})?)?$/.test(r.dateTime))throw Error('Invalid profile timeline');return `<li><time datetime="${esc(r.dateTime)}">${text(r.dateLabel)}</time><div><strong>${text(r.title)}</strong>${r.description?' '+text(r.description):''}</div></li>`;}).join('');
 if(typeof p.email!=='string'||! /^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(p.email))throw Error('Invalid profile email');
 const links=list(p.links).map(l=>`<a href="${href(l.href)}">${text(l.label)}</a>`).join('');
 const ld={'@context':'https://schema.org','@type':'Person',name:p.name,url:'',jobTitle:p.jobTitle,email:'mailto:'+p.email,alumniOf:list(p.schools).map(s=>{if(!['CollegeOrUniversity','EducationalOrganization'].includes(s.kind))throw Error('Invalid school type');text(s.name);return {'@type':s.kind,name:s.name};}),sameAs:p.links.filter(l=>l.href.startsWith('https://')).map(l=>l.href)};text(p.name);text(p.jobTitle);
 page.main=`<main id="main"><div class="wrap"><header class="page-hero"><p class="crumb">About</p><h1>${text(p.headline)}</h1><p class="lede">${text(p.lede)}</p></header><div class="split"><article class="prose">${sections}</article><div><h2 class="index-no">Recorded outcomes</h2><div class="metrics">${metrics}</div><p class="caption">${text(p.metricCaption)}</p><div class="questions">${questions}</div></div></div><section class="section" aria-labelledby="timeline-heading"><div class="section-head"><p class="index-no">Timeline</p><h2 id="timeline-heading">Roles, in order</h2></div><ol class="timeline">${timeline}</ol></section></div></main>`;
 page.footer=`<p>${text(p.name)} · <a href="mailto:${esc(p.email)}">${esc(p.email)}</a></p><div class="footer-links">${links}</div>`;
 page.head=page.head.replace(/<title>.*?<\/title>/,()=>`<title>${text(p.seoTitle)}</title>`).replace(/(<meta name="description" content=")[^"]*/,(_,a)=>a+text(p.seoDescription)).replace(/(<meta name="author" content=")[^"]*/,(_,a)=>a+text(p.name)).replace(/(<meta property="og:title" content=")[^"]*/,(_,a)=>a+text(p.ogTitle)).replace(/(<meta property="og:description" content=")[^"]*/,(_,a)=>a+text(p.ogDescription)).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,()=>`<script type="application/ld+json">${JSON.stringify(ld).replaceAll('<','\\u003c')}</script>`);
}
