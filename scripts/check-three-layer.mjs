#!/usr/bin/env node
// Check the local runtime contract, not a developer's neighboring checkout.
import assert from 'node:assert/strict';
import * as runtime from '../src/three-layer.ts';

function audit({answerSet,runStages,STAGE,ORDER}) {
  assert.deepEqual(ORDER,['observe','decide','act','review']);
  assert.deepEqual(Object.values(STAGE),ORDER);
  const rules=[{id:'hit',when:v=>v>=3,why:'limit'}];
  assert.equal(answerSet(2,rules).verdict,'allowed');
  const decision=answerSet(3,rules);
  assert.equal(decision.verdict,'blocked');
  assert.deepEqual(decision.blockedBy,[{id:'hit',why:'limit'}]);
  const stages={observe:()=>({n:3}),decide:s=>answerSet(s.n,rules),act:s=>({stop:s.verdict==='blocked'}),review:s=>({checked:s.stop})};
  const r=runStages(stages,{});
  assert.equal(r.ok,true);
  assert.equal(r.state.checked,true);
  assert.deepEqual(r.state.trace.map(x=>x.stage),ORDER);
  const bad=runStages({...stages,decide:()=>{throw Error('fixture')}},{});
  assert.equal(bad.ok,false);
  assert.equal(bad.state.errors[0].stage,'decide');
  assert.equal(bad.state.trace.length,2);
}
if(import.meta.main){
  audit(runtime);
  if(process.argv.includes('--selftest')){
    assert.throws(()=>audit({...runtime,answerSet:()=>({verdict:'allowed'})}),assert.AssertionError);
    assert.throws(()=>audit({...runtime,ORDER:[]}),assert.AssertionError);
  }
  console.log('PASS local stage order, decisions, reasons and error boundary');
}
