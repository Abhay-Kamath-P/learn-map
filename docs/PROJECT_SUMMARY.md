# Learn Map — DTL project summary

Learn Map is an adaptive Operating Systems study app for third-semester undergraduate students. We are building it to answer a question students face after getting a problem wrong: **Which concept should I study next, and how will I know when I understand it?**

## Why we built it

A student who draws an incorrect Round Robin Gantt chart might understand how to draw the chart but misunderstand which process runs next. Repeating the chart exercise can leave that earlier mistake hidden. Learn Map asks a simpler prerequisite question, uses the student's answers to recommend a specific lesson, and updates the learning path after a fresh reassessment.

## The student experience

| Feature | What the student can do |
| --- | --- |
| Study home | See all ten learning paths, saved coverage and the latest unresolved gap. Resume an unfinished assessment after leaving the app. |
| Topic planner | Search by topic, subtopic or alias such as “RR” or “page faults.” See the prerequisites and study order, or browse the available paths when a search has no match. |
| Pre-topic check | Take a roughly two-minute quiz before starting a topic and see which foundations need review. |
| Adaptive diagnostic | Start with a question about the selected goal. Each miss leads to a simpler prerequisite question. A correct follow-up or the start of the chain ends the search. The summary links the earliest missed concept to the student's actual answer. |
| Confidence and feedback | Choose **Sure** or **Unsure** before submitting. A confident mistake is flagged as a possible misconception. A correct guess is flagged as shaky understanding. The student sees their selected answer, an explanation and feedback specific to a wrong choice. |
| My path | Follow a connected, ordered list of prerequisites. Each concept opens its lesson and carries a text label such as **Covered**, **Study next**, **Review needed** or **Untested**. |
| Lessons, practice and reassessment | Read a lesson, work through an example and try three practice questions. A separate three-question reassessment marks the concept **Covered** at two or more correct answers and offers the next lesson. |
| Explain-it-back | Type an explanation, record audio or upload a recording. Edit the transcript and request feedback against the lesson rubric. Feedback identifies what was correct, what was missing, one correction and a follow-up question. A saved written draft can be retried if the AI service is unavailable. |
| Exam prep | Save an exam date and syllabus units. From seven days before the exam through exam day, see weak and untested concepts with direct lesson links. A coverage count shows how many selected units the catalog supports. |
| Demo profiles and accessibility | Sign in as one of 12 demo students. Aarav starts fresh, Ishaan has prerequisite progress, Maya has an unfinished quiz, Riya has a review gap and saved draft, and Ananya has an upcoming exam. Each profile saves and resets independently. The responsive interface supports keyboard controls, visible focus, reduced motion and status labels that work without color. |

## What students study

| Study order | Round Robin Scheduling | Page Replacement |
| --- | --- | --- |
| 1 | Process states | Logical pages and physical frames |
| 2 | I/O completion and dispatch | Page-table mapping |
| 3 | Ready-queue ordering | Demand paging and page faults |
| 4 | Preemption and time quantum | Replacement and reference-string tracing |
| 5 | Queue rotation with arrivals | FIFO and Belady’s anomaly |
| 6 | Gantt charts | Optimal replacement |
| 7 | Waiting, turnaround and response time | LRU and its approximation |
| 8 | Quantum trade-offs and comparison with FCFS | Comparing page-fault counts |

The eight additional paths cover FCFS and SJF Scheduling, Priority Scheduling, Process Synchronization, Deadlocks, Memory Allocation, Virtual Memory and Thrashing, File Systems, and Disk Scheduling. The catalog contains **80 lessons, 80 worked examples, 80 explain-it-back prompts with rubrics and 640 quiz questions**. The additional paths reuse worked scenarios across their question banks. Each subtopic has two diagnostic questions, three practice questions and three reassessment questions.

## Interactive labs

- **Round Robin Scheduling.** Step through CPU turns and watch the ready queue and Gantt chart change together. At the first quantum expiry, the display shows why the unfinished process moves behind the other ready processes.
- **Page Replacement.** Run the same reference string through FIFO, Optimal and LRU. Each step shows the requested page, frame contents, hit or fault, and any eviction. With the lab’s three initially empty frames, FIFO produces 10 faults, Optimal 7 and LRU 9.

Both labs offer **Step**, **Play/Pause** and **Replay** so a presenter can stop on a decision and ask the audience to predict the next state.

## How it works

React, TypeScript, Vite and Motion power the interface. Flask scores answers and traverses the prerequisites. SQLite stores the versioned catalog, quiz sessions, attempts, subtopic progress, exam settings and written drafts. The server checks prerequisite links for missing concepts and cycles, reveals one active question at a time, and records a retried submission only once.

Quizzes, labs, progress tracking and the presentation walkthrough run locally without credentials. Audio transcription and rubric-based AI feedback use a server-side OpenAI API key.

## Three-minute presentation

1. Start as Aarav and open the Round Robin diagnostic. Give a confident wrong answer about quantum expiry to trigger a ready-queue question.
2. Answer the prerequisite correctly. Show how that answer narrows the recommendation to **Preemption and time quantum**.
3. Open the recommended lesson and step through the CPU lab. Point out where the running process goes when its quantum expires.
4. Pass reassessment, show the **Covered** label and refresh to confirm that progress persists.
5. Open Page Replacement and switch eviction policies while keeping the reference string and frame count fixed.

The production build and this browser walkthrough were verified. Twelve backend tests and two simulation tests passed, covering the learning flow, saved progress, profile isolation, retry handling, exam dates, AI failure recovery and hand-traced simulation results.



