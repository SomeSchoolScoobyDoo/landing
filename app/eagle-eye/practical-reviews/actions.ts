"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function reviewPracticalSubmissionAction(formData: FormData) {
  const submissionId = String(formData.get("submissionId") ?? "").trim();
  const decision = String(formData.get("decision") ?? "").trim();
  const feedback = String(formData.get("feedback") ?? "").trim();

  if (!UUID_PATTERN.test(submissionId)) throw new Error("Invalid practical submission.");
  if (!["approved", "revision_requested"].includes(decision)) throw new Error("Choose a valid review decision.");
  if (feedback.length > 5000) throw new Error("Review feedback must be 5,000 characters or fewer.");
  if (decision === "revision_requested" && feedback.length < 5) {
    throw new Error("Add a short explanation when requesting changes.");
  }

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) redirect("/login");

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_academy_admin");
  if (adminError || isAdmin !== true) {
    throw new Error("Academy administrator access is required.");
  }

  const reviewedAt = new Date().toISOString();
  const { data, error } = await supabase
    .from("course_practical_submissions")
    .update({
      status: decision,
      reviewer_feedback: feedback,
      reviewed_by: auth.user.id,
      reviewed_at: reviewedAt,
      updated_at: reviewedAt,
    })
    .eq("id", submissionId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (error || !data) {
    throw new Error("This submission could not be updated. It may already have been reviewed.");
  }

  revalidatePath("/eagle-eye/practical-reviews");
  revalidatePath("/eagle-eye");
  redirect("/eagle-eye/practical-reviews?review=saved");
}
