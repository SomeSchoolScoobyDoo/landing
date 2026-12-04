import { ActionSubmitButton } from "@/components/action-submit-button";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import { getEagleEyeOverview } from "@/lib/eagle-eye/overview";
import { reviewPracticalSubmissionAction } from "./actions";
import styles from "./reviews.module.css";

const BUCKET = "course-practical-submissions";

export default async function PracticalReviewsPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login?next=/eagle-eye/practical-reviews");

  const overview = await getEagleEyeOverview(user.id);
  if (!overview.configured || !overview.authorized) notFound();

  const { data: submissions, error } = await supabase
    .from("course_practical_submissions")
    .select("id,user_id,course_id,lesson_id,submission_text,storage_path,artifact_filename,submitted_at")
    .eq("status", "pending")
    .order("submitted_at", { ascending: true });

  if (error) throw new Error("Practical submissions could not be loaded.");

  const rows = submissions ?? [];
  const userIds = [...new Set(rows.map((row) => row.user_id))];
  const courseIds = [...new Set(rows.map((row) => row.course_id))];
  const lessonIds = [...new Set(rows.map((row) => row.lesson_id))];

  const [profilesResult, coursesResult, lessonsResult] = await Promise.all([
    userIds.length ? supabase.from("profiles").select("id,full_name").in("id", userIds) : Promise.resolve({ data: [] }),
    courseIds.length ? supabase.from("courses").select("id,title,slug").in("id", courseIds) : Promise.resolve({ data: [] }),
    lessonIds.length ? supabase.from("lessons").select("id,lesson_number,title").in("id", lessonIds) : Promise.resolve({ data: [] }),
  ]);

  const profiles = new Map((profilesResult.data ?? []).map((item) => [item.id, item.full_name]));
  const courses = new Map((coursesResult.data ?? []).map((item) => [item.id, item]));
  const lessons = new Map((lessonsResult.data ?? []).map((item) => [item.id, item]));

  const reviewRows = await Promise.all(rows.map(async (row) => {
    const signedUrl = row.storage_path
      ? (await supabase.storage.from(BUCKET).createSignedUrl(row.storage_path, 300)).data?.signedUrl ?? null
      : null;
    return {
      ...row,
      learnerName: profiles.get(row.user_id) || "Learner",
      course: courses.get(row.course_id),
      lesson: lessons.get(row.lesson_id),
      signedUrl,
    };
  }));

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
          <Link href="/eagle-eye/courses/c08">C08 course review</Link>
          <Link href="/eagle-eye/practical-reviews" className="active">Practical reviews</Link>
          <Link href="/eagle-eye/legacy-scholarship">Legacy scholarship</Link>
          <div className="eagle-sidebar-footer"><span>KAIZORA AI ACADEMY</span><small>Owner access only</small></div>
        </aside>
        <div className="eagle-main">
          <section className="eagle-heading">
            <div>
              <p className="eyebrow">LEARNING QUALITY · PRACTICAL VERIFICATION</p>
              <h1>Practical <span>reviews.</span></h1>
              <p>Review learner evidence and approve work that meets the task requirements. No automatic emails are sent from this screen.</p>
            </div>
            <span className="eagle-live-status"><i /> PRIVATE REVIEW</span>
          </section>
          <section className="eagle-section">
            <div className="eagle-section-heading">
              <div><p className="eyebrow">WAITING FOR REVIEW</p><h2>Pending submissions</h2></div>
              <span>{reviewRows.length} awaiting review</span>
            </div>
            {reviewRows.length === 0 ? (
              <article className="eagle-panel"><h3>No pending submissions</h3><p>New practical evidence will appear here when a learner submits a required task.</p></article>
            ) : (
              <div className={styles.list}>
                {reviewRows.map((row) => (
                  <article className={`eagle-panel ${styles.reviewCard}`} key={row.id}>
                    <div className={styles.cardHeading}>
                      <div>
                        <p className="eyebrow">{row.course?.title ?? "Course"}</p>
                        <h3>{row.lesson?.lesson_number ? `${row.lesson.lesson_number}. ` : ""}{row.lesson?.title ?? "Practical task"}</h3>
                        <p><strong>Learner:</strong> {row.learnerName}</p>
                        <p><strong>Submitted:</strong> {new Date(row.submitted_at).toLocaleString("en-NG", { timeZone: "Africa/Lagos" })}</p>
                      </div>
                      <span className={styles.pending}>Pending</span>
                    </div>
                    {row.submission_text && <div className={styles.evidenceText}><strong>Learner notes</strong><p>{row.submission_text}</p></div>}
                    {row.signedUrl && <p><a className="text-link" href={row.signedUrl} target="_blank" rel="noreferrer">Open {row.artifact_filename || "uploaded evidence"} ↗</a></p>}
                    <form action={reviewPracticalSubmissionAction} className={styles.reviewForm}>
                      <input type="hidden" name="submissionId" value={row.id} />
                      <label>
                        Feedback for the learner
                        <textarea name="feedback" rows={3} maxLength={5000} placeholder="Explain what passed or what needs to change." />
                      </label>
                      <div className={styles.actions}>
                        <ActionSubmitButton className="button button-primary" name="decision" value="approved" pendingLabel="Approving practical work…">Approve practical work</ActionSubmitButton>
                        <ActionSubmitButton className={styles.revisionButton} name="decision" value="revision_requested" pendingLabel="Requesting changes…">Request changes</ActionSubmitButton>
                      </div>
                    </form>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
