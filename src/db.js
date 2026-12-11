import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

export function initDatabase(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL CHECK(role IN ('RECEPTION', 'DOCTOR', 'PATIENT')),
      crm TEXT,
      phone TEXT,
      google_linked INTEGER NOT NULL DEFAULT 1,
      two_fa_enabled INTEGER NOT NULL DEFAULT 1,
      lgpd_consent_at TEXT,
      lgpd_version TEXT DEFAULT 'v1.0-2026',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS emergency_profiles (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      blood_type TEXT NOT NULL,
      allergies TEXT NOT NULL,
      medications TEXT NOT NULL,
      emergency_contact TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER NOT NULL REFERENCES users(id),
      doctor_id INTEGER NOT NULL REFERENCES users(id),
      date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      modality TEXT NOT NULL CHECK(modality IN ('PRESENCIAL', 'MEET_RETORNO')),
      status TEXT NOT NULL DEFAULT 'AGENDADA' CHECK(status IN ('AGENDADA', 'CONCLUIDA', 'CANCELADA')),
      notes TEXT DEFAULT '',
      meet_link TEXT DEFAULT '',
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL
    );

    -- Risco R8: bloqueio fisico de conflito de horario por medico/data/hora
    CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_slot
      ON appointments(doctor_id, date, time_slot)
      WHERE status != 'CANCELADA';

    CREATE TABLE IF NOT EXISTS followups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_id INTEGER REFERENCES appointments(id),
      patient_id INTEGER NOT NULL REFERENCES users(id),
      doctor_id INTEGER NOT NULL REFERENCES users(id),
      has_fever INTEGER NOT NULL DEFAULT 0,
      severe_pain INTEGER NOT NULL DEFAULT 0,
      med_reaction INTEGER NOT NULL DEFAULT 0,
      exams_only INTEGER NOT NULL DEFAULT 0,
      symptoms_text TEXT NOT NULL,
      auto_triage TEXT NOT NULL CHECK(auto_triage IN ('CASO_SIMPLES', 'REQUER_PRESENCIAL')),
      doctor_decision TEXT NOT NULL DEFAULT 'PENDENTE' CHECK(doctor_decision IN ('PENDENTE', 'PRESENCIAL', 'MEET_SIMPLES')),
      meet_url TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      decided_at TEXT
    );

    CREATE TABLE IF NOT EXISTS prescriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_id INTEGER REFERENCES appointments(id),
      patient_id INTEGER NOT NULL REFERENCES users(id),
      doctor_id INTEGER NOT NULL REFERENCES users(id),
      medication TEXT NOT NULL,
      dosage TEXT NOT NULL,
      instructions TEXT NOT NULL,
      digital_signature_sha256 TEXT NOT NULL,
      signed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id INTEGER,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      details TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);

  const count = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (count === 0) {
    seedInitialData(db);
  }
  return db;
}

function seedInitialData(db) {
  const now = new Date().toISOString();
  const insUser = db.prepare(`
    INSERT INTO users (name, email, role, crm, phone, google_linked, two_fa_enabled, lgpd_consent_at, created_at)
    VALUES (?, ?, ?, ?, ?, 1, 1, ?, ?)
  `);

  const r1 = insUser.run('Recepção Clínica Lemos', 'recepcao@clinicalemos.com.br', 'RECEPTION', null, '(31) 3222-1000', now, now);
  const d1 = insUser.run('Dr. Carlos Lemos', 'dr.carlos@clinicalemos.com.br', 'DOCTOR', 'CRM-MG 48210', '(31) 99100-1100', now, now);
  const d2 = insUser.run('Dra. Ana Paula', 'dra.ana@clinicalemos.com.br', 'DOCTOR', 'CRM-MG 51904', '(31) 99200-2200', now, now);
  // Maria Silva starts WITH LGPD consent accepted for smooth demo; Joao Pedro starts WITHOUT consent to demonstrate LGPD modal if desired
  const p1 = insUser.run('Maria Silva', 'maria.paciente@email.com', 'PATIENT', null, '(31) 98888-4411', now, now);
  const p2 = insUser.run('João Pedro', 'joao.paciente@email.com', 'PATIENT', null, '(31) 98777-5522', null, now);

  const insEmg = db.prepare(`
    INSERT INTO emergency_profiles (user_id, blood_type, allergies, medications, emergency_contact, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insEmg.run(p1.lastInsertRowid, 'O+', 'Dipirona e Penicilina', 'Losartana 50mg (1x/dia)', 'Pedro Silva — (31) 99999-1111', now);
  insEmg.run(p2.lastInsertRowid, 'A-', 'Nenhuma conhecida', 'Nenhum uso contínuo', 'Carla Souza — (31) 98888-2222', now);

  const insAppt = db.prepare(`
    INSERT INTO appointments (patient_id, doctor_id, date, time_slot, modality, status, notes, meet_link, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const a1 = insAppt.run(p1.lastInsertRowid, d1.lastInsertRowid, '2026-12-11', '09:00', 'PRESENCIAL', 'CONCLUIDA', 'Consulta inicial — avaliação clínica e solicitação de exames de rotina', '', r1.lastInsertRowid, now);
  const a2 = insAppt.run(p1.lastInsertRowid, d1.lastInsertRowid, '2026-12-11', '14:00', 'PRESENCIAL', 'AGENDADA', 'Consulta presencial de acompanhamento', '', r1.lastInsertRowid, now);
  insAppt.run(p2.lastInsertRowid, d2.lastInsertRowid, '2026-12-12', '10:30', 'PRESENCIAL', 'AGENDADA', 'Avaliação cardiológica', '', r1.lastInsertRowid, now);

  const insFol = db.prepare(`
    INSERT INTO followups (appointment_id, patient_id, doctor_id, has_fever, severe_pain, med_reaction, exams_only, symptoms_text, auto_triage, doctor_decision, meet_url, created_at, decided_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insFol.run(
    a1.lastInsertRowid,
    p1.lastInsertRowid,
    d1.lastInsertRowid,
    0, 0, 0, 1,
    'Sem febre ou dor. Apenas resultado de hemograma pronto para conferência.',
    'CASO_SIMPLES',
    'PENDENTE',
    '',
    now,
    null
  );

  const signedAt = now;
  const med = 'Losartana Potássica 50 mg';
  const dos = '1 comprimido VO pela manhã por 30 dias';
  const sig = crypto.createHash('sha256').update(`${a1.lastInsertRowid}|CRM-MG 48210|${p1.lastInsertRowid}|${med}|${dos}|${signedAt}`).digest('hex');
  db.prepare(`
    INSERT INTO prescriptions (appointment_id, patient_id, doctor_id, medication, dosage, instructions, digital_signature_sha256, signed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(a1.lastInsertRowid, p1.lastInsertRowid, d1.lastInsertRowid, med, dos, 'Manter hidratação e aferir pressão arterial 2x por semana.', sig, signedAt);

  db.prepare(`
    INSERT INTO audit_logs (actor_id, actor_name, actor_role, action, target_type, target_id, details, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(r1.lastInsertRowid, 'Recepção Clínica Lemos', 'RECEPTION', 'SEED_SYSTEM', 'SYSTEM', 'virtualmed', 'Ambiente inicial Clínica Lemos configurado com LGPD e índice único de agenda', now);
}
