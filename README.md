# Learn Map

Learn Map helps a third-semester Operating Systems student trace a mistake back to its prerequisite, study that concept, then demonstrate understanding in a fresh reassessment. The React, TypeScript, Vite and Motion frontend runs against a Flask API and a local SQLite database.

## Run the presentation on Windows

Use Python 3.11+ and Node.js 24+ with npm. From the project folder in PowerShell, run the following once.

~~~powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
npm.cmd ci
npm.cmd run build
~~~

Start the app with the following commands. Keep this terminal open while presenting.

~~~powershell
$env:PORT = "5050"
.\.venv\Scripts\python.exe app.py
~~~

Open [Learn Map on this computer](http://127.0.0.1:5050) and sign in with a demo student. Flask serves the compiled frontend, fonts and illustrations locally. Student progress persists in learnmap.db across server restarts. Use **Sign out** to return to the sign-in page. The reset button restores the signed-in student's starting demo data.

| Student | Starting state | What to demonstrate |
| --- | --- | --- |
| Aarav | Fresh study map | Run the full diagnostic and reassessment walkthrough |
| Ishaan | 24 covered concepts across scheduling, paging and allocation | Show existing prerequisite progress in My path |
| Maya | 34 covered concepts across scheduling, paging and memory, plus an unfinished practice quiz | Select **Resume assessment** to continue at question two |
| Riya | 40 covered concepts, including synchronization and deadlock prerequisites, two review gaps, and a written draft | Open the recommended lesson, view the draft, and reassess |
| Ananya | 48 covered concepts, including storage and deadlock prerequisites, with an exam in three days at setup | Open the exam-week alert and follow a review link. Reset Ananya to restore the upcoming exam date |

Testers can choose **Create an account** and enter their name, username, optional email, password and password confirmation. Registration signs them in to their own study workspace. They can return using their username and password. Existing accounts use their original email as their username. Choose a unique password of at least eight characters. Registration has no email confirmation or password recovery.

**Sign in as demo student** opens the existing profile picker. Demo sign-in uses a profile choice and a browser session cookie. Anyone with access to the app can select a demo student. The password-free teacher dashboard only summarizes the demo class. Registered tester accounts and their study data stay separate.

Choose **Sign in as teacher** on the same screen to see coverage by concept and prerequisite, review gaps ranked by affected students, assessment participation, possible misconceptions, and progress by student. The dashboard uses saved class progress. The teacher sign-in is also password-free for the local demo. The 12 demo profiles start at 50% mean coverage, with six students below half, one at half, and five above half. When upgrading an existing database, seeded coverage fills in concepts without a recorded status. Existing results remain in place, so the dashboard reflects the actual class data. Reset Ananya to restore her upcoming exam if its demo date has passed.

For frontend development, start Flask on its default port 5000 in one terminal and run npm.cmd run dev in another. Open the URL printed by Vite. It proxies API requests to Flask.

## Three-minute presentation

1. **Find the gap.** Start as Aarav on Study home. Choose **Choose a goal**. Point out the selected Preemption and time quantum step. Select **Start diagnostic**. Select “The task runs until its burst finishes,” choose **Sure**, and submit. Show the possible misconception feedback and the name of the prerequisite the app will check next.
2. **Follow the prerequisite.** Continue to Ready-queue ordering. Choose **P**, choose Sure and submit. Open the results. The correct prerequisite answer stops the backward search. The original miss makes Preemption and time quantum the recommended lesson.
3. **Show the mechanism.** Open the recommended lesson. Press **Step** in the CPU lab. P1 runs for two milliseconds and returns behind P2 and P3. The ready queue and Gantt chart show the same scheduling event.
4. **Prove progress.** Start reassessment. The correct answers are **5 ticks**, **2, 2, 1**, and **Yes, it is the only eligible task**. Pick a confidence level with each answer. Two correct answers earn coverage. Select **See results** and **View my path** to show Covered. Refresh to demonstrate that the selected concept stays open. Study home now shows 1/80 covered.
5. **Compare policies.** Open Page Replacement and choose **Open lab**. Switch between FIFO, Optimal and LRU. The same reference string and three empty frames give the class a common comparison. Play to the end for 10, 7 and 9 faults respectively.

For a longer diagnostic, deliberately miss the ready-queue question. The next two dependencies are I/O completion and dispatch, then Process states. Topic planner also offers a short pre-topic check. In Exam prep, choose a date within the next seven days and select syllabus units to see linked review items. All ten topics are available as syllabus units.

### Teaching demonstration

Choose **Sign in as teacher**. Select Counting semaphores in the teaching priorities, then select an affected student to see their reviews. Each numbered square in the coverage grid shows how many demo students have covered that concept. Select one to inspect its prerequisite and confidence history. The detailed table opens below the roster.

Earned coverage persists across retakes. A failed retake opens a review flag until the student passes again, so the covered and review counts can overlap. Unconfirmed means neither covered nor flagged. A diagnostic or practice result alone cannot award coverage. Confidence signals count distinct students who have given that type of answer at least once.

The eight expanded paths have independent reassessment cases for their suggested fourth concept. Previously started quizzes retain their original question bank. Keep `transfer.py` with the Flask server.

## Optional AI features

Explain-it-back can save typed responses, record or accept uploaded audio, transcribe it into editable text, and evaluate the text against the selected lesson’s rubric. Only transcription and evaluation call an external AI provider. These actions send the submitted audio or text to the service.

The server supports **Gemini** (`GEMINI_API_KEY`, preferred when set) and **OpenAI** (`OPENAI_API_KEY`, fallback). For local runs, add `GEMINI_API_KEY=...` to a `.env` file in the project root (ignored by git) or set it in your shell before launching Flask. In PowerShell 7:

~~~powershell
$env:GEMINI_API_KEY = Read-Host "Gemini API key" -MaskInput
$env:PORT = "5050"
.\.venv\Scripts\python.exe app.py
~~~

Restart the server after changing its environment. Gemini uses `gemini-3.5-flash-lite` by default (configurable with `GEMINI_MODEL`) for both evaluation and audio transcription. OpenAI defaults to `gpt-4o-mini` (`OPENAI_MODEL`) and `whisper-1`. On Vercel, add `GEMINI_API_KEY` under **Project → Settings → Environment Variables** and redeploy. The browser needs microphone permission for recording. On an AI error the written draft stays in SQLite. Retry the same action when service is available. Quizzes, labs, progress and the presentation walkthrough run without external credentials.

## Deploy on Vercel with Neon

1. In Vercel, import the GitHub repository under your personal Hobby account. Use the repository root and leave the repository's Flask and build settings in effect.
2. From the Vercel Marketplace, add **Neon** on its **Free** plan. Connect it to the Learn Map project for Production. Use the default environment variable names so the connection is available as `DATABASE_URL`. Preview Branching can provide a separate database for preview deployments.
3. Redeploy after connecting the database, then open the Vercel URL. The first request initializes the database and seeds the 12 demo students. Sign in as a student, complete a quiz, refresh the page, and check the teacher dashboard to verify persistence.

Vercel serves the frontend and Flask API from the same origin. Local runs keep using SQLite when `DATABASE_URL` is unset. A new Neon database starts with demo data. Existing local progress stays in the local database. Keep `OPENAI_API_KEY` unset for a free demo. Student and teacher sign-in are password-free demo controls, so use synthetic data on a shared deployment.

See [Vercel's Flask guide](https://vercel.com/docs/frameworks/backend/flask) and [Neon's Vercel integration guide](https://neon.com/docs/guides/vercel-managed-integration).

## Content, scoring and checks

catalog.json defines the ten selectable paths. rr.json, pages.json and curriculum.txt seed catalog version 2. Each of the 80 subtopics has a lesson, worked example, explain-it-back rubric and eight questions in diagnostic, practice and reassessment order. Flask reveals only the current question before submission. It validates the prerequisite graph at startup and records each response and progress change in a single transaction. A session and question token identify a retry.

~~~powershell
.\.venv\Scripts\python.exe -m unittest -v
node --test simulations.test.mjs
npm.cmd run build
~~~

The backend tests use temporary databases. They exercise diagnostic stopping rules, confidence flags, retries, resume, profile isolation, reassessment thresholds, exam dates, rubric-service failure and recovery, and seed validation. Simulation tests compare engine outputs with hand-traced CPU turns, queue order, frames, eviction decisions and fault totals.


