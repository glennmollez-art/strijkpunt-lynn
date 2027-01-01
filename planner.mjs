// Plan berichten voor Buffer; --dry-run simuleert zonder sleutel, netwerk of schrijfacties.
import { readFile, writeFile, rename, access } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const S = JSON.stringify;
const DAG = ['zondag','maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag'];
const MS = 86_400_000;
const lees = async f => JSON.parse(await readFile(new URL(f, import.meta.url), 'utf8'));
const fmt = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Brussels', year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'
});
const datum = d => d.toISOString().slice(0,10);
const date = d => new Date(d+'T00:00:00Z');
const geldig = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(+date(d)) && datum(date(d)) === d;
const tijd = h => typeof h === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(h);
const parts = d => Object.fromEntries(fmt.formatToParts(d).map(p=>[p.type,p.value]));
export function belgischeDatum(d = new Date()) { const p=parts(d); return p.year+'-'+p.month+'-'+p.day; }
// Zoek de UTC-tijd voor een Belgische kloktijd. Bij een dubbel uur wordt de eerste gekozen;
// een niet-bestaand uur bij de overgang naar zomertijd wordt expliciet geweigerd.
export function utc(dag, uur) {
  if(!geldig(dag)||!tijd(uur)) throw new Error('Ongeldige datum of uur: '+dag+' '+uur);
  const target=+new Date(dag+'T'+uur+':00Z');
  for(const off of [120,60]) {
    const d=new Date(target-off*60_000), p=parts(d);
    if(p.year+'-'+p.month+'-'+p.day===dag && p.hour+':'+p.minute===uur) return d;
  }
  throw new Error('Dit uur bestaat niet in Belgische tijd: '+dag+' '+uur);
}
export function raam(w,y) {
  if(typeof w[0]==='number') return w;
  let t;
  if(w[0]==='pasen'){
    const a=y%19,b=y/100|0,c=y%100,e=(19*a+b-(b>>2)-((b-((b+8)/25|0)+1)/3|0)+15)%30,f=(32+2*(b%4)+2*(c>>2)-e-c%4)%7,g=(a+11*e+22*f)/451|0,h=e+f-7*g+114;
    t=Date.UTC(y,(h/31|0)-1,h%31+1);
  } else {
    const match=w[0].match(/^(\d+)-(\d)-(-?\d)$/);
    if(!match) throw new Error('Onbekende periode: '+w[0]);
    const [,m,k,n]=match.map(Number);
    if(n>0){const z=new Date(Date.UTC(y,m-1,1)).getUTCDay();t=Date.UTC(y,m-1,1+(k-z+7)%7+(n-1)*7)}
    else {const z=new Date(Date.UTC(y,m,0));t=+z-(z.getUTCDay()-k+7)%7*MS}
  }
  return [w[1],w[2]].map(o=>{const x=new Date(t+o*MS);return (x.getUTCMonth()+1)*100+x.getUTCDate()});
}
export function past(p,d){
  if(p.id==='oudjaar'&&d.getUTCFullYear()!==2026) return false; // JPG + tekst bevatten 2026/2027
  if(!p.periode) return true;
  const x=(d.getUTCMonth()+1)*100+d.getUTCDate(),[a,b]=raam(p.periode,d.getUTCFullYear());
  return a<=b?x>=a&&x<=b:x>=a||x<=b;
}
function lengte(p,y){const[a,b]=raam(p.periode,y),n=x=>(x/100|0)*31+x%100;return(n(b)-n(a)+372)%372}
export function validate(inst,alle,log,extra){
  if(!inst||typeof inst.alsConcept!=='boolean'||!Array.isArray(inst.dagen)||inst.dagen.some(d=>!DAG.includes(d))||!tijd(inst.uur)||!Number.isInteger(inst.dagenVooruit)||inst.dagenVooruit<1||inst.dagenVooruit>365||!Array.isArray(inst.overslaan)||typeof inst.paginaNaam!=='string'||!inst.paginaNaam.trim()) throw new Error('Controleer instellingen.json (dagen, uur, dagenVooruit 1–365, alsConcept, overslaan en paginaNaam).');
  if(!Array.isArray(alle)||!alle.length||alle.some(p=>!p||!(/^[a-z0-9_-]+$/i.test(p.id))||typeof p.naam!=='string'||typeof p.tekst!=='string'||!p.tekst.trim())||new Set(alle.map(p=>p.id)).size!==alle.length)throw new Error('Ongeldige of dubbele berichten in berichten.json.');
  if(alle.some(p=>p.periode&&(!Array.isArray(p.periode)||![2,3].includes(p.periode.length))))throw new Error('Ongeldige periode in berichten.json.');
  if(!Array.isArray(log?.ingepland)||log.ingepland.some(x=>!x||!geldig(x.datum)||typeof x.id!=='string'||typeof x.buffer!=='string'||typeof x.concept!=='boolean'||(x.uur&&!tijd(x.uur))))throw new Error('Ongeldige gegevens in ingepland.json; maak een back-up en herstel het bestand.');
  if(!Array.isArray(extra)||extra.some(e=>!e||!geldig(e.datum)||!tijd(e.uur)||!alle.some(p=>p.id===e.id)))throw new Error('Controleer de datums, uren en bericht-ID’s in extra.json.');
  if(inst.overslaan.some(id=>!alle.some(p=>p.id===id)))throw new Error('Onbekend bericht-ID in overslaan.');
}
// Pure planning: dezelfde invoer levert dezelfde voorstellen op; bestaande log blijft intact.
export function voorstellen(inst,alle,log,extra,now=new Date()){
  validate(inst,alle,log,extra);
  const vandaag=belgischeDatum(now), boek=log.ingepland.map(x=>({...x})), result=[];
  const horizon=+date(vandaag)+(inst.dagenVooruit-1)*MS;
  const skip=p=>inst.overslaan.includes(p.id);
  const feest=d=>alle.find(p=>p.vast&&!skip(p)&&past(p,d));
  const plek=(p,dag,uur,concept,extra=false)=>{
    const op=utc(dag,uur);
    if(+op<+now+600_000) return;
    if(boek.some(x=>x.datum===dag)) return;
    boek.push({id:p.id,datum:dag,uur,concept});
    result.push({actie:'nieuw',p,datum:dag,uur,op,concept,extra});
  };
  // Een extra is een expliciete aanvraag, maar respecteert conceptmodus en bezette dagen.
  for(const e of [...extra].sort((a,b)=>a.datum.localeCompare(b.datum))){
    if(e.datum<vandaag)continue;
    const p=alle.find(p=>p.id===e.id);
    if(p.id==='oudjaar'&&Number(e.datum.slice(0,4))!==2026)continue;
    plek(p,e.datum,e.uur,inst.alsConcept,true);
  }
  // Alleen bestaande concepten op hun oorspronkelijke geplande dag vrijgeven.
  // Geen automatische verschuiving naar een andere feestdag of een verlopen datum.
  if(!inst.alsConcept)for(const x of boek.filter(x=>x.buffer&&x.concept&&x.datum>=vandaag)){
    const p=alle.find(p=>p.id===x.id);
    const expliciet=extra.some(e=>e.id===x.id&&e.datum===x.datum);
    const d=date(x.datum),uur=x.uur||inst.uur,op=utc(x.datum,uur);
    if(!p||(!expliciet&&(skip(p)||!past(p,d)||(!p.vast&&!inst.dagen.includes(DAG[d.getUTCDay()]))))||+op<+now+600_000)continue;
    result.push({actie:'concept',p,datum:x.datum,uur,op,concept:false,buffer:x.buffer});
  }
  const laatst=id=>Math.max(0,...boek.filter(x=>x.id===id).map(x=>+date(x.datum)));
  for(let t=+date(vandaag);t<=horizon;t+=MS){
    const d=new Date(t), dag=datum(d), vast=feest(d);
    if((!vast&&!inst.dagen.includes(DAG[d.getUTCDay()]))||boek.some(x=>x.datum===dag))continue;
    const kan=alle.filter(p=>!p.praktisch&&!p.vast&&!skip(p)&&past(p,d)&&(p.id!=='zondag'||d.getUTCDay()===0));
    const v=p=>!laatst(p.id)||Math.abs(t-laatst(p.id))>45*MS;
    const p=vast||kan.sort((a,b)=>Number(v(b))-Number(v(a))||Number(!!b.periode)-Number(!!a.periode)||(a.periode&&b.periode?lengte(a,d.getUTCFullYear())-lengte(b,d.getUTCFullYear()):0)||laatst(a.id)-laatst(b.id))[0];
    if(p)plek(p,dag,inst.uur,inst.alsConcept);
  }
  return result.sort((a,b)=>a.op-b.op);
}

async function main(){
  const dry=process.argv.includes('--dry-run');
  const [inst,alle,log,extra]=await Promise.all(['instellingen.json','berichten.json','ingepland.json','extra.json'].map(lees));
  const acties=voorstellen(inst,alle,log,extra);
  for(const p of alle)await access(new URL('beelden/'+p.id+'.jpg',import.meta.url));
  if(dry){console.log('PROEFPLAN — geen berichten naar Buffer, geen wijzigingen aan ingepland.json.');for(const a of acties)console.log(a.datum,a.uur,a.p.naam,a.concept?'(concept)':a.actie==='concept'?'(concept vrijgeven)':'(inplannen)');console.log(acties.length+' voorstel(len).');return}
  const KEY=process.env.BUFFER_API_KEY,SITE=process.env.SITE_URL?.replace(/\/$/,'');
  if(!KEY)throw new Error('BUFFER_API_KEY ontbreekt bij Actions secrets.');
  if(!SITE||!/^https:\/\//.test(SITE))throw new Error('SITE_URL moet de publieke HTTPS-link naar de app zijn.');
  async function buffer(query){
    const r=await fetch('https://api.buffer.com',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+KEY},body:S({query}),signal:AbortSignal.timeout(30_000)});
    const t=await r.text();let j;try{j=JSON.parse(t)}catch{throw new Error('Buffer antwoordde '+r.status)}
    if(!r.ok||j.errors?.length||!j.data)throw new Error('Buffer: '+(j.errors?.map(e=>e.message).join('; ')||r.status));return j.data;
  }
  if(!acties.length){console.log('Geen nieuwe acties.');return}
  const org=(await buffer('query{account{organizations{id}}}')).account.organizations;
  const matches=[];
  for(const o of org){
    const c=(await buffer(`query{channels(input:{organizationId:${S(o.id)}}){id name displayName service}}`)).channels;
    matches.push(...c.filter(k=>k.service==='facebook'&&[k.name,k.displayName].includes(inst.paginaNaam)));
  }
  const kanalen=[...new Map(matches.map(k=>[k.id,k])).values()];
  if(kanalen.length!==1)throw new Error('Pagina niet gevonden of niet uniek in Buffer: '+inst.paginaNaam);
  const kanaal=kanalen[0];
  const bestand=new URL('ingepland.json',import.meta.url), tmp=new URL('ingepland.json.tmp',import.meta.url);
  const bewaar=async()=>{await writeFile(tmp,S(log,null,2)+'\n');await rename(tmp,bestand)};
  for(const a of acties){
    if(+a.op<Date.now()+600_000){console.warn('Te laat, overgeslagen: '+a.datum+' '+a.p.naam);continue}
    const {p,op,concept,uur}=a;
    if(a.actie==='concept'){
      const r=(await buffer(`mutation{editPost(input:{id:${S(a.buffer)},schedulingType:automatic,mode:customScheduled,dueAt:${S(op.toISOString())},saveToDraft:false}){... on PostActionSuccess{post{id status dueAt}} ... on MutationError{message}}}`)).editPost;
      if(!r?.post?.id)throw new Error(r?.message||'Buffer bevestigde de wijziging niet.');
      const x=log.ingepland.find(x=>x.buffer===a.buffer);Object.assign(x,{concept:false,uur});await bewaar();
    }else{
      const image=SITE+'/beelden/'+p.id+'.jpg';
      const r=(await buffer(`mutation{createPost(input:{text:${S(p.tekst)},channelId:${S(kanaal.id)},schedulingType:automatic,mode:customScheduled,dueAt:${S(op.toISOString())},saveToDraft:${concept},metadata:{facebook:{type:post}},assets:[{image:{url:${S(image)}}}]}){... on PostActionSuccess{post{id}} ... on MutationError{message}}}`)).createPost;
      if(!r?.post?.id)throw new Error(r?.message||'Buffer bevestigde het bericht niet.');
      log.ingepland.push({id:p.id,datum:a.datum,uur,buffer:r.post.id,concept});await bewaar();
    }
    console.log(a.datum,uur,p.naam,concept?'(concept)':'(ingepland)');
  }
  console.log('Klaar.');
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  main().catch(e=>{console.error(e.message);console.error('Controleer Buffer en ingepland.json vóór je opnieuw uitvoert, vooral na een netwerk- of pushfout.');process.exitCode=1});
