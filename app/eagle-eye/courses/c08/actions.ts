"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function publishC08CourseAction(formData: FormData) {
  const confirmation = String(formData.get("confirmText") ?? "").trim();
  if (confirmation !== "PUBLISH C08") {
    throw new Error("Type PUBLISH C08 to confirm that this course should become publicly available.");
  }
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) redirect("/login?next=/eagle-eye/courses/c08");

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_academy_admin");
  if (adminError || isAdmin !== true) throw new Error("Academy administrator access is required.");

  const { data, error } = await supabase.rpc("publish_c08_course", { p_confirmation: confirmation });
  if (error || !data?.success) {
    throw new Error(error?.message || "C08 did not pass the publishing checks.");
  }

  revalidatePath("/courses");
  revalidatePath("/courses/workflow-and-business-process-automation");
  revalidatePath("/eagle-eye/courses/c08");
  revalidatePath("/eagle-eye/legacy-scholarship");
  redirect("/eagle-eye/courses/c08?published=1");
}
