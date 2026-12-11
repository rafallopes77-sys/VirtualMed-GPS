# Configuração Manual para Ambiente de Produção — Virtual Med

Este documento lista exclusivamente as configurações que dependem de credenciais externas, contas Google ou infraestrutura física da **Clínica Lemos**, e que estão em modo de demonstração local no MVP apresentado em sala.

## 1. Login com Google OAuth 2.0 + 2FA Real (TOTP)
No MVP local (`npm start`), o fluxo Google + 2FA gera um desafio temporário e exibe o código de 6 dígitos na tela para agilizar a demonstração ao vivo. Para produção:
1. Acesse o **Google Cloud Console** e crie um projeto `VirtualMed-ClinicaLemos`.
2. Configure a tela de consentimento OAuth e crie credenciais **OAuth 2.0 Client ID (Web Application)** com `Authorized redirect URI` apontando para o domínio da clínica.
3. Armazene `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` em arquivo `.env` no servidor (nunca versionado no Git).
4. Habilite autenticação TOTP (Google Authenticator / Authy) armazenando segredo por usuário com `speakeasy` ou `otplib` + validação por janela de 30s.

## 2. Integração Real com Google Calendar / Google Meet
No MVP, retornos aprovados como `MEET_SIMPLES` geram uma sala de demonstração (`https://meet.google.com/vmd-xxxx-cli`). Para criação real automática de salas:
1. Habilite a **Google Calendar API** no mesmo projeto do Google Cloud.
2. Crie uma conta de serviço (ou OAuth do médico) com escopo `https://www.googleapis.com/auth/calendar.events`.
3. Configure `conferenceDataVersion=1` ao criar o evento de retorno simples para receber o `hangoutLink` oficial do Google Meet.

## 3. Servidor Local / Nuvem & PostgreSQL (Tarefa 10)
O MVP utiliza **SQLite (`node:sqlite`)** embarcado para rodar imediatamente sem dependências em qualquer notebook. Em produção na Clínica Lemos:
- **Hardware cotado (Tarefa 10):** Dell PowerEdge T160 (Xeon E-2414, 16 GB ECC, 2 TB RAID 1, iDRAC, TPM 2.0) com **Ubuntu Server LTS** + **PostgreSQL** (recomendação Dell Brasil: R$ 14.946,00 — pendente aprovação de verba complementar ou início em nuvem).
- Aplicar o mesmo índice parcial no PostgreSQL:
  ```sql
  CREATE UNIQUE INDEX idx_unique_slot
    ON appointments(doctor_id, date, time_slot)
    WHERE status <> 'CANCELADA';
  ```
- Configurar certificado TLS/HTTPS (Let's Encrypt via Nginx), backup diário automatizado com criptografia de disco e troca de senha padrão do iDRAC.
