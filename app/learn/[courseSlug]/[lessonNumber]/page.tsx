import { ActionSubmitButton } from "@/components/action-submit-button";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { markLessonCompleteAction } from "@/app/learn/actions";
import { submitPracticalWorkAction } from "@/app/learn/practical-actions";
import { getLessonForLearner } from "@/lib/courses/lessons";
import { AssessmentQuiz } from "./assessment-quiz";
import { ColabLabLauncher } from "@/components/colab-lab-launcher";
import styles from "./practical.module.css";

type Props = { params: Promise<{ courseSlug: string; lessonNumber: string }> };

function getYouTubeEmbedUrl(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    const videoId =
      host === "youtu.be"
        ? url.pathname.slice(1)
        : host.endsWith("youtube.com")
          ? url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts)\/([^/?]+)/)?.[1] ?? ""
          : "";
    return videoId ? `https://www.youtube-nocookie.com/embed/${videoId}` : null;
  } catch {
    return null;
  }
}

export default async function LessonPage({ params }: Props) {
  const { courseSlug, lessonNumber: lessonId } = await params;
  const result = await getLessonForLearner(courseSlug, lessonId);
  if (!result.user) redirect("/login");
  if (!result.enrolled) redirect(`/courses/${courseSlug}`);
  if (!result.lesson) notFound();

  const lesson = result.lesson;
  const content = lesson.content ?? {};
  const practicalExercise = content.practical_exercise as (typeof content.practical_exercise & {
    required_deliverables?: string[];
    acceptance_criteria?: string[];
    stretch_task?: string;
    reflection_prompt?: string;
  });
  const youtubeEmbedUrl = lesson.youtube_url ? getYouTubeEmbedUrl(lesson.youtube_url) : null;

  return (
    <main className="lesson-page">
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Kaizora AI Academy home"><Image src="/kaizora-logo.svg" alt="" width={30} height={36} priority /><span>kaizora<span className="brand-light"> AI Academy</span></span></Link>
        <nav aria-label="Lesson navigation"><Link href="/courses">All courses</Link><Link href="/dashboard">Dashboard</Link></nav>
      </header>
      <article className="lesson-content">
        <Link className="course-back-link" href={`/courses/${courseSlug}`}>← Back to course</Link>
        <p className="eyebrow">MODULE {lesson.course_modules.module_number}: {lesson.course_modules.title}</p>
        <h1>{lesson.lesson_number}. {lesson.title}</h1>
        {Array.isArray(content.what_you_will_need) && content.what_you_will_need.length > 0 && <section><h2>What you will need</h2><ul>{content.what_you_will_need.map((item, index) => <li key={index}>{item}</li>)}</ul></section>}
        <p className="lesson-meta">{lesson.estimated_minutes} minutes · {result.completed ? "Completed" : "In progress"}</p>
        {content.simple_explanation && <section><h2>What you&apos;ll learn</h2><p>{content.simple_explanation}</p></section>}
        {lesson.youtube_url && <section><h2>Video lesson</h2>{youtubeEmbedUrl ? <div className="lesson-video-embed"><iframe src={youtubeEmbedUrl} title={`Video lesson: ${lesson.title}`} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen style={{ width: "100%", aspectRatio: "16 / 9", border: 0 }} /><p><a href={lesson.youtube_url} target="_blank" rel="noreferrer">Open on YouTube ↗</a></p></div> : <p><a href={lesson.youtube_url} target="_blank" rel="noreferrer">Watch this lesson on YouTube ↗</a></p>}</section>}
        {Array.isArray(content.step_by_step_guide) && content.step_by_step_guide.length > 0 && <section><h2>Step-by-step guide</h2><ol>{content.step_by_step_guide.map((step, index) => <li key={index}>{step}</li>)}</ol></section>}
        {Array.isArray(content.key_terms) && content.key_terms.length > 0 && <section><h2>Key terms</h2><dl>{content.key_terms.map((item, index) => <div key={index}><dt>{item.term}</dt><dd>{item.meaning}</dd></div>)}</dl></section>}
        {content.colab_lab?.enabled === true && <ColabLabLauncher lessonId={lesson.id} lab={content.colab_lab} />}
        {content.practical_exercise && (
          <section>
            <h2>{content.practical_exercise.task_title || "Practical exercise"}</h2>
            <p>{content.practical_exercise.instructions}</p>
            {content.practical_exercise.expected_outcome && <p><strong>Expected outcome:</strong> {content.practical_exercise.expected_outcome}</p>}
            {content.practical_exercise.deliverables?.length ? <div><strong>What to submit</strong><ul>{content.practical_exercise.deliverables.map((item, index) => <li key={index}>{item}</li>)}</ul></div> : null}
            {content.practical_exercise.acceptance_criteria?.length ? <div><strong>How your work will be assessed</strong><ul>{content.practical_exercise.acceptance_criteria.map((item, index) => <li key={index}>{item}</li>)}</ul></div> : null}
            {content.practical_exercise.stretch_task ? <p><strong>Stretch task:</strong> {content.practical_exercise.stretch_task}</p> : null}
            {content.practical_exercise.reflection_prompts?.length ? <div><strong>Reflection</strong><ul>{content.practical_exercise.reflection_prompts.map((item, index) => <li key={index}>{item}</li>)}</ul></div> : null}
            {Array.isArray(practicalExercise.required_deliverables) && practicalExercise.required_deliverables.length > 0 && (
              <>
                <h3>What to produce</h3>
                <ul>{practicalExercise.required_deliverables.map((item: string, index: number) => <li key={index}>{item}</li>)}</ul>
              </>
            )}
            {Array.isArray(practicalExercise.acceptance_criteria) && practicalExercise.acceptance_criteria.length > 0 && (
              <>
                <h3>How your work will be checked</h3>
                <ul>{practicalExercise.acceptance_criteria.map((item: string, index: number) => <li key={index}>{item}</li>)}</ul>
              </>
            )}
            {practicalExercise.stretch_task && <p><strong>Stretch task:</strong> {practicalExercise.stretch_task}</p>}
            {practicalExercise.reflection_prompt && <p><strong>Reflection:</strong> {practicalExercise.reflection_prompt}</p>}
            {content.practical_exercise && (
              <div className={styles.submissionPanel}>
                <p className="eyebrow">{content.practical_exercise.verification_required === true ? "CAPSTONE SUBMISSION" : "PRACTICAL EXERCISE"}</p>
                <h3>{content.practical_exercise.verification_required === true ? "Submit your capstone work" : "Record your practical work"}</h3>
                <p>{content.practical_exercise.verification_required === true ? "Describe what you built, how you tested it and whether it met the stated outcome. Add evidence such as screenshots, exported files or test results when the task calls for it. Attachments are optional unless the instructions for this specific task say otherwise." : "Use these notes to record what you tried, what happened and what you learned. You can save notes on their own. Add a screenshot or other evidence only when it helps explain your work."}</p>
                <p className={styles.safety}>Remove passwords, API keys, access tokens and real customer information before uploading.</p>
                {result.practicalSubmission?.status === "approved" && (
                  <p className={styles.status} role="status">{content.practical_exercise.verification_required === true ? "✓ Your capstone has been approved. This practical requirement is complete." : "✓ Your exercise notes have been saved."}</p>
                )}
                {result.practicalSubmission?.status === "pending" && (
                  <p className={styles.status} role="status">{content.practical_exercise.verification_required === true ? "Your capstone is awaiting review. You do not need to submit it again." : "Your exercise notes have been received."}</p>
                )}
                {result.practicalSubmission?.status === "revision_requested" && (
                  <>
                    <p className={styles.status} role="status">{content.practical_exercise.verification_required === true ? "Changes were requested before this capstone can be approved." : "Your exercise notes have been received."}</p>
                    {result.practicalSubmission.reviewer_feedback && <p><strong>Review feedback:</strong> {result.practicalSubmission.reviewer_feedback}</p>}
                  </>
                )}
                {(!result.practicalSubmission || result.practicalSubmission.status === "revision_requested") && (
                  <form action={submitPracticalWorkAction} className={styles.form}>
                    <input type="hidden" name="lessonId" value={lesson.id} />
                    <input type="hidden" name="courseSlug" value={courseSlug} />
                    <label>
                      {content.practical_exercise.verification_required === true ? "Your capstone notes and test results" : "Your notes and findings"}
                      <textarea name="submissionText" rows={5} maxLength={10000} placeholder={content.practical_exercise.verification_required === true ? "Explain what you built, how you tested it, what passed, what failed and what you improved." : "Describe what you tried, what happened and what you learned."} />
                    </label>
                    <label>
                      Optional evidence file
                      <input type="file" name="evidenceFile" accept=".json,.pdf,.png,.jpg,.jpeg,.txt,.zip" />
                    </label>
                    <p className={styles.safety}>Accepted files: JSON, PDF, PNG, JPG, TXT or ZIP. Maximum 20 MB.</p>
                    <ActionSubmitButton className="button button-primary" pendingLabel={content.practical_exercise.verification_required === true ? "Submitting capstone…" : "Saving exercise notes…"}>{content.practical_exercise.verification_required === true ? <>Submit capstone for review <span>→</span></> : <>Save exercise notes <span>→</span></>}</ActionSubmitButton>
                  </form>
                )}
              </div>
            )}
          </section>
        )}
        {result.resources.length > 0 && (
          <section>
            <h2>Lesson resources</h2>
            <ul>
              {result.resources.map((resource) => (
                <li key={resource.id}>
                  <strong>{resource.title}</strong>
                  {resource.description && <p>{resource.description}</p>}
                  <a href={resource.url} target="_blank" rel="noreferrer">Open resource ↗</a>
                </li>
              ))}
            </ul>
            <p>Secure resource links expire after five minutes.</p>
          </section>
        )}
        {result.assessment && result.assessment.assessment_questions.length > 0 && (
          <AssessmentQuiz
            assessmentId={result.assessment.id}
            lessonId={lesson.id}
            courseSlug={courseSlug}
            title={result.assessment.title}
            instructions={result.assessment.instructions}
            passingScore={result.assessment.passing_score_percentage}
            maxAttempts={result.assessment.max_attempts}
            attemptsUsed={result.assessmentAttempts.length}
            latestAttempt={result.assessmentAttempts[0] ?? null}
            questions={result.assessment.assessment_questions}
          />
        )}
        <div className="lesson-completion-area">
          {result.completed ? (
            <p className="lesson-completed-status" role="status">✓ Lesson completed</p>
          ) : (
            <form action={markLessonCompleteAction}>
              <input type="hidden" name="lessonId" value={lesson.id}/>
              <input type="hidden" name="courseSlug" value={courseSlug}/>
              <ActionSubmitButton className="button button-primary" pendingLabel="Marking lesson complete…">Mark lesson complete <span>→</span></ActionSubmitButton>
            </form>
          )}
        </div>
        <nav className="lesson-navigation" aria-label="Move between lessons">
          {result.previousLesson && (
            <Link href={`/learn/${courseSlug}/${result.previousLesson.id}`}>
              ← Previous
            </Link>
          )}
          {result.nextLesson && (
            <Link href={`/learn/${courseSlug}/${result.nextLesson.id}`}>
              Next →
            </Link>
          )}
        </nav>
      </article>
    </main>
  );
}
