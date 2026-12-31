// Zet de komende berichten in Buffer. Draait vanzelf via GitHub Actions.
import {readFile,writeFile} from 'node:fs/promises';
const lees=async f=>JSON.parse(await readFile(new URL(f,import.meta.url),'utf8'));
const KEY=process.env.BUFFER_API_KEY,SITE=process.env.SITE_URL?.replace(/\/$/,'');
if(!KEY)throw new Error('BUFFER_API_KEY ontbreekt. Voeg hem toe bij Settings > Secrets and variables > Actions.');
const inst=await lees('instellingen.json'),alle=await lees('berichten.json'),log=await lees('ingepland.json');
const S=JSON.stringify,DAG=['zondag','maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag'];
async function buffer(query){
  const r=await fetch('https://api.buffer.com',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+KEY},body:S({query})});
  const t=await r.text();let j;try{j=JSON.parse(t)}catch{throw new Error('Buffer antwoordde '+r.status)}
  if(!r.ok||j.errors)throw new Error('Buffer: '+(j.errors?.map(e=>e.message).join('; ')||r.status));return j.data}
// datum en uur in Brussel omzetten naar UTC, zomer- en wintertijd inbegrepen
function utc(dag,uur){const g=new Date(`${dag}T${uur}:00Z`),b=new Date(g.toLocaleString('en-US',{timeZone:'Europe/Brussels'})),u=new Date(g.toLocaleString('en-US',{timeZone:'UTC'}));return new Date(g-(b-u))}
const past=(p,d)=>{if(!p.periode)return true;const x=(d.getUTCMonth()+1)*100+d.getUTCDate(),[a,b]=p.periode;return a<=b?x>=a&&x<=b:x>=a||x<=b};
const vandaag=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Brussels'});
const laatst=id=>Math.max(0,...log.ingepland.filter(x=>x.id===id).map(x=>+new Date(x.datum)));

const org=(await buffer('query{account{organizations{id}}}')).account.organizations;
let kanaal;for(const o of org){const c=(await buffer(`query{channels(input:{organizationId:${S(o.id)}}){id name displayName service}}`)).channels;kanaal=c.find(k=>k.service==='facebook'&&[k.name,k.displayName].includes(inst.paginaNaam));if(kanaal)break}
if(!kanaal)throw new Error(`De pagina "${inst.paginaNaam}" is niet gekoppeld in Buffer.`);

let fout=null;
async function plaats(p,datum,op,concept){
  const r=(await buffer(`mutation{createPost(input:{text:${S(p.tekst)},channelId:${S(kanaal.id)},schedulingType:automatic,mode:customScheduled,dueAt:${S(op.toISOString())},saveToDraft:${!!concept},metadata:{facebook:{type:post}},assets:[{image:{url:${S(SITE+'/beelden/'+p.id+'.jpg')}}}]}){... on PostActionSuccess{post{id}} ... on MutationError{message}}}`)).createPost;
  if(!r.post)throw new Error(r.message);
  log.ingepland.push({id:p.id,datum,buffer:r.post.id,concept:!!concept});await writeFile(new URL('ingepland.json',import.meta.url),S(log,null,2)+'\n');console.log(`${datum}: ${p.naam}${concept?' (concept)':''}`)}
// eenmalige berichten uit extra.json, op een vaste dag en zonder concept
for(const e of await lees('extra.json').catch(()=>[])){
  const p=alle.find(p=>p.id===e.id);if(!p||e.datum<vandaag||log.ingepland.some(x=>x.id===e.id&&x.datum===e.datum))continue;
  await plaats(p,e.datum,new Date(Math.max(utc(e.datum,e.uur),Date.now()+3e5)),false)}
for(let i=0;i<inst.dagenVooruit;i++){
  const d=new Date(vandaag+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+i);const datum=d.toISOString().slice(0,10),op=utc(datum,inst.uur);
  if(!inst.dagen.includes(DAG[d.getUTCDay()])||op<Date.now()+6e5||log.ingepland.some(x=>x.datum===datum))continue;
  const kan=alle.filter(p=>!p.praktisch&&!inst.overslaan.includes(p.id)&&past(p,d)&&(p.id!=='zondag'||d.getUTCDay()===0));
  // seizoen eerst, daarna wat het langst geleden is
  const p=kan.sort((a,b)=>{const v=x=>!laatst(x.id)||d-laatst(x.id)>45*864e5;return v(b)-v(a)||!!b.periode-!!a.periode||laatst(a.id)-laatst(b.id)})[0];if(!p)continue;
  try{await plaats(p,datum,op,inst.alsConcept)}
  catch(e){fout=e;break}}
if(fout)throw fout;console.log('Klaar.');
