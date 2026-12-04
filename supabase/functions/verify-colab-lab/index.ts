import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  try {
    const body = await request.json();
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    const evidence = body?.evidence;
    if (!/^[a-f0-9]{64}$/i.test(token) || !evidence || typeof evidence !== "object" || Array.isArray(evidence)) {
      return json({ error: "A valid launch token and evidence object are required." }, 400);
    }
    if (JSON.stringify(evidence).length > 20000) return json({ error: "Evidence is too large." }, 413);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) return json({ error: "Lab verification is not configured." }, 503);

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const tokenHash = await sha256(token);
    const { data: launch, error: launchError } = await admin
      .from("course_lab_launches")
      .select("id,user_id,course_id,lesson_id,status,expires_at")
      .eq("token_hash", tokenHash)
      .maybeSingle();
    if (launchError) throw launchError;
    if (!launch || launch.status !== "issued") return json({ error: "This lab link is invalid or has already been used." }, 401);
    if (new Date(launch.expires_at).getTime() <= Date.now()) {
      await admin.from("course_lab_launches").update({ status: "expired" }).eq("id", launch.id).eq("status", "issued");
      return json({ error: "This lab link has expired. Return to Kaizora and open a fresh lab session." }, 410);
    }

    const { data: lesson, error: lessonError } = await admin
      .from("lessons").select("id,module_id,title,content,status").eq("id", launch.lesson_id).maybeSingle();
    if (lessonError) throw lessonError;
    if (!lesson || lesson.status !== "published") return json({ error: "The lab lesson is no longer available." }, 404);

    const { data: moduleRow, error: moduleError } = await admin
      .from("course_modules").select("id,course_id,status").eq("id", lesson.module_id).maybeSingle();
    if (moduleError) throw moduleError;
    if (!moduleRow || moduleRow.status !== "published" || moduleRow.course_id !== launch.course_id) {
      return json({ error: "The course or module is no longer available." }, 403);
    }

    const { data: course, error: courseError } = await admin
      .from("courses").select("id,title,status").eq("id", launch.course_id).maybeSingle();
    if (courseError) throw courseError;
    if (!course || course.status !== "published") return json({ error: "The course is no longer published." }, 403);

    const { data: enrollment, error: enrollmentError } = await admin
      .from("course_enrollments").select("id").eq("user_id", launch.user_id)
      .eq("course_id", launch.course_id).eq("status", "active").maybeSingle();
    if (enrollmentError) throw enrollmentError;
    if (!enrollment) return json({ error: "An active course enrolment is required." }, 403);

    const lab = (lesson.content as Record<string, unknown>)?.colab_lab as Record<string, unknown> | undefined;
    const checks = Array.isArray(lab?.checks) ? lab.checks as Array<Record<string, unknown>> : [];
    if (lab?.enabled !== true || checks.length === 0) return json({ error: "This lesson does not have a configured Colab lab." }, 409);

    const failures: string[] = [];
    for (const check of checks) {
      const key = typeof check.key === "string" ? check.key : "";
      if (!key || !(key in evidence) || JSON.stringify(evidence[key]) !== JSON.stringify(check.expected)) failures.push(key || "unknown_check");
    }
    if (failures.length > 0) return json({ error: "The notebook results did not pass every required check.", failedChecks: failures }, 422);

    const now = new Date().toISOString();
    const { data: claimed, error: claimError } = await admin
      .from("course_lab_launches")
      .update({ status: "verified", verified_at: now, evidence })
      .eq("id", launch.id).eq("status", "issued").gt("expires_at", now).select("id").maybeSingle();
    if (claimError) throw claimError;
    if (!claimed) return json({ error: "This lab session has already been submitted." }, 409);

    const { data: prior, error: priorError } = await admin
      .from("course_practical_submissions").select("id,status")
      .eq("user_id", launch.user_id).eq("lesson_id", launch.lesson_id).eq("status", "approved").maybeSingle();
    if (priorError) throw priorError;
    if (!prior) {
      const { error: submissionError } = await admin.from("course_practical_submissions").insert({
        user_id: launch.user_id, course_id: launch.course_id, lesson_id: launch.lesson_id,
        submission_text: "Colab lab verified. Required notebook checks passed. Evidence: " + JSON.stringify(evidence),
        artifact_filename: "colab-lab-evidence.json", status: "approved", reviewed_by: null, reviewed_at: null,
      });
      if (submissionError) throw submissionError;
    }

    const { data: existingProgress, error: progressReadError } = await admin
      .from("lesson_progress").select("id,completed_at")
      .eq("user_id", launch.user_id).eq("lesson_id", launch.lesson_id).maybeSingle();
    if (progressReadError) throw progressReadError;
    if (!existingProgress) {
      const { error: progressInsertError } = await admin.from("lesson_progress").insert({
        user_id: launch.user_id, lesson_id: launch.lesson_id, completed_at: now,
      });
      if (progressInsertError) throw progressInsertError;
    } else if (!existingProgress.completed_at) {
      const { error: progressUpdateError } = await admin.from("lesson_progress")
        .update({ completed_at: now, updated_at: now })
        .eq("id", existingProgress.id).eq("user_id", launch.user_id);
      if (progressUpdateError) throw progressUpdateError;
    }

    return json({
      verified: true, completed: true, course: course.title, lesson: lesson.title,
      alreadyComplete: Boolean(prior),
      message: "Your notebook evidence passed. Kaizora has recorded the practical submission and marked this lesson complete.",
    });
  } catch (error) {
    console.error("verify-colab-lab failed", error);
    return json({ error: "The lab could not be verified right now. Return to Kaizora and try again." }, 500);
  }
});
