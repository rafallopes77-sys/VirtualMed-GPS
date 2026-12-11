# Virtual Med — Clínica Lemos (GPS • PUC Minas 2026/2)

Sistema **web (recepção)** e **aplicativo responsivo (paciente e médico)** desenvolvido para a disciplina **Gerência de Projetos de Software (GPS)** da **PUC Minas — Campus Lourdes (Engenharia de Computação)**.

- **Apresentação Final (Google Slides):** https://docs.google.com/presentation/d/1fjMsI3k4Pngl-fGpeZDX617XP6ABzOTjrOeHxXnkIC0/edit
- **Quadro Kanban Oficial (Trello):** https://trello.com/b/hVO8e91Q/meu-quadro-do-trello
- **Período:** 10/09/2026 a 07/12/2026 | **Esforço:** 1.928 horas | **Orçamento TAP:** R$ 152.200,00

---

## Escopo Implementado vs. Contra-Escopo

### O Que Faz (Entregas das Sprints 0 a 6)
- **Autenticação & Controle por Perfil (Sprint 1/2):** Fluxo de login por perfil (`RECEPTION`, `DOCTOR`, `PATIENT`) com verificação em 2 etapas (2FA em modo demonstração).
- **Agenda Sem Conflito de Horário (Sprint 1/2 — Risco R8):** Índice único parcial no banco (`UNIQUE(doctor_id, date, time_slot) WHERE status != 'CANCELADA'`), retornando `409 Conflict` e registrando tentativa no log de auditoria se alguém tentar marcar dois pacientes no mesmo horário com o mesmo médico.
- **Retorno Protocolado & Google Meet Restrito (Sprint 3/4):** Paciente preenche questionário pós-consulta; sistema classifica automaticamente em `CASO_SIMPLES` ou `REQUER_PRESENCIAL`. O back-end bloqueia (`HTTP 400`) a liberação de Google Meet caso haja qualquer sinal de alerta (`febre`, `dor forte`, `reação adversa`), preservando a **consulta presencial como regra**.
- **Receita Simples com Assinatura Digital (Sprint 4):** Emissão restrita a médicos (`403` para pacientes), gerando assinatura SHA-256 verificável.
- **Painel de Emergência do Paciente (Sprint 4):** Tipo sanguíneo, alergias, medicações contínuas e contato de emergência com rastro de acesso.
- **LGPD & Auditoria + Guia de Uso (Sprint 5/6):** Termo de consentimento LGPD (Lei nº 13.709/2018), log completo de acessos/operações e tela de guia integrado com contra-escopo explícito.

### Fora do Escopo (Contra-Escopo Explícito do TAP)
- Substituição da consulta presencial por telemedicina geral.
- Prontuário médico eletrônico completo / histórico hospitalar.
- Chat livre contínuo entre médico e paciente.
- Módulo financeiro, faturamento ou convênios.

---

## Como Rodar Localmente (Zero Dependências Externas)

Requer apenas **Node.js 22+** (testado em Node v24.20.0 com `node:sqlite` nativo):

```bash
npm start
# Acesse: http://localhost:3000
```

Para executar a suíte de testes automatizados (auth/2FA, LGPD, bloqueio `409 Conflict`, regra do Meet e assinatura SHA-256):

```bash
npm test
```

### Perfis Prontos para Demonstração em Sala
- **Recepção Web:** `recepcao@clinicalemos.com.br`
- **Médico:** `dr.carlos@clinicalemos.com.br`
- **Paciente (LGPD aceita):** `maria.paciente@email.com`
- **Paciente (testar Modal LGPD):** `joao.paciente@email.com`

*(Para integrações externas reais como Google OAuth 2.0, TOTP e infraestrutura Dell T160/PostgreSQL, veja [`docs/CONFIGURACAO_MANUAL.md`](docs/CONFIGURACAO_MANUAL.md)).*

---

## Equipe & Artefatos de Gerência ([`docs/gerencia/`](docs/gerencia/))

- **Rafael Luiz dos Santos Lopes** — GP / Scrum Master / BD (`1587638@pucminas.edu.br`)
- **Gabriel Henrique Costa Soares** — Desenvolvedor Back-end
- **Evaldo Henrique Lemos** — Desenvolvedor Front-end
- **João Francisco Machado Cardoso** — Cibersegurança & LGPD

Todos os entregáveis de gerência do projeto (Tarefas 1 a 13 + Cronograma/Orçamento `.pod` do ProjectLibre + Apresentação Final + Roteiro de Fala) estão reunidos em [`docs/gerencia/`](docs/gerencia/).
