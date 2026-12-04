"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendLegacyScholarshipEmail } from "@/lib/legacy-scholarship/email";

const COURSE_SLUG = "workflow-and-business-process-automation";
const ADMIN_PATH = "/eagle-eye/legacy-scholarship";

async function requireAcademyAdmin() {
  const supabase = await createClient();
  const { data: auth, error } = await supabase.auth.getUser();
  if (error || !auth.user) redirect(`/login?next=${ADMIN_PATH}`);
  const { data: isAdmin, error: adminError } = await supabase.rpc("is_academy_admin");
  if (adminError || isAdmin !== true) throw new Error("Academy administrator access is required.");
  return { supabase, user: auth.user };
}

function parseLagosDateTime(value: string) {
  if (!value) return null;
  const parsed = new Date(`${value}:00+01:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export async function updateLegacyScholarshipSettingsAction(formData: FormData) {
  const { supabase, user } = await requireAcademyAdmin();
  const launchInput = String(formData.get("publicLaunchAt") ?? "").trim();
  const invitationsEnabled = formData.get("invitationsEnabled") === "on";
  const publicLaunchAt = parseLagosDateTime(launchInput);

  if (launchInput && !publicLaunchAt) throw new Error("Enter a valid public launch date and time.");
  if (publicLaunchAt && new Date(publicLaunchAt).getTime() > Date.now()) {
    throw new Error("The public launch timestamp must be in the past. Invitations stay locked until the actual launch.");
  }

  if (invitationsEnabled) {
    if (!publicLaunchAt) throw new Error("Record the public launch timestamp before enabling scholarship invitations.");
    const { data: course, error: courseError } = await supabase
      .from("courses")
      .select("id,status")
      .eq("slug", COURSE_SLUG)
      .maybeSingle();
    if (courseError || course?.status !== "published") {
      throw new Error("C08 must be published before scholarship invitations can be enabled.");
    }
  }

  const { error } = await supabase
    .from("legacy_scholarship_settings")
    .update({
      public_launch_at: publicLaunchAt,
      invitations_enabled: invitationsEnabled,
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    })
    .eq("id", true);

  if (error) throw new Error("Legacy scholarship settings could not be saved.");
  revalidatePath(ADMIN_PATH);
  redirect(`${ADMIN_PATH}?settings=saved`);
}

export async function sendLegacyScholarshipInvitationsAction() {
  const { supabase } = await requireAcademyAdmin();
  const { data: settings, error: settingsError } = await supabase
    .from("legacy_scholarship_settings")
    .select("public_launch_at,invitations_enabled")
    .eq("id", true)
    .single();

  if (settingsError || !settings?.invitations_enabled || !settings.public_launch_at) {
    throw new Error("Scholarship invitations are locked until public launch has been recorded and enabled.");
  }
  if (new Date(settings.public_launch_at).getTime() > Date.now()) {
    throw new Error("The recorded public launch time is still in the future.");
  }

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id,status")
    .eq("slug", COURSE_SLUG)
    .maybeSingle();
  if (courseError || !course || course.status !== "published") {
    throw new Error("C08 must be published before scholarship invitations can be sent.");
  }

  const { data: members, error: membersError } = await supabase
    .from("legacy_cohort_members")
    .select("id,email,full_name,user_id")
    .eq("course_id", course.id)
    .eq("invitation_status", "not_invited")
    .eq("scholarship_status", "reserved")
    .order("created_at", { ascending: true });

  if (membersError) throw new Error("The legacy cohort could not be loaded.");
  if (!members?.length) redirect(`${ADMIN_PATH}?invites=none`);

  const admin = createAdminClient();
  if (!admin) throw new Error("The server-side Supabase service key is not configured.");

  const { data: userList, error: usersError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (usersError) throw new Error("Existing learner accounts could not be matched to scholarship emails.");

  const userByEmail = new Map(
    (userList.users ?? [])
      .filter((item) => item.email)
      .map((item) => [item.email!.trim().toLowerCase(), item]),
  );
  const linkedUsers = members
    .map((member) => userByEmail.get(member.email.trim().toLowerCase()))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const profileIds = linkedUsers.map((item) => item.id);
  const { data: profiles } = profileIds.length
    ? await admin.from("profiles").select("id,full_name").in("id", profileIds)
    : { data: [] };
  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile.full_name]));

  let sent = 0;
  let failed = 0;
  let pending = 0;
  for (const member of members) {
    const linkedUser = userByEmail.get(member.email.trim().toLowerCase());
    const fullName = linkedUser ? profileById.get(linkedUser.id) ?? member.full_name : member.full_name;
    if (linkedUser) {
      const { error: linkError } = await admin.from("legacy_cohort_members").update({
        user_id: linkedUser.id,
        full_name: fullName,
        updated_at: new Date().toISOString(),
      }).eq("id", member.id);
      if (linkError) {
        await admin.from("legacy_cohort_members").update({
          invitation_failure_detail: "Existing learner account could not be linked before invitation.",
          updated_at: new Date().toISOString(),
        }).eq("id", member.id);
        failed += 1;
        continue;
      }
    }

    const result = await sendLegacyScholarshipEmail({
      id: member.id,
      email: member.email,
      full_name: fullName,
    }, "invitation");
    if (result.status === "sent") sent += 1;
    else if (result.status === "pending") pending += 1;
    else failed += 1;
  }

  revalidatePath(ADMIN_PATH);
  redirect(`${ADMIN_PATH}?invites=complete&sent=${sent}&failed=${failed}&pending=${pending}`);
}

export async function reinstateLegacyScholarshipAction(formData: FormData) {
  const { supabase, user } = await requireAcademyAdmin();
  const memberId = String(formData.get("memberId") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(memberId)) throw new Error("Invalid scholarship member.");
  if (note.length < 5 || note.length > 1000) throw new Error("Add a short reinstatement note (5 to 1,000 characters).");

  const { data: member, error: memberError } = await supabase
    .from("legacy_cohort_members")
    .select("id,invited_at,scholarship_status")
    .eq("id", memberId)
    .maybeSingle();
  if (memberError || !member || !member.invited_at || member.scholarship_status !== "reserved") {
    throw new Error("Only an invited, unredeemed scholarship can be reinstated.");
  }

  const now = new Date();
  const deadline = new Date(now.getTime() + 42 * 24 * 60 * 60 * 1000);
  const { error } = await supabase
    .from("legacy_cohort_members")
    .update({
      redemption_deadline_override: deadline.toISOString(),
      reinstated_at: now.toISOString(),
      reinstated_by: user.id,
      reinstatement_note: note,
      updated_at: now.toISOString(),
    })
    .eq("id", memberId);

  if (error) throw new Error("The scholarship deadline could not be reinstated.");
  revalidatePath(ADMIN_PATH);
  redirect(`${ADMIN_PATH}?reinstated=1`);
}
