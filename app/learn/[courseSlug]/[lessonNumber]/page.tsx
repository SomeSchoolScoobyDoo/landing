import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { markActivityCompleteAction } from "@/app/learn/actions";
import { getLessonActivities } from "@/lib/courses/activities";
import { getCourseAssessmentForLearner, getLessonForLearner } from "@/lib/courses/lessons";
import { AssessmentQuiz } from "./assessment-quiz";
import { LearnerNavigation } from "@/components/learner-navigation";
import { LearnerCourseSidebar } from "@/components/learner-course-sidebar";
import { ColabLabLauncher } from "@/components/colab-lab-launcher";
import { CourseCompletionBadge } from "@/components/course-completion-badge";

type Props = {
  params: Promise<{ courseSlug: string; lessonNumber: string }>;
  searchParams: Promise<{ activity?: string }>;
};

export default async function LessonPage({ params, searchParams }: Props) {
  const [{ courseSlug, lessonNumber: lessonId }, query] = await Promise.all([params, searchParams]);
  const result = await getLessonForLearner(courseSlug, lessonId);
  if (!result.user) redirect("/login");
  if (!result.enrolled) redirect(`/courses/${courseSlug}`);
  if (!result.lesson) notFound();

  const lesson = result.lesson;
  const content = lesson.content ?? {};
  const colabLab = content.colab_lab;
  const activityDefinitions = getLessonActivities({
    content: content as Record<string, unknown>,
    youtube_url: lesson.youtube_url,
    hasResources: result.resources.length > 0,
    hasQuiz: Boolean(result.assessment?.assessment_questions?.length),
    hasFinalAssessment: result.hasFinalAssessment,
    includeCertification: result.nextLesson === null,
  });
  if (activityDefinitions.length === 0) notFound();
  const requestedActivity = activityDefinitions.find((item) => item.key === query.activity);
  const activity = requestedActivity ?? activityDefinitions[0];
  const activityIndex = activityDefinitions.findIndex((item) => item.key === activity.key);
  const finalAssessmentResult = activity.key === "final-assessment"
    ? await getCourseAssessmentForLearner(courseSlug, "final_assessment")
    : null;
  const activityState = result.modules
    .flatMap((module) => module.lessons)
    .find((item) => item.id === lesson.id)?.activities.find((item) => item.key === activity.key);
  const completed = Boolean(activityState?.completed);
  const progress = result.totalActivityCount
    ? Math.round((result.completedActivityCount / result.totalActivityCount) * 100)
    : 0;
  const previousActivity = activityDefinitions[activityIndex - 1];
  const nextActivity = activityDefinitions[activityIndex + 1];

  function activityLink(key: string) {
    return `/learn/${courseSlug}/${lesson.id}?activity=${key}`;
  }

  return (
    <main className="lesson-page">
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Kaizora AI Academy home"><Image src="/kaizora-logo.svg" alt="" width={30} height={36} priority /><span>kaizora<span className="brand-light"> AI Academy</span></span></Link>
        <LearnerNavigation />
      </header>
      <div className="learner-learning-layout">
        <LearnerCourseSidebar courseSlug={courseSlug} modules={result.modules} activeLessonId={lesson.id} activeActivityKey={activity.key} />
        <div className="learner-lesson-main">
          <div className="learner-course-progress" aria-label={`Course activity progress: ${progress}%`}>
            <div className="learner-course-progress-copy"><span>Course progress</span><strong>{progress}%</strong></div>
            <div className="learner-course-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ width: `${progress}%` }} /></div>
            <p className="learner-course-progress-detail">{result.completedActivityCount} of {result.totalActivityCount} activities completed</p>
          </div>
          <article className="lesson-content learner-activity-content">
            <Link className="course-back-link" href={`/courses/${courseSlug}`}>← Back to course</Link>
            <p className="eyebrow">MODULE {lesson.course_modules.module_number}: {lesson.course_modules.title}</p>
            <p className="learner-activity-context">{lesson.lesson_number}. {lesson.title} <span>·</span> Activity {activityIndex + 1} of {activityDefinitions.length}</p>
            <h1>{activity.title}</h1>
            {activity.key === "certification" ? <p className="lesson-meta">Final activity · Course completion</p> : <p className="lesson-meta">{lesson.estimated_minutes} minutes for this lesson · {completed ? "Completed" : "In progress"}</p>}

            {activity.key === "overview" && (
              <section><h2>What you&apos;ll learn</h2><p>{content.simple_explanation}</p>
                {Array.isArray(content.what_you_will_need) && content.what_you_will_need.length > 0 && <><h3>What you will need</h3><ul>{content.what_you_will_need.map((item, index) => <li key={index}>{item}</li>)}</ul></>}
              </section>
            )}
            {activity.key === "video" && lesson.youtube_url && (
              <section><h2>Watch the lesson</h2><div className="lesson-video-embed"><iframe src={lesson.youtube_url.replace("watch?v=", "embed/").replace("youtu.be/", "www.youtube.com/embed/")} title={`Video lesson: ${lesson.title}`} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /><p><a href={lesson.youtube_url} target="_blank" rel="noreferrer">Open on YouTube ↗</a></p></div></section>
            )}
            {activity.key === "guide" && Array.isArray(content.step_by_step_guide) && (
              <section><h2>Step-by-step guide</h2><ol>{content.step_by_step_guide.map((step, index) => <li key={index}>{step}</li>)}</ol></section>
            )}
            {activity.key === "key-terms" && Array.isArray(content.key_terms) && (
              <section><h2>Key terms</h2><dl>{content.key_terms.map((item, index) => <div key={index}><dt>{item.term}</dt><dd>{item.meaning}</dd></div>)}</dl></section>
            )}
            {activity.key === "lab" && colabLab?.enabled === true && <ColabLabLauncher lessonId={lesson.id} lab={colabLab} />}
            {activity.key === "exercise" && content.practical_exercise && (
              <section><h2>{content.practical_exercise.task_title || "Practical exercise"}</h2><p>{content.practical_exercise.instructions}</p>{content.practical_exercise.expected_outcome && <p><strong>Expected outcome:</strong> {content.practical_exercise.expected_outcome}</p>}
                <p className="learner-activity-note">Complete and submit this exercise using its submission instructions. Its verification status is tracked separately.</p>
              </section>
            )}
            {activity.key === "resources" && result.resources.length > 0 && (
              <section><h2>Learning resources</h2><ul>{result.resources.map((resource) => <li key={resource.id}><strong>{resource.title}</strong>{resource.description && <p>{resource.description}</p>}<a href={resource.url} target="_blank" rel="noreferrer">Open resource ↗</a></li>)}</ul><p>Secure resource links expire after five minutes.</p></section>
            )}
            {activity.key === "final-assessment" && finalAssessmentResult && (
              finalAssessmentResult.assessment ? (
                finalAssessmentResult.lockedReason ? (
                  <section className="learner-activity-note" role="status">
                    <h2>Complete the course requirements first</h2>
                    <p>{finalAssessmentResult.lockedReason}</p>
                  </section>
                ) : (
                  <AssessmentQuiz
                    assessmentId={finalAssessmentResult.assessment.id}
                    returnToLessonId={lesson.id}
                    courseSlug={courseSlug}
                    title={finalAssessmentResult.assessment.title}
                    instructions={finalAssessmentResult.assessment.instructions}
                    passingScore={finalAssessmentResult.assessment.passing_score_percentage}
                    maxAttempts={finalAssessmentResult.assessment.max_attempts}
                    attemptsUsed={finalAssessmentResult.assessmentAttempts.length}
                    latestAttempt={finalAssessmentResult.assessmentAttempts[0] ?? null}
                    questions={finalAssessmentResult.assessment.assessment_questions}
                  />
                )
              ) : (
                <section className="learner-activity-note"><p>The final assessment is not available right now.</p></section>
              )
            )}
            {activity.key === "quiz" && result.assessment && (
              <AssessmentQuiz assessmentId={result.assessment.id} lessonId={lesson.id} courseSlug={courseSlug} title={result.assessment.title} instructions={result.assessment.instructions} passingScore={result.assessment.passing_score_percentage} maxAttempts={result.assessment.max_attempts} attemptsUsed={result.assessmentAttempts.length} latestAttempt={result.assessmentAttempts[0] ?? null} questions={result.assessment.assessment_questions} />
            )}

            {activity.key !== "quiz" && activity.key !== "exercise" && activity.key !== "lab" && activity.key !== "final-assessment" && activity.key !== "certification" && (
              <div className="lesson-completion-area">
                {completed ? <p className="lesson-completed-status" role="status">✓ Activity completed</p> : (
                  <form action={markActivityCompleteAction}>
                    <input type="hidden" name="lessonId" value={lesson.id} />
                    <input type="hidden" name="courseSlug" value={courseSlug} />
                    <input type="hidden" name="activityKey" value={activity.key} />
                    <button className="button button-primary" type="submit">Mark activity complete <span>→</span></button>
                  </form>
                )}
              </div>
            )}
            {activity.key === "certification" && result.completion && (
              <section className="learner-course-finish" aria-labelledby="course-finish-title">
                <span className="learner-course-finish-mark" aria-hidden="true">✓</span>
                <p className="eyebrow">YOU MADE IT</p>
                <h2 id="course-finish-title">You&apos;ve reached the end of {result.completion.courseTitle}.</h2>
                <p className="learner-course-finish-copy">That&apos;s the final activity in this course. Your learning progress is saved, and this is where your course achievement lives.</p>
                {result.completion.courseBadge ? (
                  <div className="learner-course-award">
                    <h3>Your course badge</h3>
                    <CourseCompletionBadge
                      learnerName={result.completion.learnerName}
                      courseTitle={result.completion.courseBadge.course_title}
                      issuedAt={result.completion.courseBadge.issued_at}
                    />
                    <p>{result.completion.courseBadge.badge_description}</p>
                    <Link className="button button-primary" href="/badges">View all my badges <span>→</span></Link>
                  </div>
                ) : result.completion.courseCertificate ? (
                  <div className="learner-course-award">
                    <h3>Your certificate is ready</h3>
                    <p>{result.completion.courseCertificate.certificate_title}</p>
                    <p className="learner-course-certificate-number">{result.completion.courseCertificate.certificate_number}</p>
                    <Link className="button button-primary" href="/certificates">View my certificate <span>→</span></Link>
                  </div>
                ) : (
                  <div className="learner-course-award learner-course-award-pending">
                    <h3>Your course achievement</h3>
                    <p>Your badge or certificate will appear here once the course&apos;s completion requirements have been recorded.</p>
                    <div className="learner-course-award-links">
                      <Link className="button button-primary" href="/badges">My badges <span>→</span></Link>
                      {result.completion.certificateEnabled && <Link className="button button-secondary" href="/certificates">Check certificate eligibility</Link>}
                    </div>
                  </div>
                )}
              </section>
            )}
            <nav className="lesson-navigation" aria-label="Move between activities">
              {previousActivity && <Link href={activityLink(previousActivity.key)}>← {previousActivity.title}</Link>}
              {nextActivity && <Link href={activityLink(nextActivity.key)}>{nextActivity.title} →</Link>}
              {!nextActivity && result.nextLesson && <Link href={`/learn/${courseSlug}/${result.nextLesson.id}`}>Next lesson →</Link>}
            </nav>
          </article>
        </div>
      </div>
    </main>
  );
}
