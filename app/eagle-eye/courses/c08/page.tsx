import { ActionSubmitButton } from "@/components/action-submit-button";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEagleEyeOverview } from "@/lib/eagle-eye/overview";
import { publishC08CourseAction } from "./actions";
import styles from "./c08.module.css";

const COURSE_SLUG = "workflow-and-business-process-automation";

export default async function C08ReviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login?next=/eagle-eye/courses/c08");
  const overview = await getEagleEyeOverview(user.id);
  if (!overview.configured || !overview.authorized) notFound();

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    notFound();
  }

  const { data: course, error: courseError } = await admin
    .from("courses")
    .select("id,title,description,status,access_type,certificate_enabled,certificate_requires_practical_verification,estimated_minutes,published_at")
    .eq("slug", COURSE_SLUG)
    .maybeSingle();
  if (courseError || !course) notFound();

  const [modulesResult, assessmentsResult] = await Promise.all([
    admin.from("course_modules")
      .select("id,module_number,title,goal,status,lessons(id,lesson_number,title,status,content)")
      .eq("course_id", course.id)
      .order("module_number", { ascending: true }),
    admin.from("assessments")
      .select("id,assessment_type,status,required_for_certificate")
      .eq("course_id", course.id),
  ]);
  if (modulesResult.error || assessmentsResult.error) throw new Error("C08 content could not be loaded.");

  const modules = modulesResult.data ?? [];
  const assessments = assessmentsResult.data ?? [];
  const assessmentIds = assessments.map((assessment) => assessment.id);
  const { data: questions, error: questionsError } = assessmentIds.length
    ? await admin.from("assessment_questions").select("id,assessment_id").in("assessment_id", assessmentIds)
    : { data: [], error: null };
  if (questionsError) throw new Error("C08 assessment questions could not be loaded.");

  const questionIds = (questions ?? []).map((question) => question.id);
  const { count: answerKeyCount, error: answerKeyError } = questionIds.length
    ? await admin.from("assessment_answer_keys").select("question_id", { count: "exact", head: true }).in("question_id", questionIds)
    : { count: 0, error: null };
  if (answerKeyError) throw new Error("Protected C08 answer keys could not be checked.");

  const lessons = modules.flatMap((module) => module.lessons ?? []);
  const requiredCapstones = lessons.filter((lesson) => {
    const content = lesson.content as { practical_exercise?: { verification_required?: boolean } } | null;
    return content?.practical_exercise?.verification_required === true;
  }).length;
  const colabLabs = lessons.filter((lesson) => {
    const content = lesson.content as { colab_lab?: { enabled?: boolean } } | null;
    return content?.colab_lab?.enabled === true;
  }).length;
  const ready = modules.length === 8
    && lessons.length === 24
    && assessments.length === 33
    && (questions?.length ?? 0) === 200
    && (answerKeyCount ?? 0) === 200
    && assessments.filter((assessment) => assessment.required_for_certificate).length === 9
    && requiredCapstones === 1
    && colabLabs === 1
    && course.access_type === "paid"
    && course.certificate_enabled
    && course.certificate_requires_practical_verification;
  const params = await searchParams;

  return (
    <main className="eagle-page">
      <header className="eagle-header">
        <Brand />
        <div className="eagle-header-right">
          <Link href="/eagle-eye" className="header-link">Back to Eagle Eye</Link>
          <span className="eagle-private-label">OWNER REVIEW</span>
        </div>
      </header>
      <div className="eagle-layout">
        <aside className="eagle-sidebar" aria-label="Eagle Eye navigation">
          <p className="eyebrow">COMMAND CENTRE</p>
          <Link href="/eagle-eye">Overview</Link>
          <Link href="/eagle-eye/courses/c08" className="active">C08 course review</Link>
          <Link href="/eagle-eye/practical-reviews">Practical reviews</Link>
          <Link href="/eagle-eye/legacy-scholarship">Legacy scholarship</Link>
          <div className="eagle-sidebar-footer"><span>KAIZORA AI ACADEMY</span><small>Owner access only</small></div>
        </aside>
        <div className="eagle-main">
          <section className="eagle-heading">
            <div>
              <p className="eyebrow">COURSE CONTENT · C08</p>
              <h1>Workflow and Business <span>Process Automation.</span></h1>
              <p>{course.description}</p>
            </div>
            <span className={`${styles.courseStatus} ${course.status === "published" ? styles.published : ""}`}>{course.status}</span>
          </section>

          {params.published === "1" && <p className={styles.notice}>C08 has been published. The scholarship invitation gate is still separate and remains locked until the public launch is recorded.</p>}

          <section className="eagle-section">
            <div className="eagle-section-heading"><div><p className="eyebrow">PUBLISH READINESS</p><h2>Content and credential checks</h2></div><span>{ready ? "All checks passed" : "Review required"}</span></div>
            <div className={styles.metrics}>
              <div><span>Modules</span><strong>{modules.length}/8</strong></div>
              <div><span>Lessons</span><strong>{lessons.length}/24</strong></div>
              <div><span>Assessments</span><strong>{assessments.length}/33</strong></div>
              <div><span>Questions</span><strong>{questions?.length ?? 0}/200</strong></div>
              <div><span>Protected answer keys</span><strong>{answerKeyCount ?? 0}/200</strong></div>
              <div><span>Required capstone tasks</span><strong>{requiredCapstones}/1</strong></div>
              <div><span>Colab practical labs</span><strong>{colabLabs}/1</strong></div>
            </div>
            <div className={styles.checkList}>
              <p><span>✓</span> Course stays paid in the public catalogue.</p>
              <p><span>✓</span> Formal certificate enabled.</p>
              <p><span>✓</span> One required capstone practical review at lesson 8.2.</p>
              <p><span>✓</span> Eight module quizzes and one final assessment are required for certification.</p>
              <p><span>✓</span> Lesson quiz answer keys are stored separately from learner-visible question data.</p>
            </div>
            <div className={styles.publishBox}>
              <div>
                <h3>{course.status === "published" ? "Course is live" : "C08 is still a draft"}</h3>
                <p>{course.status === "published" ? "Learners can find the course in the public catalogue. Scholarship invitations still require the separate launch gate." : "Publishing makes C08 visible in the public course catalogue. It does not send scholarship emails or enroll any legacy students."}</p>
              </div>
              {course.status === "published" ? (
                <Link href={`/courses/${COURSE_SLUG}`} className="button button-primary">View public course</Link>
              ) : (
                <form action={publishC08CourseAction} className={styles.publishForm}>
                  <label>
                    Type PUBLISH C08 to confirm
                    <input type="text" name="confirmText" autoComplete="off" required placeholder="PUBLISH C08" />
                  </label>
                  <ActionSubmitButton className="button button-primary" disabled={!ready} pendingLabel="Publishing C08…">Publish C08</ActionSubmitButton>
                </form>
              )}
            </div>
            {!ready && course.status !== "published" && <p className={styles.warning}>Publishing is disabled until every structural and credential check passes.</p>}
          </section>

          <section className="eagle-section">
            <div className="eagle-section-heading"><div><p className="eyebrow">COURSE OUTLINE</p><h2>Eight modules</h2></div><span>24-28 hours estimated</span></div>
            <div className={styles.moduleList}>
              {modules.map((module) => (
                <article className="eagle-panel" key={module.id}>
                  <div className={styles.moduleHeading}>
                    <div><p className="eyebrow">MODULE {String(module.module_number).padStart(2,"0")}</p><h3>{module.title}</h3></div>
                    <span>{module.lessons?.length ?? 0} lessons</span>
                  </div>
                  <p className={styles.goal}>{module.goal}</p>
                  <ol>
                    {(module.lessons ?? []).sort((a,b) => a.lesson_number.localeCompare(b.lesson_number, undefined, { numeric: true })).map((lesson) => (
                      <li key={lesson.id}>
                        <span>{lesson.lesson_number}</span>
                        <strong>{lesson.title}</strong>
                        {lesson.lesson_number === "8.2" && <em>Required capstone verification</em>}
                      </li>
                    ))}
                  </ol>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
