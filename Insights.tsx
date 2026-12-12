import { useState } from "react";
import { Meter, Ring } from "./Study";
import type { ClassSummary } from "./main";

export function Insights({ data }: { data: ClassSummary }) {
  const { students, concepts, pathOrder, paths } = data;
  const ranked = [...concepts]
    .sort((a, b) => b.review - a.review || b.misconceptions - a.misconceptions)
    .filter((c) => c.review);
  const [focus, select] = useState(ranked[0]?.id || concepts[0].id);
  const [student, pick] = useState(students[0].name);
  const current = students.find((s) => s.name === student)!;
  const topic = concepts.find((c) => c.id === focus)!;
  const prereq = concepts.find((c) => c.id === topic.prerequisite);
  const n = students.length;
  const count = concepts.length;
  const rate = Math.round(
    (100 * students.reduce((sum, s) => sum + s.covered, 0)) / (n * count),
  );
  const names = (ids: string[]) =>
    concepts
      .filter((c) => ids.includes(c.id))
      .map((c) => c.title)
      .join(" · ") || "None";
  const affected = students.filter((s) => s.gaps.includes(focus));
  return (
    <>
      <div className="teacher-metrics">
        <div className="examhead">
          <Ring value={rate} />
          <div>
            <b>Class coverage</b>
            <small>{n} demo students</small>
          </div>
        </div>
        <div>
          <strong>{ranked.filter((c) => c.review >= 2).length}</strong>
          <small>Shared gaps · 2+ students</small>
        </div>
        <div>
          <strong>
            {students.filter((s) => s.covered * 2 < count).length} /{" "}
            {students.filter((s) => s.covered * 2 === count).length} /{" "}
            {students.filter((s) => s.covered * 2 > count).length}
          </strong>
          <small>Below / at / above 50% coverage</small>
        </div>
      </div>
      <div className="studygrid">
        <section className="panel">
          <div className="eyebrow">RECOMMENDED TEACHING PRIORITIES</div>
          <h2>Where to focus</h2>
          {!ranked.length && <p>No open reviews.</p>}
          {ranked.slice(0, 5).map((c) => (
            <button
              key={c.id}
              className="rank"
              aria-pressed={focus === c.id}
              onClick={() => select(c.id)}
            >
              <span>{c.title}</span>
              <b>
                {c.review}/{n}
              </b>
              <Meter value={c.review} max={n} />
            </button>
          ))}
        </section>
        <section className="panel spotlight" aria-live="polite">
          <div className="eyebrow">{paths[focus.slice(0, 2)].name}</div>
          <h2>{topic.title}</h2>
          <p>
            {topic.review} need review · {topic.covered} covered ·{" "}
            {topic.pending} unconfirmed
          </p>
          {prereq ? (
            <p>
              Check{" "}
              <button onClick={() => select(prereq.id)}>{prereq.title}</button>{" "}
              first. {prereq.covered} of {n} have covered this prerequisite.
            </p>
          ) : (
            <p>Foundation concept</p>
          )}
          <div className="pills">
            {affected.map((s) => (
              <button
                key={s.name}
                onClick={() => {
                  pick(s.name);
                  document.getElementById("roster")?.focus();
                }}
              >
                {s.name}
              </button>
            ))}
          </div>
          <h3>Confidence history</h3>
          <p>
            {topic.misconceptions} confident but incorrect · {topic.shaky}{" "}
            correct but unsure
          </p>
          <small>
            Distinct students per signal across all attempts. {topic.assessed}{" "}
            students assessed.
          </small>
        </section>
      </div>
      <section className="panel">
        <h2>Coverage by learning path</h2>
        <p>
          Each square represents one step in prerequisite order. Darker squares
          mean more students have covered it. Select a step to inspect it.
        </p>
        {pathOrder.map((k) => {
          const list = concepts.filter((c) => c.id.startsWith(k));
          const pct = Math.round(
            (100 * list.reduce((v, c) => v + c.covered, 0)) / (list.length * n),
          );
          return (
            <div className="heat" key={k}>
              <b>{paths[k].name}</b>
              <span>
                {pct}%<Meter value={pct} max={100} />
              </span>
              <div>
                {list.map((c) => (
                  <button
                    key={c.id}
                    aria-pressed={focus === c.id}
                    title={c.title}
                    aria-label={c.title + " " + c.covered + " covered"}
                    onClick={() => {
                      select(c.id);
                      document
                        .querySelector(".spotlight")
                        ?.scrollIntoView({ block: "center" });
                    }}
                    style={{
                      background:
                        "color-mix(in srgb,#193b32 " +
                        (100 * c.covered) / n +
                        "%,#edf2db)",
                      color: c.covered / n > 0.55 ? "white" : "#162921",
                    }}
                  >
                    {c.covered}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </section>
      <section className="panel">
        <div className="filterbar">
          <h2>Student progress</h2>
          <select
            aria-label="Student progress"
            id="roster"
            value={student}
            onChange={(e) => pick(e.target.value)}
          >
            {students.map((s) => (
              <option key={s.name}>{s.name}</option>
            ))}
          </select>
        </div>
        <p>
          {current.covered}/{count} covered · {current.review} open reviews
        </p>
        <Meter value={current.covered} max={count} />
        <p>Review · {names(current.gaps)}</p>
        <details>
          <summary>Covered concepts</summary>
          <p>{names(current.earned)}</p>
        </details>
      </section>
    </>
  );
}
