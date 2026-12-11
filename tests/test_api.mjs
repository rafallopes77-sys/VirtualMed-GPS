import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/server.js';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'virtualmed-test-'));
const dbPath = path.join(tmpDir, 'test.db');
const app = createApp({ dbPath });

await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve));
const { port } = app.address();
const baseUrl = `http://127.0.0.1:${port}`;

async function req(p, opts = {}) {
  const res = await fetch(`${baseUrl}${p}`, opts);
  const data = await res.json();
  return { status: res.status, data };
}

async function login(email) {
  const r1 = await req('/api/auth/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  assert.equal(r1.status, 200);
  // Test wrong 2FA fails cleanly
  const bad = await req('/api/auth/verify-2fa', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ challengeId: r1.data.challengeId, code: '000000' }),
  });
  if (r1.data.demoCode !== '000000') {
    assert.equal(bad.status, 401);
  }
  const r2 = await req('/api/auth/verify-2fa', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ challengeId: r1.data.challengeId, code: r1.data.demoCode }),
  });
  assert.equal(r2.status, 200);
  assert.ok(r2.data.token);
  return r2.data;
}

try {
  console.log('1) Testing Login + 2FA for Reception, Doctor, Patient...');
  const rec = await login('recepcao@clinicalemos.com.br');
  const doc = await login('dr.carlos@clinicalemos.com.br');
  const pat = await login('joao.paciente@email.com');
  assert.equal(pat.user.lgpd_consent_at, null);

  console.log('2) Testing LGPD consent...');
  const lgpdRes = await req('/api/lgpd/consent', {
    method: 'POST',
    headers: { 'x-session-token': pat.token },
  });
  assert.equal(lgpdRes.status, 200);
  assert.ok(lgpdRes.data.user.lgpd_consent_at);

  console.log('3) Testing unique slot constraint (Risco R8: 409 Conflict)...');
  const a1 = await req('/api/appointments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-session-token': rec.token },
    body: JSON.stringify({
      patient_id: pat.user.id,
      doctor_id: doc.user.id,
      date: '2026-12-20',
      time_slot: '10:00',
      modality: 'PRESENCIAL',
    }),
  });
  assert.equal(a1.status, 201);

  const dup = await req('/api/appointments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-session-token': rec.token },
    body: JSON.stringify({
      patient_id: pat.user.id,
      doctor_id: doc.user.id,
      date: '2026-12-20',
      time_slot: '10:00',
      modality: 'PRESENCIAL',
    }),
  });
  assert.equal(dup.status, 409);

  // Cancel frees slot
  const cancelRes = await req(`/api/appointments/${a1.data.appointment.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-session-token': rec.token },
    body: JSON.stringify({ status: 'CANCELADA' }),
  });
  assert.equal(cancelRes.status, 200);
  const rebook = await req('/api/appointments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-session-token': rec.token },
    body: JSON.stringify({
      patient_id: pat.user.id,
      doctor_id: doc.user.id,
      date: '2026-12-20',
      time_slot: '10:00',
      modality: 'PRESENCIAL',
    }),
  });
  assert.equal(rebook.status, 201);

  console.log('4) Testing Retorno Protocolado + Meet restricted to CASO_SIMPLES...');
  const nonSimple = await req('/api/followups', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-session-token': pat.token },
    body: JSON.stringify({
      doctor_id: doc.user.id,
      has_fever: true,
      severe_pain: false,
      med_reaction: false,
      exams_only: false,
      symptoms_text: 'Febre alta de 39 graus.',
    }),
  });
  assert.equal(nonSimple.status, 201);
  assert.equal(nonSimple.data.followup.auto_triage, 'REQUER_PRESENCIAL');

  const blockedMeet = await req(`/api/followups/${nonSimple.data.followup.id}/decide`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-session-token': doc.token },
    body: JSON.stringify({ decision: 'MEET_SIMPLES' }),
  });
  assert.equal(blockedMeet.status, 400);

  const simple = await req('/api/followups', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-session-token': pat.token },
    body: JSON.stringify({
      doctor_id: doc.user.id,
      has_fever: false,
      severe_pain: false,
      med_reaction: false,
      exams_only: true,
      symptoms_text: 'Sem sintomas, apenas conferir exames de rotina.',
    }),
  });
  assert.equal(simple.status, 201);
  assert.equal(simple.data.followup.auto_triage, 'CASO_SIMPLES');

  const okMeet = await req(`/api/followups/${simple.data.followup.id}/decide`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-session-token': doc.token },
    body: JSON.stringify({ decision: 'MEET_SIMPLES' }),
  });
  assert.equal(okMeet.status, 200);
  assert.ok(okMeet.data.followup.meet_url.startsWith('https://meet.google.com/'));

  console.log('5) Testing Digital Prescription SHA-256 & Role Guard...');
  const rxDenied = await req('/api/prescriptions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-session-token': pat.token },
    body: JSON.stringify({ patient_id: pat.user.id, medication: 'Dipirona', dosage: '8/8h' }),
  });
  assert.equal(rxDenied.status, 403);

  const rxOk = await req('/api/prescriptions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-session-token': doc.token },
    body: JSON.stringify({ patient_id: pat.user.id, medication: 'Paracetamol 750mg', dosage: '1 cp 8/8h' }),
  });
  assert.equal(rxOk.status, 201);
  assert.match(rxOk.data.prescription.digital_signature_sha256, /^[a-f0-9]{64}$/);

  console.log('6) Testing Emergency Profile & LGPD Audit Trail...');
  const emg = await req(`/api/emergency/${pat.user.id}`, {
    headers: { 'x-session-token': doc.token },
  });
  assert.equal(emg.status, 200);
  const logs = await req('/api/audit-logs', {
    headers: { 'x-session-token': doc.token },
  });
  assert.equal(logs.status, 200);
  assert.ok(logs.data.logs.some((l) => l.action === 'VIEW_EMERGENCY_PROFILE'));
  assert.ok(logs.data.logs.some((l) => l.action === 'SLOT_CONFLICT_BLOCKED'));

  console.log('ALL VIRTUALMED API & BUSINESS RULE TESTS PASSED 100%!');
} finally {
  app.close();
  serverCleanup();
}

function serverCleanup() {
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // ignore Windows file lock timing on teardown
  }
}
