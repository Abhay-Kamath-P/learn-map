import { useState } from "react";
import { motion } from "motion/react";
import {
  Check,
  ChevronRight,
  Compass,
  Play,
  Search,
  Route,
  BookOpen,
} from "lucide-react";
import type { Data, Session } from "./main";

export function Ring({ value }: { value: number }) {
  return (
    <div
      className="ring"
      style={{ background: "conic-gradient(#356149 " + value + "%,#dbe4cf 0)" }}
    >
      <b>{value}%</b>
    </div>
  );
}
export function Meter({ value, max }: { value: number; max: number }) {
  return (
    <div className="track">
      <motion.i
        initial={{ width: 0 }}
        animate={{ width: (100 * value) / (max || 1) + "%" }}
      />
    </div>
  );
}
export function suggested(d: Data, path: string) {
  const list = d.topics.filter((t) => t.id.startsWith(path));
  return (
    list.find((t) => d.gaps.includes(t.id))?.id ||
    list.find((t) => d.progress[t.id] !== "Covered")?.id
  );
}
export function Dashboard({
  d,
  name,
  resume,
  lesson,
  openPath,
}: {
  d: Data;
  name: string;
  resume: (s: Session) => void;
  lesson: (id: string) => void;
  openPath: (p: string) => void;
}) {
  const [filter, setFilter] = useState("All");
  const covered = (id: string) => d.progress[id] === "Covered";
  const cards = d.pathOrder.map((key) => {
    const list = d.topics.filter((t) => t.id.startsWith(key));
    const count = list.filter((t) => covered(t.id)).length;
    const review = list.filter((t) => d.gaps.includes(t.id)).length;
    return {
      key,
      count,
      review,
      total: list.length,
      complete: count === list.length,
      info: d.paths[key],
    };
  });
  const count = d.topics.filter((t) => covered(t.id)).length;
  const complete = cards.filter((c) => c.complete).length;
  const current = cards.find((c) => c.count && !c.complete);
  const gap = d.gaps.at(-1);
  const target = gap
    ? suggested(d, gap.slice(0, 2))
    : current
      ? suggested(d, current.key)
      : count
        ? d.topics.find((t) => !covered(t.id))?.id
        : undefined;
  const id = d.active?.goal || target;
  const title = d.topics.find((t) => t.id === id)?.title;
  const visible = cards.filter(
    (c) =>
      filter === "All" ||
      (filter === "Needs review"
        ? c.review
        : filter === "Completed"
          ? c.complete
          : !c.complete &&
            (c.count || c.review || d.active?.goal.startsWith(c.key))),
  );
  return (
    <>
      <div className="eyebrow">OPERATING SYSTEMS / SEMESTER III</div>
      <h1>
        Welcome{count || gap || d.active ? " back" : ""}, {name}
      </h1>
      <div className="overview">
        <div className="hero guide">
          <div className="eyebrow">
            <Compass size={16} />
            {d.active
              ? "IN PROGRESS"
              : gap
                ? "REVIEW NEXT"
                : target
                  ? "CONTINUE LEARNING"
                  : complete === cards.length
                    ? "COURSE COMPLETE"
                    : "GUIDED START"}
          </div>
          <h2>
            {title || (count ? "All paths covered" : "Round Robin Scheduling")}
          </h2>
          <p>
            {id
              ? d.paths[id.slice(0, 2)].name
              : count
                ? "Explore the lab and revisit a concept."
                : "Check your foundations with a short diagnostic."}
          </p>
          <button
            className="primary"
            onClick={() =>
              d.active
                ? resume(d.active)
                : target
                  ? lesson(target)
                  : openPath("rr")
            }
          >
            {d.active
              ? "Resume assessment"
              : gap
                ? "Review lesson"
                : target
                  ? "Continue lesson"
                  : count
                    ? "Explore topic"
                    : "Choose a goal"}{" "}
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="totals">
          <Ring value={Math.round((100 * count) / d.topics.length)} />
          <div>
            <strong>
              {count} / {d.topics.length} covered
            </strong>
            <p>{d.gaps.length} to review</p>
            <p>
              {complete} / {cards.length} paths complete
            </p>
          </div>
        </div>
      </div>
      <div className="filterbar">
        <h2>Learning paths</h2>
        <div className="pills">
          {["All", "In progress", "Needs review", "Completed"].map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      <div className="pathgrid">
        {visible.map(({ key, count, total, review, info }) => (
          <button key={key} className="pathcard" onClick={() => openPath(key)}>
            <div className="art" data-category={info.category}>
              <img src={"/" + key + ".svg"} alt="" />
              <span className="unit">{info.category.toUpperCase()}</span>
            </div>
            <div className="cardbody">
              <h3>{info.name}</h3>
              <p>{info.description}</p>
              <div className="cardstats">
                <span>
                  <BookOpen size={14} />
                  {review
                    ? review + " to review"
                    : count === total
                      ? "Completed"
                      : count
                        ? "In progress"
                        : d.active?.goal.startsWith(key)
                          ? "Quiz started"
                          : "Not started"}
                </span>
                <strong>
                  {count}/{total} covered
                </strong>
              </div>
              <Meter value={count} max={total} />
            </div>
          </button>
        ))}
      </div>
      {!visible.length && (
        <p className="notice">
          No paths in this group yet.{" "}
          <button onClick={() => setFilter("All")}>Show all</button>
        </p>
      )}
    </>
  );
}

export function PathView({
  trail,
  d,
  path,
  map,
  id,
  choose,
  lesson,
  start,
  lab,
  busy,
  showMap,
}: {
  trail: Session["history"];
  d: Data;
  path: string;
  map: boolean;
  id: string;
  choose: (key: string) => void;
  lesson: (key: string) => void;
  start: (key: string, mode: string) => void;
  lab?: () => void;
  busy: boolean;
  showMap: () => void;
}) {
  const [query, search] = useState("");
  const q = query.trim().toLowerCase();
  const topics = d.topics.filter((t) => t.id.startsWith(path));
  const goal = topics.find((t) => t.id === id) || topics[0];
  const keys = d.pathOrder.filter((k) =>
    [
      k,
      d.paths[k].name,
      d.paths[k].category,
      d.paths[k].aliases,
      ...d.topics.filter((t) => t.id.startsWith(k)).map((t) => t.title),
    ]
      .join(" ")
      .toLowerCase()
      .includes(q),
  );
  const next = suggested(d, path);
  const covered = topics.filter((t) => d.progress[t.id] === "Covered").length;
  const selectPath = (k: string) => {
    search("");
    choose((map ? suggested(d, k) : null) || k + "4");
  };
  const info = d.paths[path];
  const trace = map ? trail.filter((h) => h.subtopic.startsWith(path)) : [];
  return (
    <>
      <div className="eyebrow">
        <Route size={15} />
        {map ? "LEARNING MAP" : "COURSE CATALOG"}
      </div>
      <div className="filterbar">
        <h1>{map ? "My path" : "Topic planner"}</h1>
        <select
          aria-label="Learning path"
          value={path}
          onChange={(e) => selectPath(e.target.value)}
        >
          {d.pathOrder.map((k) => (
            <option key={k} value={k}>
              {d.paths[k].name}
            </option>
          ))}
        </select>
      </div>
      {!map && (
        <label className="search">
          <Search size={18} />
          <input
            aria-label="Search topics"
            placeholder="Search topics, concepts or aliases"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      )}
      {q ? (
        <div className="panel">
          {!keys.length && <p>No matching topics.</p>}
          {keys.map((k) => (
            <div className="actions" key={k}>
              <button onClick={() => selectPath(k)}>{d.paths[k].name}</button>
              {d.topics
                .filter(
                  (t) =>
                    t.id.startsWith(k) && t.title.toLowerCase().includes(q),
                )
                .map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      search("");
                      choose(t.id);
                    }}
                  >
                    {t.title}
                  </button>
                ))}
            </div>
          ))}
          <button onClick={() => search("")}>Clear search</button>
        </div>
      ) : (
        <div className={"studygrid " + (map ? "mapping" : "planning")}>
          <div className="panel detail">
            {trace.length > 0 && (
              <div className="walk">
                <strong>Last diagnostic</strong>
                {trace.map((h, i) => (
                  <motion.small
                    key={h.subtopic}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.2 }}
                  >
                    {i + 1} · {topics.find((t) => t.id === h.subtopic)?.title} ·{" "}
                    {h.correct ? "Correct" : "Missed"}
                  </motion.small>
                ))}
              </div>
            )}
            <div className="art" data-category={info.category}>
              <img src={"/" + path + ".svg"} alt="" />
              <span className="unit">{info.category.toUpperCase()}</span>
            </div>
            <p>
              {info.name} · {covered}/{topics.length} covered
            </p>
            <Meter value={covered} max={topics.length} />
            <div className="eyebrow">
              {map ? "SELECTED CONCEPT" : "DIAGNOSTIC GOAL"}
            </div>
            <h2>{goal.title}</h2>
            <p>
              {goal.prereq
                ? "Requires " + topics.find((t) => t.id === goal.prereq)?.title
                : "Foundation · No prerequisite"}
            </p>
            {map ? (
              <p>{goal.lesson}</p>
            ) : (
              <p>
                Select any step to change the goal. A missed question takes you
                back to its prerequisite.
              </p>
            )}
            <div className="actions">
              {map && (
                <button className="primary" onClick={() => lesson(goal.id)}>
                  Open lesson
                </button>
              )}
              <button
                className={map ? "" : "primary"}
                disabled={busy}
                onClick={() => start(goal.id, "diagnostic")}
              >
                Start diagnostic
              </button>
              {!map && (
                <button
                  disabled={busy}
                  onClick={() => start(goal.id, "precheck")}
                >
                  Pre-topic check
                </button>
              )}
              {lab && (
                <button onClick={lab}>
                  <Play size={14} /> Open lab
                </button>
              )}
              {!map && <button onClick={showMap}>View my path</button>}
            </div>
          </div>
          <div className="steps">
            <h3>{map ? "Prerequisite trail" : "Choose a goal"}</h3>
            {topics.map((t, i) => {
              const step = trace.findIndex((h) => h.subtopic === t.id);
              const done = d.progress[t.id] === "Covered",
                review = d.gaps.includes(t.id);
              return (
                <motion.button
                  key={t.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={step >= 0 ? "traversed" : ""}
                  transition={{ delay: step >= 0 ? step * 0.2 : i * 0.035 }}
                  aria-pressed={goal.id === t.id}
                  onClick={() => choose(t.id)}
                >
                  <span className={"node " + (done ? "done" : "")}>
                    {done ? <Check size={16} /> : i + 1}
                  </span>
                  <span>
                    {t.title}
                    <small>
                      {[
                        done ? "Covered" : review ? "" : "Untested",
                        review ? "Review needed" : "",
                        map && next === t.id ? "Study next" : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </span>
                  <ChevronRight size={16} />
                </motion.button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
