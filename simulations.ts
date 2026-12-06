export type Job = { id: string; arrival: number; burst: number }
export type Turn = { id: string; start: number; end: number; remaining: number; before: string[]; after: string[]; arrivals: string[] }

export const demoJobs: Job[] = [
  { id: 'P1', arrival: 0, burst: 5 },
  { id: 'P2', arrival: 1, burst: 3 },
  { id: 'P3', arrival: 2, burst: 1 },
]

// Equal arrival times preserve input order. Arrivals at the boundary join before requeue.
export function roundRobin(jobs: Job[], quantum: number): Turn[] {
  if (!Number.isInteger(quantum) || quantum <= 0) throw new Error('Quantum must be a positive integer')
  if (jobs.some(j => !Number.isInteger(j.arrival) || j.arrival < 0 || !Number.isInteger(j.burst) || j.burst <= 0))
    throw new Error('Expected nonnegative arrivals and positive CPU bursts')
  const pending = jobs.map(j => ({ ...j, remaining: j.burst })).sort((a,b) => a.arrival - b.arrival)
  const queue: typeof pending = []
  const turns: Turn[] = []
  let clock = 0
  const admit = () => {
    const arrivals = []
    while (pending.length && pending[0].arrival <= clock) {
      const job = pending.shift()!
      arrivals.push(job.id)
      queue.push(job)
    }
    return arrivals
  }
  while (pending.length || queue.length) {
    if (!queue.length) {
      clock = Math.max(clock, pending[0].arrival)
      admit()
    }
    const before = queue.map(j => j.id)
    const running = queue.shift()!
    const start = clock
    const used = Math.min(quantum, running.remaining)
    clock += used
    running.remaining -= used
    const arrivals = admit()
    if (running.remaining) queue.push(running)
    turns.push({ id: running.id, start, end: clock, remaining: running.remaining, before, after: queue.map(j => j.id), arrivals })
  }
  return turns
}

export type Policy = 'FIFO' | 'Optimal' | 'LRU'
export const references = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2]

export function pageTrace(refs: number[], capacity: number, policy: Policy) {
  if (!Number.isInteger(capacity) || capacity <= 0) throw new Error('Capacity must be a positive integer')
  const frames: (number | null)[] = Array(capacity).fill(null)
  const loaded = frames.map(() => -1)
  const used = [...loaded]
  let faults = 0
  return refs.map((page, i) => {
    let slot = frames.indexOf(page)
    const hit = slot >= 0
    let evicted: number | null = null
    if (!hit) {
      faults++
      slot = frames.indexOf(null)
      if (slot < 0) {
        const priority = policy === 'FIFO' ? loaded : policy === 'LRU' ? used : frames.map(p => {
          const next = refs.indexOf(p!, i + 1)
          return next < 0 ? -Infinity : -next
        })
        slot = priority.indexOf(Math.min(...priority))
      }
      evicted = frames[slot]
      frames[slot] = page
      loaded[slot] = i
    }
    used[slot] = i
    return { page, slot, hit, evicted, frames: [...frames], faults, hits: i + 1 - faults }
  })
}
