import { ActionSubmitButton } from "@/components/action-submit-button";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import { getEagleEyeOverview } from "@/lib/eagle-eye/overview";
import {
  reinstateLegacyScholarshipAction,
  sendLegacyScholarshipInvitationsAction,
  updateLegacyScholarshipSettingsAction,
} from "./actions";
import styles from "./legacy-scholarship.module.css";

const COURSE_SLUG = "workflow-and-business-process-automation";
const DAY_MS = 42 * 24 * 60 * 60 * 1000;

function formatLagosDate(value: string | null) {
  if (!value) return "Not started";
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  }).format(new Date(value));
}

function toLagosDateTimeInput(value: string | null) {
  if (!value) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

function emailLabel(type: string) {
  if (type === "invitation") return "Invitation";
  if (type === "reminder_4_weeks") return "4-week reminder";
  if (type === "reminder_2_weeks") return "2-week reminder";
  if (type === "redeemed_welcome") return "Happy learning";
  return type;
}

export default async function LegacyScholarshipPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login?next=/eagle-eye/legacy-scholarship");

  const overview = await getEagleEyeOverview(user.id);
  if (!overview.configured || !overview.authorized) notFound();

  const [settingsResult, courseResult] = await Promise.all([
    supabase.from("legacy_scholarship_settings")
      .select("public_launch_at,invitations_enabled,updated_at")
      .eq("id", true)
      .maybeSingle(),
    supabase.from("courses")
      .select("id,title,status,access_type")
      .eq("slug", COURSE_SLUG)
      .maybeSingle(),
  ]);

  if (settingsResult.error || courseResult.error) {
    throw new Error("Legacy scholarship settings could not be loaded.");
  }
  const settings = settingsResult.data;
  const course = courseResult.data;

  const { data: members, error: membersError } = await supabase
    .from("legacy_cohort_members")
    .select("id,email,full_name,user_id,invitation_status,scholarship_status,invited_at,redeemed_at,redemption_deadline_override,invitation_failure_detail,reinstated_at,reinstatement_note")
    .eq("course_id", course?.id ?? "00000000-0000-0000-0000-000000000000")
    .order("created_at", { ascending: true });

  if (membersError) throw new Error("The legacy cohort could not be loaded.");

  const memberRows = members ?? [];
  const memberIds = memberRows.map((member) => member.id);
  const { data: emailEvents, error: eventsError } = memberIds.length
    ? await supabase.from("legacy_scholarship_email_events")
      .select("id,member_id,email_type,status,sent_at,delivered_at,failed_at,error_detail")
      .in("member_id", memberIds)
      .order("created_at", { ascending: true })
    : { data: [], error: null };

  if (eventsError) throw new Error("Scholarship email history could not be loaded.");

  const eventsByMember = new Map<string, typeof emailEvents>();
  for (const event of emailEvents ?? []) {
    const list = eventsByMember.get(event.member_id) ?? [];
    list.push(event);
    eventsByMember.set(event.member_id, list);
  }

  const now = Date.now();
  const launchIsRecorded = Boolean(settings?.public_launch_at && new Date(settings.public_launch_at).getTime() <= now);
  const courseIsPublished = course?.status === "published";
  const canSendInvitations = launchIsRecorded && settings?.invitations_enabled === true && courseIsPublished;
  const redeemedCount = memberRows.filter((member) => ["redeemed", "completed"].includes(member.scholarship_status)).length;
  const invitedCount = memberRows.filter((member) => member.invitation_status === "invited").length;
  const expiredCount = memberRows.filter((member) => {
    if (member.scholarship_status !== "reserved" || !member.invited_at) return false;
    const deadline = member.redemption_deadline_override
      ? new Date(member.redemption_deadline_override).getTime()
      : new Date(member.invited_at).getTime() + DAY_MS;
    return deadline <= now;
  }).length;
  const params = await searchParams;

  return (
    <main className="eagle-page">
      <header className="eagle-header">
        <Brand />
        <div className="eagle-header-right">
          <Link href="/eagle-eye" className="header-link">Back to Eagle Eye</Link>
          <span className="eagle-private-label">OWNER CONTROL</span>
        </div>
      </header>
      <div className="eagle-layout">
        <aside className="eagle-sidebar" aria-label="Eagle Eye navigation">
          <p className="eyebrow">COMMAND CENTRE</p>
          <Link href="/eagle-eye">Overview</Link>
          <Link href="/eagle-eye/courses/c08">C08 course review</Link>
          <Link href="/eagle-eye/practical-reviews">Practical reviews</Link>
          <Link href="/eagle-eye/legacy-scholarship" className="active">Legacy scholarship</Link>
          <div className="eagle-sidebar-footer"><span>KAIZORA AI ACADEMY</span><small>Owner access only</small></div>
        </aside>
        <div className="eagle-main">
          <section className="eagle-heading">
            <div>
              <p className="eyebrow">COHORT 2 · LEGACY SCHOLARSHIP</p>
              <h1>Give them a <span>good return.</span></h1>
              <p>Manage the private 100% fee-waiver cohort for Workflow and Business Process Automation. Invitations remain locked until the public launch is recorded and C08 is published.</p>
            </div>
            <span className="eagle-live-status"><i /> PRIVATE PROGRAMME</span>
          </section>

          {(params.settings === "saved") && <p className={styles.notice}>Scholarship launch settings saved.</p>}
          {(params.reinstated === "1") && <p className={styles.notice}>The redemption window has been reinstated for 42 days. No email was sent.</p>}
          {(params.invites === "complete") && <p className={styles.notice}>Invitation run complete: {String(params.sent ?? "0")} sent, {String(params.failed ?? "0")} failed, {String(params.pending ?? "0")} pending provider confirmation. Only confirmed sends start the 42-day clock.</p>}
          {(params.invites === "none") && <p className={styles.notice}>There are no uninvited scholarship members waiting for an invitation.</p>}

          <section className="eagle-section">
            <div className="eagle-section-heading">
              <div><p className="eyebrow">PROGRAMME STATUS</p><h2>Scholarship at a glance</h2></div>
              <span>16 original cohort records</span>
            </div>
            <div className="eagle-metric-grid">
              <article className="eagle-metric"><span>Legacy students</span><strong>{memberRows.length}</strong><small>Reserved for Cohort 2</small></article>
              <article className="eagle-metric"><span>Invited</span><strong>{invitedCount}</strong><small>Successful invitation sends</small></article>
              <article className="eagle-metric"><span>Redeemed</span><strong>{redeemedCount}</strong><small>Course access activated</small></article>
              <article className="eagle-metric"><span>Expired</span><strong>{expiredCount}</strong><small>Unredeemed after 42 days</small></article>
            </div>
          </section>

          <section className="eagle-section">
            <div className="eagle-section-heading">
              <div><p className="eyebrow">LAUNCH CONTROL</p><h2>Invitation gate</h2></div>
              <span>{canSendInvitations ? "Ready to send" : "Locked"}</span>
            </div>
            <div className={styles.launchGrid}>
              <article className="eagle-panel">
                <h3>Course readiness</h3>
                <p><strong>{course?.title ?? "C08 not found"}</strong></p>
                <p>Course status: <strong>{course?.status ?? "Missing"}</strong> · Access type: <strong>{course?.access_type ?? "Not set"}</strong></p>
                <p>The course remains a paid course. Scholarship eligibility is a separate entitlement and does not change the public price.</p>
              </article>
              <article className="eagle-panel">
                <h3>Public launch record</h3>
                <p>Separate from the beta-tester certificate release control.</p>
                <p><strong>Recorded launch:</strong> {formatLagosDate(settings?.public_launch_at ?? null)}</p>
                <p><strong>Invitation sending:</strong> {settings?.invitations_enabled ? "Enabled" : "Disabled"}</p>
              </article>
            </div>
            <form action={updateLegacyScholarshipSettingsAction} className={styles.settingsForm}>
              <label>
                Public launch date and time (Nigeria time)
                <input type="datetime-local" name="publicLaunchAt" defaultValue={toLagosDateTimeInput(settings?.public_launch_at ?? null)} />
              </label>
              <label className={styles.toggleLabel}>
                <input type="checkbox" name="invitationsEnabled" defaultChecked={settings?.invitations_enabled === true} />
                Enable scholarship invitations after public launch
              </label>
              <p className={styles.muted}>This setting does not send emails. It only unlocks the separate invitation action below. C08 must also be published.</p>
              <ActionSubmitButton className="button button-primary" pendingLabel="Saving launch settings…">Save launch settings</ActionSubmitButton>
            </form>
            <div className={styles.invitationAction}>
              <div>
                <h3>Send scholarship invitations</h3>
                <p>One invitation per eligible student. The 42-day clock begins only after Resend accepts that student&apos;s email. Failed sends remain uninvited.</p>
              </div>
              <form action={sendLegacyScholarshipInvitationsAction}>
                <ActionSubmitButton className="button button-primary" disabled={!canSendInvitations} pendingLabel="Sending invitations…">Send invitations</ActionSubmitButton>
              </form>
            </div>
            {!canSendInvitations && <p className={styles.lockNotice}>Locked: record the actual public launch, enable invitations and publish C08 first.</p>}
          </section>

          <section className="eagle-section">
            <div className="eagle-section-heading">
              <div><p className="eyebrow">COHORT REGISTER</p><h2>Scholarship members</h2></div>
              <span>Maximum four emails per student</span>
            </div>
            <div className={styles.memberList}>
              {memberRows.map((member) => {
                const deadline = member.redemption_deadline_override
                  ?? (member.invited_at ? new Date(new Date(member.invited_at).getTime() + DAY_MS).toISOString() : null);
                const expired = member.scholarship_status === "reserved" && Boolean(deadline) && new Date(deadline!).getTime() <= now;
                const redeemed = ["redeemed", "completed"].includes(member.scholarship_status);
                const status = redeemed ? "Redeemed" : expired ? "Expired" : member.invitation_status === "invited" ? "Invited" : "Reserved";
                const history = eventsByMember.get(member.id) ?? [];
                return (
                  <article className={styles.memberCard} key={member.id}>
                    <div className={styles.memberTop}>
                      <div>
                        <h3>{member.full_name || (member.user_id ? "Name not set in profile" : "Account not created")}</h3>
                        <p>{member.email}</p>
                        <p className={styles.memberMeta}>Account: {member.user_id ? "Linked" : "Not linked"} · Invitation: {member.invitation_status}</p>
                      </div>
                      <span className={`${styles.statusPill} ${redeemed ? styles.statusSuccess : expired ? styles.statusExpired : ""}`}>{status}</span>
                    </div>
                    <div className={styles.deadlineRow}>
                      <span>Invitation sent: <strong>{formatLagosDate(member.invited_at)}</strong></span>
                      <span>Redemption deadline: <strong>{formatLagosDate(deadline)}</strong></span>
                    </div>
                    {member.invitation_failure_detail && <p className={styles.failure}>Last invitation failure: {member.invitation_failure_detail}</p>}
                    {member.reinstatement_note && <p className={styles.muted}>Last reinstatement: {member.reinstatement_note}</p>}
                    <div className={styles.emailHistory}>
                      <strong>Email history</strong>
                      {history.length ? history.map((event) => (
                        <span key={event.id}>{emailLabel(event.email_type)}: {event.status}{event.delivered_at ? ` · delivered ${formatLagosDate(event.delivered_at)}` : event.sent_at ? ` · sent ${formatLagosDate(event.sent_at)}` : ""}{event.error_detail ? ` · ${event.error_detail}` : ""}</span>
                      )) : <span>No scholarship emails sent.</span>}
                    </div>
                    {expired && !redeemed && (
                      <form action={reinstateLegacyScholarshipAction} className={styles.reinstateForm}>
                        <input type="hidden" name="memberId" value={member.id} />
                        <label>
                          Reinstatement note
                          <input type="text" name="note" minLength={5} maxLength={1000} placeholder="Reason for extending this student's window" required />
                        </label>
                        <ActionSubmitButton className={styles.secondaryButton} pendingLabel="Reinstating access…">Reinstate for 42 days</ActionSubmitButton>
                      </form>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
