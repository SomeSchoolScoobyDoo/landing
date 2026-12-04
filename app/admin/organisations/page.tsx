import Link from "next/link";
import { requireAcademyAdmin } from "@/lib/auth/academy-admin";
import { reviewOrganizationVerificationAction } from "./actions";
import styles from "./admin-organisations.module.css";

type VerificationRequest = {
  id: string;
  organization_id: string;
  organization_name: string;
  organization_type: "school" | "corporation";
  organization_status: string;
  verification_status: string;
  plan_tier: string;
  method: string;
  status: string;
  contact_name: string;
  applicant_position: string;
  operating_address: string;
  reason: string;
  requested_call_at: string | null;
  reviewer_notes: string | null;
  decision_reason: string | null;
  submitted_at: string;
};

const label = (value: string) => value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export default async function AdminOrganisationsPage({
  searchParams,
}: {
  searchParams: Promise<{ updated?: string; error?: string }>;
}) {
  const params = await searchParams;
  const { supabase } = await requireAcademyAdmin();
  const { data, error } = await supabase.rpc("list_platform_organization_verification_requests");
  if (error) throw new Error("Organisation verification requests could not be loaded.");
  const requests = (Array.isArray(data) ? data : []) as VerificationRequest[];
  const openRequests = requests.filter((request) => !["verified", "rejected"].includes(request.status));

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/dashboard" className={styles.back}>← Learner dashboard</Link>
        <p className={styles.eyebrow}>KAIZORA OPERATIONS</p>
        <h1>Organisation <span>verification.</span></h1>
        <p>Review institute and organisation applications before enabling invitations and multi-user workspaces.</p>
        <div className={styles.stats}><strong>{openRequests.length}</strong><span>open requests</span><strong>{requests.length}</strong><span>total requests</span></div>
      </header>

      {params.updated && <p className={styles.success} role="status">Verification request updated: {label(params.updated)}.</p>}
      {params.error && <p className={styles.error} role="alert">The review could not be saved. Check the request and try again.</p>}

      <section className={styles.list}>
        {requests.length === 0 ? <div className={styles.empty}><h2>No verification requests yet.</h2><p>New applications from institute and organisation administrators will appear here.</p></div> : requests.map((request) => (
          <article className={styles.card} key={request.id}>
            <div className={styles.cardHead}>
              <div><p className={styles.eyebrow}>{request.organization_type === "school" ? "INSTITUTE" : "ORGANISATION"} · {label(request.status)}</p><h2>{request.organization_name}</h2><span>{request.plan_tier} plan · Submitted {new Date(request.submitted_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</span></div>
              <span className={styles.status}>{label(request.verification_status)}</span>
            </div>
            <div className={styles.facts}>
              <div><small>Contact</small><strong>{request.contact_name}</strong></div>
              <div><small>Position</small><strong>{request.applicant_position}</strong></div>
              <div><small>Method</small><strong>{label(request.method)}</strong></div>
              <div><small>Workspace status</small><strong>{label(request.organization_status)}</strong></div>
            </div>
            <div className={styles.detail}><small>Operating address</small><p>{request.operating_address}</p></div>
            <div className={styles.detail}><small>How the workspace will be used</small><p>{request.reason}</p></div>
            {request.reviewer_notes && <div className={styles.detail}><small>Previous reviewer notes</small><p>{request.reviewer_notes}</p></div>}
            {!["verified", "rejected"].includes(request.status) ? (
              <form action={reviewOrganizationVerificationAction} className={styles.reviewForm}>
                <input type="hidden" name="requestId" value={request.id} />
                <label>Decision<select name="decision" defaultValue="needs_information"><option value="needs_information">Request more information</option><option value="verified">Approve and activate workspace</option><option value="rejected">Reject verification</option></select></label>
                <label>Internal reviewer notes<textarea name="reviewerNotes" rows={3} maxLength={4000} defaultValue={request.reviewer_notes ?? ""} placeholder="Evidence checked, call notes, identity confirmation..." /></label>
                <label>Decision reason<textarea name="decisionReason" rows={2} maxLength={2000} defaultValue={request.decision_reason ?? ""} placeholder="Explain the decision or the information still needed." /></label>
                <button type="submit">Save verification decision</button>
              </form>
            ) : <p className={styles.closed}>This request has been {label(request.status).toLowerCase()}.</p>}
          </article>
        ))}
      </section>
    </main>
  );
}
