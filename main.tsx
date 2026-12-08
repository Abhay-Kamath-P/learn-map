import {useEffect,useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {MotionConfig,motion} from 'motion/react'
import {Map as MapIcon,House,Route,CalendarDays,Compass,BookOpen,Layers3,Flag,Check,ChevronRight,RotateCcw,PanelLeftClose,Menu,Search,Cpu,MemoryStick,Play,GraduationCap,Target,AudioLines} from 'lucide-react'
import Labs from './Labs'
import '@fontsource-variable/inter'
import './style.css'
type Topic={id:string,title:string,prereq:string|null,lesson:string,example:string,prompt:string,rubric:string[]}
type Entry={subtopic:string,selected:string,correct:boolean,flag:string,feedback:string,explanation:string}
type Session={id:string,mode:string,goal:string,done:boolean,history:Entry[],recommend:string,question?:{token:string,subtopic:string,text:string,options:string[]}}
type PathInfo={name:string,category:string,aliases:string,description:string}
type Data={paths:Record<string,PathInfo>,pathOrder:string[],topics:Topic[],progress:Record<string,string>,gaps:string[],active:Session|null,exam:{date:string,units:string[]},alert:boolean,drafts:Record<string,string>}
const hasLab=(key:string)=>key==='rr'||key==='pg'
const nav=['Study home','Topic planner','My path','Exam prep'],icons=[House,Compass,Route,CalendarDays]
async function api(p:string,endpoint='',data?:unknown){const form=data instanceof FormData;const r=await fetch('/api/'+p+endpoint,{method:data===undefined?'GET':'POST',headers:form?{}:{'Content-Type':'application/json'},body:form?data as FormData:JSON.stringify(data)});if(!r.ok){const e=await r.json().catch(()=>({}));throw Error(e.error||'Could not save this change. Please retry.')}return r.json()}
function Terrain(){const ripple=(cx:number,cy:number,rx:number,ry:number,i:number)=>Array.from({length:145},(_,k)=>{const a=k*Math.PI/72, w=1+.13*Math.sin(3*a+i*.015)+.084*Math.cos(5*a+.4)+.055*Math.sin(7*a);return (k?'L':'M')+(cx+Math.cos(a)*rx*w).toFixed(1)+' '+(cy+Math.sin(a)*ry*w).toFixed(1)}).join(' ')+'Z';return <svg className="terrain" viewBox="0 0 540 210" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="#a3b592" opacity=".42"/></pattern></defs><rect width="540" height="210" fill="url(#dots)"/>{[[418,75,31,22],[83,222,28,15],[195,-67,23,21]].map(([x,y,w,h],j)=><g key={j} fill="none" stroke="#9bac8b" opacity=".54">{Array.from({length:21},(_,i)=><path key={i} d={ripple(x,y,w+i*7,h+i*5,i)}/>)}</g>)}<path d="M58 179 Q98 151 141 157 T231 126 Q249 105 218 92 T247 65 Q269 60 300 81 T357 75 L409 52" fill="none" stroke="#304e39" strokeWidth="3" strokeDasharray="6 5"/>{[[58,179],[230,127],[302,81]].map(([x,y])=><circle key={x} cx={x} cy={y} r="5" fill="#e2edb3" stroke="#395441" strokeWidth="2"/>)}<path d="M409 52 V23 l25 4 -8 9 -17 -2" fill="#b7d65f" stroke="#254638" strokeWidth="3"/></svg>}
function Workspace({student:p, accountName, signOut}:{student:string,accountName:string|null,signOut:()=>Promise<void>}){
 const displayName=accountName ?? p
 const [d,setD]=useState<Data|null>(null),[page,setPage]=useState('Study home'),[path,setPath]=useState('rr'),[id,setId]=useState('rr1'),[search,find]=useState(''),[session,setSession]=useState<Session|null>(null),[feedback,feed]=useState(false),[choice,choose]=useState<number|null>(null),[conf,confidence]=useState(''),[error,err]=useState(''),[busy,lock]=useState(false),[menu,toggle]=useState(false),[resetting,resetDialog]=useState(false)
 const refresh=()=>api(p).then(setD);useEffect(()=>{let live=true;api(p).then(v=>{if(live)setD(v)}).catch(e=>err(e.message));return()=>{live=false}},[p])
 async function act(fn:()=>Promise<void>){if(busy)return;lock(true);err('');try{await fn()}catch(e){err(String((e as Error).message))}finally{lock(false)}}
 function go(v:string){setPage(v);toggle(false);err('');window.scrollTo(0,0)}
 function lesson(k:string){setId(k);setPath(k.slice(0,2));go('Lesson')}
 function openPath(k:string){setPath(k);find('');go('Topic planner')}
 function quiz(s:Session){setPath(s.goal.slice(0,2));setSession(s);feed(false);choose(null);confidence('');go('Assessment')}
 function start(k:string,m:string){void act(async()=>{quiz(await api(p,'/start',{topic:k,mode:m}));await refresh()})}
 function submit(){if(!session?.question)return;void act(async()=>{const s=await api(p,'/answer',{id:session.id,token:session.question!.token,choice,confidence:conf});setSession(s);feed(true);await refresh()})}
 const topics=d?.topics||[],ts=topics.filter(t=>t.id.startsWith(path)),title=(k:string)=>topics.find(t=>t.id===k)?.title||k,covered=(k:string)=>d?.progress[k]==='Covered',count=topics.filter(t=>covered(t.id)).length
 function next(k:string){return [...(d?.gaps||[])].reverse().find(v=>v.startsWith(k))||topics.find(t=>t.id.startsWith(k)&&!covered(t.id))?.id}
 function status(k:string){return covered(k)?'Covered':k===next(k.slice(0,2))?'Study next':d?.progress[k]||'Untested'}
 const topic=topics.find(t=>t.id===id),gap=d?.gaps.at(-1),last=session?.history.at(-1),scope=topics.filter(t=>d?.exam.units.includes(t.id.slice(0,2))),weak=scope.filter(t=>!covered(t.id))
 const pathInfo=d?.paths||{}, pathKeys=d?.pathOrder||[], names=Object.fromEntries(pathKeys.map(k=>[k,pathInfo[k].name]))
 const filters=(k:string)=>{const q=search.trim().toLowerCase();return !q||[names[k],k,pathInfo[k].aliases,pathInfo[k].category].some(x=>x.toLowerCase().includes(q))||topics.some(t=>t.id.startsWith(k)&&t.title.toLowerCase().includes(q))}
 const bar=(n:number,max:number)=><div className="track"><motion.i animate={{width:(n/max*100)+'%'}}/></div>
 function paths(){
  return <div className="pathgrid">{pathKeys.filter(filters).map(key=>{
   const path=pathInfo[key]
   const subtopics=topics.filter(topic=>topic.id.startsWith(key))
   const completed=subtopics.filter(topic=>covered(topic.id)).length
   return <button className="pathcard" key={key} onClick={()=>openPath(key)}>
    <div className="art" data-category={path.category}>
     <img src={'/'+key+'.svg'} alt="" decoding="async"/>
     <span className="unit">{path.category.toUpperCase()}</span>
    </div>
    <div className="cardbody">
     <h3>{path.name}</h3>
     <p>{path.description}</p>
     <div className="cardstats"><span><Layers3 size={15}/> {subtopics.length} subtopics</span><strong>{completed}/{subtopics.length} covered</strong></div>
     {bar(completed,subtopics.length)}
    </div>
   </button>
  })}</div>
 }
 return <MotionConfig reducedMotion="user"><div className="layout"><aside className={menu?'open':''}><div className="brand"><MapIcon size={30}/> Learn Map</div><div className="navlabel">WORKSPACE</div><nav>{nav.map((s,i)=>{const I=icons[i];return <button className={page===s?'sel':''} key={s} onClick={()=>{find('');go(s)}}><I size={19}/>{s}</button>})}</nav><div className="sidefoot"><GraduationCap/><div>Operating Systems<small>Semester III</small></div></div></aside>{menu&&<button className="veil" aria-label="Close navigation" onClick={()=>toggle(false)}><PanelLeftClose/></button>}<div className="main"><header><button className="mobile" aria-label="Open navigation" onClick={()=>toggle(!menu)}><Menu/></button><span className="crumb">Workspace <ChevronRight size={14}/> <b>{page}</b></span><div className="profile"><span className="avatar">{displayName[0]}</span><strong className="profile-name">{displayName}</strong><button className="signout" disabled={busy} onClick={()=>void act(signOut)}>Sign out</button>{!accountName&&<button title="Reset demo profile" aria-label="Reset demo profile" onClick={()=>resetDialog(true)}><RotateCcw size={16}/></button>}</div></header><main>
 {error&&<div role="alert" className="notice">{error}</div>}{resetting&&<div className="notice">Restore the starting demo progress for {p}? <button disabled={busy} onClick={()=>void act(async()=>{await api(p,'/reset',{});await refresh();resetDialog(false);setSession(null);go('Study home')})}>Reset profile</button> <button onClick={()=>resetDialog(false)}>Cancel</button></div>}
 {!d?<p>Loading your workspace…</p>:<motion.section key={page+p} initial={{opacity:0,y:5}} animate={{opacity:1,y:0}}>
 {d.alert&&page!=='Exam prep'&&<button className="notice" onClick={()=>go('Exam prep')}>Exam on {d.exam.date} · {weak.length} selected subtopics to review</button>}
 {page==='Study home'&&<><div className="eyebrow"><span className="line"/> STUDY WORKSPACE</div><h1>Study home</h1><p className="lead">Welcome back, {displayName}. Here’s your Operating Systems study map.</p>
 <div className="hero"><Terrain/><div className="herocopy"><div className="eyebrow"><Compass size={15}/> GUIDED STUDY</div><h2>{d.active?'Pick up where you left off.':gap?'Revisit your next concept.':'Find your starting point.'}</h2><p>{d.active?'Your unfinished assessment is ready to resume.':gap?title(gap):'Check your foundations and build a study path around what you know.'}</p><button className="primary" onClick={()=>d.active?quiz(d.active):gap?lesson(gap):go('Topic planner')}><Compass size={17}/>{d.active?'Resume assessment':gap?'Open recommended lesson':'Explore topic planner'}</button></div></div>
 <div className="metrics">{[[Route,'Learning paths',pathKeys.length],[BookOpen,'Subtopics covered',count+' / '+topics.length],[Target,'Overall coverage',Math.round(count/topics.length*100)+'%']].map(([Icon,label,val])=>{const I=Icon as typeof Route;return <div key={String(label)}><span className="metricicon"><I size={22}/></span><div><strong>{String(val)}</strong><small>{String(label)}</small></div></div>})}</div>
 <div className="sectionhead"><div><div className="eyebrow"><span className="line"/> COURSE CATALOG</div><h2>Your learning paths</h2></div><span className="quiet">{pathKeys.length} paths</span></div>{paths()}{gap&&<div className="notice">Latest unresolved gap · <button onClick={()=>lesson(gap)}>{title(gap)}</button></div>}</>}
 {page==='Topic planner'&&<><div className="eyebrow"><Compass size={16}/> COURSE CATALOG</div><h1>Topic planner</h1><p className="lead">Choose a goal and check the foundations it depends on.</p><label className="search"><Search size={19}/><input placeholder="Search topics, subtopics or aliases" value={search} onChange={e=>find(e.target.value)}/></label>{search&&<div className="panel">{pathKeys.filter(filters).length===0&&<p>No match for “{search}”. Explore the available paths below.</p>}{pathKeys.filter(filters).map(k=><div key={k}><button onClick={()=>openPath(k)}>{names[k]}</button>{topics.filter(t=>t.id.startsWith(k)&&t.title.toLowerCase().includes(search.toLowerCase())).map(t=><button key={t.id} onClick={()=>lesson(t.id)}>{t.title}</button>)}</div>)}</div>}</>}
 {(page==='My path'||page==='Topic planner')&&<>{page==='My path'&&<><div className="eyebrow"><Route size={16}/> LEARNING MAP</div><h1>My path</h1><p className="lead">See how your prerequisites connect and what to study next.</p></>}<div className="tabs">{pathKeys.map(k=><button key={k} aria-pressed={path===k} onClick={()=>setPath(k)}>{names[k]}</button>)}</div><div className="panel"><div className="eyebrow">{path==='rr'?<Cpu size={15}/>:<MemoryStick size={15}/>} {pathInfo[path].category.toUpperCase()}</div><h2>{names[path]}</h2><p>{ts.filter(t=>covered(t.id)).length} of 8 subtopics covered</p>{bar(ts.filter(t=>covered(t.id)).length,8)}<div className="actions"><button className="primary" disabled={busy} onClick={()=>start(path+'4','diagnostic')}><Compass size={16}/> Start diagnostic</button><button disabled={busy} onClick={()=>start(path+'4','precheck')}>Pre-topic check · 2 min</button>{hasLab(path)&&<button onClick={()=>go('Interactive lab')}><Play size={15}/> Open lab</button>}</div></div><h2>Ordered study plan</h2><div className="chain">{ts.map((t,i)=><button key={t.id} onClick={()=>lesson(t.id)}><span className={'node '+(covered(t.id)?'done':'')}>{covered(t.id)?<Check size={16}/>:i+1}</span><span><b>{t.title}</b><small>{t.prereq?'Prerequisite · '+title(t.prereq):'Foundation · No prerequisite'}</small></span><em>{status(t.id)}</em><ChevronRight size={16}/></button>)}</div></>}
 {page==='Interactive lab'&&<><div className="eyebrow">INTERACTIVE LAB</div><h1>{names[path]}</h1><Labs path={path}/></>}
 {page==='Lesson'&&topic&&<><div className="eyebrow"><BookOpen size={16}/> {names[path]}</div><h1>{topic.title}</h1><p className="lead">{status(id)} · Subtopic {id.slice(2)} of 8</p><article className="panel"><h2>Lesson</h2><p>{topic.lesson}</p><h3>Worked example</h3><p>{topic.example}</p><div className="actions"><button className="primary" disabled={busy} onClick={()=>start(id,'reassessment')}>Start reassessment</button><button disabled={busy} onClick={()=>start(id,'practice')}>Practice questions</button><button disabled={busy} onClick={()=>start(id,'diagnostic')}>Diagnose this topic</button></div></article>{hasLab(path)&&<Labs path={path}/>}<Explain key={p+id} p={p} topic={topic} initial={d.drafts[id]||''} saved={text=>setD(old=>old?{...old,drafts:{...old.drafts,[id]:text}}:old)}/></>}
 {page==='Assessment'&&session&&<><div className="eyebrow"><Target size={16}/> {session.mode}</div><h1>{title(session.goal)}</h1>{feedback&&last?<div className="panel" role="status"><em>{last.flag}</em><h2>{last.correct?'Correct answer':'Let’s review that answer'}</h2><p>Your answer · {last.selected}</p><p>{last.feedback} {last.explanation}</p><button className="primary" onClick={()=>{feed(false);choose(null);confidence('')}}>{session.done?'See results':'Continue'}</button></div>:session.done?<div className="panel"><div className="eyebrow"><Flag size={15}/> ASSESSMENT COMPLETE</div><h2>{session.history.filter(h=>h.correct).length} of {session.history.length} correct</h2>{session.history.map((h,i)=><p key={i}><b>{title(h.subtopic)}</b> · {h.flag}<small>Your answer · {h.selected}</small></p>)}<p>{session.mode==='reassessment'&&covered(session.goal)?'Covered · '+title(session.goal):'Recommended lesson · '+title(session.recommend)}</p><p>{count} of {topics.length} subtopics covered</p><button className="primary" onClick={()=>lesson(session.mode==='reassessment'&&covered(session.goal)?next(path)||session.goal:session.recommend)}>{session.mode==='reassessment'&&covered(session.goal)?'Open next lesson':'Open recommended lesson'}</button> <button onClick={()=>go('My path')}>View my path</button></div>:session.question&&<div className="panel"><div className="eyebrow">QUESTION {session.history.length+1} · {title(session.question.subtopic)}</div><h2>{session.question.text}</h2><div className="options">{session.question.options.map((v,i)=><button aria-pressed={choice===i} key={i} onClick={()=>choose(i)}><b>{String.fromCharCode(65+i)}</b>{v}</button>)}</div><h3>How confident are you?</h3><div className="actions">{['Sure','Unsure'].map(c=><button key={c} aria-pressed={conf===c} disabled={choice===null} onClick={()=>confidence(c)}>{c}</button>)}<button className="primary" disabled={busy||choice===null||!conf} onClick={submit}>Submit answer</button></div></div>}</>}
 {page==='Exam prep'&&<Exam p={p} d={d} weak={weak} refresh={refresh} lesson={lesson}/>}
 </motion.section>}</main></div></div></MotionConfig>
}
function Exam({p,d,weak,refresh,lesson}:{p:string,d:Data,weak:Topic[],refresh:()=>Promise<void>,lesson:(id:string)=>void}){
 const [date,setDate]=useState(d.exam.date),[units,setUnits]=useState(d.exam.units),[msg,message]=useState('')
 return <><div className="eyebrow"><CalendarDays size={16}/> STUDY SCHEDULE</div><h1>Exam prep</h1><p className="lead">Plan revision around your exam date and syllabus.</p><form className="panel" onSubmit={async e=>{e.preventDefault();try{await api(p,'/exam',{date,units});await refresh();message('Exam settings saved.')}catch(e){message(String(e))}}}><label>Exam date<input required type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><h3>Syllabus units</h3>{d.pathOrder.map(k=><label className="check" key={k}><input type="checkbox" checked={units.includes(k)} onChange={()=>setUnits(units.includes(k)?units.filter(x=>x!==k):[...units,k])}/>{d.paths[k].name}</label>)}<p>Catalog coverage · {units.filter(u=>u in d.paths).length} of {units.length} selected units</p><button className="primary">Save exam settings</button><p role="status">{msg}</p></form>{d.alert&&<div className="panel"><h2>Exam week review</h2>{weak.length?weak.map(t=><button className="row" key={t.id} onClick={()=>lesson(t.id)}>{t.title} · {d.progress[t.id]||'Untested'}</button>):<p>No outstanding review items in available material.</p>}</div>}</>
}
function Explain({p,topic,initial,saved}:{p:string,topic:Topic,initial:string,saved:(text:string)=>void}){
 const [draft,write]=useState(initial),[msg,notify]=useState(''),[busy,lock]=useState(false),[recording,rec]=useState(false),[result,report]=useState<Record<string,string>>({}),[audio,setAudio]=useState<File|null>(null)
 const recorder=useRef<MediaRecorder|null>(null)
 useEffect(()=>()=>{if(recorder.current?.state==='recording')recorder.current.stop();recorder.current?.stream.getTracks().forEach(t=>t.stop())},[])
 const save=async(text:string)=>{await api(p,'/draft/'+topic.id,{text});saved(text)}
 async function run(action:string,file?:File){lock(true);try{await save(draft);if(action==='save'){notify('Draft saved.');return}const form=new FormData();if(file)form.append('audio',file);const r=await api(p,'/ai/'+topic.id+'/'+action,file?form:{});if(file){write(r.text);await save(r.text);notify('Transcript saved. You can edit it below.')}else{report(r);notify('Feedback ready.')}}catch(e){notify((e as Error).message)}finally{lock(false)}}
 async function record(){if(recording){recorder.current?.stop();return}try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});const r=new MediaRecorder(stream);recorder.current=r;const chunks:BlobPart[]=[];r.ondataavailable=e=>chunks.push(e.data);r.onstop=()=>{stream.getTracks().forEach(t=>t.stop());setAudio(new File(chunks,r.mimeType.includes('mp4')?'answer.mp4':'answer.webm',{type:r.mimeType}));rec(false)};r.start();rec(true)}catch{notify('Microphone unavailable. Upload audio or type your explanation.')}}
 return <section className="panel"><div className="eyebrow"><AudioLines size={16}/> EXPLAIN IT BACK</div><h2>In your own words</h2><p>{topic.prompt}</p><textarea aria-label="Your explanation" maxLength={16000} value={draft} onChange={e=>write(e.target.value)}/><div className="actions"><button disabled={busy||!draft.trim()} onClick={()=>run('evaluate')}>Evaluate explanation</button><button disabled={busy} onClick={()=>run('save')}>Save draft</button><button onClick={record}>{recording?'Stop recording':'Record audio'}</button></div><label>Upload audio<input type="file" accept="audio/*" onChange={e=>setAudio(e.target.files?.[0]||null)}/></label>{audio&&<button disabled={busy} onClick={()=>run('transcribe',audio)}>Transcribe {audio.name}</button>}<p role="status">{busy?'Working…':msg}</p>{Object.entries(result).map(([k,v])=><p key={k}><b>{k}</b> · {v}</p>)}</section>
}
type DemoStudent = {
 name:string
 focus:string
 description:string
 covered:number
}

type ClassConcept = {
 id:string
 title:string
 prerequisite:string|null
 covered:number
 review:number
 pending:number
 assessed:number
 misconceptions:number
}

type ClassSummary = {
 paths:Record<string,PathInfo>
 pathOrder:string[]
 concepts:ClassConcept[]
 students:{name:string,covered:number,review:number}[]
}

function TeacherDashboard({signOut}:{signOut:()=>Promise<void>}){
 const [summary,setSummary]=useState<ClassSummary|null>(null)
 const [path,setPath]=useState('')
 const [search,setSearch]=useState('')
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)

 async function run(action:()=>Promise<void>){
  setBusy(true)
  setError('')
  try{await action()}catch(e){setError((e as Error).message)}
  finally{setBusy(false)}
 }

 const refresh=()=>run(async()=>setSummary(await api('teacher','/summary')))
 useEffect(()=>{void refresh()},[])

 const concepts=summary?.concepts||[]
 const students=summary?.students||[]
 const total=students.length
 const byId=new Map(concepts.map(concept=>[concept.id,concept]))
 const needsReview=concepts.filter(c=>c.review>0).sort((a,b)=>b.review-a.review||b.misconceptions-a.misconceptions)
 const visible=concepts.filter(c=>{
  const term=search.trim().toLowerCase()
  return (!path||c.id.startsWith(path))&&[c.title, c.prerequisite&&byId.get(c.prerequisite)?.title].some(text=>text?.toLowerCase().includes(term))
 })
 const cover=(count:number)=>`${count} of ${total}`

 return <main className="teacher-page">
  <div className="teacher-top"><div className="login-brand"><MapIcon size={25}/> Learn Map</div><button disabled={busy} onClick={()=>void run(signOut)}>Sign out</button></div>
  <h1>Class summary</h1>
  <p className="lead">Operating Systems · Semester III · Demo class</p>
  {error&&<p className="notice" role="alert">{error}</p>}
  {!summary&&busy&&<p role="status">Loading class progress…</p>}
  {!summary&&!busy&&<button onClick={()=>void refresh()}>Retry</button>}
  {summary&&<>
   <div className="teacher-metrics">
    <div><strong>{total}</strong><small>Students</small></div>
    <div><strong>{Math.round(100*concepts.reduce((count,c)=>count+c.covered,0)/(total*concepts.length))}%</strong><small>Class coverage</small></div>
    <div><strong>{needsReview.filter(c=>c.review>1).length}</strong><small>Concepts with shared gaps</small></div>
   </div>
   <p className="coverage-distribution">
    {students.filter(s=>s.covered*2<concepts.length).length} below half covered · {students.filter(s=>s.covered*2===concepts.length).length} at half · {students.filter(s=>s.covered*2>concepts.length).length} above half
   </p>
   <section className="panel">
    <h2>Concepts needing review</h2>
    <p>Ranked by how many students need review. Shared gaps affect two or more students.</p>
    {needsReview.length===0?<p>No current review gaps.</p>:<ul className="teacher-gaps">
     {needsReview.slice(0,6).map(c=>{
      const prerequisite=c.prerequisite?byId.get(c.prerequisite):undefined
      return <li key={c.id}>
       <strong>{c.title}</strong> <span>{cover(c.review)} need review</span>
       <small>{summary.paths[c.id.slice(0,2)].name}
       {prerequisite&&` · Prerequisite ${prerequisite.title}, covered by ${cover(prerequisite.covered)}`}</small>
      </li>
     })}
    </ul>}
   </section>
   <section className="panel">
    <h2>Coverage by concept</h2>
    <div className="teacher-filters">
     <label>Topic <select value={path} onChange={e=>setPath(e.target.value)}>
      <option value="">All topics</option>
      {summary.pathOrder.map(key=><option key={key} value={key}>{summary.paths[key].name}</option>)}
     </select></label>
     <label>Find a concept or prerequisite <input type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label>
    </div>
    <p>Covered includes seeded progress and passed reassessments. Unconfirmed students have neither earned coverage nor been flagged for review. Assessed counts students with a recorded answer. Possible misconceptions count students who have given a confident wrong answer at least once.</p>
    <div className="teacher-table" tabIndex={0} aria-label="Concept coverage table">
     <table>
      <thead><tr><th>Concept</th><th>Prerequisite coverage</th><th>Covered</th><th>Review needed</th><th>Unconfirmed</th><th>Assessed</th><th>Possible misconception</th></tr></thead>
      <tbody>{visible.map(c=>{
       const prerequisite=c.prerequisite?byId.get(c.prerequisite):undefined
       return <tr key={c.id}><th scope="row">{c.title}<small>{summary.paths[c.id.slice(0,2)].name}</small></th>
        <td>{prerequisite?`${prerequisite.title} · ${cover(prerequisite.covered)}`:'Foundation'}</td>
        <td>{cover(c.covered)}</td><td>{c.review}</td><td>{c.pending}</td><td>{c.assessed}</td><td>{c.misconceptions}</td></tr>
      })}</tbody>
     </table>
    </div>
    {!visible.length&&<p role="status">No concepts match these filters.</p>}
   </section>
   <section className="panel">
    <h2>Student progress</h2>
    <ul className="teacher-gaps">{students.map(item=><li key={item.name}><strong>{item.name}</strong>
     <small>{item.covered} of {concepts.length} covered · {item.review} need review</small></li>)}</ul>
   </section>
  </>}
 </main>
}

function App(){
 const [students,setStudents]=useState<DemoStudent[]>([])
 const [student,setStudent]=useState<string|null>(null)
 const [accountName,setAccountName]=useState<string|null>(null)
 const [teacher,setTeacher]=useState(false)
 const [screen,setScreen]=useState<'login'|'register'|'demo'>('login')
 const [selected,select]=useState('')
 const [loading,setLoading]=useState(true)
 const [pending,setPending]=useState(false)
 const [error,setError]=useState('')

 async function load(){
  setLoading(true)
  setError('')
  try{
   const result=await api('auth')
   setStudents(result.students)
   setStudent(result.student)
   setAccountName(result.accountName)
   setTeacher(result.teacher)
  }catch(e){setError((e as Error).message)}
  finally{setLoading(false)}
 }

 useEffect(()=>{void load()},[])

 async function signIn(){
  setPending(true)
  setError('')
  try{
   const result=await api('login','',{student:selected})
   setAccountName(null)
   setStudent(result.student)
  }catch(e){setError((e as Error).message)}
  finally{setPending(false)}
 }

 async function signOut(){
  await api('logout','',{})
  setStudent(null)
  setAccountName(null)
  setTeacher(false)
  setScreen('login')
  select('')
 }

 function show(next:typeof screen){
  setError('')
  setScreen(next)
 }

 async function submitAccount(form:HTMLFormElement){
  const data=Object.fromEntries(new FormData(form))
  if(screen==='register'&&data.password!==data.confirmPassword){
   setError('The passwords do not match.')
   return
  }
  setPending(true)
  setError('')
  try{
   const result=await api(screen==='register'?'register':'account/login','',data)
   setAccountName(result.accountName)
   setStudent(result.student)
  }catch(e){setError((e as Error).message)}
  finally{setPending(false)}
 }

 async function teacherSignIn(){
  setPending(true)
  setError('')
  try{
   await api('teacher','/login',{})
   setTeacher(true)
  }catch(e){setError((e as Error).message)}
  finally{setPending(false)}
 }

 if(teacher)return <TeacherDashboard signOut={signOut}/>
 if(student)return <Workspace key={student} student={student} accountName={accountName} signOut={signOut}/>
 const registering=screen==='register'
 return <main className="login">
  <div className="login-brand"><MapIcon size={25}/> Learn Map</div>
  <section className="hero login-intro">
   <Terrain/>
   <div className="herocopy">
    <p className="eyebrow"><GraduationCap size={16}/> OPERATING SYSTEMS</p>
    <h1>{registering?'Create your account':screen==='demo'?'Demo student sign-in':'Sign in to Learn Map'}</h1>
    <p>{registering?'Set up your own study workspace.':screen==='demo'?'Choose a demo student to open their study workspace.':'Open your study workspace or explore the demo class.'}</p>
   </div>
  </section>
  {loading&&<p role="status">Loading sign-in…</p>}
  {error&&<p role="alert" className="notice">{error}</p>}
  {!loading&&students.length===0&&<button onClick={()=>void load()}>Retry</button>}
  {!!students.length&&screen!=='demo'&&<div className="account-layout">
   <form className="panel account-form" key={screen} onSubmit={event=>{event.preventDefault();void submitAccount(event.currentTarget)}}>
    {registering&&<label>Name<input name="name" autoComplete="name" maxLength={80} required/></label>}
    <label>Username<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={registering?32:254} required/></label>
    {registering?<label>Email (optional)<input name="email" type="email" autoComplete="email" maxLength={254}/></label>:<small>Registered before usernames? Enter your original email as your username.</small>}
    <label>Password<input name="password" type="password" autoComplete={registering?'new-password':'current-password'} minLength={registering?8:undefined} maxLength={128} required/></label>
    {registering&&<><label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} required/></label>
     <p>Use at least 8 characters.</p></>}
    <button className="primary" disabled={pending}>{registering?'Register':'Sign in'}</button>
    <button type="button" disabled={pending} onClick={()=>show(registering?'login':'register')}>{registering?'Back to sign in':'Create an account'}</button>
   </form>
   <section className="panel account-demo">
    <h2>Explore the demo</h2>
    <button disabled={pending} onClick={()=>show('demo')}>Sign in as demo student</button>
    <button disabled={pending} onClick={()=>void teacherSignIn()}>Sign in as teacher</button>
   </section>
  </div>}
  {!!students.length&&screen==='demo'&&<form onSubmit={event=>{event.preventDefault();void signIn()}}>
   <fieldset className="student-picker" disabled={pending}>
    <legend>Demo students</legend>
   <div className="student-grid">{students.map(item=><label className="student-card" key={item.name}>
     <input type="radio" name="student" value={item.name} checked={selected===item.name} onChange={()=>select(item.name)}/>
     <span className="avatar" aria-hidden="true">{item.name[0]}</span>
     <span><strong>{item.name}</strong><small>{item.focus} · Starts with {item.covered} covered</small><span>{item.description}</span></span>
    </label>)}</div>
   </fieldset>
   <div className="student-actions"><button className="primary" disabled={!selected||pending}>{pending?'Signing in…':selected?'Sign in as '+selected:'Sign in'}</button>
    <button type="button" disabled={pending} onClick={()=>void teacherSignIn()}>Sign in as teacher</button>
    <button type="button" disabled={pending} onClick={()=>show('login')}>Back to sign-in</button></div>
  </form>}
 </main>
}

createRoot(document.getElementById('root')!).render(<App/>)


