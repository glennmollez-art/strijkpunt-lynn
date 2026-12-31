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
// vaste periode [van,tot], of een dag die elk jaar verschuift: ['pasen',van,tot] of ['maand-weekdag-hoeveelste',van,tot]
const raam=(w,y)=>{if(typeof w[0]==='number')return w;let t;
  if(w[0]==='pasen'){const a=y%19,b=y/100|0,c=y%100,e=(19*a+b-(b>>2)-((b-((b+8)/25|0)+1)/3|0)+15)%30,f=(32+2*(b%4)+2*(c>>2)-e-c%4)%7,g=(a+11*e+22*f)/451|0,h=e+f-7*g+114;t=Date.UTC(y,(h/31|0)-1,h%31+1)}
  else{const[,m,k,n]=w[0].match(/(\d+)-(\d)-(-?\d)/).map(Number);if(n>0){const z=new Date(Date.UTC(y,m-1,1)).getUTCDay();t=Date.UTC(y,m-1,1+(k-z+7)%7+(n-1)*7)}else{const z=new Date(Date.UTC(y,m,0));t=+z-(z.getUTCDay()-k+7)%7*864e5}}
  return[w[1],w[2]].map(o=>{const x=new Date(t+o*864e5);return(x.getUTCMonth()+1)*100+x.getUTCDate()})};
const lengte=p=>{const[a,b]=raam(p.periode,2027),n=x=>(x/100|0)*31+x%100;return(n(b)-n(a)+372)%372};
const past=(p,d)=>{if(!p.periode)return true;const x=(d.getUTCMonth()+1)*100+d.getUTCDate(),[a,b]=raam(p.periode,d.getUTCFullYear());return a<=b?x>=a&&x<=b:x>=a||x<=b};
const vandaag=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Brussels'});
const laatst=id=>Math.max(0,...log.ingepland.filter(x=>x.id===id).map(x=>+new Date(x.datum)));

const org=(await buffer('query{account{organizations{id}}}')).account.organizations;
let kanaal;for(const o of org){const c=(await buffer(`query{channels(input:{organizationId:${S(o.id)}}){id name displayName service}}`)).channels;kanaal=c.find(k=>k.service==='facebook'&&[k.name,k.displayName].includes(inst.paginaNaam));if(kanaal)break}
if(!kanaal)throw new Error(`De pagina "${inst.paginaNaam}" is niet gekoppeld in Buffer.`);

let fout=null;
const bewaar=()=>writeFile(new URL('ingepland.json',import.meta.url),S(log,null,2)+'\n');
async function plaats(p,datum,op,concept,uur=inst.uur){
  const r=(await buffer(`mutation{createPost(input:{text:${S(p.tekst)},channelId:${S(kanaal.id)},schedulingType:automatic,mode:customScheduled,dueAt:${S(op.toISOString())},saveToDraft:${!!concept},metadata:{facebook:{type:post}},assets:[{image:{url:${S(SITE+'/beelden/'+p.id+'.jpg')}}}]}){... on PostActionSuccess{post{id}} ... on MutationError{message}}}`)).createPost;
  if(!r.post)throw new Error(r.message);
  log.ingepland.push({id:p.id,datum,...(uur!==inst.uur&&{uur}),buffer:r.post.id,concept:!!concept});await bewaar();console.log(`${datum}: ${p.naam}${concept?' (concept)':''}`)}
// eenmalige berichten uit extra.json, op een vaste dag en zonder concept
for(const e of await lees('extra.json').catch(()=>[])){
  const p=alle.find(p=>p.id===e.id);if(!p||e.datum<vandaag||log.ingepland.some(x=>x.id===e.id&&x.datum===e.datum))continue;
  await plaats(p,e.datum,new Date(Math.max(utc(e.datum,e.uur),Date.now()+3e5)),false,e.uur)}
const plus=n=>{const d=new Date(vandaag+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d},tekst=d=>d.toISOString().slice(0,10);
const feest=d=>alle.find(p=>p.vast&&!inst.overslaan.includes(p.id)&&past(p,d));
// concepten van vroeger omzetten naar echte berichten; staan ze op een andere dag, dan schuiven ze naar de eerste vrije gekozen dag
if(!inst.alsConcept)for(const x of log.ingepland.filter(x=>x.concept&&x.datum>=vandaag)){
  const p=alle.find(p=>p.id===x.id);let datum=inst.dagen.includes(DAG[new Date(x.datum).getUTCDay()])?x.datum:null;
  for(let i=1;!datum&&i<90;i++){const d=plus(i),t=tekst(d);if(inst.dagen.includes(DAG[d.getUTCDay()])&&!feest(d)&&!log.ingepland.some(y=>y.datum===t)&&(!p||past(p,d)))datum=t}
  if(!datum||utc(datum,inst.uur)<Date.now()+6e5)continue;
  try{const r=(await buffer(`mutation{editPost(input:{id:${S(x.buffer)},schedulingType:automatic,mode:customScheduled,dueAt:${S(utc(datum,inst.uur).toISOString())},saveToDraft:false}){... on PostActionSuccess{post{id status dueAt}} ... on MutationError{message}}}`)).editPost;
    if(!r.post)throw new Error(r.message);Object.assign(x,{datum,concept:false});await bewaar();console.log(`${datum}: ${x.id} van concept naar ${r.post.status} (${r.post.dueAt})`)}
  catch(e){fout=e;console.log(`${x.id}: ${e.message}`)}}
for(let i=0;i<inst.dagenVooruit;i++){
  const d=plus(i),datum=tekst(d),op=utc(datum,inst.uur),vast=feest(d);
  if(!vast&&!inst.dagen.includes(DAG[d.getUTCDay()])||op<Date.now()+6e5||log.ingepland.some(x=>x.datum===datum))continue;
  const kan=alle.filter(p=>!p.praktisch&&!p.vast&&!inst.overslaan.includes(p.id)&&past(p,d)&&(p.id!=='zondag'||d.getUTCDay()===0));
  // seizoen eerst (kortste periode voorop), daarna afwisselend wat het langst geleden is
  const p=vast||kan.sort((a,b)=>{const v=x=>!laatst(x.id)||Math.abs(d-laatst(x.id))>45*864e5;return v(b)-v(a)||!!b.periode-!!a.periode||(a.periode&&b.periode?lengte(a)-lengte(b):0)||laatst(a.id)-laatst(b.id)})[0];if(!p)continue;
  try{await plaats(p,datum,op,inst.alsConcept)}
  catch(e){fout=e;break}}
if(fout)throw fout;console.log('Klaar.');
