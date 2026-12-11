const tags=new Set('main div header p a h1 h2 h3 b span article table thead tbody tr th td ol ul li pre code aside details summary br blockquote'.split(' '));
const classes=new Set('wrap page-hero crumb lede metrics metric caption layout prose model questions sidecard meta'.split(' '));
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderLegacy(nodes){
 if(!Array.isArray(nodes)||!nodes.length||nodes[0].tag!=='main'||nodes[0].depth!==0)throw Error('Invalid legacy layout root');
 const stack=[];let out='';const ids=new Set();
 for(const [i,n] of nodes.entries()){
  if(!n||!Number.isInteger(n.depth)||n.depth<0||n.depth>30||n.depth>stack.length||(!n.depth&&i))throw Error(`Invalid legacy node depth ${i}`);
  while(stack.length>n.depth)out+=`</${stack.pop()}>`;
  if(n.tag==='text'){if(typeof n.text!=='string')throw Error('Invalid text node');out+=esc(n.text);continue;}
  if(!tags.has(n.tag)|| (n.tag==='main'&&i))throw Error(`Unsupported legacy tag ${n.tag}`);
  let attrs='';
  if(n.cssClass){if(typeof n.cssClass!=='string'||!n.cssClass.split(' ').every(c=>classes.has(c)))throw Error('Invalid legacy class');attrs+=` class="${esc(n.cssClass)}"`;}
  if(n.anchor){if(!/^[a-z][a-z0-9-]*$/.test(n.anchor)||ids.has(n.anchor))throw Error('Invalid legacy anchor');ids.add(n.anchor);attrs+=` id="${esc(n.anchor)}"`;}
  if(n.href){if(n.tag!=='a'||! /^(?:#[a-z][a-z0-9-]*|\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.html)$/.test(n.href))throw Error('Unsafe legacy link');attrs+=` href="${esc(n.href)}"`;}
  if(n.ariaLabel)attrs+=` aria-label="${esc(n.ariaLabel)}"`;
  if(n.expanded){if(n.tag!=='details')throw Error('Invalid expanded node');attrs+=' open';}
  out+=`<${n.tag}${attrs}>`;if(n.tag!=='br')stack.push(n.tag);
 }
 while(stack.length)out+=`</${stack.pop()}>`;return out;
}
