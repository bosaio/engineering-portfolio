import {loadSettings,applySettings,renderHeader} from '../src/lib/settings.js';
import {loadProfile,applyProfile} from '../src/lib/profile.js';
import {loadArticles,applyArticles} from '../src/lib/articles.js';
import {loadCases,applyCases} from '../src/lib/cases.js';
import {loadFeatured,renderFeatured} from '../src/lib/featured.js';
import {readFile,writeFile,readdir,mkdir,cp,rm,rename} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=rel=>readFile(path.join(root,rel),'utf8');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
// Only trusted, repository-owned HTML fixtures may enter this renderer.
const fill=(template,values)=>template.replace(/\{\{(\w+)\}\}/g,(_,key)=>{if(!(key in values))throw Error(`Missing slot ${key}`);return values[key];});
export async function build({siteUrl=process.env.SITE_URL||'http://127.0.0.1:8765',basePath=process.env.BASE_PATH||'',output=path.join(root,'dist'),cmsData=null}={}){
 const settings=cmsData?cmsData.settings:process.env.CONTENT_SOURCE==='sanity'?await loadSettings():undefined;
 if(settings?.canonicalUrl && !process.env.SITE_URL && siteUrl==='http://127.0.0.1:8765')siteUrl=settings.canonicalUrl;
 const url=new URL(siteUrl); if(!['http:','https:'].includes(url.protocol)||url.pathname!=='/'||url.search||url.hash||url.username||url.password)throw Error('SITE_URL must be an HTTP(S) origin');
 if(basePath&&!/^\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(basePath))throw Error('Invalid BASE_PATH');
 const absolute=route=>url.origin+basePath+'/'+route;
 const [base,header,footer]=await Promise.all(['base','header','footer'].map(n=>read(`src/templates/${n}.html`)));
 const pages=await Promise.all((await readdir(path.join(root,'src/content'))).filter(n=>n.endsWith('.json')).map(async n=>JSON.parse(await read('src/content/'+n))));
 const routes=new Set(); for(const p of pages){if(!/^(?:[a-z0-9-]+\/)*[a-z0-9-]+\.html$/.test(p.route)||routes.has(p.route))throw Error('Invalid or duplicate route');routes.add(p.route);}
 if(cmsData||process.env.CONTENT_SOURCE==='sanity'){
 const [cases,featured]=cmsData?[cmsData.cases,cmsData.featured]:await Promise.all([loadCases(),loadFeatured()]);applyCases(pages,cases,featured);
 const articles=cmsData?cmsData.articles:await loadArticles();if(articles!==undefined)applyArticles(pages,articles);
 const profile=cmsData?cmsData.profile:await loadProfile();if(profile!==undefined)applyProfile(pages,profile);
 if(settings!==undefined)applySettings(pages,settings,profile);
 } else if(process.env.CONTENT_SOURCE && process.env.CONTENT_SOURCE!=='local')throw Error('Unknown CONTENT_SOURCE');
 const staging=output+'.tmp';await rm(staging,{recursive:true,force:true});await mkdir(staging,{recursive:true});
 await cp(path.join(root,'src/assets'),staging,{recursive:true});
 for(const p of pages){
  const canonical=absolute(p.route);
  const head=p.head.replace('rel="canonical" href=""',`rel="canonical" href="${esc(canonical)}"`).replace('property="og:url" content=""',`property="og:url" content="${esc(canonical)}"`).replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g,(_,a,b,c)=>{const data=JSON.parse(b);if(data.url==='')data.url=canonical;return a+'\n  '+JSON.stringify(data,null,2).replaceAll('<','\\u003c')+'\n  '+c;});
  const nav=fill(renderHeader(header,settings),Object.fromEntries(['work','notes','about'].map(n=>[n+'Current',p.active===n?' aria-current="page"':''])));
  const html=fill(base,{head,header:nav,main:p.main,footer:p.footer?fill(footer,{inner:p.footer})+'\n':'',script:'  <script src="/js/site.js"></script>'}).replace(/\b(href|src)="\/(?!\/)/g,`$1="${basePath}/`);
  const dest=path.join(staging,p.route);await mkdir(path.dirname(dest),{recursive:true});await writeFile(dest,html);
 }
 const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.filter(p=>p.route!=='404.html').map(p=>`  <url><loc>${esc(absolute(p.route))}</loc></url>`).join('\n')+'\n</urlset>\n';
 await writeFile(path.join(staging,'sitemap.xml'),sitemap);await writeFile(path.join(staging,'robots.txt'),`User-agent: *\nAllow: /\n\nSitemap: ${absolute('sitemap.xml')}\n`);
 const manifest=JSON.parse(await read('src/assets/site.webmanifest'));if(settings){manifest.name=settings.brandName;manifest.short_name=settings.manifestShortName;manifest.description=settings.manifestDescription;}manifest.start_url=basePath+'/index.html';await writeFile(path.join(staging,'site.webmanifest'),JSON.stringify(manifest,null,2));await writeFile(path.join(staging,'.nojekyll'),'');
 await rm(output,{recursive:true,force:true});await rename(staging,output);return pages.length;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(`Generated ${await build()} pages`);
