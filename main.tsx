import { Dashboard, PathView, Meter, suggested } from "./Study";
import { Exam, Results } from "./Learning";
import { Insights } from "./Insights";
import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig, motion } from "motion/react";
import {
  Map as MapIcon,
  House,
  Route,
  CalendarDays,
  Compass,
  BookOpen,
  Check,
  ChevronRight,
  RotateCcw,
  PanelLeftClose,
  Menu,
  GraduationCap,
  Target,
  AudioLines,
} from "lucide-react";
import Labs from "./Labs";
import "@fontsource-variable/inter";
import "./style.css";
import "./refresh.css";
type Topic = {
  id: string;
  title: string;
  prereq: string | null;
  lesson: string;
  example: string;
  prompt: string;
  rubric: string[];
};
type Entry = {
  confidence: string;
  subtopic: string;
  selected: string;
  correct: boolean;
  flag: string;
  feedback: string;
  explanation: string;
};
export type Session = {
  newCoverage?: boolean;
  total?: number;
  passed?: boolean;
  reason?: string;
  id: string;
  mode: string;
  goal: string;
  done: boolean;
  history: Entry[];
  recommend: string;
  question?: {
    token: string;
    subtopic: string;
    text: string;
    options: string[];
  };
};
type PathInfo = {
  name: string;
  category: string;
  aliases: string;
  description: string;
};
export type Data = {
  aiEnabled: boolean;
  paths: Record<string, PathInfo>;
  pathOrder: string[];
  topics: Topic[];
  progress: Record<string, string>;
  gaps: string[];
  active: Session | null;
  exam: { date: string; units: string[] };
  alert: boolean;
  drafts: Record<string, string>;
};
const hasLab = (key: string) => key === "rr" || key === "pg";
const nav = ["Study home", "Topic planner", "My path", "Exam prep"],
  icons = [House, Compass, Route, CalendarDays];
async function api(p: string, endpoint = "", data?: unknown) {
  const form = data instanceof FormData;
  const r = await fetch("/api/" + p + endpoint, {
    method: data === undefined ? "GET" : "POST",
    headers: form ? {} : { "Content-Type": "application/json" },
    body: form ? (data as FormData) : JSON.stringify(data),
  });
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw Error(e.error || "Could not save this change. Please retry.");
  }
  return r.json();
}
function Terrain() {
  const ripple = (cx: number, cy: number, rx: number, ry: number, i: number) =>
    Array.from({ length: 145 }, (_, k) => {
      const a = (k * Math.PI) / 72,
        w =
          1 +
          0.13 * Math.sin(3 * a + i * 0.015) +
          0.084 * Math.cos(5 * a + 0.4) +
          0.055 * Math.sin(7 * a);
      return (
        (k ? "L" : "M") +
        (cx + Math.cos(a) * rx * w).toFixed(1) +
        " " +
        (cy + Math.sin(a) * ry * w).toFixed(1)
      );
    }).join(" ") + "Z";
  return (
    <svg
      className="terrain"
      viewBox="0 0 540 210"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1" fill="#a3b592" opacity=".42" />
        </pattern>
      </defs>
      <rect width="540" height="210" fill="url(#dots)" />
      {[
        [418, 75, 31, 22],
        [83, 222, 28, 15],
        [195, -67, 23, 21],
      ].map(([x, y, w, h], j) => (
        <g key={j} fill="none" stroke="#9bac8b" opacity=".54">
          {Array.from({ length: 21 }, (_, i) => (
            <path key={i} d={ripple(x, y, w + i * 7, h + i * 5, i)} />
          ))}
        </g>
      ))}
      <path
        d="M58 179 Q98 151 141 157 T231 126 Q249 105 218 92 T247 65 Q269 60 300 81 T357 75 L409 52"
        fill="none"
        stroke="#304e39"
        strokeWidth="3"
        strokeDasharray="6 5"
      />
      {[
        [58, 179],
        [230, 127],
        [302, 81],
      ].map(([x, y]) => (
        <circle
          key={x}
          cx={x}
          cy={y}
          r="5"
          fill="#e2edb3"
          stroke="#395441"
          strokeWidth="2"
        />
      ))}
      <path
        d="M409 52 V23 l25 4 -8 9 -17 -2"
        fill="#b7d65f"
        stroke="#254638"
        strokeWidth="3"
      />
    </svg>
  );
}
function Workspace({
  student: p,
  accountName,
  signOut,
}: {
  student: string;
  accountName: string | null;
  signOut: () => Promise<void>;
}) {
  const displayName = accountName ?? p;
  const [d, setD] = useState<Data | null>(null),
    [page, setPage] = useState("Study home"),
    [path, setPath] = useState("rr"),
    [id, setId] = useState("rr4"),
    [session, setSession] = useState<Session | null>(null),
    [feedback, feed] = useState(false),
    [choice, choose] = useState<number | null>(null),
    [conf, confidence] = useState(""),
    [error, err] = useState(""),
    [busy, lock] = useState(false),
    [menu, toggle] = useState(false),
    [resetting, resetDialog] = useState(false);
  const refresh = () => api(p).then(setD);
  useEffect(() => {
    let live = true;
    api(p)
      .then((v) => {
        if (live) setD(v);
      })
      .catch((e) => err(e.message));
    return () => {
      live = false;
    };
  }, [p]);
  async function act(fn: () => Promise<void>) {
    if (busy) return;
    lock(true);
    err("");
    try {
      await fn();
    } catch (e) {
      err(String((e as Error).message));
    } finally {
      lock(false);
    }
  }
  const [restoring, restore] = useState(!!location.hash);
  useEffect(() => {
    let alive = true,
      version = 0;
    async function read() {
      const turn = ++version;
      const [v, key, sid] = location.hash
        .slice(1)
        .replaceAll("%20", " ")
        .split("/");
      const valid = key && /^(rr|pg|sj|ps|sy|dl|ma|vm|fs|ds)[1-8]$/.test(key);
      if (valid) {
        setId(key);
        setPath(key.slice(0, 2));
      }
      toggle(false);
      err("");
      window.scrollTo(0, 0);
      if (v === "Assessment" && sid && /^[a-f0-9]+$/.test(sid)) {
        restore(true);
        try {
          const r = await api(p, "/session/" + sid);
          if (alive && turn === version) {
            setSession(r);
            feed(false);
            choose(null);
            confidence("");
            setPage(v);
            await refresh();
          }
        } catch {
          if (alive && turn === version) setPage("Study home");
        } finally {
          if (alive && turn === version) restore(false);
        }
      } else {
        restore(false);
        setPage(
          valid &&
            ([...nav, "Lesson"].includes(v) ||
              (v === "Interactive lab" && hasLab(key.slice(0, 2))))
            ? v
            : "Study home",
        );
      }
    }
    window.addEventListener("hashchange", read);
    if (location.hash) void read();
    return () => {
      alive = false;
      window.removeEventListener("hashchange", read);
    };
  }, [p]);
  function go(v: string, key = id, sid = "") {
    if (v === "My path" && page === "Study home" && d) {
      const focus =
        d.gaps.at(-1)?.slice(0, 2) || d.active?.goal.slice(0, 2) || path;
      key = suggested(d, focus) || focus + "1";
    }
    setId(key);
    setPath(key.slice(0, 2));
    setPage(v);
    toggle(false);
    err("");
    window.scrollTo(0, 0);
    const hash = "#" + encodeURI(v) + "/" + key + (sid ? "/" + sid : "");
    if (location.hash !== hash) history.pushState(null, "", hash);
  }
  function lesson(k: string) {
    go("Lesson", k);
  }
  function openPath(k: string) {
    go("Topic planner", k + "4");
  }
  function quiz(s: Session) {
    setSession(s);
    feed(false);
    choose(null);
    confidence("");
    go("Assessment", s.goal, s.id);
  }
  function start(k: string, m: string) {
    void act(async () => {
      quiz(await api(p, "/start", { topic: k, mode: m }));
      await refresh();
    });
  }
  function submit() {
    if (!session?.question) return;
    void act(async () => {
      const s = await api(p, "/answer", {
        id: session.id,
        token: session.question!.token,
        choice,
        confidence: conf,
      });
      setSession(s);
      feed(true);
      await refresh();
    });
  }
  const topics = d?.topics || [],
    title = (k: string) => topics.find((t) => t.id === k)?.title || k,
    covered = (k: string) => d?.progress[k] === "Covered";
  const topic = topics.find((t) => t.id === id),
    last = session?.history.at(-1);
  const status = (k: string) =>
    [covered(k) ? "Covered" : "", d?.gaps.includes(k) ? "Review needed" : ""]
      .filter(Boolean)
      .join(" · ") || "Untested";
  const weak = topics.filter(
    (t) =>
      d?.exam.units.includes(t.id.slice(0, 2)) &&
      (!covered(t.id) || d.gaps.includes(t.id)),
  );
  const names = Object.fromEntries(
    Object.entries(d?.paths || {}).map(([k, v]) => [k, v.name]),
  );
  return (
    <MotionConfig reducedMotion="user">
      <div className="layout">
        <aside
          onKeyDown={(e) => {
            if (e.key === "Escape") toggle(false);
          }}
          className={menu ? "open" : ""}
        >
          <div className="brand">
            <MapIcon size={30} /> Learn Map
          </div>
          <div className="navlabel">WORKSPACE</div>
          <nav>
            {nav.map((s, i) => {
              const I = icons[i];
              return (
                <button
                  className={page === s ? "sel" : ""}
                  key={s}
                  onClick={() => go(s)}
                >
                  <I size={19} />
                  {s}
                </button>
              );
            })}
          </nav>
          <div className="sidefoot">
            <GraduationCap />
            <div>
              Operating Systems<small>Semester III</small>
            </div>
          </div>
        </aside>
        {menu && (
          <button
            className="veil"
            aria-label="Close navigation"
            onClick={() => toggle(false)}
          >
            <PanelLeftClose />
          </button>
        )}
        <div className="main">
          <header>
            <button
              className="mobile"
              aria-expanded={menu}
              aria-label="Open navigation"
              onClick={() => toggle(!menu)}
            >
              <Menu />
            </button>
            <span className="crumb">
              Workspace <ChevronRight size={14} /> <b>{page}</b>
            </span>
            <div className="profile">
              <span className="avatar">{displayName[0]}</span>
              <strong className="profile-name">{displayName}</strong>
              <button
                className="signout"
                disabled={busy}
                onClick={() => void act(signOut)}
              >
                Sign out
              </button>
              {!accountName && (
                <button
                  title="Reset demo profile"
                  aria-label="Reset demo profile"
                  onClick={() => resetDialog(true)}
                >
                  <RotateCcw size={16} />
                </button>
              )}
            </div>
          </header>
          <main>
            {error && (
              <div role="alert" className="notice">
                {error}
              </div>
            )}
            {resetting && (
              <div className="notice">
                Restore the starting demo progress for {p}?{" "}
                <button
                  disabled={busy}
                  onClick={() =>
                    void act(async () => {
                      await api(p, "/reset", {});
                      await refresh();
                      resetDialog(false);
                      setSession(null);
                      go("Study home", "rr4");
                    })
                  }
                >
                  Reset profile
                </button>{" "}
                <button onClick={() => resetDialog(false)}>Cancel</button>
              </div>
            )}
            {!d || restoring ? (
              error ? (
                <button onClick={() => location.reload()}>Retry</button>
              ) : (
                <p className="skeleton" role="status">
                  Loading your workspace…
                </p>
              )
            ) : (
              <motion.section
                key={page + p}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {d.alert && page !== "Exam prep" && (
                  <button className="notice" onClick={() => go("Exam prep")}>
                    Exam on {d.exam.date} · {weak.length} selected subtopics to
                    review
                  </button>
                )}
                {page === "Study home" && (
                  <Dashboard
                    d={d}
                    name={displayName}
                    resume={quiz}
                    lesson={lesson}
                    openPath={openPath}
                  />
                )}
                {(page === "My path" || page === "Topic planner") && (
                  <PathView
                    trail={
                      session?.done && session.mode === "diagnostic"
                        ? session.history
                        : []
                    }
                    d={d}
                    id={id}
                    path={path}
                    map={page === "My path"}
                    choose={(key) => go(page, key)}
                    start={start}
                    busy={busy}
                    lesson={lesson}
                    lab={hasLab(path) ? () => go("Interactive lab") : undefined}
                    showMap={() => go("My path")}
                  />
                )}
                {page === "Interactive lab" && (
                  <>
                    <div className="eyebrow">INTERACTIVE LAB</div>
                    <h1>{names[path]}</h1>
                    {hasLab(path) ? (
                      <Labs path={path} />
                    ) : (
                      <div className="panel">
                        <p>No interactive lab is available for this topic yet.</p>
                        <button onClick={() => go("Topic planner", id)}>
                          Back to Topic planner
                        </button>
                      </div>
                    )}
                  </>
                )}
                {page === "Lesson" && topic && (
                  <>
                    <div className="eyebrow">
                      <BookOpen size={16} /> {names[path]}
                    </div>
                    <h1>{topic.title}</h1>
                    <p className="lead">
                      {status(id)} · Subtopic {id.slice(2)} of 8
                    </p>
                    <article className="panel">
                      <h2>Lesson</h2>
                      <p>{topic.lesson}</p>
                      <div className="example">
                        <h3>Worked example</h3>
                        <p>{topic.example}</p>
                      </div>
                      <button onClick={() => go("My path", id)}>
                        View prerequisites
                      </button>
                      <div className="actions">
                        <button
                          className="primary"
                          disabled={busy}
                          onClick={() => start(id, "reassessment")}
                        >
                          Start reassessment
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => start(id, "practice")}
                        >
                          Practice questions
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => start(id, "diagnostic")}
                        >
                          Diagnose this topic
                        </button>
                      </div>
                    </article>
                    {hasLab(path) && <Labs path={path} />}
                    <Explain
                      enabled={d.aiEnabled}
                      key={p + id}
                      p={p}
                      topic={topic}
                      initial={d.drafts[id] || ""}
                      saved={(text) =>
                        setD((old) =>
                          old
                            ? { ...old, drafts: { ...old.drafts, [id]: text } }
                            : old,
                        )
                      }
                    />
                  </>
                )}
                {page === "Assessment" && session && (
                  <>
                    <div className="eyebrow">
                      <Target size={16} /> {session.mode}
                    </div>
                    <h1>{title(session.goal)}</h1>
                    {feedback && last ? (
                      <div className="panel" role="status">
                        <em>{last.flag}</em>
                        <h2>
                          {last.correct
                            ? "Correct answer"
                            : "Let’s review that answer"}
                        </h2>
                        <p>Your answer · {last.selected}</p>
                        <p>
                          {last.feedback} {last.explanation}
                        </p>
                        {session.question && session.mode === "diagnostic" && (
                          <p className="example">
                            Checking the prerequisite next ·{" "}
                            {title(session.question.subtopic)}
                          </p>
                        )}
                        <button
                          className="primary"
                          onClick={() => {
                            feed(false);
                            choose(null);
                            confidence("");
                          }}
                        >
                          {session.done ? "See results" : "Continue"}
                        </button>
                      </div>
                    ) : session.done ? (
                      <Results
                        d={d}
                        s={session}
                        lesson={lesson}
                        map={() => go("My path", session.recommend)}
                      />
                    ) : (
                      session.question && (
                        <div className="panel">
                          <div className="eyebrow">
                            QUESTION {session.history.length + 1}
                            {session.total ? " / " + session.total : ""} ·{" "}
                            {title(session.question.subtopic)}
                          </div>
                          {session.total ? (
                            <Meter
                              value={session.history.length + 1}
                              max={session.total}
                            />
                          ) : (
                            <p>
                              {session.history.map(
                                (h) => title(h.subtopic) + " → ",
                              )}
                              {title(session.question.subtopic)}
                            </p>
                          )}
                          <h2>{session.question.text}</h2>
                          <div className="options">
                            {session.question.options.map((v, i) => (
                              <button
                                aria-pressed={choice === i}
                                key={i}
                                onClick={() => choose(i)}
                              >
                                <b>{String.fromCharCode(65 + i)}</b>
                                {v}
                              </button>
                            ))}
                          </div>
                          <h3>How confident are you?</h3>
                          <div className="actions">
                            {["Sure", "Unsure"].map((c) => (
                              <button
                                key={c}
                                aria-pressed={conf === c}
                                disabled={choice === null}
                                onClick={() => confidence(c)}
                              >
                                {c}
                              </button>
                            ))}
                            <button
                              className="primary"
                              disabled={busy || choice === null || !conf}
                              onClick={submit}
                            >
                              Submit answer
                            </button>
                          </div>
                        </div>
                      )
                    )}
                  </>
                )}
                {page === "Exam prep" && (
                  <Exam
                    d={d}
                    lesson={lesson}
                    save={async (date, units) => {
                      await api(p, "/exam", { date, units });
                      await refresh();
                    }}
                  />
                )}
              </motion.section>
            )}
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}

function Explain({
  p,
  topic,
  initial,
  saved,
  enabled,
}: {
  enabled: boolean;
  p: string;
  topic: Topic;
  initial: string;
  saved: (text: string) => void;
}) {
  const [draft, write] = useState(initial),
    [msg, notify] = useState(""),
    [busy, lock] = useState(false),
    [recording, rec] = useState(false),
    [result, report] = useState<Record<string, string>>({}),
    [audio, setAudio] = useState<File | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  useEffect(
    () => () => {
      if (recorder.current?.state === "recording") recorder.current.stop();
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  const save = async (text: string) => {
    await api(p, "/draft/" + topic.id, { text });
    saved(text);
  };
  async function run(action: string, file?: File) {
    lock(true);
    try {
      await save(draft);
      if (action === "save") {
        notify("Draft saved.");
        return;
      }
      const form = new FormData();
      if (file) form.append("audio", file);
      const r = await api(
        p,
        "/ai/" + topic.id + "/" + action,
        file ? form : {},
      );
      if (file) {
        write(r.text);
        await save(r.text);
        notify("Transcript saved. You can edit it below.");
      } else {
        report(r);
        notify("Feedback ready.");
      }
    } catch (e) {
      notify((e as Error).message);
    } finally {
      lock(false);
    }
  }
  async function record() {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      recorder.current = r;
      const chunks: BlobPart[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setAudio(
          new File(
            chunks,
            r.mimeType.includes("mp4") ? "answer.mp4" : "answer.webm",
            { type: r.mimeType },
          ),
        );
        rec(false);
      };
      r.start();
      rec(true);
    } catch {
      notify("Microphone unavailable. Upload audio or type your explanation.");
    }
  }
  return (
    <section className="panel">
      <div className="eyebrow">
        <AudioLines size={16} /> EXPLAIN IT BACK
      </div>
      <h2>In your own words</h2>
      <p>{topic.prompt}</p>
      <textarea
        aria-label="Your explanation"
        maxLength={16000}
        value={draft}
        onChange={(e) => write(e.target.value)}
      />
      <div className="actions">
        {enabled && (
          <button
            disabled={busy || !draft.trim()}
            onClick={() => run("evaluate")}
          >
            Evaluate explanation
          </button>
        )}
        <button disabled={busy} onClick={() => run("save")}>
          Save draft
        </button>
        {enabled && (
          <button onClick={record}>
            {recording ? "Stop recording" : "Record audio"}
          </button>
        )}
      </div>
      {enabled ? (
        <label>
          Upload audio
          <input
            type="file"
            accept="audio/*"
            onChange={(e) => setAudio(e.target.files?.[0] || null)}
          />
        </label>
      ) : (
        <small>Writing mode · AI feedback and transcription are offline.</small>
      )}
      {audio && (
        <button disabled={busy} onClick={() => run("transcribe", audio)}>
          Transcribe {audio.name}
        </button>
      )}
      <p role="status">{busy ? "Working…" : msg}</p>
      {Object.entries(result).map(([k, v]) => (
        <p key={k}>
          <b>{k}</b> · {v}
        </p>
      ))}
    </section>
  );
}
type DemoStudent = {
  name: string;
  focus: string;
  description: string;
  covered: number;
};

type ClassConcept = {
  id: string;
  title: string;
  prerequisite: string | null;
  covered: number;
  review: number;
  pending: number;
  assessed: number;
  shaky: number;
  misconceptions: number;
};

export type ClassSummary = {
  paths: Record<string, PathInfo>;
  pathOrder: string[];
  concepts: ClassConcept[];
  students: {
    name: string;
    covered: number;
    review: number;
    earned: string[];
    gaps: string[];
  }[];
};

function TeacherDashboard({ signOut }: { signOut: () => Promise<void> }) {
  const [summary, setSummary] = useState<ClassSummary | null>(null);
  const [sort, order] = useState("review");
  const [path, setPath] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const refresh = () =>
    run(async () => setSummary(await api("teacher", "/summary")));
  useEffect(() => {
    void refresh();
  }, []);

  const concepts = summary?.concepts || [];
  const students = summary?.students || [];
  const total = students.length;
  const byId = new Map(concepts.map((concept) => [concept.id, concept]));
  const visible = concepts.filter((c) => {
    const term = search.trim().toLowerCase();
    return (
      (!path || c.id.startsWith(path)) &&
      [c.title, c.prerequisite && byId.get(c.prerequisite)?.title].some(
        (text) => text?.toLowerCase().includes(term),
      )
    );
  });
  const cover = (count: number) => `${count} of ${total}`;

  return (
    <main className="teacher-page">
      <div className="teacher-top">
        <div className="login-brand">
          <MapIcon size={25} /> Learn Map
        </div>
        <button disabled={busy} onClick={() => void run(signOut)}>
          Sign out
        </button>
      </div>
      <h1>Class summary</h1>
      <p className="lead">Operating Systems · Semester III · Demo class</p>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {!summary && busy && <p role="status">Loading class progress…</p>}
      {!summary && !busy && (
        <button onClick={() => void refresh()}>Retry</button>
      )}
      {summary && (
        <>
          <Insights data={summary} />
          <details className="panel">
            <summary>
              Detailed concept coverage · {concepts.length} concepts
            </summary>
            <div className="teacher-filters">
              <label>
                Sort by
                <select value={sort} onChange={(e) => order(e.target.value)}>
                  <option value="review">Most reviews</option>
                  <option value="covered">Most covered</option>
                  <option value="title">Concept name</option>
                </select>
              </label>
              <label>
                Topic{" "}
                <select value={path} onChange={(e) => setPath(e.target.value)}>
                  <option value="">All topics</option>
                  {summary.pathOrder.map((key) => (
                    <option key={key} value={key}>
                      {summary.paths[key].name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Find a concept or prerequisite{" "}
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
            </div>
            <p>
              Reviews may overlap with earned coverage after a failed retake.
              Covered includes seeded progress and passed reassessments.
              Unconfirmed students have neither earned coverage nor been flagged
              for review. Assessed counts students with a recorded answer.
              Possible misconceptions count students who have given a confident
              wrong answer at least once.
            </p>
            <div
              className="teacher-table"
              tabIndex={0}
              aria-label="Concept coverage table"
            >
              <table>
                <thead>
                  <tr>
                    <th>Concept</th>
                    <th>Prerequisite coverage</th>
                    <th>Covered</th>
                    <th>Review needed</th>
                    <th>Unconfirmed</th>
                    <th>Assessed</th>
                    <th>Possible misconception</th>
                  </tr>
                </thead>
                <tbody>
                  {visible
                    .sort((a, b) =>
                      sort === "title"
                        ? a.title.localeCompare(b.title)
                        : sort === "review"
                          ? b.review - a.review
                          : b.covered - a.covered,
                    )
                    .map((c) => {
                      const prerequisite = c.prerequisite
                        ? byId.get(c.prerequisite)
                        : undefined;
                      return (
                        <tr key={c.id}>
                          <th scope="row">
                            {c.title}
                            <small>
                              {summary.paths[c.id.slice(0, 2)].name}
                            </small>
                          </th>
                          <td>
                            {prerequisite
                              ? `${prerequisite.title} · ${cover(prerequisite.covered)}`
                              : "Foundation"}
                          </td>
                          <td>{cover(c.covered)}</td>
                          <td>{c.review}</td>
                          <td>{c.pending}</td>
                          <td>{c.assessed}</td>
                          <td>{c.misconceptions}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            {!visible.length && (
              <p role="status">No concepts match these filters.</p>
            )}
          </details>
        </>
      )}
    </main>
  );
}

const featured = ["Aarav", "Maya", "Riya", "Ananya"];
function App() {
  const [students, setStudents] = useState<DemoStudent[]>([]);
  const [student, setStudent] = useState<string | null>(null);
  const [accountName, setAccountName] = useState<string | null>(null);
  const [teacher, setTeacher] = useState(false);
  const [screen, setScreen] = useState<"login" | "register" | "demo">("login");
  const [selected, select] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const result = await api("auth");
      setStudents(result.students);
      setStudent(result.student);
      setAccountName(result.accountName);
      setTeacher(result.teacher);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function signIn() {
    setPending(true);
    setError("");
    try {
      const result = await api("login", "", { student: selected });
      setAccountName(null);
      setStudent(result.student);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }

  async function signOut() {
    await api("logout", "", {});
    history.replaceState(null, "", location.pathname);
    setStudent(null);
    setAccountName(null);
    setTeacher(false);
    setScreen("login");
    select("");
  }

  function show(next: typeof screen) {
    setError("");
    setScreen(next);
  }

  async function submitAccount(form: HTMLFormElement) {
    const data = Object.fromEntries(new FormData(form));
    if (screen === "register" && data.password !== data.confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const result = await api(
        screen === "register" ? "register" : "account/login",
        "",
        data,
      );
      setAccountName(result.accountName);
      setStudent(result.student);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }

  async function teacherSignIn() {
    setPending(true);
    setError("");
    try {
      await api("teacher", "/login", {});
      setTeacher(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }

  if (teacher) return <TeacherDashboard signOut={signOut} />;
  if (student)
    return (
      <Workspace
        key={student}
        student={student}
        accountName={accountName}
        signOut={signOut}
      />
    );
  const registering = screen === "register";
  return (
    <main className="login">
      <div className="login-brand">
        <MapIcon size={25} /> Learn Map
      </div>
      <section className="hero login-intro">
        <Terrain />
        <div className="herocopy">
          <p className="eyebrow">
            <GraduationCap size={16} /> OPERATING SYSTEMS
          </p>
          <h1>
            {registering
              ? "Create your account"
              : screen === "demo"
                ? "Choose a student"
                : "Sign in to Learn Map"}
          </h1>
          <p>
            {registering
              ? "Set up your own study workspace."
              : screen === "demo"
                ? "Choose a demo student to open their study workspace."
                : "Open your study workspace or explore the demo class."}
          </p>
        </div>
      </section>
      {loading && <p role="status">Loading sign-in…</p>}
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      {!loading && students.length === 0 && (
        <button onClick={() => void load()}>Retry</button>
      )}
      {!!students.length && screen !== "demo" && (
        <div className="account-layout">
          <form
            className="panel account-form"
            key={screen}
            onSubmit={(event) => {
              event.preventDefault();
              void submitAccount(event.currentTarget);
            }}
          >
            {registering && (
              <label>
                Name
                <input
                  name="name"
                  autoComplete="name"
                  maxLength={80}
                  required
                />
              </label>
            )}
            <label>
              Username
              <input
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={registering ? 32 : 254}
                required
              />
            </label>
            {registering ? (
              <label>
                Email (optional)
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                />
              </label>
            ) : (
              <small>
                Registered before usernames? Enter your original email as your
                username.
              </small>
            )}
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete={registering ? "new-password" : "current-password"}
                minLength={registering ? 8 : undefined}
                maxLength={128}
                required
              />
            </label>
            {registering && (
              <>
                <label>
                  Confirm password
                  <input
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                  />
                </label>
                <p>Use at least 8 characters.</p>
              </>
            )}
            <button className="primary" disabled={pending}>
              {registering ? "Register" : "Sign in"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => show(registering ? "login" : "register")}
            >
              {registering ? "Back to sign in" : "Create an account"}
            </button>
          </form>
          <section className="panel account-demo">
            <img src="/rr.svg" alt="" />
            <h2>Explore the demo</h2>
            <p>Trace a learning gap or explore the class summary.</p>
            <button disabled={pending} onClick={() => show("demo")}>
              Sign in as demo student
            </button>
            <button disabled={pending} onClick={() => void teacherSignIn()}>
              Sign in as teacher
            </button>
          </section>
        </div>
      )}
      {!!students.length && screen === "demo" && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void signIn();
          }}
        >
          <fieldset className="student-picker" disabled={pending}>
            <legend>Demo students · Four featured walkthroughs</legend>
            <div className="student-grid">
              {[...students]
                .sort(
                  (a, b) =>
                    Number(featured.includes(b.name)) -
                    Number(featured.includes(a.name)),
                )
                .map((item, i) => (
                  <label
                    className={"student-card " + (i < 4 ? "featured" : "")}
                    key={item.name}
                  >
                    <input
                      type="radio"
                      name="student"
                      value={item.name}
                      checked={selected === item.name}
                      onChange={() => select(item.name)}
                    />
                    <span className="avatar" aria-hidden="true">
                      {item.name[0]}
                    </span>
                    <span>
                      <strong>{item.name}</strong>
                      <small>
                        {item.focus} · Starts with {item.covered} covered
                      </small>
                      <span>{item.description}</span>
                      <Meter value={item.covered} max={80} />
                    </span>
                  </label>
                ))}
            </div>
          </fieldset>
          <div className="student-actions">
            <button className="primary" disabled={!selected || pending}>
              {pending
                ? "Signing in…"
                : selected
                  ? "Sign in as " + selected
                  : "Sign in"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => void teacherSignIn()}
            >
              Sign in as teacher
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => show("login")}
            >
              Back to sign-in
            </button>
          </div>
        </form>
      )}
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
