// Run the planning code from the published source with a synthetic profile and no network.
const assert = require('node:assert/strict');
const html = require('node:fs').readFileSync(__dirname+'/index.html','utf8');
function section(start,end){
  const a=html.indexOf(start), b=html.indexOf(end,a);
  assert(a>=0 && b>a, 'Missing planning section '+start);
  return html.slice(a,b);
}
const logic=section('const ACT={sit:', 'function ruleNotes(')+
  section('const aim=hn', 'function val(s,P)')+
  section('const freshP=()', '// Presentation is');
const {ML,MB,SAMPLE,build,elig,ALG,measures,recipes,foodBasis}=new Function('S',logic+
  '\nreturn {ML,MB,SAMPLE,build,elig,ALG,measures,recipes,foodBasis}')({logs:[]});
const base={...SAMPLE,al:['none'],dl:[]};
for(const m of ML){
  assert(m.origin && (!m.unk || m.review),m.id);
  assert(m.al.every(a=>ALG.some(([key])=>key===a)),m.id);
  if(m.origin==='recipe'){
    const parts=Object.entries(measures[m.id]);
    for(const [i,key] of ['k','p','cb','f'].entries()){
      const expected=parts.reduce((sum,[id,g])=>sum+foodBasis[id][2+i]*g/100,0);
      assert(Math.abs(m[key]-expected)<(i?.051:.501),m.id+' '+key);
    }
  }
}
for(const [a] of ALG){
  assert(elig({...base,al:[a]}).out.every(m=>!m.unk&&!m.al.includes(a)),a);
}
assert(!elig({...base,al:['soy']}).out.some(m=>recipes[m.id] && (m.ing.includes('tempeh')||m.ing.includes('tofu'))));
assert.equal(build({...base,bud:1}).mode,'none');
for(const diet of ['omni','veg','vegan','pesc']){
  for(const bud of [8,12,16,22]){
    const profile={...base,diet,bud}, plan=build(profile);
    assert.equal(plan.days?.length,7,diet+' '+bud);
    const allowed=new Set(elig(profile).out.map(m=>m.id));
    if(bud>=12)assert.equal(plan.mode,'full');
    for(const day of plan.days){
      assert(day.every(id=>allowed.has(id)));
      assert.equal(day.slice(0,3).map(id=>MB[id].c).join(','),'b,ld,ld');
      const total=k=>day.reduce((sum,id)=>sum+MB[id][k],0);
      assert(Math.round(total('rm')*100)<=bud*100);
      if(plan.mode==='full'){
        const t=plan.tr.T;
        assert(total('p')>=t.pro-1e-6 && total('k')>=t.kLo && total('k')<=t.kHi);
      }
    }
  }
}
console.log('Passed 16 budget scenarios, seven allergy groups and ingredient calculations.');
