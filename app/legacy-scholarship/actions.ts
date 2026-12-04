"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendLegacyScholarshipEmail } from "@/lib/legacy-scholarship/email";

export async function redeemLegacyScholarshipAction() {
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) redirect("/login?next=/legacy-scholarship");
  if (!auth.user.email_confirmed_at) {
    throw new Error("Verify the email address that received the scholarship invitation before redeeming.");
  }

  const { data, error } = await supabase.rpc("redeem_legacy_scholarship");
  if (error || !data?.success) {
    throw new Error(error?.message || "Your scholarship could not be redeemed.");
  }

  try {
    const admin = createAdminClient();
    if (admin) {
      const { data: member } = await admin
        .from("legacy_cohort_members")
        .select("id,email,full_name")
        .eq("user_id", auth.user.id)
        .maybeSingle();

      if (member) {
        // This is the only post-redemption email. The email ledger prevents a second send.
        await sendLegacyScholarshipEmail(member, "redeemed_welcome");
      }
    }
  } catch {
    // Course access has already been granted by the verified redemption RPC.
    // Email configuration failures must not roll back or misreport that redemption.
  }

  revalidatePath("/legacy-scholarship");
  revalidatePath("/courses/workflow-and-business-process-automation");
  redirect("/courses/workflow-and-business-process-automation?scholarship=redeemed");
}
