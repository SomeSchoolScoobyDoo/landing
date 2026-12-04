import Link from "next/link";
import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { getEagleEyeOwner } from "@/lib/eagle-eye/auth";
import { COURSE_QA_SECTIONS, courseQaKey } from "@/lib/eagle-eye/course-qa";
import { saveCourseQaReviewAction } from "./actions";
import styles from "./qa.module.css";

export default async function CourseQaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const owner = await getEagleEyeOwner();
  if (!owner) redirect("/login?next=/eagle-eye/course-qa");
  const [{ data: courses, error: coursesError }, { data: reviews, error: reviewsError }] = await Promise.all([
    owner.admin.from("courses")
      .select("id,title,slug,difficulty,status,access_type,certificate_enabled,source_reference")
      .order("title", { ascending: true }),
    owner.admin.from("course_qa_reviews")
      .select("id,course_id,course_code,level,course_type,review_date,checklist,final_status,approved_for_next_course,created_at")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  if (coursesError) throw new Error("The course catalogue could not be loaded.");
  const params = await searchParams;
  const saved = params.saved === "1";

  return (
    <main className="eagle-page">
      <header className="eagle-header">
        <Brand />
        <div className="eagle-header-right"><Link href="/eagle-eye" className="header-link">Back to Eagle Eye</Link><span className="eagle-private-label">OWNER QA WORKSPACE</span></div>
      </header>
      <div className="eagle-layout">
        <aside className="eagle-sidebar" aria-label="Eagle Eye navigation">
          <p className="eyebrow">COMMAND CENTRE</p>
          <Link href="/eagle-eye">Overview</Link>
          <Link href="/eagle-eye/course-qa" className="active">Course QA dashboard</Link>
          <Link href="/eagle-eye/courses/c08">C08 course review</Link>
          <Link href="/eagle-eye/practical-reviews">Practical reviews</Link>
          <Link href="/eagle-eye/legacy-scholarship">Legacy scholarship</Link>
          <div className="eagle-sidebar-footer"><span>KAIZORA AI ACADEMY</span><small>Owner access only</small></div>
        </aside>
        <div className="eagle-main">
          <section className="eagle-heading">
            <div><p className="eyebrow">ACADEMIC QUALITY · OWNER WORKSPACE</p><h1>Course quality, <span>measured.</span></h1><p>One repeatable review standard for every course, from entry-level foundations to serious certificate-bearing programmes.</p></div>
            <span className="eagle-live-status"><i /> PRIVATE REVIEW</span>
          </section>
          {saved && <p className={styles.success} role="status">Review saved. It is recorded for the course and does not publish or change learner access.</p>}
          <section className="eagle-section">
            <div className="eagle-section-heading"><div><p className="eyebrow">REVIEW HISTORY</p><h2>Recent course reviews</h2></div><span>Latest 50 records</span></div>
            {reviewsError ? <p className={styles.notice}>Review history is unavailable. Apply the course QA database migration before saving reviews.</p> : (
              <div className={styles.history}>
                {(reviews ?? []).length === 0 ? <p className={styles.empty}>No course reviews recorded yet. Start with the first course below.</p> : (reviews ?? []).map((review) => {
                  const course = (courses ?? []).find((item) => item.id === review.course_id);
                  const checks = Object.values((review.checklist ?? {}) as Record<string, boolean>);
                  const passed = checks.filter(Boolean).length;
                  return <article key={review.id} className={styles.historyRow}>
                    <div><strong>{course?.title ?? review.course_code}</strong><small>{review.course_code} · {review.level} · {review.course_type} · {review.review_date}</small></div>
                    <div className={styles.historyMeta}><span>{passed}/{checks.length} checks</span><b data-status={review.final_status}>{review.final_status}</b><small>{review.approved_for_next_course ? "Next course approved" : "Not approved for next course"}</small></div>
                  </article>;
                })}
              </div>
            )}
          </section>
          <section className="eagle-section">
            <div className="eagle-section-heading"><div><p className="eyebrow">NEW REVIEW</p><h2>Course completion & quality assurance</h2></div><span>9 review areas</span></div>
            <form action={saveCourseQaReviewAction} className={styles.form}>
              <div className={styles.identityGrid}>
                <label>Course name<select name="courseId" required defaultValue=""><option value="" disabled>Select a course</option>{(courses ?? []).map((course) => <option key={course.id} value={course.id}>{course.title} · {course.status}</option>)}</select></label>
                <label>Course code<input name="courseCode" required placeholder="e.g. C08" /></label>
                <label>Level<select name="level" required defaultValue="Entry"><option>Entry</option><option>Intermediate</option><option>Advanced</option></select></label>
                <label>Course type<select name="courseType" required defaultValue="Free"><option>Free</option><option>Paid</option><option>Certificate-bearing</option></select></label>
                <label>Review date<input name="reviewDate" type="date" required defaultValue={new Date().toISOString().slice(0,10)} /></label>
                <label>Final status<select name="finalStatus" required defaultValue="Needs revision"><option>Passed</option><option>Passed with minor issues</option><option>Needs revision</option><option>Blocked</option></select></label>
              </div>
              {COURSE_QA_SECTIONS.map((section, sectionIndex) => (
                <fieldset className={styles.section} key={section.title}>
                  <legend><span>{String(sectionIndex + 1).padStart(2,"0")}</span>{section.title}</legend>
                  <div className={styles.checkGrid}>
                    {section.items.map((item, itemIndex) => {
                      const key = courseQaKey(sectionIndex, itemIndex);
                      return <label key={key}><input type="checkbox" name={key} /><span>{item}</span></label>;
                    })}
                  </div>
                </fieldset>
              ))}
              <div className={styles.notesGrid}>
                <label>Outstanding issues<textarea name="outstandingIssues" rows={4} placeholder="List anything still incomplete, unclear or blocked." /></label>
                <label>Changes made<textarea name="changesMade" rows={4} placeholder="Record fixes and improvements made during this review." /></label>
                <label>Validation/build results<textarea name="validationResults" rows={4} placeholder="Record JSON validation, build, tests, learner/admin flow checks and evidence." /></label>
              </div>
              <label className={styles.approval}><input type="checkbox" name="approvedForNextCourse" /><span>Approved to move to the next course. This is a workflow decision only and does not publish this course.</span></label>
              <div className={styles.notice}>Saving a review never publishes, merges, changes course pricing, modifies scholarship rules or edits learner progress and attempts.</div>
              <button className={styles.submit} type="submit">Save course QA review</button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
