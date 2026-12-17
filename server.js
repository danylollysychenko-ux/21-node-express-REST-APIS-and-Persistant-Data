import express from "express";
import fs from "node:fs";
import { validateHeaderName } from "node:http";
import path from "node:path";

// we need a server to set up our routes:
const app = express();
const PORT = 3000;
const FILE_PATH = path.resolve("data", "students.json");

function loadStudents() {
  const contents = fs.readFileSync(FILE_PATH, "utf-8");
  return JSON.parse(contents);
}

function saveStudents(students) {
  const json = JSON.stringify(students, null, 4);
  fs.writeFileSync(FILE_PATH, json, "utf-8");
}

// add middleware - What middleware!?!
app.use(express.json());

// set up a basic endpoint:
app.get("/", (req, res) => {
  res.send("School API");
});

function validateStudentId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: "Invalid student ID" });
  }
  next();
}

app.get("/students/statistics", (req, res) => {
  const students = loadStudents();
  res.json({ "count of students": students.length });
});

//Route parameters:
app.get("/students/:id", validateStudentId, (req, res) => {
  const id = Number(req.params.id);
  const students = loadStudents();
  const student = students.find((s) => s.student_id === id);
  if (!student) {
    return res.status(404).json({ error: "Student not found" });
  }
  res.json(student);
});

//QUERY PARAMETERS
app.get("/students", (req, res) => {
  console.log(req.query);
  // destructure the query object:
  const { grade, last_name } = req.query;
  let students = loadStudents();
  if (grade) {
    const gradeNumber = Number(grade);
    students = students.filter((s) => s.grade_level === gradeNumber);
  }
  if (last_name) {
    students = students.filter(
      (s) => s.last_name.toLowerCase() === last_name.toLowerCase(),
    );
  }
  res.json(students);
});

//middleware
function validateStudent(req, res, next) {
  const { first_name, last_name, grade_level } = req.body ?? {};
  //validation:
  if (
    typeof first_name !== "string" ||
    first_name.trim() === "" ||
    typeof last_name !== "string" ||
    last_name.trim() === "" ||
    !Number.isInteger(grade_level) ||
    grade_level < 1 ||
    grade_level > 12
  ) {
    return res.status(400).json({ error: "Invalid student information" });
  }
  next();
}

//use POST to insert a record
app.post("/students", validateStudent, (req, res) => {
  const { first_name, last_name, grade_level } = req.body ?? {};
  const students = loadStudents();
  const studentIds = students.map((s) => s.student_id);
  const nextId = Math.max(...studentIds) + 1; // ... takes an array [1, 2, 3] makes them seperate 1, 2, 3
  const newStudent = {
    student_id: nextId,
    first_name: first_name.trim(),
    last_name: last_name.trim(),
    grade_level,
  };
  // add new students to our array
  students.push(newStudent);
  saveStudents(students);
  res.status(201).json(newStudent);
});

app.patch("/students/:id", validateStudentId, (req, res) => {
  const id = Number(req.params.id);
  const students = loadStudents();
  const student = students.find((s) => s.student_id === id);
  if (!student) {
    return res.status(404).json({ error: "Student not found" });
  }
  const { first_name, last_name, grade_level } = req.body ?? {};
  if (
    first_name === undefined &&
    last_name === undefined &&
    grade_level === undefined
  ) {
    return res.status(400).json({ error: "No valid fields provided" });
  }
  if (
    first_name !== undefined &&
    (typeof first_name !== "string" || first_name.trim() === "")
  ) {
    return res.status(400).json({ error: "Invalid first name" });
  }
  if (
    last_name !== undefined &&
    (typeof last_name !== "string" || last_name.trim() === "")
  ) {
    return res.status(400).json({ error: "Invalid last name" });
  }
  if (
    grade_level !== undefined &&
    (!Number.isInteger(grade_level) || grade_level < 1 || grade_level > 12)
  ) {
    return res.status(400).json({ error: "Invalid grade level" });
  }
  if (first_name !== undefined) student.first_name = first_name.trim();
  if (last_name !== undefined) student.last_name = last_name.trim();
  if (grade_level !== undefined) student.grade_level = grade_level;
  saveStudents(students);
  res.json(student);
});

app.delete("/students/:id", validateStudentId, (req, res) => {
  const id = Number(req.params.id);
  const students = loadStudents();
  const index = students.findIndex((s) => s.student_id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Student not found" });
  }
  const deletedStudent = students.splice(index, 1)[0];
  saveStudents(students);
  res.json({
    message: "Student deleted successfully",
    student: deletedStudent,
  });
});

// get our app listening on a port:
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
