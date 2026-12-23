export type LessonActivity = {
  key: string;
  title: string;
  kind: "overview" | "video" | "guide" | "key-terms" | "lab" | "exercise" | "resources" | "quiz" | "final-assessment" | "certification";
};

type ActivityLesson = {
  content?: Record<string, unknown> | null;
  youtube_url?: string | null;
  hasResources?: boolean;
  hasQuiz?: boolean;
  hasFinalAssessment?: boolean;
  includeCertification?: boolean;
};

export function getLessonActivities(lesson: ActivityLesson): LessonActivity[] {
  const content = lesson.content ?? {};
  const activities: LessonActivity[] = [];
  if (typeof content.simple_explanation === "string" && content.simple_explanation.trim()) {
    activities.push({ key: "overview", title: "What you'll learn", kind: "overview" });
  }
  if (lesson.youtube_url) activities.push({ key: "video", title: "Video lesson", kind: "video" });
  if (Array.isArray(content.step_by_step_guide) && content.step_by_step_guide.length) {
    activities.push({ key: "guide", title: "Step-by-step guide", kind: "guide" });
  }
  if (Array.isArray(content.key_terms) && content.key_terms.length) {
    activities.push({ key: "key-terms", title: "Key terms", kind: "key-terms" });
  }
  if (content.colab_lab && typeof content.colab_lab === "object" && (content.colab_lab as { enabled?: boolean }).enabled) {
    activities.push({ key: "lab", title: "Colab lab", kind: "lab" });
  }
  if (content.practical_exercise && typeof content.practical_exercise === "object") {
    const exercise = content.practical_exercise as { task_title?: string };
    activities.push({ key: "exercise", title: exercise.task_title || "Practical exercise", kind: "exercise" });
  }
  if (lesson.hasResources) activities.push({ key: "resources", title: "Learning resources", kind: "resources" });
  if (lesson.hasQuiz) activities.push({ key: "quiz", title: "Knowledge check", kind: "quiz" });
  if (lesson.hasFinalAssessment) activities.push({ key: "final-assessment", title: "Final assessment", kind: "final-assessment" });
  if (lesson.includeCertification) activities.push({ key: "certification", title: "Course badge", kind: "certification" });
  return activities;
}
