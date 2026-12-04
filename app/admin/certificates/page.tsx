import { ActionSubmitButton } from "@/components/action-submit-button";
import Link from "next/link";
import { requireAcademyAdmin } from "@/lib/auth/academy-admin";
import {
  activateCertificateTemplateAction,
  configureCourseCertificateAction,
  reissueCertificateAction,
  revokeCertificateAction,
} from "./actions";
import styles from "./admin-certificates.module.css";

type Course = {
  id: string;
  slug: string;
  title: string;
  status: string;
  certificate_enabled: boolean;
  certificate_requires_practical_verification: boolean;
  certificate_requires_completion_review: boolean;
};

type Assessment = {
  id: string;
  course_id: string;
  title: string;
  assessment_type: string;
  status: string;
  required_for_certificate: boolean;
};

type IssuedCertificate = {
  id: string;
  certificate_number: string;
  user_id: string;
  course_id: string;
  learner_name_snapshot: string;
  course_title_snapshot: string;
  issued_at: string;
  status: string;
  revocation_reason: string | null;
};

export default async function AdminCertificatesPage({
  searchParams,
}: {
  searchParams: Promise<{ updated?: string; template?: string; revoked?: string; reissued?: string }>;
}) {
  const params = await searchParams;
  const { supabase } = await requireAcademyAdmin();

  const [courseResult, certificateResult, templateResult] = await Promise.all([
    supabase
      .from("courses")
      .select("id, slug, title, status, certificate_enabled, certificate_requires_practical_verification, certificate_requires_completion_review")
      .order("title"),
    supabase
      .from("course_certificates")
      .select("id, certificate_number, user_id, course_id, learner_name_snapshot, course_title_snapshot, issued_at, status, revocation_reason")
      .order("issued_at", { ascending: false })
      .limit(50),
    supabase.rpc("get_certificate_template_status"),
  ]);

  if (courseResult.error || certificateResult.error || templateResult.error) {
    throw new Error("Certificate administration could not be loaded.");
  }

  const courses = (courseResult.data ?? []) as Course[];
  const certificates = (certificateResult.data ?? []) as IssuedCertificate[];
  const template = templateResult.data?.[0] as { version: string; is_active: boolean; signature_asset_path: string } | undefined;
  const courseIds = courses.map((course) => course.id);
  const assessmentResult = courseIds.length
    ? await supabase
        .from("assessments")
        .select("id, course_id, title, assessment_type, status, required_for_certificate")
        .in("course_id", courseIds)
        .eq("status", "published")
        .order("display_order")
    : { data: [], error: null };

  if (assessmentResult.error) throw new Error("Course assessments could not be loaded.");
  const assessments = (assessmentResult.data ?? []) as Assessment[];

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/dashboard" className={styles.backLink}>← Learner dashboard</Link>
        <p className={styles.eyebrow}>KAIZORA AI ACADEMY · ADMINISTRATION</p>
        <h1>Certificate controls</h1>
        <p>Configure which courses offer formal certificates, select mandatory assessments, and manage issued credentials. Badges remain separate.</p>
      </header>

      {params.updated === "1" && <p className={styles.success}>Course certificate settings saved.</p>}
      {params.revoked === "1" && <p className={styles.success}>Certificate revoked.</p>}
      {params.reissued === "1" && <p className={styles.success}>Certificate reissued.</p>}
      {params.template === "active" && <p className={styles.success}>The signed certificate template is active.</p>}
      {params.template === "missing" && <p className={styles.warning}>The approved signed certificate JPG artwork is missing. The template remains inactive.</p>}
      {params.template === "invalid" && <p className={styles.warning}>The original certificate artwork is not a valid JPEG image. The template remains inactive.</p>}

      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <div><p className={styles.eyebrow}>ARTWORK</p><h2>Certificate template</h2></div>
          <span className={template?.is_active ? styles.enabled : styles.pending}>{template?.is_active ? "Active" : "Inactive"}</span>
        </div>
        <p>The original signed JPG artwork is the reference. The renderer preserves both approved certificate designs and overlays only the learner- or tester-specific details.</p>
        {template?.is_active ? (
          <p className={styles.muted}>Active template version: {template.version}</p>
        ) : (
          <form action={activateCertificateTemplateAction}>
            <ActionSubmitButton className={styles.primaryButton} pendingLabel="Checking signature asset and activating template…">Check signature asset and activate template</ActionSubmitButton>
          </form>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>COURSE POLICY</p><h2>Eligibility settings</h2></div></div>
        <div className={styles.courseList}>
          {courses.map((course) => {
            const courseAssessments = assessments.filter((assessment) => assessment.course_id === course.id);
            return (
              <article className={styles.courseCard} key={course.id}>
                <div className={styles.courseHeading}>
                  <div><span className={styles.courseStatus}>{course.status}</span><h3>{course.title}</h3><small>{course.slug}</small></div>
                  <span className={course.certificate_enabled ? styles.enabled : styles.disabled}>
                    {course.certificate_enabled ? "Certificate enabled" : "Certificate disabled"}
                  </span>
                </div>
                <form action={configureCourseCertificateAction} className={styles.form}>
                  <input type="hidden" name="courseId" value={course.id} />
                  <label className={styles.toggle}>
                    <input type="checkbox" name="enabled" value="true" defaultChecked={course.certificate_enabled} />
                    <span>Offer a formal Certificate of Completion for this course</span>
                  </label>
                  <fieldset className={styles.fieldset}>
                    <legend>Assessments required for certification</legend>
                    {courseAssessments.length === 0 ? <p className={styles.muted}>No published assessments.</p> : courseAssessments.map((assessment) => (
                      <label className={styles.checkbox} key={assessment.id}>
                        <input type="checkbox" name="requiredAssessmentIds" value={assessment.id} defaultChecked={assessment.required_for_certificate} />
                        <span>{assessment.title} <small>({assessment.assessment_type === "final_assessment" ? "Final assessment" : "Lesson quiz"})</small></span>
                      </label>
                    ))}
                  </fieldset>
                  <fieldset className={styles.fieldset}>
                    <legend>Additional requirements</legend>
                    <input type="hidden" name="practicalVerificationRequired" value="true" />
                    <label className={styles.checkbox}>
                      <input type="checkbox" checked disabled readOnly />
                      <span>Require verified practical-task submissions (locked)</span>
                    </label>
                    <p className={styles.warningText}>This requirement cannot be disabled while practical exercises exist without verified submission records. Certificate issuance stays blocked until practical verification is implemented or the course content no longer requires it.</p>
                    <label className={styles.checkbox}>
                      <input type="checkbox" name="completionReviewRequired" value="true" defaultChecked={course.certificate_requires_completion_review} />
                      <span>Require additional course-completion review</span>
                    </label>
                    <p className={styles.warningText}>Additional course-completion review is not currently represented in the LMS. If checked, issuance remains blocked until a completion-review record exists.</p>
                  </fieldset>
                  <ActionSubmitButton className={styles.primaryButton} pendingLabel="Saving certificate settings…">Save course certificate settings</ActionSubmitButton>
                </form>
              </article>
            );
          })}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>CREDENTIAL CONTROL</p><h2>Recent certificates</h2></div><span>{certificates.length} shown</span></div>
        {certificates.length === 0 ? <p className={styles.muted}>No certificates have been issued.</p> : (
          <div className={styles.certificateList}>
            {certificates.map((certificate) => (
              <article className={styles.certificateRow} key={certificate.id}>
                <div>
                  <strong>{certificate.learner_name_snapshot}</strong>
                  <span>{certificate.course_title_snapshot} · {certificate.certificate_number}</span>
                  <small>{new Date(certificate.issued_at).toLocaleDateString()}</small>
                </div>
                <span className={certificate.status === "valid" ? styles.enabled : styles.disabled}>{certificate.status}</span>
                {certificate.status === "valid" ? (
                  <form action={revokeCertificateAction} className={styles.rowActions}>
                    <input type="hidden" name="certificateId" value={certificate.id} />
                    <label className={styles.reasonField}>
                      <span>Revocation reason</span>
                      <input name="reason" type="text" minLength={3} maxLength={1000} required defaultValue="Revoked by academy administrator after review." />
                    </label>
                    <ActionSubmitButton className={styles.dangerButton} pendingLabel="Revoking certificate…">Revoke</ActionSubmitButton>
                  </form>
                ) : (
                  <div className={styles.rowActions}>
                    <small className={styles.muted}>{certificate.revocation_reason}</small>
                    <form action={reissueCertificateAction}>
                      <input type="hidden" name="userId" value={certificate.user_id} />
                      <input type="hidden" name="courseId" value={certificate.course_id} />
                      <ActionSubmitButton className={styles.secondaryButton} pendingLabel="Reissuing certificate…">Authorised reissue</ActionSubmitButton>
                    </form>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
