# Kaizora AI Academy: Course Curriculum Blueprint

**Status:** Planning baseline for the 36-course catalogue  
**Branch:** `feat/kaizora-project-based-curricula`  
**Purpose:** This is the curriculum source of truth to consult before editing each course JSON. Course JSON files remain directly inside `content/courses/`; Colab notebooks live separately in `colab/`.

## Non-negotiable teaching standard

Every course follows a practical cycle: **Understand → Demonstrate → Practise → Build → Test → Explain → Improve → Submit.** Learners must create evidence of skill, not merely watch videos or copy an AI answer.

- **Free-first:** teach a dependable free or open-source route first. Then show common paid/professional alternatives, their trade-offs and when the cost is justified. No paid API, subscription, device or hardware purchase may be mandatory for the core completion path.
- **English video only:** every embedded video must be checked for spoken language and be English. Do not infer language from a title or channel location. If a suitable English video cannot be verified, leave the video field empty and provide a written demonstration instead.
- **Lesson quality:** every lesson needs a plain-language explanation, prerequisites, numbered instructions, expected output, key terms, a practical exercise, a short knowledge check, common errors and a way to verify the result. Use fictional or public data unless the task explicitly needs consented real data.
- **Assessment integrity:** quizzes test understanding and decisions; practical work tests execution; final exams test transfer to unfamiliar cases. Do not pad assessments with repeated definitions.
- **Accessibility and completion:** break work into small milestones, provide a low-bandwidth written route, avoid unnecessary setup, give starter files and checkpoints, and let learners revise after actionable feedback.
- **Colab:** use Google Colab only where a notebook genuinely helps with Python, data, model evaluation, simulation or reproducible technical work. A standard Colab notebook does not require a Colab API key. If a notebook later submits evidence to Kaizora, that is a Kaizora integration using a scoped learner token, not a Colab API. Never put service-role keys or provider secrets in notebooks.
- **Peer collaboration:** use optional pair reviews, structured feedback and team handovers where they strengthen the outcome. Never make a learner dependent on finding a partner to complete a core graded task.
- **Tools:** ArtCraft tools (including WordCraft, FilmCraft, SoundCraft, GridCraft, DeckCraft and other suite tools) and Concat are included only when relevant and clearly labelled as optional/experimental if they are not stable. Always provide a reliable open-source fallback.

## Credential and assessment policy

The current development database has `certificate_enabled = true` for **C02, C03, C05, C07, C08, C12, C13 and C14**. These are the current certificate-track courses and require a substantial assessed project plus practical verification and human completion review. The remaining catalogue courses currently issue a course-completion badge, not the applied certificate. Free/paid access is a separate setting and does not determine credential type.

**Important reconciliation found during audit:** several JSON files currently claim certificate eligibility even though the development database has certificates disabled. Specifically S1–S4, C01, C04 and C06 contain certificate language that conflicts with the database settings. Treat the database flags as the current LMS behaviour; align these JSON files when each is rebuilt. Do not silently enable certificates in the database as a side effect of content editing.

Certificate-track baseline:
- All lessons and required practical submissions completed.
- Every module quiz passed at 80% or higher.
- Final examination passed at 85% or higher.
- Capstone rubric passed at 80% or higher.
- Practical evidence reviewed; human completion review required.
- One revision opportunity; safety, privacy, rights, accuracy and integrity defects must be corrected.

Badge-track baseline:
- All core lessons and short practical checkpoints completed.
- Module knowledge checks/quizzes normally 70–75%.
- Final knowledge check normally 75–80%, scaled to course level.
- One small applied artefact or verified setup task where useful.
- No artificial capstone or human review requirement for a short setup/introductory course.

Level calibration:
- **Beginner:** no assumed technical background; teach vocabulary and setup; small guided outputs; no unnecessary coding or advanced maths.
- **Intermediate:** learner can use common digital tools; independent build, test cases, troubleshooting and a documented handover.
- **Advanced:** substantial technical depth, reproducible experiments, design decisions, evaluation, limitations and a defensible engineering artefact. Avoid pretending a notebook that runs once is production engineering.

---

## Setup courses

### S1 — Computer and Internet Readiness
**Level:** Beginner · **Current credential:** Badge · **Target effort:** 4–6 hours  
**Learner outcome:** confidently use a computer, browser, files, accounts and basic online safety.
1. Computer basics: hardware, operating system, keyboard, mouse/touchpad, accessibility and power.
2. Files and folders: create, rename, move, find, download and safely delete files.
3. Browser and internet: tabs, search, URLs, downloads, data-saving and connection troubleshooting.
4. Accounts and email: create/use an account, inbox, attachments, sign-in and recovery.
5. Online safety: phishing awareness, passwords, MFA, privacy and shared-device sign-out.
6. Practical readiness check: complete a guided digital task and submit screenshots/checklist evidence.
**Assessment:** short checks and a guided readiness demonstration. No formal capstone or certificate-track project.

### S2 — AI Toolkit Setup
**Level:** Beginner · **Current credential:** Badge · **Target effort:** 2–4 hours  
**Learner outcome:** access at least one AI assistant safely and use it for a simple task.
1. What AI assistants can and cannot do; choosing one suitable free tool.
2. Create/sign in to accounts using official websites and secure account practices.
3. First conversations: ask, refine, clarify and save useful outputs.
4. Check answers: verify claims, sources and generated content.
5. Privacy and safe use: sensitive information, permissions, account security and shared devices.
**Assessment:** demonstrate one useful prompt, a follow-up improvement and a fact-check. No formal capstone. Do not require paid accounts.

### S3 — Developer Environment Setup
**Level:** Beginner · **Current credential:** Badge · **Target effort:** 3–5 hours  
**Learner outcome:** prepare a basic environment for future coding courses.
1. Files, folders and terminal orientation.
2. Install and configure a code editor using official sources.
3. Install Python and run a tiny script; introduce Node.js only as a separate optional path.
4. Install Git, configure identity and understand local version history.
5. Create a GitHub account and a first repository; make a safe commit.
**Assessment:** environment checklist, version outputs and a first repository. No formal capstone.

### S4 — Automation Lab Setup
**Level:** Beginner · **Current credential:** Badge · **Target effort:** 4–6 hours  
**Learner outcome:** prepare a safe local automation workspace and run a first workflow.
1. Automation concepts, local versus hosted tools and safe boundaries.
2. Prepare Node.js/n8n Community or a supported alternative.
3. Navigate the workflow editor and build a manual-trigger starter flow.
4. Use a practice spreadsheet and connect a test account with least privilege.
5. Understand webhooks, local URLs, tunnels and exposure risks; keep public exposure optional.
**Assessment:** working local workflow using synthetic data, export file and shutdown/cleanup check. No production credentials or public tunnel required for passing.

---

## Category 1: AI Foundations

### C01 — Introduction to Artificial Intelligence
**Level:** Beginner · **Current credential:** Badge · **Target effort:** 10–12 hours  
**Learner outcome:** explain major AI approaches, choose a proportionate tool and evaluate a use case.
1. AI, algorithms, data and computing systems.
2. Traditional programming, machine learning and learning types.
3. Neural networks, deep learning and generative AI.
4. Language models and multimodal systems at conceptual level.
5. Tool selection, open models, free tiers, costs and limitations.
6. Accuracy, bias, privacy, safety and human oversight.
7. Applied use-case assessment: baseline, suitability, risk, cost and recommendation.
**Assessment:** guided use-case audit with a short evidence-based recommendation. Keep this a badge-level applied exercise, not a heavyweight professional certificate.

### C02 — Prompt Engineering and AI Interaction
**Level:** Intermediate · **Current credential:** Certificate · **Target effort:** 28–34 hours  
**Learner outcome:** design, test and maintain prompts and context for repeatable work.
1. Model interaction, tokens, instruction hierarchy and prompt anatomy.
2. Clear objectives, context, constraints and output contracts.
3. Reusable prompt patterns, examples, delimiters and structured outputs.
4. Decomposition, chaining, multimodal inputs and tool-aware prompting.
5. Context engineering, reference material, retrieval and memory boundaries.
6. Evaluation: test sets, scoring rubrics, failure analysis and regression checks.
7. Capstone: versioned prompt library plus a measured workflow for a realistic task.
**Assessment:** quizzes at 80%, 25+ question final exam at 85%, prompt library and evaluated workflow rubric at 80%, evidence review. Include blind test cases so learners cannot pass by presenting one cherry-picked output.

### C03 — AI Research and Productivity
**Level:** Intermediate · **Current credential:** Certificate · **Target effort:** 24–30 hours  
**Learner outcome:** produce reliable research and productivity deliverables with transparent evidence.
1. Research questions, scope, search strategy and source quality.
2. AI-assisted discovery, note-taking and information extraction.
3. Source verification, citations, contradictions and uncertainty.
4. Document, spreadsheet and meeting workflows.
5. Knowledge organisation, repeatable templates and automation boundaries.
6. Data protection, attribution, bias and review.
7. Capstone: research dossier and productivity workflow with source trail and quality audit.
**Assessment:** evidence-backed dossier, reproducible workflow, source audit and final exam. Optional Colab notebook only for structured text/data analysis, not required for general research tasks.

### C04 — Responsible AI and AI Safety
**Level:** Beginner · **Current credential:** Badge · **Target effort:** 14–16 hours  
**Learner outcome:** identify common AI risks and apply practical safeguards.
1. Responsible AI principles and system limitations.
2. Hallucinations, uncertainty and verification.
3. Privacy, consent, data minimisation and security.
4. Bias, fairness, accessibility and representation.
5. Human oversight, misuse prevention and escalation.
6. Applied safety review of a fictional AI use case.
**Assessment:** scenario-based checks and a practical risk checklist. Badge-level, no heavyweight capstone.

---

## Category 2: AI Content and Creativity

### C05 — AI Marketing and Creative Production
**Level:** Intermediate · **Current credential:** Certificate · **Target effort:** 28–36 hours  
**Learner outcome:** plan, produce, test and measure an ethical campaign.
1. Audience, customer problem, offer and research.
2. Positioning, message hierarchy and brand voice.
3. Campaign strategy, channel selection and content planning.
4. Copywriting and creative variations with human editing.
5. Visual production, rights, accessibility and disclosure.
6. Publishing calendar, measurement and optimisation.
7. Capstone: integrated campaign pack with creative assets, copy, schedule, metrics and post-campaign review.
**Assessment:** campaign rubric at 80%, final exam at 85%, rights and factual checks. Use open/free design and analytics first; paid ad platforms are discussed but not required.

### C06 — AI Branding and Design
**Level:** Intermediate · **Current credential:** Badge (database setting) · **Target effort:** 20–24 hours  
**Learner outcome:** create a coherent brand identity using strategy, human design judgement and AI assistance.
1. Brand foundations: audience, positioning, promise and personality.
2. Research, moodboards, references and visual direction.
3. Logo concepts, typography, colour and layout fundamentals.
4. Design systems, templates, accessibility and consistency.
5. AI-assisted ideation versus human craft; responsible image use.
6. Brand guide and asset handover: export formats, naming and usage rules.
**Assessment:** small brand identity pack and rationale. Include free/open-source design tools and ArtCraft where relevant; Concat is for editing workflows where useful. Current JSON says certificate, but database says badge: align the JSON to badge until credential settings are deliberately changed.

### C07 — AI-Powered Content Creation and Video Production
**Level:** Intermediate · **Current credential:** Certificate · **Target effort:** 28–36 hours  
**Learner outcome:** deliver a complete, rights-aware content package from brief to export.
1. Audience, content goals, format, script and shot planning.
2. Recording fundamentals: framing, lighting, sound and smartphone capture.
3. Editing workflow: timeline, cuts, pacing, audio and colour.
4. Captions, transcripts, voice tools and AI-assisted production.
5. Rights, consent, accessibility, fact-checking and export QA.
6. Capstone: produce a short video plus platform variants, captions, thumbnail, source/rights log and handover.
**Assessment:** practical evidence and capstone rubric at 80%, final exam at 85%. Teach Kdenlive/Shotcut/Audacity first; introduce DaVinci Resolve, Premiere and CapCut as industry alternatives. ArtCraft FilmCraft/SoundCraft and Concat are optional where stable. English videos only.

---

## Category 3: Automation and Business Applications

### C08 — Workflow and Business Process Automation
**Level:** Intermediate · **Current credential:** Certificate · **Target effort:** 25–28 hours  
**Learner outcome:** map, build, test and document a reliable workflow.
1. Process discovery, bottlenecks and automation suitability.
2. Workflow design: triggers, inputs, outputs, conditions and exceptions.
3. Build with n8n Community and spreadsheet-first patterns.
4. APIs, webhooks, credentials and safe data handling.
5. Reliability: validation, retries, idempotency, logs and failure notifications.
6. Human approval, monitoring, maintenance and cost analysis.
7. Capstone: a working business workflow with synthetic test data, test report, runbook and demo.
**Assessment:** workflow verification and human capstone review at 80%, final exam at 85%. Colab optional for the data-validation lab; no Colab API needed.

### C09 — APIs and Webhooks for Automation
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 14–18 hours  
**Learner outcome:** understand and safely connect services using HTTP APIs and webhooks.
1. HTTP, URLs, methods, headers, status codes and JSON.
2. Read API documentation and use public sandbox APIs.
3. Authentication concepts, API keys and secret storage.
4. Webhook lifecycle, payloads, validation and retries.
5. Connect two services using n8n or Python and document failures.
**Assessment:** small integration exercise with mocked/sandbox data, request/response evidence and security checklist. Never require real payment or production credentials.

### C10 — AI Automation for Business
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 16–20 hours  
**Learner outcome:** choose business tasks where AI adds measurable value and combine AI with deterministic automation.
1. Business problem discovery and baseline measurement.
2. Workflow mapping and AI suitability.
3. Structured extraction, classification and content drafting.
4. Human approval, fallback and exception paths.
5. Testing, monitoring, cost and ROI.
6. Applied prototype: an AI-assisted workflow with human review and a measured before/after report.
**Assessment:** working prototype and evaluation brief. Use free/local tools or mock model responses for core completion; API use optional.

### C11 — AI for Business Management
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 14–18 hours  
**Learner outcome:** use AI to support planning, operations and decisions without surrendering judgement.
1. Business goals, operating models and management questions.
2. Process maps, roles, responsibilities and bottlenecks.
3. KPIs, scorecards and simple financial/operational analysis.
4. Risk registers, decision logs and change management.
5. Management brief with recommendations, assumptions and limitations.
**Assessment:** scenario-based management pack using fictional data; no advanced mathematics required.

### C12 — Building AI Agents
**Level:** Advanced · **Current credential:** Certificate · **Target effort:** 30–36 hours  
**Learner outcome:** engineer bounded agents with tools, state, evaluation and controls.
1. Agent architectures, loops, tools and task boundaries.
2. Tool schemas, validation and permission design.
3. State, memory, planning and orchestration.
4. Multi-step execution, handoffs and recovery.
5. Evaluation, traces, observability and adversarial testing.
6. Safety: least privilege, approval gates, data boundaries and stop conditions.
7. Capstone: a bounded agent for a synthetic workflow with test suite, trace review, failure analysis and operator guide.
**Assessment:** engineering capstone and practical review at 80%, final exam at 85%. Build a deterministic/mock path before optional model API integration.

### C13 — RAG and Vector Databases
**Level:** Advanced · **Current credential:** Certificate · **Target effort:** 30–36 hours  
**Learner outcome:** build and evaluate a retrieval-augmented application with traceable sources.
1. Retrieval problems, corpora, chunking and document processing.
2. Embeddings, similarity and vector search concepts.
3. Indexing and metadata filters with local/open-source options.
4. Retrieval pipelines, reranking and grounded generation.
5. Evaluation: recall, precision, answer faithfulness and citation quality.
6. Security: access control, prompt injection in retrieved content and data lifecycle.
7. Capstone: a small RAG system with curated corpus, evaluation set, source citations and limitations report.
**Assessment:** reproducible notebook/app, evaluation results and human review. Colab is useful for embeddings and evaluation; local CPU/small data route required.

### C14 — Chatbots and Customer Support Bots
**Level:** Intermediate · **Current credential:** Certificate · **Target effort:** 20–24 hours  
**Learner outcome:** design and test a support bot that answers within scope and escalates correctly.
1. Support journeys, intents and knowledge sources.
2. Conversation design, tone, state and fallback.
3. FAQ retrieval and grounded responses.
4. Integrations, ticket handoff and human escalation.
5. Testing: coverage, hallucinations, abuse cases and user experience.
6. Privacy, retention, monitoring and maintenance.
7. Capstone: support bot prototype with test conversations, escalation flow and operator guide.
**Assessment:** capstone rubric at 80%, final exam at 85%, human verification. Use mock ticket data and a no-paid-API path.

### C15 — AI for Spreadsheets and Finance
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 16–20 hours  
**Learner outcome:** build reliable spreadsheet models and use AI without trusting unverified calculations.
1. Spreadsheet structure, data types and validation.
2. Formulas, references, lookup and error handling.
3. Budgeting, cash flow and scenario analysis using fictional data.
4. AI-assisted formula explanation and analysis verification.
5. Charts, reporting, audit trail and privacy.
6. Applied finance workbook with assumptions, tests and decision summary.
**Assessment:** workbook and short analysis brief. Use LibreOffice Calc/Google Sheets; Colab/pandas optional for larger datasets. Never use actual bank, payroll or customer records.

---

## Category 4: Software and Development

### C16 — Web Development Fundamentals
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 18–22 hours  
**Learner outcome:** build and publish a small accessible website.
1. How the web works: browsers, servers, domains and HTTP.
2. HTML structure and semantic content.
3. CSS layout, responsive design and accessibility.
4. JavaScript fundamentals and DOM interaction.
5. Git, debugging, browser tools and deployment.
6. Project: responsive multi-page site with README and accessibility check.
**Assessment:** deployed or locally demonstrable site, code walkthrough and checklist.

### C17 — AI-Assisted Application Development
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 20–24 hours  
**Learner outcome:** use AI as a coding assistant while retaining ownership of architecture, testing and security.
1. Requirements, user stories and acceptance criteria.
2. Planning architecture and selecting a small stack.
3. AI-assisted implementation with small reviewable changes.
4. Debugging, tests and code review.
5. Data, authentication and basic application security.
6. Project: a small app with README, tests, known limitations and deployment/demo.
**Assessment:** working application and oral/written explanation of key decisions. AI-generated code must be inspected and tested.

### C18 — Database Fundamentals
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 18–22 hours  
**Learner outcome:** model data and query it safely using SQL.
1. Tables, rows, columns, keys and relationships.
2. ER diagrams, normalisation and constraints.
3. SQL SELECT, filtering, sorting, joins and aggregation.
4. INSERT/UPDATE/DELETE, transactions and safe changes.
5. Indexes, backups, access control and privacy.
6. Project: schema plus query pack for a fictional application.
**Assessment:** SQL exercises, schema review and data integrity checks. SQLite first; PostgreSQL introduced as a production-grade alternative.

### C19 — Vibe Coding
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 18–22 hours  
**Learner outcome:** turn an idea into a working prototype without blindly accepting generated code.
1. Idea selection, scope and clear acceptance criteria.
2. Prompting a coding agent and planning small changes.
3. Inspecting generated files, dependencies and architecture.
4. Debugging, test cases and regression checks.
5. Security, accessibility, performance and deployment basics.
6. Project: prototype plus change log, test evidence and known-issues list.
**Assessment:** working prototype and code-understanding review. Free editors and local tools first; paid coding agents optional.

---

## Category 5: Data and Programming

### C20 — Data Literacy
**Level:** Beginner · **Current credential:** Badge · **Target effort:** 8–10 hours  
**Learner outcome:** read charts, question claims and communicate simple data findings.
1. Data types, sources and collection.
2. Tables, units, missing values and data quality.
3. Averages, percentages, rates and misleading comparisons.
4. Charts, scales and visual interpretation.
5. Correlation, causation, uncertainty and bias.
6. Project: one-page data story from a small public dataset.
**Assessment:** chart critique and short evidence-based explanation. No coding required.

### C21 — Python Programming
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 22–26 hours  
**Learner outcome:** write, test and explain small Python programs.
1. Python setup, syntax, variables and types.
2. Conditions, loops and functions.
3. Collections, strings, files and exceptions.
4. Modules, packages and virtual environments.
5. Testing, debugging and readable code.
6. Project: command-line utility that reads input, validates it and produces a useful output.
**Assessment:** code exercises and project walkthrough. Colab notebooks may supplement practice, but teach local execution too.

### C22 — Data Analysis with AI
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 20–24 hours  
**Learner outcome:** clean, explore and explain a dataset with reproducible analysis.
1. Analytical questions, dataset selection and data dictionaries.
2. Cleaning, missing values, duplicates and validation.
3. Exploratory analysis with pandas.
4. Visualisation with matplotlib and chart selection.
5. AI-assisted analysis, code review and calculation verification.
6. Project: reproducible notebook, charts and plain-language findings with limitations.
**Assessment:** notebook reproducibility, data-quality report and presentation. Colab is a natural free route; local Python is an alternative.

---

## Category 6: Cybersecurity and Secure Development

### C23 — Cybersecurity Fundamentals
**Level:** Beginner · **Current credential:** Badge · **Target effort:** 8–12 hours  
**Learner outcome:** recognise common security risks and apply basic defensive controls.
1. Security principles: confidentiality, integrity and availability.
2. Accounts, passwords, MFA, updates and backups.
3. Phishing, social engineering and safe reporting.
4. Device, browser, network and data protection.
5. Incident awareness, evidence preservation and escalation.
6. Project: personal or fictional small-organisation security checklist.
**Assessment:** scenario decisions and defensive checklist. No offensive scanning or unauthorised testing.

### C24 — Introduction to DevSecOps
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 18–22 hours  
**Learner outcome:** add practical security checks to a software delivery workflow.
1. Secure SDLC and DevSecOps principles.
2. Source control, code review and dependency hygiene.
3. Static checks, secret detection and dependency scanning.
4. CI workflow and build artefacts.
5. Container and deployment basics, least privilege and remediation.
6. Project: defensive CI pipeline on a toy repository with findings and fixes.
**Assessment:** reproducible pipeline and remediation report. Use open-source scanners in owned repositories only.

### C25 — AI Security
**Level:** Advanced · **Current credential:** Badge · **Target effort:** 30–36 hours  
**Learner outcome:** assess and defend AI applications against realistic failure and abuse.
1. AI system threat modelling and assets.
2. Data risks, model supply chain and dependency integrity.
3. Prompt injection, untrusted inputs and retrieval boundaries.
4. Tool misuse, excessive agency and privilege design.
5. Evaluation, monitoring, incident response and governance.
6. Defensive lab: test a deliberately vulnerable toy application and implement mitigations.
7. Project: threat model, controlled test results, mitigations and residual-risk report.
**Assessment:** defensive lab and engineering report. Keep all exercises in local toy systems or explicitly authorised sandboxes; do not provide real-world exploitation playbooks.

---

## Category 7: Emerging Technology

### C26 — Robotics and Intelligent Systems
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 18–22 hours  
**Learner outcome:** explain sensing, control and robot behaviour and prototype a simple simulation.
1. Robot components, sensors, actuators and coordinate frames.
2. Motion, feedback and control concepts.
3. Simulation-first workflow using Webots or another free simulator.
4. Basic Python control and sensor data.
5. Safety, testing and limitations of simulation.
6. Project: simulated robot task with documented design and test cases.
**Assessment:** simulation file, test log and explanation. Physical kits are optional; Colab may support small calculations but is not required.

### C27 — Voice AI
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 18–22 hours  
**Learner outcome:** build a basic speech-to-text or text-to-speech experience and evaluate it responsibly.
1. Speech interfaces, audio basics and use cases.
2. Audio capture, consent and file formats.
3. Speech-to-text with an open-source route such as Whisper/faster-whisper.
4. Text-to-speech with an open-source route such as Piper where suitable.
5. Audio editing, latency, quality and accessibility.
6. Project: voice-enabled prototype with sample audio, transcript/output, consent note and evaluation.
**Assessment:** prototype and quality report. Audacity is the dependable editor; SoundCraft is optional while in development. Paid voice APIs are comparisons, not requirements.

---

## Category 8: Career and Specialised Tracks

### C28 — Freelancing and Careers with AI
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 14–18 hours  
**Learner outcome:** package a real skill into a clear, ethical service and professional portfolio.
1. Role and market research; distinguish durable skills from tool hype.
2. Service design, niche, scope and deliverables.
3. Portfolio case studies with honest evidence.
4. Proposals, discovery calls, pricing and contracts.
5. Client communication, delivery, revisions and boundaries.
6. Project: service page, sample case study, proposal and delivery checklist.
**Assessment:** coherent portfolio/service pack. No paid lead lists or job subscriptions required.

### C29 — AI for Teachers and Trainers
**Level:** Intermediate · **Current credential:** Badge · **Target effort:** 14–18 hours  
**Learner outcome:** design useful learning materials and assessments with AI while protecting learners.
1. Learning outcomes, lesson structure and learner needs.
2. AI-assisted lesson planning and differentiation.
3. Worksheets, slides, examples and accessible resources.
4. Assessment design, rubrics and feedback.
5. Accuracy, bias, privacy, copyright and academic integrity.
6. Project: lesson pack with learning outcomes, activities, assessment and teacher review notes.
**Assessment:** reviewed teaching pack using fictional learner data. LibreOffice first; WordCraft and DeckCraft optional where stable.

---

## Category 9: Advanced AI Engineering

### C30 — Machine Learning with Python
**Level:** Advanced · **Current credential:** Badge · **Target effort:** 36–42 hours  
**Learner outcome:** build and evaluate classical ML models with reproducible methodology.
1. Problem framing, datasets, labels and leakage.
2. Data preparation, splits and preprocessing pipelines.
3. Regression and classification with scikit-learn.
4. Baselines, metrics, cross-validation and error analysis.
5. Feature engineering, model selection and interpretability.
6. Deployment considerations, monitoring, fairness and limitations.
7. Project: reproducible ML pipeline and evaluation report on a public or synthetic dataset.
**Assessment:** notebook, experiment log, baseline comparison and model card. Colab CPU is sufficient for course-sized datasets; paid GPUs not required.

### C31 — Deep Learning and Neural Networks
**Level:** Advanced · **Current credential:** Badge · **Target effort:** 36–42 hours  
**Learner outcome:** understand and train small neural networks and evaluate their behaviour.
1. Tensors, layers, activations, loss and optimisation.
2. Forward pass, backpropagation and training loops.
3. Regularisation, overfitting and validation.
4. Introductory CNN or sequence model based on a small dataset.
5. Experiment tracking, reproducibility and error analysis.
6. Compute constraints, responsible datasets and deployment trade-offs.
7. Project: train and compare small models with documented experiments.
**Assessment:** reproducible notebook, comparison report and explanation of failure cases. Free Colab CPU first; GPU is optional and never mandatory.

### C32 — LLM Engineering
**Level:** Advanced · **Current credential:** Badge · **Target effort:** 36–42 hours  
**Learner outcome:** build and evaluate a small LLM-powered application with strong engineering controls.
1. Transformer/LLM concepts, tokenisation and inference.
2. Open model selection, quantisation and local inference trade-offs.
3. Prompting, structured outputs and tool interfaces.
4. Retrieval, context windows and data grounding.
5. Evaluation datasets, quality, latency, cost and reliability.
6. Fine-tuning concepts, adapters and when not to fine-tune.
7. Project: small LLM application with evaluation harness, safety boundaries, cost report and deployment notes.
**Assessment:** reproducible prototype and engineering review. Start with small open models, mocks and local evaluation; paid APIs and GPU fine-tuning are optional extensions.

---

## Implementation order and review gates

1. Reconcile credential metadata against the current development database before changing any course's credential settings.
2. Rebuild existing course JSONs in sequence: S1–S4, then C01–C07, preserving correct existing work and improving weak or missing lessons.
3. Continue C08–C32 in catalogue order. For each course, finalise its curriculum section, then write/validate its JSON before moving on.
4. Add Colab notebooks only for courses where notebook work is a genuine learning advantage. Every notebook needs a no-Colab alternative and must use synthetic/public data.
5. Audit every video link for English spoken language, relevance, availability and correct lesson placement. A missing video is preferable to a wrong-language video.
6. Validate JSON syntax and required fields, assessment counts, answer-key integrity, module/lesson numbering, link format and credential rules before any import.
7. Import to development only after validation. Do not publish or alter production as part of this content pass.
