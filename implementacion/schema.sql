-- Schema inicial MySQL
CREATE DATABASE IF NOT EXISTS academia_ia
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE academia_ia;

-- 1. Cursos o módulos de la academia
CREATE TABLE courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  description VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Apuntes subidos (PDF o texto pegado del chat)
CREATE TABLE notes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  course_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  source_type ENUM('PDF', 'TEXT') NOT NULL,
  raw_text LONGTEXT NOT NULL,
  summary TEXT NULL,
  tags_json JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notes_course
    FOREIGN KEY (course_id) REFERENCES courses(id)
    ON DELETE CASCADE
);

-- 3. Evaluaciones generadas por IA (con control humano DRAFT -> APPROVED)
CREATE TABLE quizzes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  note_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  difficulty ENUM('BASIC', 'INTERMEDIATE', 'ADVANCED') NOT NULL DEFAULT 'INTERMEDIATE',
  status ENUM('DRAFT', 'APPROVED') NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  approved_at TIMESTAMP NULL,
  CONSTRAINT fk_quizzes_note
    FOREIGN KEY (note_id) REFERENCES notes(id)
    ON DELETE CASCADE
);

-- 4. Preguntas de cada evaluación
CREATE TABLE quiz_questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  quiz_id INT NOT NULL,
  question_type ENUM('MCQ', 'TF') NOT NULL,
  prompt TEXT NOT NULL,
  options_json JSON NULL,
  correct_answer VARCHAR(255) NOT NULL,
  justification TEXT NULL,
  order_index INT NOT NULL DEFAULT 1,
  CONSTRAINT fk_questions_quiz
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id)
    ON DELETE CASCADE
);

-- Dato inicial para pruebas rápidas
INSERT INTO courses (name, description)
VALUES ('Onboarding Técnico', 'Módulo base de ejemplo para la academia interna');