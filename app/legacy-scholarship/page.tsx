import { ActionSubmitButton } from "@/components/action-submit-button";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redeemLegacyScholarshipAction } from "./actions";
import styles from "./legacy-scholarship.module.css";

const DAY_MS = 42 * 24 * 60 * 60 * 1000;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "long",
    timeZone: "Africa/Lagos",
  }).format(new Date(value));
}

export default async function LegacyScholarshipRedemptionPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return (
      <main className={styles.page}>
        <header className={styles.header}><Brand /><Link href="/login">Sign in</Link></header>
        <section className={styles.card}>
          <p className={styles.eyebrow}>KAIZORA LEGACY SCHOLARSHIP</p>
          <h1>Your place is waiting.</h1>
          <p>The private scholarship invitation is linked to the email address that received it. Sign in or create your Kaizora account with that same address to check and redeem your place.</p>
          <div className={styles.actions}>
            <Link href="/login?next=/legacy-scholarship" className={styles.primaryButton}>Sign in</Link>
            <Link href="/signup?next=/legacy-scholarship" className={styles.secondaryButton}>Create account</Link>
          </div>
        </section>
      </main>
    );
  }

  let admin: ReturnType<typeof createAdminClient> | null = null;
  try {
    admin = createAdminClient();
  } catch {
    admin = null;
  }
  if (!admin || !user.email) {
    return (
      <main className={styles.page}>
        <header className={styles.header}><Brand /></header>
        <section className={styles.card}>
          <h1>Scholarship status unavailable</h1>
          <p>The scholarship service is temporarily unavailable. Your account and course progress have not been changed.</p>
        </section>
      </main>
    );
  }

  const { data: member, error: memberError } = await admin
    .from("legacy_cohort_members")
    .select("id,email,full_name,invitation_status,scholarship_status,invited_at,redeemed_at,redemption_deadline_override")
    .eq("email", user.email.trim().toLowerCase())
    .maybeSingle();

  if (memberError) throw new Error("Your scholarship status could not be checked.");

  const redeemed = member && ["redeemed", "completed"].includes(member.scholarship_status);
  const deadline = member?.redemption_deadline_override
    ?? (member?.invited_at ? new Date(new Date(member.invited_at).getTime() + DAY_MS).toISOString() : null);
  const expired = Boolean(deadline && new Date(deadline).getTime() <= Date.now());
  const invitationActive = Boolean(member && member.invitation_status === "invited" && member.scholarship_status === "reserved" && member.invited_at && !expired);
  const emailVerified = Boolean(user.email_confirmed_at);

  return (
    <main className={styles.page}>
      <header className={styles.header}><Brand /><Link href="/dashboard">My learning</Link></header>
      <section className={styles.card}>
        <p className={styles.eyebrow}>KAIZORA LEGACY SCHOLARSHIP</p>
        <h1>Workflow and Business Process Automation</h1>
        <p className={styles.intro}>A private 100% fee waiver for former Kaizora Cohort 2 students.</p>

        {!member && (
          <div className={styles.statusPanel}>
            <h2>No invitation found for this email</h2>
            <p>Make sure you are signed in with the same email address that received the scholarship invitation. If you used a different address, sign out and return with the invited account.</p>
          </div>
        )}

        {member && !redeemed && member.invitation_status !== "invited" && (
          <div className={styles.statusPanel}>
            <h2>Your invitation is not active yet</h2>
            <p>This scholarship can only be redeemed after its invitation email has been successfully sent. Keep the invitation email and return here when it arrives.</p>
          </div>
        )}

        {member && redeemed && (
          <div className={styles.successPanel}>
            <h2>Your scholarship is active.</h2>
            <p>Your 100% fee waiver has been redeemed. Your course access does not expire after redemption. Complete the lessons, required assessments and capstone review at your own pace.</p>
            <Link href="/courses/workflow-and-business-process-automation" className={styles.primaryButton}>Open your course</Link>
          </div>
        )}

        {member && !redeemed && expired && (
          <div className={styles.statusPanel}>
            <h2>This redemption window has expired</h2>
            <p>The original 42-day redemption period has ended. The Kaizora team can review reinstatement through the private admin system.</p>
          </div>
        )}

        {member && invitationActive && (
          <div className={styles.redeemPanel}>
            <div className={styles.details}>
              <span>Invitation sent</span><strong>{formatDate(member.invited_at!)}</strong>
              <span>Redeem by</span><strong>{formatDate(deadline!)}</strong>
              <span>Fee waiver</span><strong>100%</strong>
            </div>
            {!emailVerified ? (
              <p className={styles.warning}>Verify this account&apos;s email address before redeeming. The verified address must match the invitation.</p>
            ) : (
              <form action={redeemLegacyScholarshipAction}>
                <ActionSubmitButton className={styles.primaryButton} pendingLabel="Redeeming scholarship…">Redeem my scholarship</ActionSubmitButton>
              </form>
            )}
            <p className={styles.smallPrint}>Once redeemed, your course access stays active. The 42-day limit applies only to redemption, not to course completion.</p>
          </div>
        )}

        <p className={styles.footerNote}>Need help? Contact Kaizora AI Academy through the support channel listed on the academy website.</p>
      </section>
    </main>
  );
}
