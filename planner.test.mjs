import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {utc,belgischeDatum,raam,past,voorstellen} from './planner.mjs';
const lees=async f=>JSON.parse(await readFile(new URL(f,import.meta.url),'utf8'));
const alle=await lees('berichten.json');
// Vaste proefgegevens, zodat de tests niet stuk gaan als je instellingen of planning wijzigen.
const inst={alsConcept:false,dagen:['zondag'],uur:'19:00',dagenVooruit:28,overslaan:['oudjaar'],paginaNaam:'Strijkpunt Lynn Klerken'};
const extra=[{id:'oudjaar',datum:'2026-12-31',uur:'18:00'}];
const log={ingepland:[['nieuwjaar','2027-01-03'],['brief','2027-01-10'],['kennis','2027-01-17'],['blue','2027-01-18'],['cheque','2027-01-24']].map(([id,datum])=>({id,datum,buffer:'x'+id,concept:false}))};
const empty={ingepland:[]};
test('Belgische winter- en zomertijd en overgang',()=>{
  assert.equal(utc('2027-01-03','19:00').toISOString(),'2027-01-03T18:00:00.000Z');
  assert.equal(utc('2027-07-04','19:00').toISOString(),'2027-07-04T17:00:00.000Z');
  assert.equal(utc('2027-10-31','02:30').toISOString(),'2027-10-31T00:30:00.000Z');
  assert.throws(()=>utc('2027-03-28','02:30'));
  assert.throws(()=>utc('2027-02-30','19:00'));
  assert.equal(belgischeDatum(new Date('2027-01-01T23:15Z')),'2027-01-02');
});
test('bewegende feestdagen en seizoen over de jaargrens',()=>{
  assert.deepEqual(raam(['pasen',0,0],2027),[328,328]);
  assert.deepEqual(raam(['1-1-3',0,0],2027),[118,118]);
  assert.deepEqual(raam(['10-0--1',0,0],2027),[1031,1031]);
  assert.equal(past(alle.find(p=>p.id==='nieuwjaar'),new Date('2027-01-05')),true);
  assert.equal(past(alle.find(p=>p.id==='oudjaar'),new Date('2027-12-31')),false);
});
test('bestaande Buffer-planning wordt niet dubbel geboekt of veranderd',()=>{
  const before=JSON.stringify(log), a=voorstellen(inst,alle,log,extra,new Date('2027-01-01T08:00Z'));
  assert.equal(a.length,0); assert.equal(JSON.stringify(log),before);
});
test('vaste dagen + gekozen werkdagen, één voorstel per datum',()=>{
  const a=voorstellen({...inst,dagenVooruit:28},alle,empty,[],new Date('2027-01-01T08:00Z'));
  assert.equal(a.length,5);assert.equal(new Set(a.map(x=>x.datum)).size,a.length);
  assert.equal(a.find(x=>x.datum==='2027-01-18').p.id,'blue');
  assert.ok(a.filter(x=>x.p.id!=='blue').every(x=>new Date(x.datum).getUTCDay()===0));
  assert.ok(a.every(x=>!x.p.praktisch));
});
test('conceptmodus geldt ook voor extra, en oude extra wordt overgeslagen',()=>{
  const a=voorstellen({...inst,alsConcept:true},alle,empty,[...extra,{id:'brief',datum:'2027-01-07',uur:'15:15'}],new Date('2027-01-01T08:00Z'));
  assert.ok(a.every(x=>x.concept)); assert.equal(a.find(x=>x.extra).uur,'15:15');assert.ok(a.every(x=>x.datum>='2027-01-01'));
});
test('vast concept wordt op dezelfde dag vrijgegeven, ook buiten gewone dagen',()=>{
  const l={ingepland:[{id:'blue',datum:'2027-01-18',buffer:'draft1',concept:true}]};
  const a=voorstellen(inst,alle,l,[],new Date('2027-01-01T08:00Z'));
  assert.equal(a.find(x=>x.actie==='concept').datum,'2027-01-18');
  assert.equal(a.filter(x=>x.datum==='2027-01-18').length,1);
});
test('onjuist uur en beschadigd log worden geweigerd',()=>{
  assert.throws(()=>voorstellen({...inst,uur:'29:00'},alle,empty,[]));
  assert.throws(()=>voorstellen(inst,alle,{ingepland:null},[]));
});
