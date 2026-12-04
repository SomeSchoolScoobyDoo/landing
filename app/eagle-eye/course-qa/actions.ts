"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getEagleEyeOwner } from "@/lib/eagle-eye/auth";
import { COURSE_QA_SECTIONS, courseQaKey } from "@/lib/eagle-eye/course-qa";

export async function saveCourseQaReviewAction(formData: FormData) {
  const owner = await getEagleEyeOwner();
  if (!owner) redirect("/login?next=/eagle-eye/course-qa");

  const courseId = String(formData.get("courseId") ?? "").trim();
  const courseCode = String(formData.get("courseCode") ?? "").trim();
  const level = String(formData.get("level") ?? "");
  const courseType = String(formData.get("courseType") ?? "");
  const reviewDate = String(formData.get("reviewDate") ?? "");
  const finalStatus = String(formData.get("finalStatus") ?? "");
  const allowedLevels = ["Entry", "Intermediate", "Advanced"];
  const allowedTypes = ["Free", "Paid", "Certificate-bearing"];
  const allowedStatuses = ["Passed", "Passed with minor issues", "Needs revision", "Blocked"];

  if (!courseId || !courseCode || !allowedLevels.includes(level) || !allowedTypes.includes(courseType) || !allowedStatuses.includes(finalStatus)) {
    throw new Error("Complete the course identity, level, course type and final review status.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(reviewDate)) throw new Error("Choose a valid review date.");

  const { data: course, error: courseError } = await owner.admin
    .from("courses").select("id,slug").eq("id", courseId).maybeSingle();
  if (courseError || !course) throw new Error("The selected course could not be verified.");

  const checklist: Record<string, boolean> = {};
  COURSE_QA_SECTIONS.forEach((section, sectionIndex) => {
    section.items.forEach((_, itemIndex) => {
      const key = courseQaKey(sectionIndex, itemIndex);
      checklist[key] = formData.get(key) === "on";
    });
  });

  const { error } = await owner.admin.from("course_qa_reviews").insert({
    course_id: courseId,
    course_code: courseCode.slice(0, 30),
    level,
    course_type: courseType,
    review_date: reviewDate,
    checklist,
    outstanding_issues: String(formData.get("outstandingIssues") ?? "").slice(0, 12000),
    changes_made: String(formData.get("changesMade") ?? "").slice(0, 12000),
    validation_results: String(formData.get("validationResults") ?? "").slice(0, 12000),
    final_status: finalStatus,
    approved_for_next_course: formData.get("approvedForNextCourse") === "on",
    created_by: owner.user.id,
  });
  if (error) throw new Error("The QA review could not be saved. Check that the course QA migration is installed.");

  revalidatePath("/eagle-eye/course-qa");
  redirect("/eagle-eye/course-qa?saved=1");
}
