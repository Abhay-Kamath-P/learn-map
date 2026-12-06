import test from 'node:test'
import assert from 'node:assert/strict'
import {demoJobs, roundRobin, references, pageTrace} from './simulations.ts'

test('two-ms round robin admits the boundary arrival before requeueing', () => {
  const turns = roundRobin(demoJobs, 2)
  assert.deepEqual(turns.map(t => [t.id,t.start,t.end,t.after]), [
    ['P1',0,2,['P2','P3','P1']], ['P2',2,4,['P3','P1','P2']],
    ['P3',4,5,['P1','P2']], ['P1',5,7,['P2','P1']],
    ['P2',7,8,['P1']], ['P1',8,9,[]],
  ])
})
test('replacement traces agree with hand-traced faults and victims', () => {
  const expected = {
    FIFO: [10, [7,0,1,2,3,0,4]],
    Optimal: [7, [7,1,0,4]],
    LRU: [9, [7,1,2,3,0,4]],
  }
  for (const [policy,[count,victims]] of Object.entries(expected)) {
    const trace = pageTrace(references,3,policy)
    assert.equal(trace.at(-1).faults,count, policy)
    assert.deepEqual(trace.filter(t => t.evicted !== null).map(t=>t.evicted), victims, policy)
  }
})
