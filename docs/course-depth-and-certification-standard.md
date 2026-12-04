# Kaizora Course Depth and Certification Standard

This standard governs new courses and substantial revisions. Course level must describe the work a learner actually performs, not merely the title or marketing copy.

## Core principles

- Teach the skill, then make the learner use it. Do not pad courses with repetitive explanations or filler lessons.
- Increase depth through decisions, constraints, realistic practice, troubleshooting and independent work.
- Practical work must have a clear purpose, instructions, expected evidence and a way to judge completion.
- Assess understanding and application. Do not rely on a large bank of shallow recall questions.
- Use fictional or properly authorised data. Never require learners to expose credentials, personal data or production systems.
- Do not require paid subscriptions unless the course clearly states a genuinely usable free or offline alternative.
- Videos supplement the written course. A learner must be able to complete the course without watching a video.
- Make prerequisites explicit and link to the relevant Kaizora setup or foundation course.

## Entry level

**Purpose:** Build confidence and a correct mental model for a learner who is new to the subject.

**Typical scope:** 6–12 learning hours, 3–5 modules and 8–14 lessons.

**Teaching:** Plain-language explanations, defined terms, worked examples, guided steps and frequent checks for understanding.

**Practice:** At least one meaningful guided activity per module. Use small tasks, safe sandboxes, worksheets or paper-based alternatives where appropriate.

**Assessment guide:** Usually 2–4 questions per lesson, 5–8 questions per module and 12–20 final questions. Questions should check core concepts and basic application.

**Completion:** Learner can explain the fundamentals and complete a bounded task with guidance. Entry courses may award a badge or completion record.

Entry level should be accessible, not trivial. Keep the standard high while reducing unnecessary setup friction.

## Intermediate level

**Purpose:** Move learners from following instructions to selecting methods, combining skills and solving realistic problems with limited guidance.

**Typical scope:** 20–30 learning hours, 6–8 modules and 18–28 lessons. Add time for labs and project work, not just reading.

**Teaching:** Explain the why as well as the how. Cover trade-offs, constraints, common failure modes, debugging, quality checks, responsible use and alternative approaches.

**Practice:** At least 2 substantial practical activities per module, with a mix of guided builds and less-scaffolded tasks. Include realistic case studies, multi-step exercises and a capstone or portfolio project.

**Assessment guide:** Usually 4–6 questions per lesson, 8–12 questions per module and 25–40 final questions. Include scenario-based, interpretation, troubleshooting and decision questions. Avoid repeated questions with cosmetic wording changes.

**Completion:** Learner can plan, build or analyse a complete intermediate solution, explain key decisions, test it and document the result. Where the course is certificate-bearing, the capstone must be assessed against a published rubric.

## Advanced level

**Purpose:** Develop independent practitioners who can handle ambiguity, complexity, competing constraints and professional-quality work.

**Typical scope:** 35–60 learning hours, 8–12 modules and 24–40 lessons. Large technical specialisations may need more.

**Teaching:** Include architecture and design choices, deeper technical concepts, edge cases, performance or reliability considerations, threat and risk analysis where relevant, and critical evaluation of competing approaches.

**Practice:** At least 2 demanding labs or case-based tasks per module. Include open-ended investigations, debugging, design reviews, realistic datasets or sandbox environments, and a substantial final project. Do not turn every task into a step-by-step recipe.

**Assessment guide:** Usually 5–8 questions per lesson, 10–15 per module and 40–60 final questions. Assess analysis, application, judgement and troubleshooting, not only terminology. Include practical verification wherever feasible.

**Completion:** Learner independently produces and defends a robust solution or analysis, demonstrates testing and documents limitations. Advanced certificates require a reviewed project or equivalent practical evidence.

## Certificate-bearing courses

A certificate must represent demonstrated competence. A quiz-only course is not enough for a substantial professional certificate.

Every certificate-bearing course must include:

1. A clear statement of the skills and outcomes the certificate represents.
2. Explicit prerequisites and an honest workload estimate.
3. A coherent sequence of modules with enough depth for the stated level.
4. Regular knowledge checks and module assessments.
5. Multiple substantial practical tasks, not just one token activity.
6. A capstone, portfolio or equivalent performance assessment.
7. A published assessment rubric with observable criteria and pass thresholds.
8. Evidence of learner work, test results or a reviewed submission where appropriate.
9. A final assessment that samples the full curriculum without simply repeating earlier questions.
10. Clear completion rules, retake expectations and feedback for unsuccessful attempts.

For a professional certificate, target at least 25–40 hours at intermediate level or 40–60+ hours at advanced level, unless the credential is explicitly described as a short specialist certificate. The workload must include hands-on time.

## Practical assessment design

Use a balanced mix of:

- Knowledge checks: terminology, concepts and principles.
- Applied scenarios: choose an approach and justify it.
- Practical tasks: create, configure, analyse, test or troubleshoot something.
- Evidence: screenshots, files, notebook outputs, diagrams, test logs or written reasoning, as appropriate.
- Capstone: combine several course outcomes into one coherent deliverable.

Rubrics should assess correctness, completeness, reasoning, safety, testing and documentation where relevant. State what a passing submission looks like. Give useful feedback that tells learners what to improve.

For code and data courses, prefer reproducible notebooks or sandbox tasks with automated checks plus human-readable feedback. For non-coding courses, use case files, structured worksheets, simulations, plans, audits and presentations. Do not force Google Colab into a course where it adds no value.

## Google Colab placement policy

Colab is an optional teaching environment, not a platform-wide course requirement.

- Use it only when a learning outcome genuinely benefits from running Python, analysing data, reproducing a computational experiment or completing a notebook-based lab.
- Do not add Colab to prompting, AI foundations, marketing, branding, business strategy or no-code automation lessons simply to make a course look more technical.
- Keep the core teaching and assessment instructions in Kaizora. A learner must understand the task without needing to discover the notebook on their own.
- A Colab lab must include a clear purpose, starter cell, bounded fictional or authorised dataset, learner tasks, expected evidence and a separate verification cell where automated checks are appropriate.
- Use short-lived, one-time verification credentials. Never place service-role keys, reusable secrets or real customer data in notebooks.
- Provide a local or otherwise accessible alternative when the learning outcome can be met without Google's hosted notebook.
- Add Colab to individual lessons only. Never assume that because one lesson in a course uses it, every lesson or every course should.

## Quality gate before a course is published

- Does the stated level match the actual work?
- Is the workload estimate realistic and inclusive of practice?
- Are the lessons substantial without being padded?
- Does every module include meaningful application?
- Are assessments varied, accurate and non-duplicative?
- Do practicals have clear instructions, expected outcomes and evidence?
- Are tools accessible, with free or low-friction alternatives?
- Is Colab used only where the learning outcomes justify it, with a clear alternative?
- Are safety, privacy, accessibility and ethical considerations addressed where relevant?
- Does the capstone prove the stated learning outcomes?
- For certificates, is there a transparent rubric and a defensible completion standard?

A course that fails its level's quality gate should be revised before it is presented as intermediate, advanced or certificate-bearing.
