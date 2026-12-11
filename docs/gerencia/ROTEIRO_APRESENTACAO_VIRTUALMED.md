# Roteiro Completo de Apresentação Final — Virtual Med (GPS • PUC Minas 2026/2)

**Disciplina:** Gerência de Projetos de Software (Prof. Pedro Felipe Alves de Oliveira)  
**Projeto:** **Virtual Med** — Agenda sem conflitos e retorno protocolado (Web & App) • Cliente/PO: Clínica Lemos  
**Período:** 10/09/2026 a 07/12/2026 | **Esforço:** 1.928 horas | **Orçamento Base (TAP):** R$ 152.200,00  
**Duração sugerida da apresentação:** **~11 minutos** + Q&A  

> [!IMPORTANT]
> **Nota da apresentação é INDIVIDUAL!** A divisão abaixo garante tempo equilibrado de fala e domínio técnico por papel de cada integrante (Rafael, Evaldo, Gabriel e João Francisco), sem atropelos.

---

## 1. Divisão de Slides e Tempo por Integrante

| Integrante | Papel no Projeto | Slides | Tempo Estimado | Foco Principal |
| :--- | :--- | :--- | :--- | :--- |
| **Rafael Luiz** | GP / Scrum Master / BD | **1, 2, 3, 4 e 12** | **~3 min 35 s** | Abertura, Contextualização, TAP/Escopo, Fechamento e Conclusão |
| **Evaldo Henrique** | Dev Front-end | **5 e 6** | **~2 min 15 s** | EAP (WBS), Quadro Trello Kanban, Pull Requests e Entregas |
| **Gabriel Henrique** | Dev Back-end | **7 e 8** | **~2 min 30 s** | Cronograma ProjectLibre, Marcos, Caminho Crítico, RACI, Orçamento e Servidor |
| **João Francisco** | Cibersegurança & LGPD | **9, 10, 11 e 13** | **~2 min 55 s** | Plano de Comunicação, 10 Riscos (R1–R10), 7 Lições Aprendidas e Encerramento |

---

## 2. Roteiro Fala a Fala (Slide por Slide)

### Slide 1 — Capa (`0:30` | **Rafael Luiz**)
- **Fala:**  
  *"Bom dia, professor Pedro e turma. Nós somos o grupo do projeto **Virtual Med**, desenvolvido para a **Clínica Lemos**. Eu sou o Rafael, Gerente de Projetos e Scrum Master, junto com o Gabriel (Back-end), o Evaldo (Front-end) e o João Francisco (Cibersegurança e LGPD). Ao longo do semestre executamos todo o ciclo de gerência do projeto de 10/09 a 07/12/2026, totalizando 1.928 horas e um orçamento base no TAP de R$ 152.200,00."*
- **Dica:** Olhar para a banca ao apresentar os colegas; não ler os números correndo.

### Slide 2 — Roteiro (`0:20` | **Rafael Luiz**)
- **Fala:**  
  *"Nossa apresentação segue os 10 marcos do projeto: começamos pela contextualização e TAP, em seguida o Evaldo detalha a EAP e o Trello/GitHub, o Gabriel apresenta o cronograma físico e o orçamento no ProjectLibre, o João traz Comunicação, Riscos e Lições Aprendidas, e eu fecho com a Conclusão."*

### Slide 3 — Contextualização (`1:00` | **Rafael Luiz**)
- **Fala:**  
  *"O problema da Clínica Lemos era claro: a recepção controlava a agenda manualmente, gerando conflitos de horário, e não havia fluxo organizado para saber quais retornos realmente precisavam de consulta presencial.  
  O tema do Virtual Med é um sistema **web para a recepção** e **aplicativo para paciente e médico** que garante agenda sem conflito de horário no banco e automatiza o **retorno protocolado por questionário**. Uma regra de negócio inegociável foi que a consulta presencial continua sendo o padrão — o **Google Meet entra apenas em casos simples** liberados pelo médico.  
  Além disso, garantimos segurança de dados de saúde com **login Google + 2FA**, consentimento LGPD, receita simples com assinatura digital e painel de emergência."*

### Slide 4 — Termo de Abertura (TAP) (`1:00` | **Rafael Luiz**)
- **Fala:**  
  *"No Termo de Abertura registramos as partes interessadas principais: Clínica Lemos como Product Owner, médicos e recepção como key users de validação, pacientes e RH.  
  No escopo fechado com a clínica entraram o protótipo validado pré-Sprint 1, autenticação 2FA por perfil, API e telas de agenda única, retorno protocolado com auditoria, integração Meet, receita digital e painel de emergência.  
  E deixamos um **contra-escopo explícito** já no TAP: nada de prontuário médico completo, chat livre, módulo financeiro/convênios ou telemedicina substitutiva. Qualquer pedido fora disso ia direto para o backlog futuro. **Passo a palavra para o Evaldo** mostrar como decompusemos esse escopo."*

---

### Slide 5 — Estrutura Analítica do Projeto — EAP (`1:05` | **Evaldo Henrique**)
- **Fala:**  
  *"Obrigado, Rafael. A nossa EAP está 100% alinhada aos pacotes de trabalho do ProjectLibre (`VMED.01` a `VMED.11`). Dividimos o projeto em cinco grandes blocos:  
  1.1 Iniciação na Sprint 0 (kickoff, aceite do TAP, backlog e ambiente);  
  1.2 Núcleo e Agenda nas Sprints 1 e 2 (validação do protótipo com os key users, modelagem dos slots únicos, 2FA e telas web/app);  
  1.3 Retorno e Recursos Clínicos nas Sprints 3 e 4 (questionário, logs de auditoria, Google Meet, receita digital e painel de emergência);  
  1.4 LGPD e Entrega nas Sprints 5 e 6 (consentimento, testes de segurança, homologação, correções, treinamento médico e guia no app);  
  e 1.5 Gestão Integrada transversal ao longo de todas as semanas."*

### Slide 6 — Trello & GitHub (`1:10` | **Evaldo Henrique**)
- **Fala:**  
  *"Para gerenciar o dia a dia usamos o quadro Kanban oficial no Trello — cujo link clicável está no slide com acesso para o professor — integrado ao nosso repositório no GitHub.  
  Trabalhamos em Sprints de duas semanas com Dailies de 15 minutos pelo Google Meet. Nenhum código ia para a branch principal sem Pull Request revisado por outro integrante da equipe, e cada entrega crítica como Login 2FA e LGPD recebia o checklist de inspeção formal anexado diretamente no cartão do Trello antes de ir para 'Concluído'.  
  **Agora passo para o Gabriel** detalhar o cronograma e o orçamento."*

---

### Slide 7 — Cronograma Físico (`1:15` | **Gabriel Henrique**)
- **Fala:**  
  *"Obrigado, Evaldo. Montamos o cronograma completo no ProjectLibre de **10/09/2026 até 07/12/2026**, cobrindo Sprint 0 e seis Sprints de execução, com **7 marcos de encerramento** bem definidos.  
  Após o feedback que recebemos na Tarefa 7, incorporamos formalmente todas as atividades contínuas de gestão, incluindo **12 reuniões semanais de acompanhamento às quartas-feiras**.  
  O **caminho crítico** — destacado em vermelho — passa pela Sprint 6 (correções pós-homologação, treinamento dos médicos e entrega do guia no app) até o marco final de aceite em **07/12/2026**. Qualquer atraso nessas dependências impactaria diretamente a entrega final."*

### Slide 8 — Recursos & Orçamento (`1:15` | **Gabriel Henrique**)
- **Fala:**  
  *"Nos recursos humanos, seguimos nossa Matriz RACI: cada um dos quatro integrantes fechou **480 horas** (somando alocação em tarefas de sprint e dedicação contínua em dailies, revisões de código e gestão — ajuste feito após o feedback da Tarefa 8). Rafael atuou como GP/SM/BD a R$ 80/h, e eu, Evaldo e João a R$ 75/h, somando **R$ 146.400,00** em mão de obra, mais 84 horas não faturadas dos key users da clínica.  
  Com os R$ 5.800,00 de custos fixos — R$ 3.600 de rede/hospedagem, R$ 1.200 de Google Workspace/Meet e R$ 1.000 de treinamento — o orçamento fechou exatamente nos **R$ 152.200,00** do TAP em **1.928 horas**.  
  Destacamos também a **Tarefa 10 (Aquisições)**: cotamos um servidor Dell PowerEdge T160 em 3 fornecedores; a melhor proposta foi da Dell Brasil por **R$ 14.946,00** com 36 meses de garantia. Como excede os R$ 3.600 iniciais do TAP, registramos a necessidade de aprovação de verba extra pelo cliente ou início em nuvem. **Passo a palavra ao João Francisco**."*

---

### Slide 9 — Comunicação (`0:45` | **João Francisco**)
- **Fala:**  
  *"Obrigado, Gabriel. Nosso Plano de Comunicação formalizou público, canal, periodicidade e responsável para cada artefato: Dailies diárias no Meet e Trello, atas em PDF enviadas em até 1 dia útil no Drive/e-mail institucional, Reviews quinzenais com a Clínica Lemos e o professor, e envio imediato no mesmo dia caso surja algum risco Alto.  
  Adotamos dois princípios rígidos de governança: decisão só vale se estiver registrada em ata ou no Trello, e tolerância zero com dados reais de pacientes em mensagens, e-mails ou cartões."*

### Slide 10 — Riscos (`0:55` | **João Francisco**)
- **Fala:**  
  *"Mapeamos 10 riscos principais (R1 a R10), separados aqui entre os **5 Altos** (em vermelho) e os **5 Médios** (em âmbar).  
  Nos riscos Altos destacam-se a agenda apertada dos key users (R1 — mitigada agendando com 2 semanas de antecedência), pedidos fora do escopo (R5 — barrados pelo contra-escopo) e o estouro na cotação do servidor (R7 — R$ 14.946 vs R$ 3.600, mitigado com opção em nuvem).  
  Nos riscos Médios tratamos principalmente vazamento LGPD (R3 — com consentimento, criptografia, TPM 2.0 e log de auditoria) e erro de concorrência na agenda (R8 — resolvido por restrição única no banco de dados)."*

### Slide 11 — Lições Aprendidas (`0:55` | **João Francisco**)
- **Fala:**  
  *"No Termo de Encerramento documentamos **7 lições aprendidas** concretas do ciclo:  
  1. Contra-escopo escrito evita atritos com o cliente;  
  2. Hardware e nuvem precisam de cotação real já na abertura (evitando surpresas como a diferença do servidor);  
  3. Predecessoras e carga de horas no ProjectLibre revelam o caminho crítico real;  
  4. Validar protótipo cedo economiza retrabalho;  
  5. LGPD planejada desde o TAP sai muito mais barata;  
  6. Uma fonte única de dados mantém escopo, cronograma e custos coerentes;  
  e 7. Toda decisão registrada em ata ou cartão evita ruído na equipe.  
  **Rafael fecha agora com a Conclusão**."*

---

### Slide 12 — Conclusão (`0:45` | **Rafael Luiz**)
- **Fala:**  
  *"Para concluir, avaliamos o projeto como bem-sucedido em três pilares: entregamos o escopo prometido no TAP dentro do prazo de **07/12/2026** e mantendo o orçamento base alinhado em **R$ 152.200,00**; aplicamos rigorosamente normas de qualidade (ISO/IEC 25010, Scrum e inspeções formais de LGPD/2FA); e deixamos encaminhadas as melhorias para a Clínica Lemos — aprovação do servidor Dell T160 ou operação em nuvem, além do backlog priorizado para uma eventual versão 2.0 com convênios e prontuário."*

### Slide 13 — Dúvidas? (`0:15` | **João Francisco / Todos**)
- **Fala:**  
  *"Muito obrigado pela atenção, professor e colegas. Os links de todas as entregas e do Trello estão integrados na apresentação. Estamos à disposição para perguntas."*

---

## 3. Banca Q&A — 7 Perguntas Prováveis do Professor e Respostas Prontas

1. **Por que a cotação do servidor na Tarefa 10 deu R$ 14.946,00 se no TAP havia R$ 3.600,00?**  
   *Resposta (Gabriel):* "Os R$ 3.600,00 do TAP cobriam rede e hospedagem inicial. Quando especificamos o servidor físico dedicado na Tarefa 10 com requisitos médicos/LGPD (Xeon, memória ECC, RAID 1, TPM 2.0 e garantia de 36 meses), a menor cotação real na Dell Brasil foi R$ 14.946,00. Por isso registramos isso no Risco R7, nas Lições Aprendidas e sugerimos começar em nuvem até o cliente aprovar o investimento em hardware."

2. **Como vocês corrigiram os apontamentos das Tarefas 7 (atividades de gestão) e 8 (outros custos)?**  
   *Resposta (Rafael / Gabriel):* "Na Tarefa 7 incluímos as 12 reuniões semanais de acompanhamento e os ritos contínuos no ProjectLibre. Na Tarefa 8 adicionamos a dedicação contínua da equipe (daily, revisão de código, gestão e suporte — 684h extras) e os custos fixos de hospedagem, Google Workspace/Meet e treinamento (R$ 5.800), fechando os R$ 152.200,00 do TAP."

3. **Como garantiram que dois pacientes não fossem agendados no mesmo horário?**  
   *Resposta (Gabriel):* "Tratamos o Risco R8 diretamente no modelo de dados e na API: constraint de unicidade por médico e faixa de horário no banco (PostgreSQL), validada com testes automatizados de concorrência na Sprint 1."

4. **Por que não usaram telemedicina para todas as consultas?**  
   *Resposta (Rafael):* "Foi uma regra explícita do Product Owner (Clínica Lemos) registrada no TAP e no contra-escopo: a consulta presencial é a regra clínica; o Google Meet só é liberado no módulo de retorno protocolado para casos simples avaliados pelo médico via questionário."

5. **Qual o papel da LGPD no projeto na prática?**  
   *Resposta (João Francisco):* "Tratamos desde a Sprint 0/1: login Google com autenticação em dois fatores (2FA), controle de acesso estrito por perfil (recepção/médico/paciente), termo de consentimento explícito na web e no app, log de auditoria de quem visualizou cada dado de retorno e proibição de dados reais de pacientes em e-mails e cartões do Trello."

6. **A Matriz RACI anterior citava 'AgendaCorp'; isso foi corrigido?**  
   *Resposta (Rafael):* "Sim — `AgendaCorp` foi nosso estudo de caso inicial na Atividade 1. Para o projeto definitivo `Virtual Med`, mantivemos a matriz de responsabilidades e atualizamos o documento consolidado final alinhado aos papéis de Rafael, Gabriel, Evaldo, João Francisco e Clínica Lemos."

7. **Qual foi a lição mais importante para a equipe?**  
   *Resposta (Evaldo / João):* "Ter contra-escopo claro por escrito e validar o protótipo antes da codificação com os key users economizou muito retrabalho; e cotar infraestrutura de forma realista logo na abertura evita pressão de custo no fim do projeto."
