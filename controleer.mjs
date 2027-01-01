// Controleer de bestanden zonder browser, Buffer-sleutel of afhankelijkheden.
import { readFile, access } from 'node:fs/promises';
import { runInNewContext, Script } from 'node:vm';
import assert from 'node:assert/strict';
const lees=f=>readFile(new URL(f,import.meta.url),'utf8');
const html=await lees('index.html');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
for(const s of scripts)new Script(s);
const s=scripts[1], start=s.indexOf('const POSTS='), einde=s.indexOf('// ---- tekeningen');
const praktisch=s.slice(s.indexOf('POSTS.push('),s.indexOf('const raam='));
const ctx={};
runInNewContext(s.slice(s.indexOf("const TONES"),s.indexOf("// ---- tekeningen"))+praktisch+
  'globalThis.result=POSTS.map(p=>({id:p.id,naam:p.n,titel:p.h,tekst:p.p,groep:p.g,periode:WIN[p.id]||null,vast:VAST.includes(p.id),praktisch:!!p.q}));globalThis.photos=FOTOS;',
  ctxWithTel(ctx));
function ctxWithTel(c){c.TEL='0491 12 44 63';return c}
const json=JSON.parse(await lees('berichten.json'));
assert.deepEqual(JSON.parse(JSON.stringify(ctx.result)),json,'App en berichten.json moeten dezelfde sjablonen bevatten');
assert.equal(new Set(json.map(p=>p.id)).size,json.length);
for(const p of json)await access(new URL('beelden/'+p.id+'.jpg',import.meta.url));
for(const id of Object.keys(ctx.photos))await access(new URL('fotos/'+id+'.jpg',import.meta.url));
const m=JSON.parse(await lees('manifest.webmanifest'));
for(const i of m.icons)await access(new URL(i.src,import.meta.url));
for(const f of ['fonts/ys.woff2','fonts/f400.woff2','fonts/f600.woff2','fonts/f700.woff2'])await access(new URL(f,import.meta.url));
console.log(json.length+' berichten, '+Object.keys(ctx.photos).length+' foto’s, manifest, lettertypes en JavaScript gecontroleerd.');
