-- SQL Скрипт для добавления таблиц правил в Supabase

CREATE TABLE IF NOT EXISTS subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    complexity_level TEXT CHECK (complexity_level IN ('hard', 'medium', 'light'))
);

CREATE TABLE IF NOT EXISTS grade_complexity_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grade_range TEXT UNIQUE NOT NULL, -- e.g., "7-8", "9", "10-11"
    max_hard_lesson_idx INTEGER, -- После какого урока нельзя ставить 'hard'
    violation_level TEXT CHECK (violation_level IN ('critical', 'warning', 'info'))
);

CREATE TABLE IF NOT EXISTS conflict_solutions_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conflict_hash TEXT UNIQUE NOT NULL,
    resolution_json JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Seed Initial Data (используем ON CONFLICT DO NOTHING чтобы можно было запускать несколько раз)
INSERT INTO subjects (name, complexity_level) VALUES
('Алгебра', 'hard'),
('Геометрия', 'hard'),
('Математика', 'hard'),
('Физика', 'hard'),
('Химия', 'hard'),
('ҰБТ', 'hard'),
('Информатика', 'medium'),
('Биология', 'medium'),
('Английский язык', 'medium'),
('Казахский язык', 'medium'),
('Русский язык', 'medium'),
('История', 'light'),
('География', 'light'),
('Физкультура', 'light'),
('Музыка', 'light'),
('ИЗО', 'light'),
('Классный час', 'light')
ON CONFLICT (name) DO NOTHING;

INSERT INTO grade_complexity_rules (grade_range, max_hard_lesson_idx, violation_level) VALUES
('7-8', 4, 'critical'),
('9', 5, 'warning'),
('10-11', 99, 'info')
ON CONFLICT (grade_range) DO NOTHING;
