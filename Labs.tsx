import { useEffect, useState } from 'react'
import { demoJobs, pageTrace, references, roundRobin } from './simulations'
import type { Policy } from './simulations'
import './labs.css'

const turns = roundRobin(demoJobs, 2)
const policies: Policy[] = ['FIFO', 'Optimal', 'LRU']

function Lab({ scheduling }: { scheduling: boolean }) {
  const [policy, setPolicy] = useState<Policy>('FIFO')
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const trace = pageTrace(references, 3, policy)
  const length = scheduling ? turns.length : trace.length
  const turn = turns[step - 1]
  const ref = trace[step - 1]
  const queue = turn?.after ?? ['P1']

  useEffect(() => {
    if (!playing || step >= length) return
    const timer = window.setTimeout(() => {
      setStep(step + 1)
      if (step + 1 === length) setPlaying(false)
    }, 1300)
    return () => window.clearTimeout(timer)
  }, [playing, step, length])

  function reset() { setStep(0); setPlaying(false) }
  return <section className="lm-lab" aria-label={scheduling ? 'Round Robin lab' : 'Page Replacement lab'}>
    <div className="lm-lab-head"><div><span className="lm-lab-kicker">Interactive lab</span>
      <h3>{scheduling ? 'CPU scheduling' : 'Page replacement'}</h3></div>
      <span className="lm-lab-count">Step {step} / {length}</span></div>
    {scheduling ? <>
      <p>Quantum 2 ms. P1, P2 and P3 arrive at 0, 1 and 2 ms with bursts of 5, 3 and 1 ms. At expiry, arrivals join before the running process requeues. Dispatch takes no time.</p>
      <div className="lm-lab-monitor"><div><span>CPU turn</span><strong key={step}>{turn ? turn.id : 'Idle'}</strong><small>{turn ? `${turn.start}–${turn.end} ms` : 'Before dispatch'}</small></div>
        <div><span>Ready queue · front first</span><div className="lm-lab-chips" key={step}>{queue.length ? queue.map(j => <b key={j}>{j}</b>) : 'Empty'}</div></div></div>
      <div className="lm-lab-label">Gantt chart · milliseconds</div>
      <div className="lm-gantt">{turns.slice(0,step).map(t => <div key={t.start} style={{flex:t.end-t.start}} data-job={t.id}><b>{t.id}</b><small>{t.start}–{t.end}</small></div>)}{step < length && <i style={{flex:9-(turn?.end ?? 0)}}/>}</div>
      <p role="status" className="lm-lab-note">{!turn ? 'Step to dispatch the first process.' : `${turn.id} ran for ${turn.end-turn.start} ms. ${turn.arrivals.length ? turn.arrivals.join(' and ') + ' joined the queue. ' : ''}${turn.remaining ? `Quantum expired. ${turn.id} returned to the tail with ${turn.remaining} ms left.` : `${turn.id} finished.`}`}</p>
    </> : <>
      <p>Three initially empty frames. Each step references one page. Optimal breaks future-use ties by choosing the lowest frame index.</p>
      <div className="lm-lab-policies" role="group" aria-label="Replacement policy">{policies.map(p => <button key={p} type="button" aria-pressed={p===policy} onClick={() => {setPolicy(p);reset()}}>{p}</button>)}</div>
      <div className="lm-lab-label">Reference string</div><div className="lm-lab-refs">{references.map((p,i) => <span key={i} aria-current={i===step-1?'step':undefined}>{p}</span>)}</div>
      <div className="lm-lab-frames">{(ref?.frames ?? [null,null,null]).map((p,i) => <div key={i} data-active={ref?.slot===i}><small>Frame {i}</small><strong key={p}>{p ?? '—'}</strong></div>)}</div>
      <p role="status" className="lm-lab-note">{ref ? `Page ${ref.page} · ${ref.hit ? 'Hit' : ref.evicted===null ? 'Fault · filled an empty frame' : `Fault · evicted page ${ref.evicted}`}. ${ref.faults} faults, ${ref.hits} hits.` : 'Step to load the first page. 0 faults, 0 hits.'}</p>
    </>}
    <div className="lm-lab-controls"><button type="button" disabled={step===length} onClick={() => {setPlaying(false);setStep(step+1)}}>Step</button><button type="button" disabled={step===length} onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button><button type="button" onClick={() => {setStep(0);setPlaying(true)}}>Replay</button></div>
  </section>
}

export default function Labs({path}:{path:string}) {
  if (path !== 'rr' && path !== 'pg') return null
  return <Lab key={path} scheduling={path==='rr'}/>
}
