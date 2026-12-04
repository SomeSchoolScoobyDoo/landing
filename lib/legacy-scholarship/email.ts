import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export type LegacyScholarshipEmailType =
  | "invitation"
  | "reminder_4_weeks"
  | "reminder_2_weeks"
  | "redeemed_welcome";

type Member = {
  id: string;
  email: string;
  full_name: string | null;
};

type SendResult = {
  status: "sent" | "failed" | "pending";
  detail: string | null;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char] ?? char);
}

function emailCopy(type: LegacyScholarshipEmailType, member: Member, appUrl: string) {
  const name = member.full_name?.trim();
  const greeting = name ? `Hello ${escapeHtml(name)},` : "Hello,";
  const scholarshipUrl = `${appUrl}/legacy-scholarship`;

  if (type === "invitation") {
    return {
      subject: "Your Kaizora Legacy Scholarship is ready",
      html: `<p>${greeting}</p>
<p>Kaizora AI Academy is offering you a place on <strong>Workflow and Business Process Automation</strong> through the <strong>Kaizora Legacy Scholarship</strong>.</p>
<p>Your scholarship covers 100% of the course fee. You have 42 days from the date of this email to redeem it.</p>
<p>Sign in or create your Kaizora account using this email address, then open your scholarship page to activate your place.</p>
<p><a href="${scholarshipUrl}">View and redeem your scholarship</a></p>
<p>Your scholarship remains active after redemption, so you can complete the course at your own pace.</p>
<p>Kaizora AI Academy</p>`,
    };
  }

  if (type === "reminder_4_weeks") {
    return {
      subject: "Four weeks remaining for your Kaizora Legacy Scholarship",
      html: `<p>${greeting}</p>
<p>This is a reminder that you have <strong>four weeks remaining</strong> to redeem your Kaizora Legacy Scholarship for Workflow and Business Process Automation.</p>
<p>Your 100% fee waiver is still reserved. Sign in with this email address to activate it.</p>
<p><a href="${scholarshipUrl}">Redeem your scholarship</a></p>
<p>Kaizora AI Academy</p>`,
    };
  }

  if (type === "reminder_2_weeks") {
    return {
      subject: "Two weeks remaining for your Kaizora Legacy Scholarship",
      html: `<p>${greeting}</p>
<p>This is your final scheduled reminder. You have <strong>two weeks remaining</strong> to redeem your Kaizora Legacy Scholarship for Workflow and Business Process Automation.</p>
<p>Your 100% fee waiver is still reserved. Sign in with this email address to activate it.</p>
<p><a href="${scholarshipUrl}">Redeem your scholarship</a></p>
<p>Kaizora AI Academy</p>`,
    };
  }

  return {
    subject: "Happy learning! Your Kaizora scholarship is active",
    html: `<p>${greeting}</p>
<p><strong>Happy learning!</strong> Your Kaizora Legacy Scholarship has been redeemed and your place on Workflow and Business Process Automation is active.</p>
<p>You can continue learning at your own pace from your course page.</p>
<p><a href="${appUrl}/courses/workflow-and-business-process-automation">Open your course</a></p>
<p>Kaizora AI Academy</p>`,
  };
}

async function syncSuccessfulInvitation(admin: NonNullable<ReturnType<typeof createAdminClient>>, member: Member, sentAt: string) {
  const { error } = await admin
    .from("legacy_cohort_members")
    .update({
      invitation_status: "invited",
      invited_at: sentAt,
      invitation_failure_detail: "",
      updated_at: new Date().toISOString(),
    })
    .eq("id", member.id);
  if (error) throw new Error("The email was accepted, but the invitation record could not be updated.");
}

export async function sendLegacyScholarshipEmail(
  member: Member,
  type: LegacyScholarshipEmailType,
): Promise<SendResult> {
  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return { status: "failed", detail: "The server-side Supabase service key is not configured." };
  }

  const idempotencyKey = `legacy-scholarship/${member.id}/${type}`;
  const { data: existing, error: existingError } = await admin
    .from("legacy_scholarship_email_events")
    .select("id,status,sent_at,idempotency_key,created_at")
    .eq("member_id", member.id)
    .eq("email_type", type)
    .maybeSingle();

  if (existingError) return { status: "failed", detail: "Email history could not be checked." };

  if (existing && (existing.status === "sent" || existing.status === "delivered")) {
    if (type === "invitation" && existing.sent_at) {
      try {
        await syncSuccessfulInvitation(admin, member, existing.sent_at);
      } catch (error) {
        return { status: "failed", detail: error instanceof Error ? error.message : "Invitation record could not be updated." };
      }
    }
    return { status: "sent", detail: null };
  }

  if (
    existing?.status === "pending" &&
    existing.created_at &&
    Date.now() - new Date(existing.created_at).getTime() > 23 * 60 * 60 * 1000
  ) {
    return {
      status: "pending",
      detail: "The provider outcome is still unknown. Check the Resend activity log before attempting another send.",
    };
  }

  const now = new Date().toISOString();
  const { error: pendingError } = await admin
    .from("legacy_scholarship_email_events")
    .upsert({
      member_id: member.id,
      email_type: type,
      status: "pending",
      idempotency_key: existing?.idempotency_key ?? idempotencyKey,
      error_detail: "",
      failed_at: null,
    }, { onConflict: "member_id,email_type" });

  if (pendingError) return { status: "failed", detail: "The email attempt could not be recorded. No email was sent." };

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CERTIFICATE_FROM_EMAIL;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (!apiKey || !from || !appUrl) {
    const detail = "RESEND_API_KEY, CERTIFICATE_FROM_EMAIL and NEXT_PUBLIC_APP_URL must be configured.";
    await admin.from("legacy_scholarship_email_events").update({
      status: "failed", error_detail: detail, failed_at: now,
    }).eq("member_id", member.id).eq("email_type", type);
    if (type === "invitation") {
      await admin.from("legacy_cohort_members").update({
        invitation_failure_detail: detail, updated_at: now,
      }).eq("id", member.id);
    }
    return { status: "failed", detail };
  }

  const copy = emailCopy(type, member, appUrl);
  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": existing?.idempotency_key ?? idempotencyKey,
      },
      body: JSON.stringify({
        from,
        to: [member.email],
        subject: copy.subject,
        html: copy.html,
      }),
      cache: "no-store",
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message.slice(0, 1500) : "Email provider request failed.";
    await admin.from("legacy_scholarship_email_events").update({
      status: "pending", error_detail: detail, failed_at: null,
    }).eq("member_id", member.id).eq("email_type", type);
    if (type === "invitation") {
      await admin.from("legacy_cohort_members").update({
        invitation_failure_detail: "Provider outcome unknown. Check Resend before retrying.", updated_at: new Date().toISOString(),
      }).eq("id", member.id);
    }
    return { status: "pending", detail };
  }

  const responseText = await response.text();
  let responseBody: { id?: string; message?: string } = {};
  try { responseBody = JSON.parse(responseText) as { id?: string; message?: string }; } catch { /* Provider response is not JSON. */ }

  if (!response.ok) {
    const detail = (responseBody.message || responseText || `Resend returned HTTP ${response.status}`).slice(0, 1500);
    const transient = response.status === 429 || response.status >= 500;
    await admin.from("legacy_scholarship_email_events").update({
      status: transient ? "pending" : "failed",
      error_detail: detail,
      failed_at: transient ? null : new Date().toISOString(),
    }).eq("member_id", member.id).eq("email_type", type);
    if (type === "invitation") {
      await admin.from("legacy_cohort_members").update({
        invitation_failure_detail: transient ? "Temporary provider response. Retry using the existing idempotency key." : detail,
        updated_at: new Date().toISOString(),
      }).eq("id", member.id);
    }
    return { status: transient ? "pending" : "failed", detail };
  }

  const sentAt = new Date().toISOString();
  const { error: sentError } = await admin
    .from("legacy_scholarship_email_events")
    .update({
      status: "sent",
      provider_message_id: responseBody.id ?? null,
      error_detail: "",
      sent_at: sentAt,
      failed_at: null,
    })
    .eq("member_id", member.id)
    .eq("email_type", type);

  if (sentError) {
    // Keep the idempotency key. A retry will ask Resend for the same message rather than sending a duplicate.
    const detail = "The provider accepted the email, but the sent status could not be saved. Verify Resend before retrying.";
    await admin.from("legacy_scholarship_email_events").update({
      status: "pending",
      error_detail: detail,
      failed_at: null,
    }).eq("member_id", member.id).eq("email_type", type);
    if (type === "invitation") {
      await admin.from("legacy_cohort_members").update({
        invitation_failure_detail: detail,
        updated_at: new Date().toISOString(),
      }).eq("id", member.id);
    }
    return { status: "pending", detail };
  }

  if (type === "invitation") {
    try {
      await syncSuccessfulInvitation(admin, member, sentAt);
    } catch (error) {
      return { status: "failed", detail: error instanceof Error ? error.message : "Invitation record could not be updated." };
    }
  }

  return { status: "sent", detail: null };
}
