import tempfile
import unittest
from datetime import date,timedelta
from pathlib import Path
from unittest.mock import patch
from app import CASES, transfer_question,app,db,init,TOPICS,PATHS,alert,validate

class StudyTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        app.config.update(DATABASE_URL=None,DB=str(Path(self.temp.name)/"study.db"),TESTING=True)
        init()
        self.client=app.test_client()
        self.client.post("/api/login",json={"student":"Aarav"})
    def start(self,key="rr4",mode="diagnostic"):
        return self.client.post("/api/Aarav/start",json=dict(topic=key,mode=mode)).get_json()
    def submit(self,s,right,confidence="Sure"):
        key,index=s["question"]["token"].split("-")
        q=transfer_question(key,int(index)) if s["mode"]=="reassessment" and key in CASES else TOPICS[key]["questions"][int(index)]
        choice=q["answer"] if right else (q["answer"]+1)%len(q["options"])
        payload=dict(id=s["id"],token=s["question"]["token"],choice=choice,confidence=confidence)
        return self.client.post("/api/Aarav/answer",json=payload).get_json()
    def test_branch_and_stop(self):
        s=self.submit(self.start(),False)
        self.assertEqual(s["question"]["subtopic"],"rr3")
        self.assertEqual(s["history"][0]["flag"],"Possible misconception")
        s=self.submit(s,True,"Unsure")
        self.assertTrue(s["done"])
        self.assertEqual(s["history"][-1]["flag"],"Shaky understanding")
        self.assertEqual(s["recommend"],"rr4")
        self.assertTrue(self.submit(self.start(),True)["done"])
    def test_root_stop(self):
        s=self.start()
        for i in range(4): s=self.submit(s,False)
        self.assertEqual(s["recommend"],"rr1")
        self.assertTrue(s["done"])
    def test_retry_and_resume(self):
        s=self.start()
        self.assertEqual(self.submit(s,False),self.submit(s,False))
        active=self.client.get("/api/Aarav").json["active"]
        self.assertEqual(len(active["history"]),1)
        self.assertNotIn("answer",active["question"])
        self.assertNotIn("questions",self.client.get("/api/Aarav").json["topics"][0])
    def test_reassessment_and_isolation(self):
        self.submit(self.start(),False)
        s=self.start(mode="reassessment")
        for right in [True,False,True]: s=self.submit(s,right)
        self.assertEqual(self.client.get("/api/Aarav").json["progress"]["rr4"],"Covered")
        self.assertNotIn("rr4",self.client.get("/api/Aarav").json["gaps"])
        sam=app.test_client()
        sam.post("/api/login",json={"student":"Ishaan"})
        self.assertNotIn("rr4",sam.get("/api/Ishaan").json["progress"])
        self.assertEqual(sam.post("/api/Ishaan/answer",json=dict(id=s["id"])).status_code,404)
        self.client.post("/api/Aarav/reset",json={})
        self.assertFalse(self.client.get("/api/Aarav").json["progress"])
    def test_failed_reassessment(self):
        s=self.start(mode="reassessment")
        for right in [True,False,False]: s=self.submit(s,right)
        self.assertEqual(self.client.get("/api/Aarav").json["progress"]["rr4"],"Review needed")
    def test_review_after_retake(self):
        for index, passed in enumerate((True,False,True)):
            s=self.start(mode="reassessment")
            for _ in range(3):
                s=self.submit(s,passed)
            self.assertEqual(s["passed"],passed)
            self.assertEqual(s["newCoverage"],index==0)
            d=self.client.get("/api/Aarav").json
            self.assertEqual(d["progress"]["rr4"],"Covered")
            self.assertEqual("rr4" in d["gaps"],not passed)
            self.assertEqual(self.client.get("/api/Aarav/session/"+s["id"]).json,s)
            teacher=app.test_client()
            teacher.post("/api/teacher/login",json={})
            stats=teacher.get("/api/teacher/summary").json
            rr=next(c for c in stats["concepts"] if c["id"]=="rr4")
            self.assertEqual(rr["review"],int(not passed))
            self.assertEqual(rr["pending"],12-rr["covered"])

    def test_earliest_precheck(self):
        s=self.start(mode="precheck")
        for _ in range(3):
            s=self.submit(s,False)
        self.assertEqual(s["recommend"],"rr1")
        self.assertEqual(self.client.get("/api/Aarav").json["gaps"][-1],"rr1")

    def test_exam_window(self):
        today=date(2026,11,25)
        for days,expected in [(-1,False),(0,True),(1,True),(7,True),(8,False)]:
            self.assertEqual(alert({"date":str(today+timedelta(days=days))},today),expected)
    def test_ai_failure_and_retry(self):
        import os
        from io import BytesIO
        from types import SimpleNamespace
        self.client.post("/api/Aarav/draft/rr2",json={"text":"I/O completion makes the process ready."})
        with patch.dict(os.environ,{"GEMINI_API_KEY":"","OPENAI_API_KEY":""}):
            with patch("openai.OpenAI",side_effect=RuntimeError()):
                self.assertEqual(self.client.post("/api/Aarav/ai/rr2/evaluate",json={}).status_code,503)
            self.assertIn("rr2",self.client.get("/api/Aarav").json["drafts"])
            with patch("openai.OpenAI") as client:
                client.return_value.chat.completions.create.return_value.choices=[SimpleNamespace(message=SimpleNamespace(content='{"correct":"state","missing":"dispatch","correction":"ready","followup":"When can it run?"}'))]
                self.assertEqual(self.client.post("/api/Aarav/ai/rr2/evaluate",json={}).status_code,200)
        with patch.dict(os.environ,{"GEMINI_API_KEY":"test-key","OPENAI_API_KEY":""}):
            self.assertTrue(self.client.get("/api/Aarav").json["aiEnabled"])
            with patch("google.genai.Client",side_effect=RuntimeError()):
                self.assertEqual(self.client.post("/api/Aarav/ai/rr2/evaluate",json={}).status_code,503)
            with patch("google.genai.Client") as client:
                client.return_value.models.generate_content.return_value=SimpleNamespace(text='{"correct":"state","missing":"dispatch","correction":"ready","followup":"When can it run?"}')
                response=self.client.post("/api/Aarav/ai/rr2/evaluate",json={})
                self.assertEqual(response.status_code,200)
                self.assertEqual(response.json["correct"],"state")
                client.return_value.models.generate_content.return_value=SimpleNamespace(text="A process moves to ready.")
                response=self.client.post("/api/Aarav/ai/rr2/transcribe",data={"audio":(BytesIO(b"fake"),"clip.webm","audio/webm")},content_type="multipart/form-data")
                self.assertEqual(response.status_code,200)
                self.assertEqual(response.json["text"],"A process moves to ready.")
    def test_graph_and_bank(self):
        for links in [{"a":{"prereq":"missing"}},{"a":{"prereq":"b"},"b":{"prereq":"a"}}]:
            with self.assertRaises(ValueError): validate(links)
        self.assertEqual(len(TOPICS),80)
        for t in TOPICS.values():
            self.assertEqual(len(t["questions"]),8)
            for q in t["questions"]:
                self.assertEqual(len(q["feedback"]),len(q["options"]))
                self.assertIn(q["answer"],range(len(q["options"])))
    def test_each_path_selectable_and_assessable(self):
        home=self.client.get("/api/Aarav").json
        self.assertEqual(len(home["paths"]),10)
        self.assertEqual(set(home["pathOrder"]),set(PATHS))
        for path in home["pathOrder"]:
            topics=[t for t in home["topics"] if t["id"].startswith(path)]
            self.assertEqual(len(topics),8)
            for index, topic in enumerate(topics):
                self.assertEqual(topic["prereq"], topics[index-1]["id"] if index else None)
            goal=topics[3]["id"]
            session=self.submit(self.start(goal),False)
            self.assertEqual(session["question"]["subtopic"],topics[2]["id"])
            self.assertTrue(self.submit(session,True)["done"])
            for mode in ("precheck","practice","reassessment"):
                session=self.start(goal,mode)
                for _ in range(3):
                    session=self.submit(session,True)
                self.assertTrue(session["done"])
        self.assertEqual(len(self.client.get("/api/Aarav").json["progress"]),10)
        response=self.client.post("/api/Aarav/exam",json={"date":str(date.today()),"units":home["pathOrder"]})
        self.assertEqual(response.status_code,200)
        self.assertTrue(self.client.get("/api/Aarav").json["alert"])

    def test_demo_sign_in_seeds_and_logout(self):
        visitor=app.test_client()
        self.assertEqual(visitor.get("/api/Aarav").status_code,401)
        self.assertEqual(visitor.post("/api/login",json={"student":"Unknown"}).status_code,400)
        self.assertEqual(len(visitor.get("/api/auth").json["students"]),12)
        self.assertEqual(visitor.post("/api/login",json={"student":"Maya"}).status_code,200)
        self.assertEqual(visitor.get("/api/auth").json["student"],"Maya")
        self.assertEqual(visitor.post("/api/Aarav/reset",json={}).status_code,403)
        maya=visitor.get("/api/Maya").json
        self.assertEqual(len(maya["progress"]),34)
        self.assertEqual(len(maya["active"]["history"]),1)
        visitor.post("/api/Maya/reset",json={})
        resumed=visitor.get("/api/Maya").json["active"]
        self.assertEqual(len(resumed["history"]),1)
        self.assertNotEqual(resumed["id"],maya["active"]["id"])
        visitor.post("/api/login",json={"student":"Riya"})
        riya=visitor.get("/api/Riya").json
        self.assertEqual(riya["gaps"][-1],"sy4")
        self.assertIn("sy4",riya["drafts"])
        visitor.post("/api/login",json={"student":"Ananya"})
        jordan=visitor.get("/api/Ananya").json
        self.assertTrue(jordan["alert"])
        self.assertEqual(jordan["exam"]["units"],["fs","ds","dl"])
        visitor.post("/api/logout",json={})
        self.assertIsNone(visitor.get("/api/auth").json["student"])
        self.assertEqual(visitor.get("/api/Ananya").status_code,401)

    def test_rename_preserves_drafts_and_assessments(self):
        assessment=self.submit(self.start(mode="practice"),True)
        self.client.post("/api/Aarav/draft/rr2",json={"text":"Saved before rename"})
        with self.client.session_transaction() as cookie:
            cookie["student"]="Alex"
        with app.app_context(), db() as connection:
            connection.execute("UPDATE profiles SET name='Alex' WHERE name='Aarav'")
            connection.execute("UPDATE sessions SET profile='Alex' WHERE profile='Aarav'")
        init()
        self.assertEqual(self.client.get("/api/auth").json["student"],"Aarav")
        data=self.client.get("/api/Aarav").json
        self.assertEqual(data["drafts"]["rr2"],"Saved before rename")
        self.assertEqual(data["active"]["id"],assessment["id"])
        self.assertEqual(len(self.submit(data["active"],True)["history"]),2)

    def test_teacher_counts_distinct_students_and_respects_roles(self):
        self.assertEqual(self.client.get("/api/teacher/summary").status_code,403)
        for _ in range(2):
            self.submit(self.start(),False)
        teacher=app.test_client()
        self.assertEqual(teacher.get("/api/teacher/summary").status_code,403)
        teacher.post("/api/teacher/login",json={})
        self.assertTrue(teacher.get("/api/auth").json["teacher"])
        self.assertEqual(teacher.get("/api/Aarav").status_code,401)
        summary=teacher.get("/api/teacher/summary").json
        self.assertEqual(len(summary["students"]),12)
        self.assertEqual(len(summary["concepts"]),80)
        coverage=[item["covered"] for item in summary["students"]]
        self.assertEqual(sum(coverage),480)
        self.assertEqual(sum(count<40 for count in coverage),6)
        self.assertEqual(sum(count==40 for count in coverage),1)
        self.assertEqual(sum(count>40 for count in coverage),5)
        concepts={item["id"]:item for item in summary["concepts"]}
        self.assertEqual(concepts["rr4"]["prerequisite"],"rr3")
        self.assertEqual(concepts["rr4"]["assessed"],1)
        self.assertEqual(concepts["rr4"]["misconceptions"],1)
        self.assertEqual(concepts["rr4"]["review"],1)
        self.assertEqual(concepts["dl4"]["review"],3)
        self.assertEqual(concepts["pg1"]["covered"],8)
        self.assertNotIn("drafts",summary)
        self.client.post("/api/Aarav/reset",json={})
        concepts={item["id"]:item for item in teacher.get("/api/teacher/summary").json["concepts"]}
        self.assertEqual(concepts["rr4"]["misconceptions"],0)
        teacher.post("/api/logout",json={})
        self.assertEqual(teacher.get("/api/teacher/summary").status_code,403)

    def test_tester_registration_login_and_isolation(self):
        tester=app.test_client()
        form=dict(name="Aarav",username="Tester",password="demo-password",confirmPassword="demo-password")
        self.assertEqual(tester.post("/api/register",json={**form,"confirmPassword":"mismatch"}).status_code,400)
        self.assertEqual(tester.post("/api/register",json={**form,"email":"invalid"}).status_code,400)
        response=tester.post("/api/register",json=form)
        self.assertEqual(response.status_code,201)
        user=response.json["student"]
        self.assertNotEqual(user,"Aarav")
        self.assertEqual(tester.get("/api/auth").json["accountName"],"Aarav")
        self.assertEqual(tester.get(f"/api/{user}").json["progress"],{})
        self.assertEqual(tester.get("/api/Aarav").status_code,403)
        self.assertEqual(tester.post(f"/api/{user}/reset",json={}).status_code,403)
        self.assertEqual(tester.post(f"/api/{user}/draft/rr1",json={"text":"My study draft"}).status_code,200)
        tester.post("/api/logout",json={})
        self.assertEqual(tester.get(f"/api/{user}").status_code,401)
        self.assertEqual(tester.post("/api/account/login",json={"username":"Tester","password":"wrong-password"}).status_code,401)
        self.assertEqual(tester.post("/api/register",json={**form,"username":"TESTER"}).status_code,409)
        self.assertEqual(tester.post("/api/account/login",json={"username":"tester","password":form["password"]}).json["student"],user)
        self.assertEqual(tester.get(f"/api/{user}").json["drafts"]["rr1"],"My study draft")
        self.assertEqual(self.client.get(f"/api/{user}").status_code,403)
        tester.post("/api/teacher/login",json={})
        self.assertEqual(len(tester.get("/api/teacher/summary").json["students"]),12)
        self.assertEqual(tester.get(f"/api/{user}").status_code,401)
        with app.app_context():
            account=db().execute("SELECT password_hash FROM accounts WHERE profile=?",(user,)).fetchone()
            self.assertTrue(account["password_hash"].startswith("scrypt:"))
            self.assertNotIn(form["password"],account["password_hash"])
            self.assertEqual(db().execute("SELECT COUNT(*) AS count FROM profiles").fetchone()["count"],24)

if __name__=="__main__": unittest.main()
