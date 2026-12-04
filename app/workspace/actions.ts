"use server";

import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type WorkspaceActionState = {
  error?: string;
  message?: string;
  inviteUrl?: string;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{40,60}$/;

function sha256(value: string) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

async function getInviteOrigin() {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  }
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "";
  const isAllowed = /(^|\.)kaizoraaiacademy\.com$/i.test(host)
    || /\.vercel\.app$/i.test(host)
    || /\.preview\.useronda\.com$/i.test(host);
  return isAllowed ? `https://${host}` : "https://www.kaizoraaiacademy.com";
}

async function requireUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/login");
  return { supabase, user: data.user };
}

export async function createOrganizationAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("organizationType") ?? "");
  if (name.length < 2 || name.length > 160) redirect("/workspace?error=name");
  if (type !== "school" && type !== "corporation") redirect("/workspace?error=type");

  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("create_organization_account", {
    p_name: name,
    p_organization_type: type,
  });
  if (error || !UUID_PATTERN.test(String(data ?? ""))) {
    redirect("/workspace?error=create");
  }
  revalidatePath("/workspace");
  redirect(`/workspace/${data}?created=1`);
}

export async function createOrganizationUnitAction(
  _previous: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const organizationId = String(formData.get("organizationId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!UUID_PATTERN.test(organizationId)) return { error: "The workspace could not be verified." };
  if (name.length < 2 || name.length > 100) return { error: "Enter a name between 2 and 100 characters." };
  if (description.length > 500) return { error: "Keep the description under 500 characters." };

  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("create_organization_unit", {
    p_organization_id: organizationId,
    p_name: name,
    p_description: description,
  });
  if (error) return { error: error.message || "The class or team could not be created." };

  revalidatePath(`/workspace/${organizationId}`);
  return { message: "Your new learning group is ready." };
}

export async function createOrganizationInviteAction(
  _previous: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const organizationId = String(formData.get("organizationId") ?? "");
  const unitId = String(formData.get("unitId") ?? "");
  const role = String(formData.get("inviteRole") ?? "");
  const invitedEmail = String(formData.get("invitedEmail") ?? "").trim().toLowerCase();
  const requestedUses = Number(formData.get("maxUses") ?? 25);
  const expiryDays = Number(formData.get("expiryDays") ?? 7);

  const isGeneralAdminInvite = role === "school_admin" || role === "corporate_admin";
  if (!UUID_PATTERN.test(organizationId) || (!isGeneralAdminInvite && !UUID_PATTERN.test(unitId))) {
    return { error: "Choose a valid workspace and class or team." };
  }
  if (invitedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invitedEmail)) {
    return { error: "Enter a valid email address or leave it blank." };
  }
  if (!Number.isInteger(expiryDays) || expiryDays < 1 || expiryDays > 30) {
    return { error: "Invite links can last from 1 to 30 days." };
  }
  if (!Number.isInteger(requestedUses) || requestedUses < 1 || requestedUses > 500) {
    return { error: "Use limits must be between 1 and 500." };
  }
  if (!["school_admin", "corporate_admin", "student", "lecturer", "class_admin", "employee", "team_lead"].includes(role)) {
    return { error: "Choose a valid invitation role." };
  }

  const { supabase } = await requireUser();
  const token = randomBytes(32).toString("base64url");
  const tokenHash = sha256(token);
  const maxUses = ["school_admin", "corporate_admin", "class_admin", "team_lead"].includes(role) ? 1 : requestedUses;
  const expiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000).toISOString();

  const { error } = await supabase.rpc("create_organization_invite", {
    p_organization_id: organizationId,
    p_unit_id: unitId && UUID_PATTERN.test(unitId) ? unitId : null,
    p_token_hash: tokenHash,
    p_invite_role: role,
    p_invited_email: invitedEmail || null,
    p_max_uses: maxUses,
    p_expires_at: expiresAt,
  });
  if (error) return { error: error.message || "The invitation link could not be created." };

  const origin = await getInviteOrigin();
  const inviteUrl = `${origin}/join/${token}`;
  revalidatePath(`/workspace/${organizationId}`);
  return { message: "Invitation link created. Copy it and send it to the right person.", inviteUrl };
}

export async function assignCourseToUnitAction(
  _previous: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const organizationId = String(formData.get("organizationId") ?? "");
  const unitId = String(formData.get("unitId") ?? "");
  const courseId = String(formData.get("courseId") ?? "");
  const dueDate = String(formData.get("dueDate") ?? "").trim();
  if (!UUID_PATTERN.test(organizationId) || !UUID_PATTERN.test(unitId) || !UUID_PATTERN.test(courseId)) {
    return { error: "Choose a valid published course." };
  }
  let dueAt: string | null = null;
  if (dueDate) {
    const parsed = new Date(`${dueDate}T23:59:59.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
      return { error: "Choose a due date in the future." };
    }
    dueAt = parsed.toISOString();
  }
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("assign_course_to_unit", {
    p_unit_id: unitId,
    p_course_id: courseId,
    p_due_at: dueAt,
  });
  if (error) return { error: error.message || "The course could not be assigned to this group." };
  revalidatePath(`/workspace/${organizationId}`);
  revalidatePath(`/workspace/${organizationId}/units/${unitId}`);
  revalidatePath("/dashboard");
  return { message: "Course assigned. Current members have been enrolled, and new members will be enrolled when they join." };
}

export async function submitOrganizationVerificationAction(formData: FormData) {
  const organizationId = String(formData.get("organizationId") ?? "");
  const contactName = String(formData.get("contactName") ?? "").trim();
  const position = String(formData.get("position") ?? "").trim();
  const address = String(formData.get("operatingAddress") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim();
  if (!UUID_PATTERN.test(organizationId)) redirect("/workspace");
  if (contactName.length < 2 || contactName.length > 120
    || position.length < 2 || position.length > 120
    || address.length < 5 || address.length > 500
    || reason.length < 10 || reason.length > 2000) {
    redirect(`/workspace/${organizationId}/verification?error=details`);
  }
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("submit_organization_verification_request", {
    p_organization_id: organizationId,
    p_contact_name: contactName,
    p_applicant_position: position,
    p_operating_address: address,
    p_reason: reason,
    p_requested_call_at: null,
  });
  if (error) redirect(`/workspace/${organizationId}/verification?error=submit`);
  revalidatePath(`/workspace/${organizationId}`);
  revalidatePath(`/workspace/${organizationId}/verification`);
  redirect(`/workspace/${organizationId}/verification?submitted=1`);
}

export async function acceptOrganizationInviteAction(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!TOKEN_PATTERN.test(token)) redirect("/join/invalid");
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("accept_organization_invite", {
    p_token_hash: sha256(token),
  });
  if (error || !data?.organization_id) {
    redirect(`/join/${token}?error=accept`);
  }
  revalidatePath("/dashboard");
  revalidatePath("/workspace");
  if (data.unit_id && ["class_admin", "team_lead"].includes(String(data.membership_role ?? ""))) {
    redirect(`/workspace/${data.organization_id}/units/${data.unit_id}?joined=1`);
  }
  if (data.unit_id) redirect("/dashboard?workspace=joined");
  redirect(`/workspace/${data.organization_id}?joined=1`);
}

export async function revokeOrganizationInviteAction(formData: FormData) {
  const organizationId = String(formData.get("organizationId") ?? "");
  const inviteId = String(formData.get("inviteId") ?? "");
  if (!UUID_PATTERN.test(organizationId) || !UUID_PATTERN.test(inviteId)) {
    redirect("/workspace");
  }
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("revoke_organization_invite", {
    p_invite_id: inviteId,
  });
  if (error) redirect(`/workspace/${organizationId}?error=revoke`);
  revalidatePath(`/workspace/${organizationId}`);
  redirect(`/workspace/${organizationId}?invite=revoked`);
}
