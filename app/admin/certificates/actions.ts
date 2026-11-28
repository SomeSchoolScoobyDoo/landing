"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAcademyAdmin } from "@/lib/auth/academy-admin";
import { CertificateTemplateNotReadyError, validateCertificateArtworkAssets } from "@/lib/certificates/pdf";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function configureCourseCertificateAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  if (!UUID_PATTERN.test(courseId)) throw new Error("A valid course is required.");

  const requiredAssessmentIds = formData.getAll("requiredAssessmentIds").map(String);
  if (requiredAssessmentIds.some((id) => !UUID_PATTERN.test(id))) {
    throw new Error("An invalid assessment was selected.");
  }

  const enabled = formData.getAll("enabled").includes("true");
  const practicalRequired = formData.getAll("practicalVerificationRequired").includes("true");
  const completionReviewRequired = formData.getAll("completionReviewRequired").includes("true");

  const { supabase } = await requireAcademyAdmin();
  const { error } = await supabase.rpc("configure_course_certificate", {
    p_course_id: courseId,
    p_enabled: enabled,
    p_required_assessment_ids: requiredAssessmentIds,
    p_practical_verification_required: practicalRequired,
    p_completion_review_required: completionReviewRequired,
  });

  if (error) throw new Error(error.message || "Course certificate settings could not be saved.");
  revalidatePath("/admin/certificates");
  revalidatePath("/certificates");
  redirect("/admin/certificates?updated=1");
}

export async function activateCertificateTemplateAction() {
  const { supabase } = await requireAcademyAdmin();
  try {
    await validateCertificateArtworkAssets();
  } catch (error) {
    if (error instanceof CertificateTemplateNotReadyError) {
      redirect("/admin/certificates?template=missing");
    }
    redirect("/admin/certificates?template=invalid");
  }

  const { error } = await supabase.rpc("set_certificate_template_active", {
    p_version: "original-slide-v2",
    p_active: true,
  });
  if (error) throw new Error(error.message || "The certificate template could not be activated.");
  revalidatePath("/admin/certificates");
  revalidatePath("/certificates");
  redirect("/admin/certificates?template=active");
}

export async function revokeCertificateAction(formData: FormData) {
  const certificateId = String(formData.get("certificateId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!UUID_PATTERN.test(certificateId) || reason.length < 3 || reason.length > 1000) {
    throw new Error("A certificate and a valid revocation reason are required.");
  }

  const { supabase } = await requireAcademyAdmin();
  const { error } = await supabase.rpc("revoke_course_certificate", {
    p_certificate_id: certificateId,
    p_reason: reason,
  });
  if (error) throw new Error(error.message || "The certificate could not be revoked.");
  revalidatePath("/admin/certificates");
  revalidatePath("/certificates");
  redirect("/admin/certificates?revoked=1");
}

export async function reissueCertificateAction(formData: FormData) {
  const userId = String(formData.get("userId") ?? "");
  const courseId = String(formData.get("courseId") ?? "");
  if (!UUID_PATTERN.test(userId) || !UUID_PATTERN.test(courseId)) {
    throw new Error("A valid learner and course are required.");
  }

  const { supabase } = await requireAcademyAdmin();
  const { error } = await supabase.rpc("reissue_course_certificate", {
    p_user_id: userId,
    p_course_id: courseId,
  });
  if (error) throw new Error(error.message || "The certificate could not be reissued.");
  revalidatePath("/admin/certificates");
  revalidatePath("/certificates");
  redirect("/admin/certificates?reissued=1");
}
