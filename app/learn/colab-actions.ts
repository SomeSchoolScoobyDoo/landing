"use server";

import { createHash, randomBytes } from "node:crypto";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type ColabLaunchState =
  | { ok: false; message: string }
  | { ok: true; token: string; endpoint: string; expiresAt: string };

export async function startColabLabAction(
  _previous: ColabLaunchState | null,
  formData: FormData,
): Promise<ColabLaunchState> {
  const lessonId = String(formData.get("lessonId") ?? "").trim();
  if (!UUID_PATTERN.test(lessonId)) return { ok: false, message: "This lesson link is not valid." };

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return { ok: false, message: "Sign in to open this practical lab." };

  const { data: lesson, error: lessonError } = await supabase
    .from("lessons")
    .select("id,module_id,content,status")
    .eq("id", lessonId)
    .maybeSingle();
  if (lessonError || !lesson || lesson.status !== "published") {
    return { ok: false, message: "This lesson is not available." };
  }

  const content = lesson.content as { colab_lab?: { enabled?: boolean } } | null;
  if (content?.colab_lab?.enabled !== true) {
    return { ok: false, message: "This lesson does not have a Colab lab." };
  }

  const { data: moduleRow, error: moduleError } = await supabase
    .from("course_modules")
    .select("id,course_id,status")
    .eq("id", lesson.module_id)
    .maybeSingle();
  if (moduleError || !moduleRow || moduleRow.status !== "published") {
    return { ok: false, message: "This course module is not available." };
  }

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id,status")
    .eq("id", moduleRow.course_id)
    .maybeSingle();
  if (courseError || !course || course.status !== "published") {
    return { ok: false, message: "This course is not available." };
  }

  const { data: enrollment, error: enrollmentError } = await supabase
    .from("course_enrollments")
    .select("id")
    .eq("user_id", auth.user.id)
    .eq("course_id", course.id)
    .eq("status", "active")
    .maybeSingle();
  if (enrollmentError || !enrollment) {
    return { ok: false, message: "An active course enrolment is required to open this lab." };
  }

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  const { error: insertError } = await supabase.from("course_lab_launches").insert({
    user_id: auth.user.id,
    course_id: course.id,
    lesson_id: lesson.id,
    token_hash: tokenHash,
    status: "issued",
    expires_at: expiresAt,
  });
  if (insertError) {
    console.error("Could not create Colab launch", insertError);
    return { ok: false, message: "Kaizora could not prepare the lab session. Please try again." };
  }

  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return { ok: false, message: "The lab verification endpoint is not configured." };
  return {
    ok: true,
    token,
    endpoint: `${baseUrl.replace(/\/$/, "")}/functions/v1/verify-colab-lab`,
    expiresAt,
  };
}
