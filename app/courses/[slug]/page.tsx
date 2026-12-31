import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedCourseBySlug, getPublicCoursePreview, isSetupCourse, type PublicCoursePreviewRow } from "@/lib/courses/catalogue";
import { createClient } from "@/lib/supabase/server";
import { enrollInCourseAction, withdrawFromCourseAction } from "@/app/learn/actions";
import { Brand } from "@/components/brand";
import { UnenrollButton } from "@/components/unenroll-button";

type CoursePageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: CoursePageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const course = await getPublishedCourseBySlug(slug);
    if (!course) return { title: "Course not found | Kaizora AI Academy", robots: { index: false, follow: false } };
    const category = course.course_categories?.[0]?.name ?? "Kaizora course";
    const available = isSetupCourse(course);
    const availabilityText = available
      ? "This Setup course is currently open for enrolment."
      : "This course is currently preview only while Kaizora AI Academy is in production. Enrolment and lesson access are not open.";
    return {
      title: `${course.title} | Kaizora AI Academy`,
      description: `${course.summary || course.description} ${availabilityText}`.slice(0, 300),
      alternates: { canonical: `/courses/${course.slug}` },
      openGraph: {
        title: `${course.title} | Kaizora AI Academy`,
        description: `${course.summary || course.description} ${availabilityText}`.slice(0, 300),
        url: `https://www.kaizoraaiacademy.com/courses/${course.slug}`,
        siteName: "Kaizora AI Academy",
        type: "website",
        locale: "en_NG",
      },
      keywords: [course.title, category, "AI courses in Nigeria", "practical technology education", "Kaizora AI Academy"],
    };
  } catch {
    return { title: "Kaizora AI Academy Course Preview", robots: { index: false, follow: true } };
  }
}

export default async function CourseDetailPage({ params }: CoursePageProps) {
  const { slug } = await params;
  let course;
  try {
    course = await getPublishedCourseBySlug(slug);
  } catch {
    course = null;
  }
  if (!course) notFound();

  const available = isSetupCourse(course);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  let isEnrolled = false;
  if (user && available) {
    const { data: enrollment, error: enrollmentError } = await supabase
      .from("course_enrollments")
      .select("id")
      .eq("user_id", user.id)
      .eq("course_id", course.id)
      .eq("status", "active")
      .maybeSingle();
    if (enrollmentError) throw new Error("Your course enrolment could not be checked. Please refresh.");
    isEnrolled = Boolean(enrollment);
  }

  let previewRows: PublicCoursePreviewRow[] = [];
  try {
    previewRows = await getPublicCoursePreview(slug);
  } catch {
    // Public course information remains available if the preview RPC is temporarily unavailable.
  }
  const previewModules = [...new Map(previewRows.map((row) => [row.module_number, {
    module_number: row.module_number,
    module_title: row.module_title,
    lessons: previewRows.filter((lesson) => lesson.module_number === row.module_number && lesson.lesson_title),
  }])).values()];

  const category = course.course_categories?.[0]?.name ?? "Kaizora course";
  const duration = course.estimated_minutes > 0
    ? `${Math.round((course.estimated_minutes / 60) * 10) / 10} hours`
    : "Self-paced";

  return (
    <main>
      <header className="site-header">
        <Brand />
        <nav aria-label="Main navigation"><Link href="/courses">All courses</Link><Link href="/about">About Kaizora</Link></nav>
        <Link className="header-link" href="/courses#setup-courses">Setup courses <span>↗</span></Link>
      </header>
      <div className="production-tape" role="status"><span>IN PRODUCTION · {available ? "SETUP COURSE AVAILABLE" : "PREVIEW ONLY · ENROLMENT NOT OPEN"}</span></div>
      <section className="course-detail-hero">
        <Link className="course-back-link" href="/courses">← Back to all courses</Link>
        <p className="eyebrow">{category.toUpperCase()}</p>
        <div className={available ? "course-access-label is-open" : "course-access-label is-preview"}>{available ? "AVAILABLE FOR LEARNING" : "PREVIEW ONLY · IN PRODUCTION"}</div>
        <h1>{course.title}</h1>
        <p className="course-detail-summary">{course.summary || course.description}</p>
        <div className="course-detail-meta"><span>{duration}</span><span>{course.difficulty.replace("_", " ")}</span><span>{available ? "Available now" : "Curriculum preview only"}</span></div>
      </section>
      <section className="course-detail-body">
        <div><p className="eyebrow">ABOUT THIS COURSE</p><h2>{available ? "Build knowledge you can " : "A course in the "}<span>{available ? "put to work." : "Kaizora curriculum."}</span></h2><p>{course.description || course.summary}</p></div>
        <aside>
          {available ? (
            isEnrolled ? (
              <><h3>You’re enrolled</h3><p>Your learning progress is available from your learner dashboard.</p><Link className="button button-primary" href="/dashboard">Continue learning <span>→</span></Link><UnenrollButton courseTitle={course.title} courseSlug={course.slug} action={withdrawFromCourseAction} /></>
            ) : (
              <><h3>Ready to get started?</h3><p>This Setup course is currently open. Enrol to access its lessons and track your progress.</p><form action={enrollInCourseAction}><input type="hidden" name="courseSlug" value={course.slug} /><button className="button button-primary" type="submit">Enrol and start learning <span>→</span></button></form><p className="course-signup-note">New to Kaizora? <Link href="/signup">Create your learner account</Link>.</p></>
            )
          ) : (
            <><p className="preview-stamp">PREVIEW ONLY</p><h3>This course is not open yet.</h3><p>You can explore its place in the curriculum, but enrolment, lesson content and assessments are unavailable while the academy is in production.</p><Link className="text-link" href="/courses">Return to the full catalogue →</Link></>
          )}
        </aside>
      </section>
      <section className="course-preview-section">
        <div className="course-preview-heading">
          <p className="eyebrow">CURRICULUM PREVIEW</p>
          <h2>See what this course is <span>planned to cover.</span></h2>
          <p>{available ? "Review the module and lesson titles before enrolling. Lesson content and assessments are available inside the learner experience." : "This is a public curriculum preview only. Module and lesson titles help you understand the planned learning path; lesson content, assessments and enrolment remain locked until release."}</p>
        </div>
        {previewModules.length > 0 ? (
          <div className="course-preview-grid">
            <div className="course-curriculum">
              {previewModules.map((module) => (
                <article className="course-module-preview" key={module.module_number}>
                  <div className="course-module-preview-heading"><span>MODULE {module.module_number}</span><h3>{module.module_title}</h3></div>
                  {module.lessons.length > 0 ? (
                    <ol>{module.lessons.map((lesson) => <li key={lesson.lesson_number}><span>{lesson.lesson_number}. {lesson.lesson_title}</span></li>)}</ol>
                  ) : <p className="course-preview-muted">Lesson titles will appear here as the preview is prepared.</p>}
                </article>
              ))}
            </div>
          </div>
        ) : (
          <div className="course-preview-empty"><h3>Curriculum preview in progress</h3><p>The course description is available. Module and lesson previews will appear here as the curriculum is prepared.</p></div>
        )}
      </section>
      <footer className="site-footer"><Brand className="footer-brand" /><p>Learn. Build. Apply.</p><span>© {new Date().getFullYear()} Kaizora AI Academy</span></footer>
    </main>
  );
}
