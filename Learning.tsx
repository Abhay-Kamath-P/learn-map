import { useState } from "react";
import { motion } from "motion/react";
import { Meter, Ring, suggested } from "./Study";
import type { Session, Data } from "./main";

export function Results({
  s,
  d,
  lesson,
  map,
}: {
  s: Session;
  d: Data;
  lesson: (id: string) => void;
  map: () => void;
}) {
  const title = (key: string) => d.topics.find((t) => t.id === key)?.title;
  const score = s.history.filter((h) => h.correct).length;
  const pass = s.mode === "reassessment" ? (s.passed ?? score >= 2) : null;
  const target = pass ? suggested(d, s.goal.slice(0, 2)) : s.recommend;
  const earned = d.progress[s.goal] === "Covered";
  const last = s.history.at(-1);
  return (
    <div className="studygrid">
      <motion.div
        className="panel result"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        role="status"
      >
        <div className="eyebrow">
          ASSESSMENT COMPLETE · {score} / {s.history.length} CORRECT
        </div>
        <h2>
          {pass === true
            ? "Passed · Covered"
            : pass === false
              ? "Review needed"
              : s.history.some((h) => !h.correct)
                ? "We found a gap"
                : "Check complete"}
        </h2>
        <p>
          {pass === true
            ? "You met the 2 of 3 target. This concept is covered."
            : pass === false
              ? (earned ? "Your previous coverage is saved. " : "") +
                "Pass a reassessment with at least 2 correct answers to clear this review."
              : s.mode === "diagnostic" && last?.correct && s.history.length > 1
                ? "You answered the prerequisite correctly, so the check stopped at " +
                  title(last.subtopic) +
                  ". Return to the step you missed."
                : s.reason}
        </p>
        {s.newCoverage && (
          <motion.b
            className="earned"
            initial={{ scale: 0.92 }}
            animate={{ scale: 1 }}
          >
            ✓ Coverage earned · +1 concept
          </motion.b>
        )}
        <strong>
          {d.topics.filter((t) => d.progress[t.id] === "Covered").length} of{" "}
          {d.topics.length} concepts covered
        </strong>
        <Meter
          value={d.topics.filter((t) => d.progress[t.id] === "Covered").length}
          max={d.topics.length}
        />
        <p>
          {target ? "Recommended lesson · " + title(target) : "Path complete"}
        </p>
        <div className="actions">
          {target && (
            <button className="primary" onClick={() => lesson(target)}>
              {pass ? "Continue learning" : "Open recommended lesson"}
            </button>
          )}
          <button onClick={map}>View my path</button>
        </div>
      </motion.div>
      <div className="panel">
        <h2>Answer trail</h2>
        {s.history.map((h, i) => (
          <motion.div
            className="trace"
            key={i}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.12 }}
          >
            <b>
              {i + 1}. {title(h.subtopic)}
            </b>
            <small>
              {h.flag} · {h.confidence}
            </small>
            <p>{h.selected}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function Exam({
  d,
  lesson,
  save,
}: {
  d: Data;
  lesson: (id: string) => void;
  save: (date: string, units: string[]) => Promise<void>;
}) {
  const [date, setDate] = useState(d.exam.date),
    [units, setUnits] = useState(d.exam.units),
    [msg, message] = useState("");
  const now = new Date();
  const days =
    (Date.parse(date) -
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) /
    86400000;
  const topics = d.topics.filter((t) => units.includes(t.id.slice(0, 2)));
  const covered = topics.filter((t) => d.progress[t.id] === "Covered");
  const groups = [
    topics.filter((t) => d.gaps.includes(t.id)),
    topics.filter((t) => !d.progress[t.id]),
    covered.filter((t) => !d.gaps.includes(t.id)),
  ];
  return (
    <>
      <div className="eyebrow">STUDY SCHEDULE</div>
      <h1>Exam prep</h1>
      <div className="studygrid">
        <form
          className="panel"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await save(date, units);
              message("Exam settings saved.");
            } catch (e) {
              message(String(e));
            }
          }}
          onChange={() => message("Unsaved changes")}
        >
          <label>
            Exam date
            <input
              required
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <h3>Syllabus units</h3>
          {d.pathOrder.map((k) => (
            <label className="check" key={k}>
              <input
                type="checkbox"
                checked={units.includes(k)}
                onChange={() =>
                  setUnits(
                    units.includes(k)
                      ? units.filter((x) => x !== k)
                      : [...units, k],
                  )
                }
              />
              {d.paths[k].name}
            </label>
          ))}
          <button className="primary">Save exam settings</button>
          <p role="status">{msg}</p>
        </form>
        <section className="panel">
          <div className="examhead">
            <Ring
              value={Math.round((100 * covered.length) / (topics.length || 1))}
            />
            <div>
              <h2>
                {!date
                  ? "Plan revision"
                  : days < 0
                    ? "Exam date passed"
                    : days === 0
                      ? "Exam today"
                      : days + " days left"}
              </h2>
              <p>
                {covered.length}/{topics.length} covered
              </p>
            </div>
          </div>
          {!topics.length ? (
            <p>Select your syllabus to see a revision checklist.</p>
          ) : (
            groups.map((g, i) => (
              <details key={i} open={i !== 2}>
                <summary>
                  {["Needs review", "Untested", "Completed"][i]} · {g.length}
                </summary>
                {g.map((t) => {
                  const first = topics.find(
                    (x) =>
                      x.id.startsWith(t.id.slice(0, 2)) &&
                      Number(x.id.slice(2)) < Number(t.id.slice(2)) &&
                      (!d.progress[x.id] || d.gaps.includes(x.id)),
                  );
                  return (
                    <button
                      className="row"
                      key={t.id}
                      onClick={() => lesson(i === 2 ? t.id : first?.id || t.id)}
                    >
                      {i === 2 ? "✓ " : ""}
                      {t.title}
                      {first && i !== 2 && (
                        <small>Start with {first.title}</small>
                      )}
                    </button>
                  );
                })}
              </details>
            ))
          )}
        </section>
      </div>
    </>
  );
}
