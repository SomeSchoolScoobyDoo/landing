import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendLegacyScholarshipEmail, type LegacyScholarshipEmailType } from "@/lib/legacy-scholarship/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;
const COURSE_SLUG = "workflow-and-business-process-automation";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 503 });
  }
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase service role is not configured." }, { status: 503 });
  }

  const now = Date.now();
  const { data: settings, error: settingsError } = await admin
    .from("legacy_scholarship_settings")
    .select("public_launch_at")
    .eq("id", true)
    .maybeSingle();

  if (settingsError) return NextResponse.json({ error: "Scholarship settings could not be loaded." }, { status: 500 });
  if (!settings?.public_launch_at || new Date(settings.public_launch_at).getTime() > now) {
    return NextResponse.json({ skipped: true, reason: "Public launch has not been recorded." });
  }

  const { data: course, error: courseError } = await admin
    .from("courses")
    .select("id,status")
    .eq("slug", COURSE_SLUG)
    .maybeSingle();
  if (courseError) return NextResponse.json({ error: "Scholarship course could not be checked." }, { status: 500 });
  if (!course || course.status !== "published") {
    return NextResponse.json({ skipped: true, reason: "C08 is not published." });
  }

  const { data: members, error: membersError } = await admin
    .from("legacy_cohort_members")
    .select("id,email,full_name,invitation_status,scholarship_status,invited_at,redemption_deadline_override")
    .eq("course_id", course.id)
    .eq("invitation_status", "invited")
    .eq("scholarship_status", "reserved")
    .not("invited_at", "is", null);

  if (membersError) return NextResponse.json({ error: "Legacy scholarship members could not be loaded." }, { status: 500 });

  let sent = 0;
  let failed = 0;
  let pending = 0;
  let skipped = 0;

  for (const candidate of members ?? []) {
    const invitedAt = new Date(candidate.invited_at!).getTime();
    const deadline = candidate.redemption_deadline_override
      ? new Date(candidate.redemption_deadline_override).getTime()
      : invitedAt + 42 * DAY_MS;

    if (now >= deadline || now - invitedAt < 14 * DAY_MS) {
      skipped += 1;
      continue;
    }

    // Re-check redemption and expiry immediately before sending each due reminder.
    const { data: current, error: currentError } = await admin
      .from("legacy_cohort_members")
      .select("id,email,full_name,invitation_status,scholarship_status,invited_at,redemption_deadline_override")
      .eq("id", candidate.id)
      .maybeSingle();

    if (currentError || !current || current.invitation_status !== "invited" || current.scholarship_status !== "reserved") {
      skipped += 1;
      continue;
    }

    const currentInvitedAt = new Date(current.invited_at!).getTime();
    const currentDeadline = current.redemption_deadline_override
      ? new Date(current.redemption_deadline_override).getTime()
      : currentInvitedAt + 42 * DAY_MS;
    const elapsed = now - currentInvitedAt;
    if (now >= currentDeadline || elapsed < 14 * DAY_MS) {
      skipped += 1;
      continue;
    }

    const { data: firstEvent, error: firstEventError } = await admin
      .from("legacy_scholarship_email_events")
      .select("status")
      .eq("member_id", current.id)
      .eq("email_type", "reminder_4_weeks")
      .maybeSingle();
    if (firstEventError) {
      failed += 1;
      continue;
    }
    const firstReminderAlreadySent = firstEvent?.status === "sent" || firstEvent?.status === "delivered";
    if (!firstReminderAlreadySent) {
      const firstReminder = await sendLegacyScholarshipEmail(current, "reminder_4_weeks");
      if (firstReminder.status === "failed") {
        failed += 1;
        continue;
      }
      if (firstReminder.status === "pending") pending += 1;
      else sent += 1;
      // Never send both scheduled reminders in the same run if the first one had to be retried late.
      continue;
    }
    if (elapsed < 28 * DAY_MS) continue;

    // Check again before the second reminder in case the learner redeemed during the first send.
    const { data: beforeSecond, error: secondCheckError } = await admin
      .from("legacy_cohort_members")
      .select("id,email,full_name,invitation_status,scholarship_status,invited_at,redemption_deadline_override")
      .eq("id", candidate.id)
      .maybeSingle();

    if (secondCheckError || !beforeSecond || beforeSecond.invitation_status !== "invited" || beforeSecond.scholarship_status !== "reserved") {
      skipped += 1;
      continue;
    }
    const secondDeadline = beforeSecond.redemption_deadline_override
      ? new Date(beforeSecond.redemption_deadline_override).getTime()
      : new Date(beforeSecond.invited_at!).getTime() + 42 * DAY_MS;
    if (now >= secondDeadline) {
      skipped += 1;
      continue;
    }

    const { data: secondEvent, error: secondEventError } = await admin
      .from("legacy_scholarship_email_events")
      .select("status")
      .eq("member_id", beforeSecond.id)
      .eq("email_type", "reminder_2_weeks")
      .maybeSingle();
    if (secondEventError) {
      failed += 1;
      continue;
    }
    if (secondEvent?.status === "sent" || secondEvent?.status === "delivered") continue;

    const secondReminderType: LegacyScholarshipEmailType = "reminder_2_weeks";
    const secondReminder = await sendLegacyScholarshipEmail(beforeSecond, secondReminderType);
    if (secondReminder.status === "sent") sent += 1;
    else if (secondReminder.status === "pending") pending += 1;
    else failed += 1;
  }

  return NextResponse.json({ checked: members?.length ?? 0, sent, failed, pending, skipped });
}
