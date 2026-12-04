import { ActionSubmitButton } from "@/components/action-submit-button";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { TrainingRequestForm } from "@/components/training-request-form";
import { updateOrganizationTrainingRequestAction } from "@/app/training/actions";
import { AuthorizationError, requireOrganizationRole } from "@/lib/auth/authorization";
import { createClient } from "@/lib/supabase/server";

type TrainingRequest = {
  id: string;
  request_type: string;
  organization_name: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  engagement_type: string;
  delivery_mode: string;
  subject: string;
  audience_level: string;
  participant_count: number;
  duration_days: number;
  objectives: string;
  preferred_dates: string;
  location_country: string;
  location_state: string;
  location_city: string;
  venue_address: string;
  accommodation_needed: boolean;
  meals_needed: boolean;
  logistics_notes: string;
  budget_range: string;
  follow_up_channel: string;
  status: string;
  internal_notes: string;
  created_at: string;
};

const statusLabels: Record<string, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  needs_information: "Needs information",
  proposal_sent: "Proposal sent",
  negotiating: "Negotiating",
  accepted: "Accepted",
  declined: "Declined",
  completed: "Completed",
};

function label(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default async function OrganizationTrainingRequestsPage({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = await params;
  try {
    await requireOrganizationRole(organizationId, ["school_admin", "corporate_admin"]);
  } catch (error) {
    if (error instanceof AuthorizationError && error.statusCode === 401) redirect("/login");
    notFound();
  }

  const supabase = await createClient();
  const [{ data: organization }, { data, error }] = await Promise.all([
    supabase.from("organizations").select("id, name, organization_type").eq("id", organizationId).maybeSingle(),
    supabase.from("training_requests").select("*").eq("organization_id", organizationId).order("created_at", { ascending: false }).limit(100),
  ]);

  if (!organization) notFound();
  if (error) throw new Error("Training requests could not be loaded. Please refresh.");

  const requests = (data ?? []) as TrainingRequest[];

  return (
    <main className="org-training-admin">
      <header className="site-header">
        <Brand />
        <nav aria-label="Organization administration"><Link href={`/organizations/${organizationId}/admin`}>Workspace overview</Link><Link href="/">Academy home</Link></nav>
      </header>
      <section className="org-training-heading">
        <p className="eyebrow">ORGANISATION WORKSPACE · ADMINISTRATION</p>
        <h1>Training <span>requests.</span></h1>
        <p>Request tailored lessons, workshops, seminars or training programmes for your people. Track the requests associated with this workspace here.</p>
      </section>
      <section className="org-training-content">
        <div className="org-training-form-section">
          <div><p className="eyebrow">PLAN A PROGRAMME</p><h2>Request training for {organization.name}.</h2><p>Your request is linked to this organisation and is visible to its authorised administrators.</p></div>
          <TrainingRequestForm organizationId={organization.id} organizationName={organization.name} />
        </div>
        <section className="org-training-list">
          <div className="org-training-list-heading"><div><p className="eyebrow">YOUR ORGANISATION</p><h2>Request history</h2></div><span>{requests.length} requests</span></div>
          {requests.length === 0 ? (
            <div className="org-training-empty"><h3>No training requests yet.</h3><p>Requests submitted for this organisation will appear here, along with their review and proposal status.</p></div>
          ) : (
            <div className="org-training-cards">
              {requests.map((request) => (
                <article className="org-training-card" key={request.id}>
                  <div className="org-training-card-top">
                    <div><p className="eyebrow">{new Date(request.created_at).toLocaleDateString("en-NG", {day:"numeric",month:"short",year:"numeric"})} · {label(request.engagement_type)}</p><h3>{request.subject}</h3></div>
                    <span className="org-training-status">{statusLabels[request.status] ?? label(request.status)}</span>
                  </div>
                  <div className="org-training-facts">
                    <span>{label(request.delivery_mode)}</span><span>{request.participant_count} participants</span><span>{request.duration_days} day(s)</span><span>{request.follow_up_channel} follow-up</span>
                  </div>
                  <p>{request.objectives}</p>
                  <details><summary>Contact and logistics</summary>
                    <dl>
                      <div><dt>Contact</dt><dd>{request.contact_name} · {request.contact_email} · {request.contact_phone}</dd></div>
                      <div><dt>Location</dt><dd>{[request.venue_address, request.location_city, request.location_state, request.location_country].filter(Boolean).join(", ") || "Live virtual"}</dd></div>
                      <div><dt>Schedule</dt><dd>{request.preferred_dates || "Not specified"}</dd></div>
                      <div><dt>Accommodation</dt><dd>{request.accommodation_needed ? "Requested" : "Not requested"}</dd></div>
                      <div><dt>Meals</dt><dd>{request.meals_needed ? "Include in proposal" : "Not requested"}</dd></div>
                      <div><dt>Other logistics</dt><dd>{request.logistics_notes || "None provided"}</dd></div>
                      <div><dt>Indicative budget</dt><dd>{request.budget_range || "Not provided"}</dd></div>
                    </dl>
                  </details>
                  <form action={updateOrganizationTrainingRequestAction} className="org-training-update">
                    <input type="hidden" name="organizationId" value={organizationId} />
                    <input type="hidden" name="requestId" value={request.id} />
                    <label>Status<select name="status" defaultValue={request.status}>{Object.entries(statusLabels).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>
                    <label className="org-training-notes">Internal notes<textarea name="internalNotes" defaultValue={request.internal_notes} rows={2} maxLength={4000} placeholder="Notes for authorised administrators" /></label>
                    <ActionSubmitButton pendingLabel="Saving update…">Save update</ActionSubmitButton>
                  </form>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
      <style>{`
        .org-training-admin{min-height:100vh;background:var(--paper);color:var(--ink)}
        .org-training-heading{padding:58px clamp(22px,8vw,112px);background:var(--soft)}
        .org-training-heading h1{font:800 clamp(42px,6vw,66px)/1.05 Manrope,Arial,sans-serif;letter-spacing:-2.8px;color:var(--navy-deep);margin:0}
        .org-training-heading h1 span{color:var(--orange)}
        .org-training-heading>p:last-child{max-width:700px;color:var(--muted);font-size:14px;line-height:1.8}
        .org-training-content{max-width:1160px;margin:0 auto;padding:50px 22px 90px}
        .org-training-form-section>div:first-child{max-width:650px;margin-bottom:22px}
        .org-training-form-section h2,.org-training-list h2{font:800 clamp(26px,4vw,36px)/1.1 Manrope,Arial,sans-serif;letter-spacing:-1.2px;color:var(--navy-deep);margin:0 0 10px}
        .org-training-form-section>div:first-child>p:last-child{font-size:13px;color:var(--muted);line-height:1.7}
        .org-training-list{margin-top:70px}
        .org-training-list-heading{display:flex;justify-content:space-between;align-items:end;gap:16px;margin-bottom:22px}
        .org-training-list-heading>span{font-size:12px;color:var(--muted)}
        .org-training-empty{padding:30px;border:1px solid var(--line);border-radius:8px}.org-training-empty h3{margin:0 0 8px}.org-training-empty p{margin:0;color:var(--muted);font-size:13px}
        .org-training-cards{display:grid;gap:16px}
        .org-training-card{border:1px solid var(--line);border-radius:9px;padding:22px;background:var(--paper)}
        .org-training-card-top{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}
        .org-training-card h3{font:700 21px Manrope,Arial,sans-serif;margin:0 0 10px;color:var(--navy-deep)}
        .org-training-status{font-size:10px;font-weight:700;padding:7px 10px;background:var(--soft);border-radius:20px;white-space:nowrap}
        .org-training-facts{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 14px}
        .org-training-facts span{font-size:10px;color:var(--muted);background:var(--soft);padding:6px 9px;border-radius:20px}
        .org-training-card>p{font-size:13px;line-height:1.7;color:var(--muted)}
        .org-training-card details{margin-top:14px;font-size:12px}.org-training-card summary{cursor:pointer;font-weight:700}
        .org-training-card dl{display:grid;gap:9px;margin-top:14px}.org-training-card dl div{display:grid;grid-template-columns:140px 1fr;gap:12px}.org-training-card dt{font-weight:700;color:var(--muted)}.org-training-card dd{margin:0;overflow-wrap:anywhere}
        .org-training-update{display:grid;grid-template-columns:minmax(150px,.4fr) minmax(200px,1fr) auto;gap:12px;align-items:end;border-top:1px solid var(--line);padding-top:17px;margin-top:17px}
        .org-training-update label{display:grid;gap:7px;font-size:11px;font-weight:700}.org-training-update select,.org-training-update textarea{width:100%;border:1px solid var(--line);border-radius:6px;background:var(--paper);color:var(--ink);padding:10px;font:inherit}
        .org-training-update button{border:0;border-radius:6px;padding:11px 14px;background:var(--navy);color:#fff;font-weight:700;cursor:pointer}
        @media(max-width:680px){.org-training-update{grid-template-columns:1fr}.org-training-notes{grid-column:auto}.org-training-card-top{flex-direction:column}.org-training-card dl div{grid-template-columns:1fr;gap:3px}}
      `}</style>
    </main>
  );
}
