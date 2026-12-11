import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { initDatabase } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1_000_000) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!data.trim()) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error('JSON invalido'));
      }
    });
    req.on('error', reject);
  });
}

export function createApp({ dbPath } = {}) {
  const resolvedDb = dbPath || process.env.DB_PATH || path.resolve(__dirname, '..', 'data', 'virtualmed.db');
  const db = initDatabase(resolvedDb);
  const challenges = new Map(); // challengeId -> { userId, code, expiresAt }
  const sessions = new Map(); // token -> userId

  function logAudit(actor, action, targetType, targetId, details = '') {
    db.prepare(`
      INSERT INTO audit_logs (actor_id, actor_name, actor_role, action, target_type, target_id, details, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      actor?.id ?? null,
      actor?.name ?? 'Sistema',
      actor?.role ?? 'SYSTEM',
      action,
      targetType,
      String(targetId),
      details,
      new Date().toISOString()
    );
  }

  function getAuthUser(req) {
    const token = req.headers['x-session-token'];
    if (!token || !sessions.has(token)) return null;
    const userId = sessions.get(token);
    return db.prepare('SELECT id, name, email, role, crm, phone, google_linked, two_fa_enabled, lgpd_consent_at, lgpd_version FROM users WHERE id = ?').get(userId) || null;
  }

  const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;

    try {
      if (pathname.startsWith('/api/')) {
        // Public health check
        if (req.method === 'GET' && pathname === '/api/health') {
          return sendJson(res, 200, { ok: true, service: 'Virtual Med GPS', lgpd: 'Lei 13.709/2018' });
        }

        // Auth Step 1: start Google + 2FA challenge
        if (req.method === 'POST' && pathname === '/api/auth/start') {
          const { email } = await readJsonBody(req);
          if (!email) return sendJson(res, 400, { error: 'Informe o e-mail para autenticar.' });
          const user = db.prepare('SELECT id, name, email, role FROM users WHERE LOWER(email) = LOWER(?)').get(String(email).trim());
          if (!user) return sendJson(res, 404, { error: 'Usuário não encontrado na Clínica Lemos.' });
          const challengeId = crypto.randomUUID();
          const code = String(crypto.randomInt(100000, 999999));
          challenges.set(challengeId, { userId: user.id, code, expiresAt: Date.now() + 5 * 60_000 });
          return sendJson(res, 200, {
            challengeId,
            user: { name: user.name, email: user.email, role: user.role },
            demoCode: code,
            note: 'Modo demonstracao: codigo 2FA exibido na tela. Em producao usa Google OAuth + TOTP real.',
          });
        }

        // Auth Step 2: verify 2FA
        if (req.method === 'POST' && pathname === '/api/auth/verify-2fa') {
          const { challengeId, code } = await readJsonBody(req);
          const ch = challenges.get(challengeId);
          if (!ch || Date.now() > ch.expiresAt) {
            return sendJson(res, 401, { error: 'Desafio 2FA expirado ou inválido.' });
          }
          if (String(code).trim() !== ch.code) {
            return sendJson(res, 401, { error: 'Código 2FA incorreto.' });
          }
          challenges.delete(challengeId);
          const token = crypto.randomUUID();
          sessions.set(token, ch.userId);
          const user = db.prepare('SELECT id, name, email, role, crm, phone, google_linked, two_fa_enabled, lgpd_consent_at, lgpd_version FROM users WHERE id = ?').get(ch.userId);
          logAudit(user, 'LOGIN_GOOGLE_2FA', 'USER', user.id, `Login autenticado com 2FA (${user.role})`);
          return sendJson(res, 200, { token, user });
        }

        // Auth required below
        const user = getAuthUser(req);
        if (!user) {
          return sendJson(res, 401, { error: 'Sessão não autenticada. Faça login com 2FA.' });
        }

        if (req.method === 'GET' && pathname === '/api/me') {
          return sendJson(res, 200, { user });
        }

        if (req.method === 'POST' && pathname === '/api/lgpd/consent') {
          const now = new Date().toISOString();
          db.prepare('UPDATE users SET lgpd_consent_at = ? WHERE id = ?').run(now, user.id);
          const updated = db.prepare('SELECT id, name, email, role, crm, phone, google_linked, two_fa_enabled, lgpd_consent_at, lgpd_version FROM users WHERE id = ?').get(user.id);
          logAudit(updated, 'LGPD_CONSENT_ACCEPTED', 'USER', user.id, `Termo LGPD ${updated.lgpd_version} aceito em ${now}`);
          return sendJson(res, 200, { user: updated });
        }

        if (req.method === 'GET' && pathname === '/api/doctors') {
          const doctors = db.prepare("SELECT id, name, email, crm FROM users WHERE role = 'DOCTOR' ORDER BY name").all();
          return sendJson(res, 200, { doctors });
        }

        if (req.method === 'GET' && pathname === '/api/patients') {
          if (user.role === 'PATIENT') {
            const self = db.prepare('SELECT id, name, email, phone, lgpd_consent_at FROM users WHERE id = ?').all(user.id);
            return sendJson(res, 200, { patients: self });
          }
          const patients = db.prepare("SELECT id, name, email, phone, lgpd_consent_at FROM users WHERE role = 'PATIENT' ORDER BY name").all();
          return sendJson(res, 200, { patients });
        }

        if (req.method === 'POST' && pathname === '/api/patients') {
          if (user.role !== 'RECEPTION') {
            return sendJson(res, 403, { error: 'Apenas a recepção pode cadastrar novos pacientes.' });
          }
          const { name, email, phone, bloodType = 'Não informado', allergies = 'Nenhuma conhecida', medications = 'Nenhum', emergencyContact = '-' } = await readJsonBody(req);
          if (!name || !email) return sendJson(res, 400, { error: 'Nome e e-mail do paciente são obrigatórios.' });
          const now = new Date().toISOString();
          try {
            const info = db.prepare(`
              INSERT INTO users (name, email, role, phone, google_linked, two_fa_enabled, lgpd_consent_at, created_at)
              VALUES (?, ?, 'PATIENT', ?, 1, 1, NULL, ?)
            `).run(String(name).trim(), String(email).trim(), String(phone || ''), now);
            db.prepare(`
              INSERT INTO emergency_profiles (user_id, blood_type, allergies, medications, emergency_contact, updated_at)
              VALUES (?, ?, ?, ?, ?, ?)
            `).run(info.lastInsertRowid, bloodType, allergies, medications, emergencyContact, now);
            logAudit(user, 'CREATE_PATIENT', 'PATIENT', info.lastInsertRowid, `Paciente cadastrado: ${name}`);
            return sendJson(res, 201, { id: Number(info.lastInsertRowid), name, email });
          } catch (e) {
            if (String(e.message).includes('UNIQUE')) {
              return sendJson(res, 409, { error: 'Já existe usuário cadastrado com este e-mail.' });
            }
            throw e;
          }
        }

        // Emergency profile
        const emgMatch = pathname.match(/^\/api\/emergency\/(\d+)$/);
        if (emgMatch) {
          const patientId = Number(emgMatch[1]);
          if (user.role === 'PATIENT' && user.id !== patientId) {
            return sendJson(res, 403, { error: 'Paciente só pode acessar o próprio painel de emergência.' });
          }
          if (req.method === 'GET') {
            const profile = db.prepare(`
              SELECT e.*, u.name AS patient_name, u.phone AS patient_phone
              FROM emergency_profiles e JOIN users u ON u.id = e.user_id
              WHERE e.user_id = ?
            `).get(patientId);
            if (!profile) return sendJson(res, 404, { error: 'Ficha de emergência não encontrada.' });
            logAudit(user, 'VIEW_EMERGENCY_PROFILE', 'EMERGENCY', patientId, `Acesso ao painel de emergência de ${profile.patient_name}`);
            return sendJson(res, 200, { profile });
          }
          if (req.method === 'PUT') {
            const { blood_type, allergies, medications, emergency_contact } = await readJsonBody(req);
            const now = new Date().toISOString();
            db.prepare(`
              UPDATE emergency_profiles
              SET blood_type = ?, allergies = ?, medications = ?, emergency_contact = ?, updated_at = ?
              WHERE user_id = ?
            `).run(blood_type || 'Não informado', allergies || 'Nenhuma', medications || 'Nenhum', emergency_contact || '-', now, patientId);
            logAudit(user, 'UPDATE_EMERGENCY_PROFILE', 'EMERGENCY', patientId, 'Dados de emergência atualizados');
            const updated = db.prepare('SELECT * FROM emergency_profiles WHERE user_id = ?').get(patientId);
            return sendJson(res, 200, { profile: updated });
          }
        }

        // Appointments (Agenda sem conflito)
        if (req.method === 'GET' && pathname === '/api/appointments') {
          let sql = `
            SELECT a.*, p.name AS patient_name, d.name AS doctor_name, d.crm AS doctor_crm
            FROM appointments a
            JOIN users p ON p.id = a.patient_id
            JOIN users d ON d.id = a.doctor_id
          `;
          const params = [];
          if (user.role === 'PATIENT') {
            sql += ' WHERE a.patient_id = ?';
            params.push(user.id);
          } else if (user.role === 'DOCTOR') {
            sql += ' WHERE a.doctor_id = ?';
            params.push(user.id);
          }
          sql += ' ORDER BY a.date DESC, a.time_slot ASC';
          const appointments = db.prepare(sql).all(...params);
          return sendJson(res, 200, { appointments });
        }

        if (req.method === 'POST' && pathname === '/api/appointments') {
          const body = await readJsonBody(req);
          const patientId = user.role === 'PATIENT' ? user.id : Number(body.patient_id);
          const doctorId = user.role === 'DOCTOR' ? user.id : Number(body.doctor_id);
          const date = String(body.date || '').trim();
          const timeSlot = String(body.time_slot || '').trim();
          const modality = body.modality === 'MEET_RETORNO' ? 'MEET_RETORNO' : 'PRESENCIAL';
          const notes = String(body.notes || '').trim();

          if (!patientId || !doctorId || !date || !timeSlot) {
            return sendJson(res, 400, { error: 'Paciente, médico, data e horário são obrigatórios.' });
          }

          const now = new Date().toISOString();
          try {
            const info = db.prepare(`
              INSERT INTO appointments (patient_id, doctor_id, date, time_slot, modality, status, notes, meet_link, created_by, created_at)
              VALUES (?, ?, ?, ?, ?, 'AGENDADA', ?, '', ?, ?)
            `).run(patientId, doctorId, date, timeSlot, modality, notes, user.id, now);
            const created = db.prepare(`
              SELECT a.*, p.name AS patient_name, d.name AS doctor_name
              FROM appointments a JOIN users p ON p.id = a.patient_id JOIN users d ON d.id = a.doctor_id
              WHERE a.id = ?
            `).get(info.lastInsertRowid);
            logAudit(user, 'CREATE_APPOINTMENT', 'APPOINTMENT', info.lastInsertRowid, `${date} ${timeSlot} — ${created.doctor_name} / ${created.patient_name}`);
            return sendJson(res, 201, { appointment: created });
          } catch (e) {
            if (String(e.message).includes('UNIQUE')) {
              logAudit(user, 'SLOT_CONFLICT_BLOCKED', 'APPOINTMENT', `${doctorId}@${date}_${timeSlot}`, 'Tentativa de marcação duplicada bloqueada pelo banco');
              return sendJson(res, 409, { error: `Conflito de horário bloqueado: este médico já possui consulta em ${date} às ${timeSlot}.` });
            }
            throw e;
          }
        }

        const apptStatusMatch = pathname.match(/^\/api\/appointments\/(\d+)\/status$/);
        if (req.method === 'PATCH' && apptStatusMatch) {
          const id = Number(apptStatusMatch[1]);
          const { status } = await readJsonBody(req);
          if (!['AGENDADA', 'CONCLUIDA', 'CANCELADA'].includes(status)) {
            return sendJson(res, 400, { error: 'Status inválido.' });
          }
          const existing = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
          if (!existing) return sendJson(res, 404, { error: 'Consulta não encontrada.' });
          if (user.role === 'PATIENT' && existing.patient_id !== user.id) {
            return sendJson(res, 403, { error: 'Sem permissão para alterar consulta de outro paciente.' });
          }
          db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(status, id);
          logAudit(user, 'UPDATE_APPOINTMENT_STATUS', 'APPOINTMENT', id, `Status alterado para ${status}`);
          return sendJson(res, 200, { ok: true, id, status });
        }

        // Follow-ups (Retorno Protocolado + Meet restrito a caso simples)
        if (req.method === 'GET' && pathname === '/api/followups') {
          let sql = `
            SELECT f.*, p.name AS patient_name, d.name AS doctor_name
            FROM followups f
            JOIN users p ON p.id = f.patient_id
            JOIN users d ON d.id = f.doctor_id
          `;
          const params = [];
          if (user.role === 'PATIENT') {
            sql += ' WHERE f.patient_id = ?';
            params.push(user.id);
          } else if (user.role === 'DOCTOR') {
            sql += ' WHERE f.doctor_id = ?';
            params.push(user.id);
          }
          sql += ' ORDER BY f.created_at DESC';
          return sendJson(res, 200, { followups: db.prepare(sql).all(...params) });
        }

        if (req.method === 'POST' && pathname === '/api/followups') {
          const b = await readJsonBody(req);
          const patientId = user.role === 'PATIENT' ? user.id : Number(b.patient_id);
          const doctorId = Number(b.doctor_id);
          const appointmentId = b.appointment_id ? Number(b.appointment_id) : null;
          const hasFever = b.has_fever ? 1 : 0;
          const severePain = b.severe_pain ? 1 : 0;
          const medReaction = b.med_reaction ? 1 : 0;
          const examsOnly = b.exams_only ? 1 : 0;
          const symptomsText = String(b.symptoms_text || '').trim();
          if (!patientId || !doctorId || !symptomsText) {
            return sendJson(res, 400, { error: 'Médico e descrição pós-consulta são obrigatórios.' });
          }
          const isRedFlag = hasFever || severePain || medReaction;
          const autoTriage = isRedFlag ? 'REQUER_PRESENCIAL' : 'CASO_SIMPLES';
          const now = new Date().toISOString();
          const info = db.prepare(`
            INSERT INTO followups (appointment_id, patient_id, doctor_id, has_fever, severe_pain, med_reaction, exams_only, symptoms_text, auto_triage, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(appointmentId, patientId, doctorId, hasFever, severePain, medReaction, examsOnly, symptomsText, autoTriage, now);
          logAudit(user, 'SUBMIT_FOLLOWUP_QUESTIONNAIRE', 'FOLLOWUP', info.lastInsertRowid, `Triagem automática: ${autoTriage}`);
          const created = db.prepare('SELECT * FROM followups WHERE id = ?').get(info.lastInsertRowid);
          return sendJson(res, 201, { followup: created });
        }

        const folDecideMatch = pathname.match(/^\/api\/followups\/(\d+)\/decide$/);
        if (req.method === 'PATCH' && folDecideMatch) {
          if (user.role !== 'DOCTOR') {
            return sendJson(res, 403, { error: 'Somente o médico decide a modalidade do retorno.' });
          }
          const id = Number(folDecideMatch[1]);
          const { decision } = await readJsonBody(req);
          if (!['PRESENCIAL', 'MEET_SIMPLES'].includes(decision)) {
            return sendJson(res, 400, { error: 'Decisão inválida (use PRESENCIAL ou MEET_SIMPLES).' });
          }
          const f = db.prepare('SELECT * FROM followups WHERE id = ?').get(id);
          if (!f) return sendJson(res, 404, { error: 'Questionário de retorno não encontrado.' });

          // Regra do TAP: Google Meet apenas em caso simples!
          if (decision === 'MEET_SIMPLES' && f.auto_triage !== 'CASO_SIMPLES') {
            logAudit(user, 'BLOCKED_MEET_NON_SIMPLE', 'FOLLOWUP', id, 'Tentativa de liberar Meet em caso não simples bloqueada pela regra clínica');
            return sendJson(res, 400, {
              error: 'Regra Clínica (TAP): Paciente apresentou sinal de alerta na triagem. Google Meet só é permitido em CASO SIMPLES; retorno deve ser PRESENCIAL.',
            });
          }

          const meetUrl = decision === 'MEET_SIMPLES' ? `https://meet.google.com/vmd-${String(id).padStart(4, '0')}-cli` : '';
          const now = new Date().toISOString();
          db.prepare('UPDATE followups SET doctor_decision = ?, meet_url = ?, decided_at = ? WHERE id = ?').run(decision, meetUrl, now, id);
          logAudit(user, 'DECIDE_FOLLOWUP', 'FOLLOWUP', id, `Médico definiu retorno: ${decision}`);
          const updated = db.prepare('SELECT * FROM followups WHERE id = ?').get(id);
          return sendJson(res, 200, { followup: updated });
        }

        // Prescriptions (Receita simples com assinatura digital SHA-256)
        if (req.method === 'GET' && pathname === '/api/prescriptions') {
          let sql = `
            SELECT pr.*, p.name AS patient_name, d.name AS doctor_name, d.crm AS doctor_crm
            FROM prescriptions pr
            JOIN users p ON p.id = pr.patient_id
            JOIN users d ON d.id = pr.doctor_id
          `;
          const params = [];
          if (user.role === 'PATIENT') {
            sql += ' WHERE pr.patient_id = ?';
            params.push(user.id);
          } else if (user.role === 'DOCTOR') {
            sql += ' WHERE pr.doctor_id = ?';
            params.push(user.id);
          }
          sql += ' ORDER BY pr.signed_at DESC';
          return sendJson(res, 200, { prescriptions: db.prepare(sql).all(...params) });
        }

        if (req.method === 'POST' && pathname === '/api/prescriptions') {
          if (user.role !== 'DOCTOR') {
            return sendJson(res, 403, { error: 'Somente médicos podem emitir receita com assinatura digital.' });
          }
          const { patient_id, appointment_id = null, medication, dosage, instructions = '' } = await readJsonBody(req);
          if (!patient_id || !medication || !dosage) {
            return sendJson(res, 400, { error: 'Paciente, medicamento e posologia são obrigatórios.' });
          }
          const signedAt = new Date().toISOString();
          const payload = `${appointment_id || 0}|${user.crm || user.email}|${patient_id}|${medication}|${dosage}|${signedAt}`;
          const hash = crypto.createHash('sha256').update(payload).digest('hex');
          const info = db.prepare(`
            INSERT INTO prescriptions (appointment_id, patient_id, doctor_id, medication, dosage, instructions, digital_signature_sha256, signed_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).run(appointment_id, Number(patient_id), user.id, String(medication).trim(), String(dosage).trim(), String(instructions).trim(), hash, signedAt);
          logAudit(user, 'ISSUE_DIGITAL_PRESCRIPTION', 'PRESCRIPTION', info.lastInsertRowid, `Receita assinada (SHA-256 ${hash.slice(0, 12)}...)`);
          const created = db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(info.lastInsertRowid);
          return sendJson(res, 201, { prescription: created });
        }

        // Audit logs (LGPD)
        if (req.method === 'GET' && pathname === '/api/audit-logs') {
          let logs;
          if (user.role === 'PATIENT') {
            logs = db.prepare(`
              SELECT * FROM audit_logs
              WHERE actor_id = ? OR (target_type IN ('USER', 'EMERGENCY') AND target_id = ?)
              ORDER BY id DESC LIMIT 80
            `).all(user.id, String(user.id));
          } else {
            logs = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100').all();
          }
          return sendJson(res, 200, { logs });
        }

        return sendJson(res, 404, { error: 'Endpoint não encontrado.' });
      }

      // Static frontend serving
      let relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const fullPath = path.resolve(PUBLIC_DIR, relPath);
      if (!fullPath.startsWith(PUBLIC_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        const fallback = path.join(PUBLIC_DIR, 'index.html');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        return fs.createReadStream(fallback).pipe(res);
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(fullPath).pipe(res);
    } catch (err) {
      console.error('[VirtualMed ERROR]', err);
      sendJson(res, 500, { error: err.message || 'Erro interno do servidor' });
    }
  });

  server.db = db;
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  const srv = createApp();
  srv.listen(port, () => {
    console.log(`Virtual Med (Clínica Lemos) rodando em http://localhost:${port}`);
  });
}
