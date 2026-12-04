# Kaizora Colab Labs

This folder holds course notebooks for practical coding, data and AI-engineering courses. Colab is selective: it is not required for setup, writing, design, marketing or no-code workflow courses.

## Learner experience

1. The lesson explains the task and opens the matching notebook in Google Colab.
2. The learner can use **Open in Colab** from the notebook or open the notebook from this repository.
3. The notebook starts with prerequisites, a short goal, a worked example and guided checkpoints.
4. Learners complete bounded tasks using synthetic or public-safe sample data.
5. A final verification cell runs visible checks and creates a completion receipt.
6. The learner submits the receipt through the Kaizora lesson flow. Kaizora validates it server-side and updates progress only after successful verification.

## No Colab API required

Opening and running a notebook in Colab does not require Kaizora to obtain a Colab API key. A provider API key may be needed only for a specific optional exercise that calls that provider. Every such exercise must explain possible cost and provide a free/local alternative where practical.

## Notebook structure

Use this order in every notebook:

- Markdown: course and project ID, title, estimated time, prerequisites and learning outcomes.
- Setup: install only necessary packages and load supplied sample data.
- Demonstration: small working example with explanation.
- Guided practice: short tasks with checkpoints and expected outputs.
- Independent build: learner completes a meaningful deliverable.
- Tests: visible functional and quality checks.
- Verification: a separate final cell creates a receipt from actual test results.
- Submission: clear instructions for sending the receipt to Kaizora.

## Verification contract

A receipt should include:
- `schema_version`
- `course_id`
- `project_id`
- `notebook_id`
- `notebook_version`
- `completed_at`
- `checks`: named checks with actual result, expected condition and pass/fail
- `artifact_summary`: safe metadata about the learner's output, never secrets or private source data

The notebook may report its results, but it cannot award itself a pass. Kaizora's server must validate the course/project identity, accepted notebook version, required checks, value types, evidence bounds and authenticated learner. The server must reject missing, altered, stale or mismatched receipts. Do not trust a browser-supplied pass boolean.

Do not send API keys, OAuth tokens, passwords, private documents, personal data or raw environment variables in a receipt. Do not run arbitrary learner-submitted Python on the LMS server. Where a check needs to inspect an artifact, use a narrow, typed evidence schema and server-side validation.

## Folder convention

```
colab/
  README.md
  C02/
    prompt-evaluation-lab.ipynb
  C03/
    research-data-audit.ipynb
  C09/
    api-basics-sandbox.ipynb
  C13/
    retrieval-evaluation.ipynb
  C18/
    sql-database-lab.ipynb
  C21/
    python-project-lab.ipynb
  C22/
    data-analysis-project.ipynb
  C25/
    ai-security-defensive-evaluation.ipynb
  C30/
    machine-learning-project.ipynb
  C31/
    neural-network-experiment.ipynb
  C32/
    llm-application-evaluation.ipynb
```

The list above is an initial candidate set, not a claim that those notebooks have already been authored. The course curriculum decides whether Colab is genuinely useful. Each notebook must have a local or non-Colab alternative when feasible.
