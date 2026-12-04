import { ActionSubmitButton } from "@/components/action-submit-button";
import { notFound, redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import { updatePlatformTrainingRequestAction } from "@/app/training/actions";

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

const statuses = ["submitted", "under_review", "needs_information", "proposal_sent", "negotiating", "accepted", "declined", "completed"];

function label(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default async function PlatformTrainingRequestsPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const { data, error } = await supabase.functions.invoke("training-requests", {
    body: { action: "list_platform" },
  });
  if (error || !data?.ok) notFound();
  const requests = (data.requests ?? []) as TrainingRequest[];

  return (
    <main className="platform-training-admin">
      <header className="site-header"><Brand /><span>Private platform administration</span></header>
      <section className="platform-training-heading">
        <p className="eyebrow">KAIZORA OPERATIONS</p>
        <h1>Training <span>enquiries.</span></h1>
        <p>Review requests from individual learners, schools and organisations. Assess delivery, subject scope, participant numbers and logistics before preparing a tailored proposal.</p>
        <div className="platform-training-counts"><strong>{requests.length}</strong><span>requests in the inbox</span></div>
      </section>
      <section className="platform-training-list">
        {requests.length === 0 ? <div className="platform-training-empty"><h2>No requests yet.</h2><p>New submissions from the public request form will appear here.</p></div> : requests.map((request) => (
          <article className="platform-training-card" key={request.id}>
            <div className="platform-training-card-head">
              <div><p className="eyebrow">{label(request.request_type)}{request.organization_name ? ` · ${request.organization_name}` : ""} · {new Date(request.created_at).toLocaleDateString("en-NG", {day:"numeric",month:"short",year:"numeric"})}</p><h2>{request.subject}</h2></div>
              <span>{label(request.status)}</span>
            </div>
            <div className="platform-training-facts"><span>{label(request.engagement_type)}</span><span>{label(request.delivery_mode)}</span><span>{request.participant_count} participant(s)</span><span>{request.duration_days} day(s)</span><span>{request.follow_up_channel} follow-up</span></div>
            <p className="platform-training-objectives">{request.objectives}</p>
            <details><summary>Full enquiry and logistics</summary><dl>
              <div><dt>Contact</dt><dd>{request.contact_name} · {request.contact_email} · {request.contact_phone}</dd></div>
              <div><dt>Audience level</dt><dd>{request.audience_level || "Not specified"}</dd></div>
              <div><dt>Preferred dates</dt><dd>{request.preferred_dates || "Not specified"}</dd></div>
              <div><dt>Location</dt><dd>{[request.venue_address,request.location_city,request.location_state,request.location_country].filter(Boolean).join(", ") || "Live virtual"}</dd></div>
              <div><dt>Accommodation</dt><dd>{request.accommodation_needed ? "Include in logistics assessment" : "Not requested"}</dd></div>
              <div><dt>Meals</dt><dd>{request.meals_needed ? "Include in logistics assessment" : "Not requested"}</dd></div>
              <div><dt>Other logistics</dt><dd>{request.logistics_notes || "None provided"}</dd></div>
              <div><dt>Indicative budget</dt><dd>{request.budget_range || "Not provided"}</dd></div>
            </dl></details>
            <form action={updatePlatformTrainingRequestAction} className="platform-training-update">
              <input type="hidden" name="requestId" value={request.id} />
              <label>Status<select name="status" defaultValue={request.status}>{statuses.map((status) => <option key={status} value={status}>{label(status)}</option>)}</select></label>
              <label>Internal notes<textarea name="internalNotes" defaultValue={request.internal_notes} rows={3} maxLength={4000} placeholder="Quote assumptions, instructor availability, next steps..." /></label>
              <ActionSubmitButton pendingLabel="Saving request update…">Save and update request</ActionSubmitButton>
            </form>
          </article>
        ))}
      </section>
      <style>{`
        .platform-training-admin{min-height:100vh;background:var(--paper);color:var(--ink)}
        .platform-training-heading{padding:55px clamp(22px,8vw,110px);background:var(--soft)}
        .platform-training-heading h1{font:800 clamp(42px,6vw,64px)/1.05 Manrope,Arial,sans-serif;letter-spacing:-2.5px;color:var(--navy-deep);margin:0}
        .platform-training-heading h1 span{color:var(--orange)}
        .platform-training-heading>p:not(.eyebrow){max-width:720px;color:var(--muted);font-size:14px;line-height:1.8}
        .platform-training-counts{display:flex;align-items:baseline;gap:10px;margin-top:24px}.platform-training-counts strong{font:800 32px Manrope,Arial,sans-serif}.platform-training-counts span{font-size:12px;color:var(--muted)}
        .platform-training-list{max-width:1100px;margin:0 auto;padding:40px 22px 90px;display:grid;gap:16px}
        .platform-training-empty,.platform-training-card{border:1px solid var(--line);border-radius:9px;padding:22px;background:var(--paper)}
        .platform-training-card-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}.platform-training-card h2{font:700 22px Manrope,Arial,sans-serif;color:var(--navy-deep);margin:0}
        .platform-training-card-head>span{background:var(--soft);border-radius:20px;padding:7px 10px;font-size:10px;font-weight:700;white-space:nowrap}
        .platform-training-facts{display:flex;flex-wrap:wrap;gap:8px;margin:15px 0}.platform-training-facts span{font-size:10px;color:var(--muted);background:var(--soft);padding:6px 9px;border-radius:20px}
        .platform-training-objectives{font-size:13px;line-height:1.7;color:var(--muted)}
        .platform-training-card details{font-size:12px;margin-top:14px}.platform-training-card summary{font-weight:700;cursor:pointer}
        .platform-training-card dl{display:grid;gap:9px;margin-top:14px}.platform-training-card dl div{display:grid;grid-template-columns:145px 1fr;gap:12px}.platform-training-card dt{color:var(--muted);font-weight:700}.platform-training-card dd{margin:0;overflow-wrap:anywhere}
        .platform-training-update{display:grid;grid-template-columns:180px minmax(200px,1fr) auto;gap:12px;align-items:end;border-top:1px solid var(--line);padding-top:18px;margin-top:18px}
        .platform-training-update label{display:grid;gap:7px;font-size:11px;font-weight:700}.platform-training-update select,.platform-training-update textarea{width:100%;border:1px solid var(--line);border-radius:6px;background:var(--paper);color:var(--ink);padding:10px;font:inherit}
        .platform-training-update button{border:0;border-radius:6px;background:var(--navy);color:white;padding:11px 14px;font-weight:700;cursor:pointer}
        @media(max-width:700px){.platform-training-update{grid-template-columns:1fr}.platform-training-card-head{flex-direction:column}.platform-training-card dl div{grid-template-columns:1fr;gap:3px}}
      `}</style>
    </main>
  );
}
