-- Run this ONLY if you do not already have tables. (Your existing data is not touched.)
CREATE DATABASE IF NOT EXISTS yaseen_clinic;
USE yaseen_clinic;

CREATE TABLE IF NOT EXISTS patients (
  patient_id VARCHAR(20) PRIMARY KEY,      -- like P-2026-001
  name       VARCHAR(100) NOT NULL,
  age        INT,
  gender     VARCHAR(10),
  phone      VARCHAR(15)
);

CREATE TABLE IF NOT EXISTS visits (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  patient_id VARCHAR(20) NOT NULL,
  visit_date DATE,
  doctor     VARCHAR(100),
  notes      TEXT,
  remedies   TEXT
);
