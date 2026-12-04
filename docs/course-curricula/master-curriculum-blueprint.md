# Kaizora Academy: Master Curriculum Blueprint

Baseline: Vercel deployment commit 69c1d3d2707d1ac58b154cb93acfc22ed38b6e16.
Working branch: feat/kaizora-project-based-curricula.
This document is the required design gate: each course is planned here before its lesson JSON is rewritten. It does not publish courses or change the live database.

## Academy-wide learning and credential standard

Kaizora is project-based. Learners should finish with a demonstrable skill or useful artifact, not a pile of watched videos. Keep the path approachable through short explanations, worked examples, scaffolded practice, checklists and clear success criteria. Raise difficulty through realistic constraints, independent decisions, testing, iteration and reflection, not through confusing instructions or unnecessary workload.

### Credential tiers

- **Setup / orientation badge:** proves the learner configured tools or completed readiness tasks. No formal capstone and no certificate claim.
- **Foundation badge:** proves practical familiarity with a foundational topic. A small applied task and knowledge checks are required; no inflated professional credential.
- **Certificate course:** requires a substantial individual project or portfolio artifact, a clear rubric, minimum pass score, revision opportunity, and evidence that the learner can explain and apply their decisions. Completion of lessons alone is insufficient.
- **Advanced certificate:** requires an integrated project, testing/evaluation, documented limitations, and a defensible technical explanation.

A certificate must carry the weight of the course. A badge is not a consolation prize; it is an honest record of a smaller but real achievement. Existing JSONs currently mark all nine source courses certificate-eligible, including S1-S4 setup courses. That configuration must be reconciled with this policy before importing revised content.

### Assessment pattern

1. Learn one concept in a concise lesson.
2. Follow a worked example.
3. Complete a guided exercise with an expected result.
4. Apply the skill in a small project.
5. Test the result against a checklist or rubric.
6. Explain one important decision or limitation.
7. Revise after feedback where the course awards a certificate.

Knowledge checks are low-stakes and repeatable. Module quizzes check understanding. Practical evidence checks application. Final assessment checks transfer and judgement. Do not make every lesson a capstone.

### Colab and practical tooling

Colab is a browser-hosted notebook option, not a mandatory dependency or a credential provider. No general Colab API key is required to open and run public notebooks. Use it where Python, data work, reproducible experiments or code evaluation materially help. Store notebooks under `colab/<course-id>/`. Each notebook should include:
- learner-facing goal, prerequisites and estimated time;
- a guided starter section with explanatory comments;
- bounded tasks and expected outputs;
- a separate final verification cell;
- a clear completion receipt with course ID, project ID, notebook version and test results;
- no secrets, real personal data or provider credentials.

Kaizora must independently validate the receipt and evidence on the server. Never trust a client-supplied "passed" flag. Never execute arbitrary submitted notebook code on the LMS server. Provide a downloadable/local alternative or browser-based non-Colab task when Colab is not suitable. Provider API keys are only needed for optional exercises that actually call that provider; design free/local alternatives.

## Course-by-course curriculum plans

### Setup courses

#### S1 — Computer and Internet Readiness
- Level: Beginner. Credential: Setup badge only. Colab: No.
- Purpose: make learners confident using a computer, browser, files, email, cloud storage and online classes.
- Modules: device and operating-system basics; files and folders; internet and browser skills; accounts and cloud storage; account safety and scams; online communication and class readiness.
- Practical sequence: organise a course workspace; create and upload a correctly named practice file; identify a suspicious message using a safety checklist; join a mock online-class workflow.
- Final evidence: readiness checklist and organised sample folder. No capstone and no certificate.
- Pass standard: all readiness checks completed; short knowledge check at 70%; retry allowed.

#### S2 — AI Toolkit Setup
- Level: Beginner. Credential: Setup badge only. Colab: No.
- Purpose: set up and safely navigate approved AI assistants.
- Modules: account setup and interface tour; first conversations and prompt basics; hallucinations and verification; privacy and account protection.
- Practical sequence: complete a tool-access checklist; improve one weak prompt; verify two factual claims using independent sources; redact a sample prompt before sharing.
- Final evidence: personal AI-tool setup and safe-use checklist. No capstone and no certificate.
- Pass standard: working access where available, completed safety checklist and 70% knowledge check. Do not require paid AI plans.

#### S3 — Developer Environment Setup
- Level: Beginner. Credential: Setup badge only. Colab: Optional fallback, not the main tool.
- Purpose: prepare a local coding workspace.
- Modules: terminal and folders; editor and runtimes; Python and Node.js; Git and GitHub.
- Practical sequence: create a project folder; run a tiny Python script; initialise a Git repository; commit and publish a README.
- Final evidence: repository link or local export plus setup checklist. No formal capstone.
- Pass standard: learner demonstrates the environment works and can explain how to recover from one common setup error.

#### S4 — Automation Lab Setup
- Level: Beginner. Credential: Setup badge only. Colab: No.
- Purpose: install or access n8n and prepare a safe automation workspace.
- Modules: n8n setup; workflow editor and triggers; credentials and safe connections; webhook/tunnel concepts and monitoring.
- Practical sequence: build a manual-trigger workflow; transform sample data; connect a test spreadsheet using a restricted test account; document how to stop and troubleshoot the workflow.
- Final evidence: working starter workflow export and safety checklist. No capstone.
- Pass standard: workflow runs with sample data and learner identifies where credentials are stored. Never submit real secrets.

### Category 1 — AI Foundations

#### C01 — Introduction to Artificial Intelligence
- Level: Beginner. Credential: Foundation badge. Colab: Optional guided demonstration only.
- Modules: what AI is and its history; data and machine learning; generative AI and common tools; everyday and industry applications; limitations, bias and hallucinations; evaluating AI outputs.
- Project: AI-in-everyday-life field guide. Learner selects three real use cases, explains what the system can and cannot do, identifies risks, and scores one AI answer with a verification rubric.
- Evidence: field guide, answer scorecard and short reflection. No heavy coding or oversized capstone.
- Pass standard: 70% module quizzes and a complete, accurate project checklist.

#### C02 — Prompt Engineering and AI Interaction
- Level: Intermediate. Credential: Certificate. Colab: Optional notebook for structured prompt testing; core work is tool-agnostic.
- Modules: prompt anatomy and model limits; roles, context and constraints; examples and structured output; multimodal prompting; prompt chains and context management; evaluation, versioning and safety.
- Project: tested prompt library for one realistic workflow. Build at least five reusable prompts, test each on a defined input set, record failures, revise, and compare before/after results.
- Evidence: prompt library, test cases, results table, version log, workflow demonstration and explanation of limitations.
- Rubric: task fit 20%; clarity and structure 20%; repeatable test design 20%; quality and reliability 25%; safety and documentation 15%.
- Pass standard: 80% overall, all critical safety checks passed, and at least one revision based on test evidence.

#### C03 — AI Research and Productivity
- Level: Intermediate. Credential: Certificate. Colab: Optional for organising or analysing a supplied dataset; not required for research.
- Modules: research questions and search strategy; source credibility and lateral reading; fact-checking AI claims; literature search and screening; synthesis and evidence tables; document-grounded tools; research workflow and disclosure.
- Project: evidence-backed research brief on a focused question. Learner builds a source log, verifies primary claims, compares sources, identifies a gap and discloses AI assistance.
- Evidence: research question, search log, source matrix, brief with traceable citations and AI-use statement.
- Rubric: question quality 15%; source quality 25%; verification 20%; synthesis 20%; clarity and disclosure 20%.
- Pass standard: 80%; no fabricated or unverified citations in submitted work.

#### C04 — Responsible AI and AI Safety
- Level: Beginner. Credential: Foundation badge. Colab: No.
- Modules: responsible-AI principles; bias and fairness; privacy and data handling; copyright and attribution; deepfakes and impersonation; human oversight and governance.
- Project: responsible-use review of a realistic AI workflow. Identify data risks, possible harms, mitigations, escalation points and a human-review checklist.
- Evidence: risk register and one-page responsible-use plan.
- Pass standard: 70% quiz and all high-severity risks correctly addressed. No certificate-level capstone.

### Category 2 — AI Content and Creativity

#### C05 — AI Marketing and Creative Production
- Level: Intermediate. Credential: Certificate. Colab: No; use creative and analytics tools.
- Modules: objectives and audience research; positioning and campaign planning; copy and creative briefs; visual production and brand consistency; content calendars and ethical automation; measurement and iteration.
- Project: launch-ready campaign for a chosen organisation. Create audience insight, campaign brief, content calendar, sample copy and visuals, measurement plan, and a post-pilot report using clearly labelled simulated data if no live campaign is available.
- Evidence: campaign portfolio and rationale.
- Pass standard: 80%, brand consistency, audience fit, ethical claims and measurable objectives.

#### C06 — AI Branding and Design
- Level: Intermediate. Credential: Certificate. Colab: No.
- Modules: discovery and positioning; audience and competitor review; brand strategy; identity systems and visual direction; AI-assisted ideation; human-led refinement and handoff.
- Project: coherent mini brand system for a real or fictional organisation.
- Evidence: brief, positioning statement, moodboard, logo/visual explorations, colour and type rules, three applied assets and usage guide.
- Pass standard: 80%; assets must be coherent, usable and documented. Include non-AI design tools and open/free options.

#### C07 — AI-Powered Content Creation and Video Production
- Level: Intermediate. Credential: Certificate. Colab: No.
- Modules: content strategy; research and scripting; image/audio/video production; editing and accessibility; repurposing and publishing; quality and rights review.
- Project: produce one original short-form video and a coordinated content package.
- Evidence: brief, script, storyboard, final video, captions, thumbnail and rights/AI-use log.
- Pass standard: 80%; no unlicensed assets or misleading synthetic media.

### Category 3 — Automation and Business Applications

#### C08 — Workflow and Business Process Automation
- Level: Intermediate. Credential: Certificate. Colab: No; n8n is the primary practical environment.
- Modules: process mapping; triggers and actions; data transformation; branching and error handling; notifications and approvals; monitoring and maintenance.
- Project: automate one repetitive business process using test data, with a human approval step for consequential actions.
- Evidence: process map, workflow export/screenshots, test cases, exception handling and handover notes.
- Pass standard: 80%; successful normal and failure-path tests.

#### C09 — APIs and Webhooks for Automation
- Level: Intermediate. Credential: Certificate. Colab: Optional Python notebook for HTTP requests; n8n/API client remains primary.
- Modules: HTTP and JSON; API authentication; request methods and status codes; webhooks; pagination and rate limits; retries, logging and security.
- Project: connect two sandbox services through an API/webhook workflow.
- Evidence: request/response examples with secrets removed, workflow, test log and error-handling notes.
- Pass standard: 80%; no exposed credentials; handles at least one expected failure.

#### C10 — AI Automation for Business
- Level: Intermediate. Credential: Certificate. Colab: Optional for data preparation; n8n and AI tools are primary.
- Modules: business problem selection; workflow design; model selection and prompting; structured outputs; human review and fallback; evaluation and deployment planning.
- Project: build an AI-assisted business workflow that drafts or classifies but leaves consequential sending/approval to a human.
- Evidence: workflow, sample inputs/outputs, evaluation set, risk controls and ROI estimate with assumptions.
- Pass standard: 80%; measurable usefulness and safe human oversight.

#### C11 — AI for Business Management
- Level: Intermediate. Credential: Certificate. Colab: Optional for analysing supplied sample data.
- Modules: operational planning; SOPs and knowledge management; reporting; customer and team workflows; decision support; governance and measurement.
- Project: operations improvement pack for a small organisation.
- Evidence: process map, SOP, management dashboard/report, decision memo and risk review.
- Pass standard: 80%; recommendations trace to evidence and assumptions.

#### C12 — Building AI Agents
- Level: Advanced. Credential: Advanced certificate. Colab: Yes, optional Python lab; use safe mock tools.
- Modules: agent architecture; tool schemas; state and memory; planning and control; permissions and guardrails; evaluation and observability.
- Project: bounded research or operations agent using mock/read-only tools and explicit approval gates.
- Evidence: architecture, code/notebook, tool tests, failure cases, trace log and safety analysis.
- Pass standard: 80%; reliable tool boundaries, tested failure handling and human approval for external actions.

#### C13 — RAG and Vector Databases
- Level: Advanced. Credential: Advanced certificate. Colab: Yes.
- Modules: retrieval concepts; document preparation and chunking; embeddings; vector search; retrieval evaluation; grounded generation and deployment considerations.
- Project: retrieval assistant over a supplied document collection with citations to source passages.
- Evidence: notebook, corpus description, retrieval tests, answer evaluation and limitations report.
- Pass standard: 80%; source-grounded answers and documented retrieval failure cases.

#### C14 — Chatbots and Customer Support Bots
- Level: Intermediate. Credential: Certificate. Colab: Optional for evaluation data; chatbot platform is primary.
- Modules: conversation design; intents and knowledge sources; prompt and response controls; escalation and handoff; privacy and abuse handling; testing and improvement.
- Project: customer-support bot for a defined service, with escalation to a human for uncertain or sensitive requests.
- Evidence: conversation map, knowledge base, test transcript set, escalation tests and deployment plan.
- Pass standard: 80%; correct escalation and no invented policy answers in critical tests.

#### C15 — AI for Spreadsheets and Finance
- Level: Intermediate. Credential: Certificate. Colab: Optional Python/pandas notebook; spreadsheet-first path required.
- Modules: spreadsheet foundations; cleaning and formulas; AI-assisted analysis; budgeting and cash-flow models; anomaly checks; reporting and financial data safety.
- Project: build a small-business cash-flow and variance workbook using fictional data.
- Evidence: workbook, assumptions, formulas, checks, summary and privacy note.
- Pass standard: 80%; calculations reconcile and limitations are stated. Never use real bank credentials or private financial data.

### Category 4 — Software and Development

#### C16 — Web Development Fundamentals
- Level: Intermediate. Credential: Certificate. Colab: No; browser editor/local environment.
- Modules: HTML structure; CSS layout and responsive design; JavaScript fundamentals; forms and accessibility; debugging; publishing and maintenance.
- Project: responsive multi-section website for a defined audience.
- Evidence: source repository, live preview, accessibility checklist and short technical walkthrough.
- Pass standard: 80%; responsive, usable and semantically structured.

#### C17 — AI-Assisted Application Development
- Level: Intermediate. Credential: Certificate. Colab: Optional for isolated code experiments; normal repository workflow required.
- Modules: requirements and scope; AI-assisted planning; implementation in small steps; debugging and tests; security and accessibility; review and deployment.
- Project: build a small working application with AI assistance and documented human review.
- Evidence: requirements, repository, tests, issue log, security checklist and demo.
- Pass standard: 80%; learner can explain core code and verify generated changes.

#### C18 — Database Fundamentals
- Level: Intermediate. Credential: Certificate. Colab: Yes, SQL notebook or hosted sandbox with synthetic data.
- Modules: relational concepts; schema design; SQL queries; joins and aggregation; constraints and transactions; access control and backups.
- Project: design a database for a simple organisation and answer operational questions with SQL.
- Evidence: ER diagram, schema, seed data, query file, test results and access-control explanation.
- Pass standard: 80%; correct relationships, constraints and queries.

#### C19 — Vibe Coding
- Level: Intermediate. Credential: Certificate. Colab: No; repository and AI coding assistant.
- Modules: idea-to-spec; prompting coding tools; incremental implementation; debugging; review and refactoring; shipping and maintenance.
- Project: turn a scoped idea into a small deployed product with a testable user journey.
- Evidence: product brief, commits, working demo, test checklist, bug fixes and AI-use reflection.
- Pass standard: 80%; learner must explain, test and own the delivered result.

### Category 5 — Data and Programming

#### C20 — Data Literacy
- Level: Beginner. Credential: Foundation badge. Colab: Optional spreadsheet activity; no coding requirement.
- Modules: data types and sources; tables and cleaning; charts; averages and variation; misleading data; communicating findings.
- Project: data story from a small supplied dataset.
- Evidence: cleaned table, two appropriate charts, three supported findings and one limitation.
- Pass standard: 70% quiz and accurate interpretation.

#### C21 — Python Programming
- Level: Intermediate. Credential: Certificate. Colab: Yes, primary practical environment.
- Modules: Python basics; conditions and loops; functions and data structures; files and exceptions; libraries and APIs; testing and project structure.
- Project: build a useful command-line or notebook tool that processes a supplied dataset or automates a repetitive task.
- Evidence: notebook/repository, readable code, tests, sample input/output and explanation.
- Pass standard: 80%; code runs from a clean session and handles invalid input.

#### C22 — Data Analysis with AI
- Level: Intermediate. Credential: Certificate. Colab: Yes.
- Modules: analysis questions; data cleaning; exploratory analysis; visualisation; AI-assisted interpretation; communicating uncertainty.
- Project: analyse a supplied realistic dataset and deliver a decision brief.
- Evidence: reproducible notebook, cleaned data, charts, findings, limitations and recommendations.
- Pass standard: 80%; calculations reproducible and claims supported by outputs.

### Category 6 — Cybersecurity and Secure Development

#### C23 — Cybersecurity Fundamentals
- Level: Beginner. Credential: Foundation badge. Colab: No.
- Modules: security principles; accounts and authentication; common threats; device/network hygiene; privacy and incident response; safe practice.
- Project: personal or small-organisation security improvement plan using a defensive checklist.
- Evidence: risk checklist, prioritised controls and incident response steps. Use only owned or explicitly authorised systems.
- Pass standard: 70% quiz and correct handling of critical safety scenarios.

#### C24 — Introduction to DevSecOps
- Level: Intermediate. Credential: Certificate. Colab: Optional for secure coding exercises; repository pipeline is primary.
- Modules: secure SDLC; source control and reviews; dependency risks; static analysis and secrets scanning; CI checks; release and incident practices.
- Project: add a safe CI security pipeline to a sample application and remediate findings.
- Evidence: repository, pipeline run, before/after findings, remediation notes and residual-risk summary.
- Pass standard: 80%; critical findings addressed and secrets never committed.

#### C25 — AI Security
- Level: Advanced. Credential: Advanced certificate. Colab: Yes for controlled, defensive evaluation labs.
- Modules: AI system threat modelling; prompt injection and data exposure; model/data supply chain; access and tool controls; evaluation and monitoring; incident response and governance.
- Project: security assessment and defensive hardening plan for a deliberately vulnerable toy AI application.
- Evidence: threat model, safe test cases, findings, mitigations, regression tests and executive summary.
- Pass standard: 80%; demonstrate safe testing and effective mitigations. No real-world exploitation or unauthorised targets.

### Category 7 — Emerging Technology

#### C26 — Robotics and Intelligent Systems
- Level: Intermediate. Credential: Foundation badge initially; upgrade only when a full practical hardware/simulation assessment is available. Colab: Optional simulation notebook.
- Modules: sensors and actuators; control loops; robot perception; navigation concepts; simulation; safety and testing.
- Project: simulate a simple robot decision task or document a safe microcontroller build using optional hardware.
- Evidence: simulation or build log, system diagram, test cases and safety reflection.
- Pass standard: complete a working simulation or approved equivalent. Do not require learners to buy hardware.

#### C27 — Voice AI
- Level: Intermediate. Credential: Certificate. Colab: Optional notebook for audio processing; no paid API requirement.
- Modules: speech-to-text and text-to-speech; conversation design; latency and turn-taking; voice interfaces; consent and privacy; evaluation.
- Project: build a voice-enabled assistant prototype using free-tier/local tools or a recorded-input simulation.
- Evidence: demo, conversation flow, test cases, consent/privacy notes and limitations.
- Pass standard: 80%; clear user consent and safe handling of audio data.

### Category 8 — Career and Specialised Tracks

#### C28 — Freelancing and Careers with AI
- Level: Intermediate. Credential: Foundation badge. Colab: No.
- Modules: service discovery; portfolio and proof; client communication; scoping and pricing; delivery and revisions; ethics and sustainable work.
- Project: create a market-ready service offer and sample portfolio case study based on a realistic brief.
- Evidence: service page, scope, pricing rationale, sample deliverable and client handover checklist.
- Pass standard: 70% quiz and a coherent, honest offer. No promise of income or employment.

#### C29 — AI for Teachers and Trainers
- Level: Intermediate. Credential: Certificate. Colab: No.
- Modules: learning objectives; lesson and assessment design; AI-assisted materials; differentiation and accessibility; academic integrity; evaluation and privacy.
- Project: design and pilot a short lesson pack with an assessment and an AI-use policy.
- Evidence: lesson plan, learner materials, rubric, sample feedback and privacy/integrity note.
- Pass standard: 80%; alignment between objectives, teaching activities and assessment.

### Category 9 — Advanced AI Engineering

#### C30 — Machine Learning with Python
- Level: Advanced. Credential: Advanced certificate. Colab: Yes.
- Modules: ML workflow; data preparation; supervised learning; model evaluation; feature engineering; responsible deployment.
- Project: train and evaluate a model on a supplied dataset, compare against a baseline and explain trade-offs.
- Evidence: reproducible notebook, data card, evaluation metrics, error analysis and model limitations.
- Pass standard: 80%; leakage-aware evaluation and reproducible results.

#### C31 — Deep Learning and Neural Networks
- Level: Advanced. Credential: Advanced certificate. Colab: Yes, with small datasets and resource-conscious models.
- Modules: neural network concepts; tensors and training loops; loss and optimisation; overfitting and regularisation; transfer learning; evaluation and responsible use.
- Project: train or fine-tune a small model for a defined classification task and compare it with a baseline.
- Evidence: notebook, experiment log, metrics, error analysis and compute limitations.
- Pass standard: 80%; reproducible experiment and honest interpretation.

#### C32 — LLM Engineering
- Level: Advanced. Credential: Advanced certificate. Colab: Yes.
- Modules: LLM application architecture; tokenisation and context; inference and prompting; retrieval and tool use; evaluation and observability; safety, cost and deployment.
- Project: build and evaluate a small LLM application using an open/free model or an optional provider API.
- Evidence: notebook/repository, architecture, evaluation set, cost/latency assumptions, safety tests and limitations.
- Pass standard: 80%; tested behaviour and transparent model/provider dependencies.

## Existing source JSON audit at the chosen Vercel baseline

The selected deployment contains nine standalone course JSON files: S1-S4 and C01-C05. The remaining catalogue entries C06-C32 are represented in the catalogue definition but do not have standalone course JSON files at this commit. Do not claim that those 27 courses are ready or silently publish empty records.

Initial structural findings:
- All nine JSONs use the expected top-level structure: course metadata, learning objectives, modules, final assessment, completion requirements and certificate metadata.
- All nine currently declare certificate eligibility. This conflicts with the tier policy above for S1-S4, C01 and C04.
- Existing practicals are not consistently represented as explicit graded project work. Several descriptions promise a project while completion requirements still describe practical exercises as recommended and ungraded.
- Existing module quiz thresholds are 70%; final assessment thresholds are 80%. Preserve these as the initial standard, then add a separate project rubric for certificate courses.
- The existing source JSONs have videos and lesson content worth reviewing. Do not rewrite them wholesale or replace videos without checking the actual lesson topic and language.

## Build order

1. Lock the credential tier and assessment rules in this document.
2. Repair the existing nine JSONs against their individual plans, preserving good lesson explanations and verified videos.
3. Create complete curricula and course JSONs for C06-C32, one course at a time, validating each against the current schema.
4. Add Colab notebooks only for the courses marked Yes or Optional above, with local alternatives and server-verified completion evidence.
5. Import to the development database, compare course/module/lesson counts, and verify learner-visible progress and credential gates.
6. Keep incomplete courses unavailable to learners. Production publication is a separate release decision.

## Definition of done for each course

- Curriculum reviewed before lesson authoring.
- Every module has a measurable outcome.
- Every lesson has an explanation, guided steps, key terms, a practical task where appropriate, an expected result and a knowledge check.
- Project instructions are beginner-proof, with starter material, checkpoints and a rubric.
- Credential tier matches the demonstrated level of competence.
- Colab use is justified, optional API costs are disclosed, and a non-Colab path exists.
- JSON passes schema validation; notebooks pass verification tests.
- Course is imported and checked in the learner experience before it is marked ready.
