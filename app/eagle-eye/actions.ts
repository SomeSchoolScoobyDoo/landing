"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getEagleEyeOwner } from "@/lib/eagle-eye/auth";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function ownerOrRedirect() {
  const owner = await getEagleEyeOwner();
  if (!owner) redirect("/login?next=/eagle-eye/testers");
  return owner;
}

export async function markTesterCertificateEligibleAction(formData: FormData) {
  const testerId = String(formData.get("testerId") ?? "");
  if (!UUID_PATTERN.test(testerId)) throw new Error("A valid beta tester is required.");

  const { supabase } = await ownerOrRedirect();
  const { error } = await supabase.rpc("set_beta_tester_certificate_eligible", {
    p_tester_id: testerId,
  });
  if (error) throw new Error(error.message || "The tester could not be marked eligible.");

  revalidatePath("/eagle-eye/testers");
  redirect("/eagle-eye/testers?tester=eligible");
}

export async function issueTesterAppreciationCertificateAction(formData: FormData) {
  const testerId = String(formData.get("testerId") ?? "");
  if (!UUID_PATTERN.test(testerId)) throw new Error("A valid beta tester is required.");

  const { supabase } = await ownerOrRedirect();
  const { data, error } = await supabase.rpc("issue_beta_tester_appreciation_certificate", {
    p_tester_id: testerId,
  });
  if (error || typeof data !== "string" || !/^KZA-[A-F0-9]{20}$/.test(data)) {
    throw new Error(error?.message || "The appreciation certificate could not be issued.");
  }

  revalidatePath("/eagle-eye/testers");
  redirect("/eagle-eye/testers?tester=issued");
}
