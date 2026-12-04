export const COURSE_QA_SECTIONS = [
  {
    title: "Course Content",
    items: [
      "All planned modules are present.",
      "All lessons are complete and substantial.",
      "Lessons teach concepts properly, not just define terms.",
      "Instructions are clear and beginner-friendly where appropriate.",
      "Key terms are explained.",
      "Examples and case studies are relevant.",
      "No unnecessary filler or repetitive content.",
      "Course difficulty matches its stated level.",
    ],
  },
  {
    title: "Practical Learning",
    items: [
      "Every module includes meaningful practical work.",
      "Practical exercises have clear instructions.",
      "Learners know exactly what they are expected to produce.",
      "Expected outcomes are stated.",
      "Exercises become progressively more challenging.",
      "Practical tasks use accessible tools or provide alternatives.",
      "Colab labs are included where coding or data work benefits from them.",
      "Practical completion verification works where required.",
    ],
  },
  {
    title: "Assessments",
    items: [
      "Lesson quizzes are present and relevant.",
      "Questions test understanding, not just memorisation.",
      "Module assessments are sufficiently challenging.",
      "Final assessment reflects the whole course.",
      "Questions have correct answers and useful explanations.",
      "No duplicated, ambiguous or misleading questions.",
      "Assessment difficulty matches the course level.",
    ],
  },
  {
    title: "Projects and Capstone",
    items: [
      "A meaningful project or capstone is included where appropriate.",
      "Project instructions are complete.",
      "Required deliverables are clearly stated.",
      "Testing and evidence requirements are included.",
      "Assessment rubric is available.",
      "Pass criteria are clear.",
      "Project demonstrates the skills taught.",
    ],
  },
  {
    title: "Learning Resources",
    items: [
      "Relevant videos are included where useful.",
      "Video links have been checked.",
      "Videos supplement rather than replace lesson content.",
      "Documentation and external resources are relevant.",
      "No fabricated or broken links.",
      "Free alternatives exist where paid tools are mentioned.",
    ],
  },
  {
    title: "Learner Experience",
    items: [
      "Course player displays correctly.",
      "Lessons and navigation work.",
      "Videos load correctly.",
      "Practical exercises save correctly.",
      "Quiz submissions work.",
      "Progress tracking works.",
      "Completion status updates correctly.",
      "Mobile experience is usable.",
    ],
  },
  {
    title: "Certificates and Course Rules",
    items: [
      "Certificate eligibility matches the course settings.",
      "Certificate requirements are clearly explained.",
      "Required practical submissions are reviewed correctly.",
      "Course pricing and access settings are unchanged unless authorised.",
      "Existing learner progress and attempts are preserved.",
      "No unintended changes to scholarship or enrolment rules.",
    ],
  },
  {
    title: "Technical Quality",
    items: [
      "Course JSON passes validation.",
      "No missing fields or malformed content.",
      "No broken internal references.",
      "Build passes.",
      "Relevant learner-facing flows have been tested.",
      "Relevant admin review flows have been tested.",
      "No new security, privacy or access-control problems.",
      "Brand styling and colours remain intact.",
    ],
  },
  {
    title: "Final Review",
    items: [
      "Course has been reviewed from a learner's perspective.",
      "Course has been reviewed against the Kaizora course-depth standard.",
      "All identified issues have been fixed or documented.",
      "Course is ready for the next review stage.",
    ],
  },
] as const;

export function courseQaKey(sectionIndex: number, itemIndex: number) {
  return `s${sectionIndex + 1}_i${itemIndex + 1}`;
}
