const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;

const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "assignments.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, "[]");

function readAssignments() {
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
}

function writeAssignments(assignments) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(assignments, null, 2));
}

app.get("/api/assignments", (req, res) => {
  res.json(readAssignments());
});

app.post("/api/assignments", (req, res) => {
  const assignments = readAssignments();

  const newAssignment = {
    id: Date.now(),
    subject: req.body.subject,
    title: req.body.title,
    dueDate: req.body.dueDate,
    importance: req.body.importance || "보통",
    memo: req.body.memo || "",
    submitted: false,
    createdAt: new Date().toLocaleString("ko-KR")
  };

  assignments.unshift(newAssignment);
  writeAssignments(assignments);

  res.json({ message: "과제 등록 완료", assignment: newAssignment });
});

app.put("/api/assignments/:id", (req, res) => {
  const id = Number(req.params.id);
  const assignments = readAssignments();
  const assignment = assignments.find(item => item.id === id);

  if (!assignment) {
    return res.status(404).json({ message: "과제를 찾을 수 없습니다." });
  }

  assignment.subject = req.body.subject;
  assignment.title = req.body.title;
  assignment.dueDate = req.body.dueDate;
  assignment.importance = req.body.importance;
  assignment.memo = req.body.memo || "";

  writeAssignments(assignments);

  res.json({ message: "과제 수정 완료", assignment });
});

app.put("/api/assignments/:id/toggle", (req, res) => {
  const id = Number(req.params.id);
  const assignments = readAssignments();
  const assignment = assignments.find(item => item.id === id);

  if (!assignment) {
    return res.status(404).json({ message: "과제를 찾을 수 없습니다." });
  }

  assignment.submitted = !assignment.submitted;
  writeAssignments(assignments);

  res.json({ message: "제출 상태 변경 완료", assignment });
});

app.delete("/api/assignments/:id", (req, res) => {
  const id = Number(req.params.id);
  const assignments = readAssignments().filter(item => item.id !== id);

  writeAssignments(assignments);

  res.json({ message: "과제 삭제 완료" });
});

app.get("/api/stats", (req, res) => {
  const assignments = readAssignments();
  const total = assignments.length;
  const submitted = assignments.filter(item => item.submitted).length;
  const notSubmitted = total - submitted;

  const urgent = assignments.filter(item => {
    const today = new Date();
    const due = new Date(item.dueDate);

    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);

    const day = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
    return !item.submitted && day >= 0 && day <= 3;
  }).length;

  const progress = total === 0 ? 0 : Math.round((submitted / total) * 100);

  res.json({ total, submitted, notSubmitted, urgent, progress });
});

app.listen(PORT, () => {
  console.log(`TaskMate 서버 실행 중: http://localhost:${PORT}`);
});
