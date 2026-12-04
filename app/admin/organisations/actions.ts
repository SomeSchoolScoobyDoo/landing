"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAcademyAdmin } from "@/lib/auth/academy-admin";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function reviewOrganizationVerificationAction(formData: FormData) {
  const requestId = String(formData.get("requestId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const reviewerNotes = String(formData.get("reviewerNotes") ?? "").trim();
  const decisionReason = String(formData.get("decisionReason") ?? "").trim();
  if (!UUID_PATTERN.test(requestId)) redirect("/admin/organisations?error=request");
  if (!["verified", "rejected", "needs_information"].includes(decision)) {
    redirect("/admin/organisations?error=decision");
  }
  if (reviewerNotes.length > 4000 || decisionReason.length > 2000) {
    redirect("/admin/organisations?error=notes");
  }
  const { supabase } = await requireAcademyAdmin();
  const { data, error } = await supabase.rpc("review_organization_verification_request", {
    p_request_id: requestId,
    p_decision: decision,
    p_reviewer_notes: reviewerNotes,
    p_decision_reason: decisionReason,
  });
  if (error || !data?.organization_id) redirect("/admin/organisations?error=review");
  revalidatePath("/admin/organisations");
  revalidatePath(`/workspace/${data.organization_id}`);
  redirect(`/admin/organisations?updated=${decision}`);
}
