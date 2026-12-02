// server.js - connects the web pages to your MySQL database.
// Run:  npm install   then   node server.js   then open http://localhost:3000

require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");

// =====================================================================
// 1. SETTINGS - change these to match YOUR database
// =====================================================================
const DB = {
  host: "localhost",
  user: "root",
  password: process.env.DB_PASSWORD || "",     // put your MySQL password here (or set DB_PASSWORD)
  database: "clinic_db"                    // your database name
};
const PATIENTS_TABLE = "patients";             // your patient table name
const VISITS_TABLE = "visits";                 // your visit table name

// Column names in YOUR tables (left = what the pages use, right = your real column name)
const P = { id: "patient_id", name: "name", age: "age", gender: "gender", phone: "phone" };
const V = { patientId: "patient_id", date: "visit_date", doctor: "doctor", notes: "notes", remedies: "remedies" };
// =====================================================================

const pool = mysql.createPool({ ...DB, dateStrings: true });   // dateStrings: dates come back as 2026-12-01
const app = express();
app.use(express.json());
app.use(express.static(__dirname));                            // serves index.html, prescription.html, etc.

// The SELECT part that renames YOUR columns to the names the pages expect
const PATIENT_FIELDS =
  `p.\`${P.id}\` AS patient_id, p.\`${P.name}\` AS name, p.\`${P.age}\` AS age, ` +
  `p.\`${P.gender}\` AS gender, p.\`${P.phone}\` AS phone`;

// Small helper: if anything fails, send the error message back to the page
function route(handler) {
  return async function (req, res) {
    try { await handler(req, res); }
    catch (err) { console.error(err.message); res.status(500).json({ error: err.message }); }
  };
}

// ---- Test the connection: open http://localhost:3000/api/health ----
app.get("/api/health", route(async function (req, res) {
  const [rows] = await pool.query(`SELECT COUNT(*) AS total FROM \`${PATIENTS_TABLE}\``);
  res.json({ connected: true, database: DB.database, patients: rows[0].total });
}));

// ---- List / search patients ----
app.get("/api/patients", route(async function (req, res) {
  const like = "%" + (req.query.search || "") + "%";
  const [rows] = await pool.query(
    `SELECT ${PATIENT_FIELDS},
       (SELECT MAX(v.\`${V.date}\`) FROM \`${VISITS_TABLE}\` v WHERE v.\`${V.patientId}\` = p.\`${P.id}\`) AS last_visit
     FROM \`${PATIENTS_TABLE}\` p
     WHERE p.\`${P.name}\` LIKE ? OR p.\`${P.phone}\` LIKE ? OR p.\`${P.id}\` LIKE ?
     ORDER BY p.\`${P.id}\` DESC`,
    [like, like, like]
  );
  res.json(rows);
}));

// ---- Register a patient (makes an ID like P-2026-001) ----
app.post("/api/patients", route(async function (req, res) {
  const { name, age, gender, phone } = req.body;
  if (!name || !phone) return res.status(400).json({ error: "Name and phone are required" });

  const prefix = "P-" + new Date().getFullYear() + "-";
  const [last] = await pool.query(
    `SELECT \`${P.id}\` AS id FROM \`${PATIENTS_TABLE}\` WHERE \`${P.id}\` LIKE ? ORDER BY \`${P.id}\` DESC LIMIT 1`,
    [prefix + "%"]
  );
  const next = last.length ? parseInt(last[0].id.split("-")[2], 10) + 1 : 1;
  const patientId = prefix + String(next).padStart(3, "0");

  await pool.query(
    `INSERT INTO \`${PATIENTS_TABLE}\` (\`${P.id}\`, \`${P.name}\`, \`${P.age}\`, \`${P.gender}\`, \`${P.phone}\`) VALUES (?, ?, ?, ?, ?)`,
    [patientId, name, age, gender, phone]
  );
  res.json({ patientId: patientId });
}));

// ---- One patient + all their visits (newest first) ----
app.get("/api/patients/:id", route(async function (req, res) {
  const [patients] = await pool.query(
    `SELECT ${PATIENT_FIELDS} FROM \`${PATIENTS_TABLE}\` p WHERE p.\`${P.id}\` = ?`, [req.params.id]);
  if (patients.length === 0) return res.status(404).json({ error: "Patient not found" });

  const [visits] = await pool.query(
    `SELECT \`${V.date}\` AS visit_date, \`${V.doctor}\` AS doctor, \`${V.notes}\` AS notes, \`${V.remedies}\` AS remedies
     FROM \`${VISITS_TABLE}\` WHERE \`${V.patientId}\` = ? ORDER BY \`${V.date}\` DESC`,
    [req.params.id]
  );
  res.json({ patient: patients[0], visits: visits });
}));

// ---- Save a visit ----
app.post("/api/visits", route(async function (req, res) {
  const { patientId, visitDate, doctor, notes, remedies } = req.body;
  if (!patientId || !remedies) return res.status(400).json({ error: "Patient and remedies are required" });
  await pool.query(
    `INSERT INTO \`${VISITS_TABLE}\` (\`${V.patientId}\`, \`${V.date}\`, \`${V.doctor}\`, \`${V.notes}\`, \`${V.remedies}\`) VALUES (?, ?, ?, ?, ?)`,
    [patientId, visitDate, doctor, notes, remedies]
  );
  res.json({ ok: true });
}));

app.listen(3000, function () {
  console.log("Open http://localhost:3000");
  console.log("Check the database: http://localhost:3000/api/health");
});
