"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const BUCKET = "course-practical-submissions";
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MIME_BY_EXTENSION: Record<string, string> = {
  json: "application/json",
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  txt: "text/plain",
  zip: "application/zip",
};

export async function submitPracticalWorkAction(formData: FormData) {
  const lessonId = String(formData.get("lessonId") ?? "").trim();
  const courseSlug = String(formData.get("courseSlug") ?? "").trim();
  const submissionText = String(formData.get("submissionText") ?? "").trim();
  const fileValue = formData.get("evidenceFile");
  const file = fileValue instanceof File && fileValue.size > 0 ? fileValue : null;

  if (!UUID_PATTERN.test(lessonId) || !/^[a-z0-9-]{1,120}$/.test(courseSlug)) {
    throw new Error("Invalid practical submission request.");
  }
  if (submissionText.length > 10000) {
    throw new Error("Your submission notes are too long. Keep them under 10,000 characters.");
  }
  if (!submissionText && !file) {
    throw new Error("Add a short explanation or upload evidence before submitting.");
  }
  if (file && file.size > MAX_FILE_SIZE) {
    throw new Error("Your evidence file must be 20 MB or smaller.");
  }

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) redirect("/login");

  const { data: lesson, error: lessonError } = await supabase
    .from("lessons")
    .select("id, status, content, course_modules!inner(id, status, courses!inner(id, slug, status))")
    .eq("id", lessonId)
    .eq("course_modules.courses.slug", courseSlug)
    .maybeSingle();

  if (lessonError || !lesson) {
    throw new Error("This practical task could not be verified.");
  }

  const moduleData = lesson.course_modules as unknown as {
    id: string;
    status: string;
    courses: { id: string; slug: string; status: string };
  };
  const practicalExercise = (lesson.content as { practical_exercise?: { verification_required?: boolean } } | null)?.practical_exercise;
  if (
    lesson.status !== "published" ||
    moduleData.status !== "published" ||
    moduleData.courses.status !== "published" ||
    !practicalExercise
  ) {
    throw new Error("This lesson does not currently accept practical verification submissions.");
  }

  let storagePath: string | null = null;
  let artifactFilename: string | null = null;

  if (file) {
    const originalName = file.name.split(/[\\/]/).pop() || "evidence";
    const extension = originalName.includes(".") ? originalName.split(".").pop()!.toLowerCase() : "";
    const contentType = MIME_BY_EXTENSION[extension];
    if (!contentType) {
      throw new Error("Upload a JSON, PDF, PNG, JPG, TXT or ZIP file.");
    }
    const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100) || "evidence";
    artifactFilename = safeName;
    storagePath = `${auth.user.id}/${moduleData.courses.id}/${lessonId}/${randomUUID()}-${safeName}`;
    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, new Uint8Array(await file.arrayBuffer()), {
        contentType,
        upsert: false,
      });
    if (uploadError) {
      throw new Error("Your evidence file could not be uploaded. Please try again.");
    }
  }

  const { error: insertError } = await supabase.from("course_practical_submissions").insert({
    user_id: auth.user.id,
    course_id: moduleData.courses.id,
    lesson_id: lessonId,
    submission_text: submissionText,
    storage_path: storagePath,
    artifact_filename: artifactFilename,
    status: practicalExercise.verification_required === true ? "pending" : "approved",
  });

  if (insertError) {
    if (storagePath) await supabase.storage.from(BUCKET).remove([storagePath]);
    if (insertError.code === "23505") {
      throw new Error("You already have a practical submission awaiting review for this lesson.");
    }
    throw new Error("Your practical submission could not be saved. Please try again.");
  }

  revalidatePath(`/learn/${courseSlug}/${lessonId}`);
  revalidatePath("/eagle-eye/practical-reviews");
  redirect(`/learn/${courseSlug}/${lessonId}?practical=submitted`);
}
