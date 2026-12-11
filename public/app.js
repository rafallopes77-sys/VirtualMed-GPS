const state = {
  token: null,
  user: null,
  challengeId: null,
  doctors: [],
  patients: [],
  appointments: [],
};

const $ = (id) => document.getElementById(id);

function showToast(msg, isError = false) {
  const el = $('global-toast');
  el.textContent = msg;
  el.className = `toast ${isError ? 'error' : 'ok'}`;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 6000);
}

async function api(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (state.token) headers['x-session-token'] = state.token;
  const res = await fetch(path, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Erro HTTP ${res.status}`);
  return data;
}

const ROLE_CONFIG = {
  RECEPTION: {
    banner: '🏢 Recepção Web',
    themeClass: 'role-reception',
    tabs: ['agenda', 'pacientes', 'auditoria', 'guia'],
    labels: {
      agenda: '📅 Agenda da Clínica',
      pacientes: '👥 Cadastro de Pacientes',
      auditoria: '🔒 Auditoria LGPD',
      guia: '📘 Guia & Escopo',
    },
    titles: {
      agenda: 'Agenda da Clínica (Restrição Única de Horário — Risco R8)',
      auditoria: 'Registro de Acesso e Auditoria LGPD (Lei nº 13.709/2018)',
    },
    defaultTab: 'agenda',
  },
  DOCTOR: {
    banner: '🩺 Portal do Médico',
    themeClass: 'role-doctor',
    tabs: ['agenda', 'retorno', 'receitas', 'emergencia', 'auditoria', 'guia'],
    labels: {
      agenda: '📅 Minha Agenda Médica',
      retorno: '🩺 Triagem & Retornos',
      receitas: '📝 Emitir Receita Digital',
      emergencia: '🚨 Ficha Emergência',
      auditoria: '🔒 Auditoria LGPD',
      guia: '📘 Guia & Escopo',
    },
    titles: {
      agenda: 'Minha Agenda Médica (Consultas Presenciais)',
      retorno: 'Triagem Automática & Decisão de Retorno (Médico)',
      receitas: 'Emitir Receita Simples com Assinatura Digital (SHA-256)',
      emergencia: 'Consulta ao Painel de Emergência do Paciente',
      auditoria: 'Auditoria LGPD — Acessos Clínicos e Prescrições',
    },
    defaultTab: 'agenda',
  },
  PATIENT: {
    banner: '👤 App do Paciente',
    themeClass: 'role-patient',
    tabs: ['agenda', 'retorno', 'receitas', 'emergencia', 'auditoria', 'guia'],
    labels: {
      agenda: '📅 Minhas Consultas',
      retorno: '🩺 Questionário Pós-Consulta',
      receitas: '📝 Minhas Receitas',
      emergencia: '🚨 Meu Painel de Emergência',
      auditoria: '🔒 Meus Acessos (LGPD)',
      guia: '📘 Guia do Paciente',
    },
    titles: {
      agenda: 'Minhas Consultas (Agendamento Presencial)',
      retorno: 'Meu Questionário Pós-Consulta & Retorno',
      receitas: 'Minhas Receitas Digitais (SHA-256)',
      emergencia: 'Meu Painel de Emergência',
      auditoria: 'Meus Registros de Acesso (LGPD)',
    },
    defaultTab: 'agenda',
  },
};

function activateTab(tabName) {
  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.toggle('hidden', p.id !== `tab-${tabName}`);
  });
  if (tabName === 'auditoria' && state.token) {
    loadAuditLogs();
  }
}

// Role quick buttons
document.querySelectorAll('.role-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.role-btn').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
    $('login-email').value = btn.dataset.email;
  });
});

$('login-start-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('login-error').classList.add('hidden');
  try {
    const data = await api('/api/auth/start', {
      method: 'POST',
      body: JSON.stringify({ email: $('login-email').value }),
    });
    state.challengeId = data.challengeId;
    $('twofa-user-label').textContent = `${data.user.name} (${data.user.role})`;
    $('demo-2fa-code').textContent = data.demoCode;
    $('twofa-input').value = data.demoCode;
    $('auth-step-1').classList.add('hidden');
    $('auth-step-2').classList.remove('hidden');
  } catch (err) {
    $('login-error').textContent = err.message;
    $('login-error').classList.remove('hidden');
  }
});

$('btn-back-login').addEventListener('click', () => {
  $('auth-step-2').classList.add('hidden');
  $('auth-step-1').classList.remove('hidden');
});

$('login-2fa-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('login-error').classList.add('hidden');
  try {
    const data = await api('/api/auth/verify-2fa', {
      method: 'POST',
      body: JSON.stringify({ challengeId: state.challengeId, code: $('twofa-input').value }),
    });
    state.token = data.token;
    state.user = data.user;
    enterApp();
  } catch (err) {
    $('login-error').textContent = err.message;
    $('login-error').classList.remove('hidden');
  }
});

$('btn-logout').addEventListener('click', () => {
  state.token = null;
  state.user = null;
  $('lgpd-modal').classList.add('hidden');
  $('app-view').classList.remove('role-reception', 'role-doctor', 'role-patient');
  $('app-view').classList.add('hidden');
  $('login-view').classList.remove('hidden');
  $('auth-step-2').classList.add('hidden');
  $('auth-step-1').classList.remove('hidden');
});

$('btn-toggle-mobile').addEventListener('click', () => {
  const sh = $('app-shell');
  const mob = sh.classList.toggle('mobile-sim');
  $('btn-toggle-mobile').textContent = mob ? '🖥️ Visão Web' : '📱 Visão App';
});

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    activateTab(btn.dataset.tab);
  });
});

$('btn-accept-lgpd').addEventListener('click', async () => {
  const data = await api('/api/lgpd/consent', { method: 'POST' });
  state.user = data.user;
  $('lgpd-modal').classList.add('hidden');
  showToast('Consentimento LGPD registrado no log de auditoria.');
});

function clearEmergencyFields() {
  $('emg-blood').textContent = '—';
  $('emg-allergies').textContent = '—';
  $('emg-meds').textContent = '—';
  $('emg-contact').textContent = '—';
  $('inp-emg-blood').value = '';
  $('inp-emg-allergies').value = '';
  $('inp-emg-meds').value = '';
  $('inp-emg-contact').value = '';
}

async function enterApp() {
  $('login-view').classList.add('hidden');
  const appView = $('app-view');
  appView.classList.remove('hidden', 'role-reception', 'role-doctor', 'role-patient');

  const u = state.user;
  const cfg = ROLE_CONFIG[u.role] || ROLE_CONFIG.RECEPTION;
  appView.classList.add(cfg.themeClass);
  $('sidebar-role-banner').textContent = cfg.banner;
  $('user-badge').textContent = `${u.name} • ${u.role}${u.crm ? ' (' + u.crm + ')' : ''} • 2FA Ativo`;

  if (u.role === 'PATIENT' && !u.lgpd_consent_at) {
    $('lgpd-modal').classList.remove('hidden');
  } else {
    $('lgpd-modal').classList.add('hidden');
  }

  // Abas visíveis e rótulos por perfil
  document.querySelectorAll('#nav-tabs .nav-btn').forEach((btn) => {
    const tab = btn.dataset.tab;
    const allowed = cfg.tabs.includes(tab);
    btn.classList.toggle('hidden', !allowed);
    if (allowed && cfg.labels[tab]) {
      btn.textContent = cfg.labels[tab];
    }
  });

  // Resetar para a aba inicial do perfil logado
  activateTab(cfg.defaultTab);

  // Títulos contextuais por perfil
  if (cfg.titles.agenda) $('agenda-title').textContent = cfg.titles.agenda;
  if (cfg.titles.retorno) $('retorno-title').textContent = cfg.titles.retorno;
  if (cfg.titles.receitas) $('receitas-title').textContent = cfg.titles.receitas;
  if (cfg.titles.emergencia) $('emergencia-title').textContent = cfg.titles.emergencia;
  if (cfg.titles.auditoria) $('auditoria-title').textContent = cfg.titles.auditoria;

  // Visibilidade de formulários e controles dentro das abas por perfil
  $('box-new-appt').classList.toggle('hidden', u.role === 'DOCTOR');
  $('doctor-agenda-note').classList.toggle('hidden', u.role !== 'DOCTOR');
  $('wrap-appt-patient').classList.toggle('hidden', u.role === 'PATIENT');
  $('btn-test-conflict').classList.toggle('hidden', u.role !== 'RECEPTION');
  $('box-followup-form').classList.toggle('hidden', u.role !== 'PATIENT');
  $('box-new-rx').classList.toggle('hidden', u.role !== 'DOCTOR');
  $('wrap-emg-selector').classList.toggle('hidden', u.role !== 'DOCTOR');
  $('form-emg').classList.toggle('hidden', u.role !== 'PATIENT');
  $('emg-readonly-note').classList.toggle('hidden', u.role !== 'DOCTOR');
  $('box-new-patient').classList.toggle('hidden', u.role !== 'RECEPTION');

  await refreshAll();
}

async function refreshAll() {
  const [docRes, patRes] = await Promise.all([api('/api/doctors'), api('/api/patients')]);
  state.doctors = docRes.doctors;
  state.patients = patRes.patients;

  fillSelect('appt-doctor', state.doctors, (d) => `${d.name} (${d.crm})`);
  fillSelect('fol-doctor', state.doctors, (d) => `${d.name} (${d.crm})`);
  fillSelect('appt-patient', state.patients, (p) => p.name);
  fillSelect('fol-patient', state.patients, (p) => p.name);
  fillSelect('rx-patient', state.patients, (p) => p.name);
  fillSelect('emg-patient-select', state.patients, (p) => p.name);

  const tasks = [loadAppointments(), loadAuditLogs()];

  if (state.user.role === 'RECEPTION') {
    tasks.push(loadPatientsTable());
  }

  if (state.user.role === 'DOCTOR' || state.user.role === 'PATIENT') {
    tasks.push(loadFollowups(), loadPrescriptions());
  }

  if (state.user.role === 'PATIENT') {
    tasks.push(loadEmergency(state.user.id));
  } else {
    clearEmergencyFields();
  }

  await Promise.all(tasks);
}

function fillSelect(id, list, labelFn) {
  const sel = $(id);
  if (!sel) return;
  sel.innerHTML = list.map((it) => `<option value="${it.id}">${labelFn(it)}</option>`).join('');
}

async function loadAppointments() {
  const { appointments } = await api('/api/appointments');
  state.appointments = appointments;
  const folAppt = $('fol-appt');
  folAppt.innerHTML = '<option value="">Sem vínculo específico</option>' +
    appointments.map((a) => `<option value="${a.id}">${a.date} ${a.time_slot} — ${a.doctor_name}</option>`).join('');

  if (!appointments.length) {
    $('tbody-appts').innerHTML = '<tr><td colspan="6"><small>Nenhuma consulta registrada para este perfil.</small></td></tr>';
    return;
  }

  $('tbody-appts').innerHTML = appointments.map((a) => {
    const cls = a.status === 'CONCLUIDA' ? 'ok' : a.status === 'CANCELADA' ? 'danger' : 'navy';
    let btns = '—';
    if (a.status === 'AGENDADA') {
      btns = state.user.role === 'PATIENT'
        ? `<button class="btn small ghost" onclick="setApptStatus(${a.id}, 'CANCELADA')">Cancelar</button>`
        : `<button class="btn small primary" onclick="setApptStatus(${a.id}, 'CONCLUIDA')">Concluir</button>
           <button class="btn small ghost" onclick="setApptStatus(${a.id}, 'CANCELADA')">Cancelar</button>`;
    }
    return `<tr>
      <td><strong>${a.date}</strong> ${a.time_slot}</td>
      <td>${a.patient_name}</td>
      <td>${a.doctor_name}</td>
      <td>${a.modality}</td>
      <td><span class="pill ${cls}">${a.status}</span></td>
      <td>${btns}</td>
    </tr>`;
  }).join('');
}

window.setApptStatus = async (id, status) => {
  try {
    await api(`/api/appointments/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    showToast(`Consulta #${id} marcada como ${status}.`);
    await loadAppointments();
    await loadAuditLogs();
  } catch (err) {
    showToast(err.message, true);
  }
};

$('form-appt').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/appointments', {
      method: 'POST',
      body: JSON.stringify({
        patient_id: $('appt-patient').value,
        doctor_id: $('appt-doctor').value,
        date: $('appt-date').value,
        time_slot: $('appt-time').value,
        modality: 'PRESENCIAL',
        notes: $('appt-notes').value,
      }),
    });
    showToast('Consulta agendada com sucesso (slot garantido no banco).');
    await loadAppointments();
  } catch (err) {
    showToast(err.message, true);
  }
});

$('btn-test-conflict').addEventListener('click', async () => {
  const dr = state.doctors.find((d) => d.name.includes('Carlos')) || state.doctors[0];
  const pat = state.patients[0];
  try {
    await api('/api/appointments', {
      method: 'POST',
      body: JSON.stringify({
        patient_id: pat.id,
        doctor_id: dr.id,
        date: '2026-12-11',
        time_slot: '14:00',
        modality: 'PRESENCIAL',
        notes: 'Teste de conflito de horário',
      }),
    });
    showToast('Horário agendado.');
    await loadAppointments();
  } catch (err) {
    showToast(err.message, true);
    await loadAuditLogs();
  }
});

async function loadFollowups() {
  const { followups } = await api('/api/followups');
  if (!followups.length) {
    $('list-followups').innerHTML = '<small>Nenhum protocolo de retorno registrado ainda.</small>';
    return;
  }
  $('list-followups').innerHTML = followups.map((f) => {
    const triCls = f.auto_triage === 'CASO_SIMPLES' ? 'ok' : 'danger';
    const decCls = f.doctor_decision === 'PENDENTE' ? 'warn' : 'navy';
    const docControls = state.user.role === 'DOCTOR'
      ? `<div class="row" style="margin-top:8px">
           <button class="btn small primary" onclick="decideFollowup(${f.id}, 'PRESENCIAL')">Definir Retorno Presencial</button>
           <button class="btn small warn-outline" onclick="decideFollowup(${f.id}, 'MEET_SIMPLES')">Liberar Google Meet (Caso Simples)</button>
         </div>`
      : '';
    const meetHtml = f.meet_url ? `<div>Link Google Meet: <a href="${f.meet_url}" target="_blank">${f.meet_url}</a></div>` : '';
    return `<div class="item-box">
      <div class="meta">
        <strong>#${f.id} • ${f.patient_name} → ${f.doctor_name}</strong>
        <div class="row">
          <span class="pill ${triCls}">Triagem: ${f.auto_triage}</span>
          <span class="pill ${decCls}">Decisão Médico: ${f.doctor_decision}</span>
        </div>
      </div>
      <div>${f.symptoms_text}</div>
      <small>Febre: ${f.has_fever ? 'Sim' : 'Não'} | Dor forte: ${f.severe_pain ? 'Sim' : 'Não'} | Reação med.: ${f.med_reaction ? 'Sim' : 'Não'} | Só exames: ${f.exams_only ? 'Sim' : 'Não'}</small>
      ${meetHtml}
      ${docControls}
    </div>`;
  }).join('');
}

window.decideFollowup = async (id, decision) => {
  try {
    await api(`/api/followups/${id}/decide`, { method: 'PATCH', body: JSON.stringify({ decision }) });
    showToast(`Retorno #${id} definido como ${decision}.`);
    await loadFollowups();
    await loadAuditLogs();
  } catch (err) {
    showToast(err.message, true);
    await loadAuditLogs();
  }
};

$('form-followup').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/followups', {
      method: 'POST',
      body: JSON.stringify({
        patient_id: state.user.role === 'PATIENT' ? state.user.id : ($('fol-patient').value || state.patients[0].id),
        doctor_id: $('fol-doctor').value,
        appointment_id: $('fol-appt').value || null,
        has_fever: $('chk-fever').checked,
        severe_pain: $('chk-pain').checked,
        med_reaction: $('chk-reaction').checked,
        exams_only: $('chk-exams').checked,
        symptoms_text: $('fol-text').value,
      }),
    });
    $('fol-text').value = '';
    showToast('Questionário protocolado enviado.');
    await loadFollowups();
  } catch (err) {
    showToast(err.message, true);
  }
});

async function loadPrescriptions() {
  const { prescriptions } = await api('/api/prescriptions');
  if (!prescriptions.length) {
    $('list-rx').innerHTML = '<small>Nenhuma receita emitida ainda para este perfil.</small>';
    return;
  }
  $('list-rx').innerHTML = prescriptions.map((r) => `
    <div class="item-box">
      <div class="meta">
        <strong>${r.medication} — ${r.patient_name}</strong>
        <span class="pill ok">Assinada Digitalmente (${r.doctor_name} • ${r.doctor_crm || ''})</span>
      </div>
      <div><strong>Posologia:</strong> ${r.dosage}</div>
      <div><small>${r.instructions || ''}</small></div>
      <div class="hash-tag">SHA-256: ${r.digital_signature_sha256}</div>
    </div>
  `).join('');
}

$('form-rx').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/prescriptions', {
      method: 'POST',
      body: JSON.stringify({
        patient_id: $('rx-patient').value,
        medication: $('rx-med').value,
        dosage: $('rx-dos').value,
        instructions: $('rx-inst').value,
      }),
    });
    $('rx-med').value = '';
    $('rx-dos').value = '';
    $('rx-inst').value = '';
    showToast('Receita simples assinada digitalmente (SHA-256).');
    await loadPrescriptions();
  } catch (err) {
    showToast(err.message, true);
  }
});

async function loadEmergency(patientId) {
  try {
    const { profile } = await api(`/api/emergency/${patientId}`);
    $('emg-blood').textContent = profile.blood_type;
    $('emg-allergies').textContent = profile.allergies;
    $('emg-meds').textContent = profile.medications;
    $('emg-contact').textContent = profile.emergency_contact;
    $('inp-emg-blood').value = profile.blood_type;
    $('inp-emg-allergies').value = profile.allergies;
    $('inp-emg-meds').value = profile.medications;
    $('inp-emg-contact').value = profile.emergency_contact;
  } catch (err) {
    showToast(err.message, true);
  }
}

$('btn-load-emg').addEventListener('click', () => loadEmergency($('emg-patient-select').value));

$('form-emg').addEventListener('submit', async (e) => {
  e.preventDefault();
  const pid = state.user.role === 'PATIENT' ? state.user.id : $('emg-patient-select').value;
  try {
    await api(`/api/emergency/${pid}`, {
      method: 'PUT',
      body: JSON.stringify({
        blood_type: $('inp-emg-blood').value,
        allergies: $('inp-emg-allergies').value,
        medications: $('inp-emg-meds').value,
        emergency_contact: $('inp-emg-contact').value,
      }),
    });
    showToast('Painel de emergência atualizado e auditado.');
    await loadEmergency(pid);
  } catch (err) {
    showToast(err.message, true);
  }
});

async function loadPatientsTable() {
  $('tbody-patients').innerHTML = state.patients.map((p) => `
    <tr>
      <td><strong>${p.name}</strong></td>
      <td>${p.email}</td>
      <td>${p.phone || '—'}</td>
      <td><span class="pill ${p.lgpd_consent_at ? 'ok' : 'warn'}">${p.lgpd_consent_at ? 'Aceito' : 'Pendente'}</span></td>
    </tr>
  `).join('');
}

$('form-patient').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/patients', {
      method: 'POST',
      body: JSON.stringify({
        name: $('pat-name').value,
        email: $('pat-email').value,
        phone: $('pat-phone').value,
        bloodType: $('pat-blood').value,
      }),
    });
    $('pat-name').value = '';
    $('pat-email').value = '';
    $('pat-phone').value = '';
    showToast('Paciente cadastrado com sucesso!');
    await refreshAll();
  } catch (err) {
    showToast(err.message, true);
  }
});

async function loadAuditLogs() {
  const { logs } = await api('/api/audit-logs');
  $('tbody-logs').innerHTML = logs.map((l) => `
    <tr>
      <td><small>${l.created_at.replace('T', ' ').slice(0, 19)}</small></td>
      <td><strong>${l.actor_name}</strong> (${l.actor_role})</td>
      <td><span class="pill navy">${l.action}</span></td>
      <td>${l.target_type} #${l.target_id}</td>
      <td><small>${l.details}</small></td>
    </tr>
  `).join('');
}

$('btn-refresh-logs').addEventListener('click', loadAuditLogs);
