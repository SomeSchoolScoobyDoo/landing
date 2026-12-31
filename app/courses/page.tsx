import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedCatalogue, isSetupCourse } from "@/lib/courses/catalogue";
import { Brand } from "@/components/brand";

export const metadata: Metadata = {
  title: "AI & Technology Courses",
  description:
    "Explore practical AI and technology courses from Kaizora AI Academy in Nigeria, including AI foundations, prompt engineering, AI automation, software development, cybersecurity, data and emerging technology. Only Setup courses are currently open; all others are preview only while the academy is in production.",
  alternates: { canonical: "/courses" },
  openGraph: {
    title: "AI & Technology Course Catalogue | Kaizora AI Academy",
    description:
      "Browse Kaizora's practical AI and technology curriculum. Setup courses are open; all other courses are preview only while the academy is in production.",
    url: "https://www.kaizoraaiacademy.com/courses",
    siteName: "Kaizora AI Academy",
    type: "website",
    locale: "en_NG",
  },
};

function formatDuration(minutes: number) {
  if (minutes <= 0) return "Self-paced";
  const hours = Math.round((minutes / 60) * 10) / 10;
  return hours === 1 ? "1 hour" : `${hours} hours`;
}

export default async function CoursesPage() {
  let catalogue: Awaited<ReturnType<typeof getPublishedCatalogue>> | null = null;
  try {
    catalogue = await getPublishedCatalogue();
  } catch {
    catalogue = null;
  }

  return (
    <main className="production-courses-page">
      <header className="site-header">
        <Brand />
        <nav aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/about">About</Link>
          <Link href="/learners">Learners</Link>
        </nav>
        <Link className="header-link" href="/courses#setup-courses">Setup courses <span>↗</span></Link>
      </header>
      <div className="production-tape" role="status"><span>IN PRODUCTION · SETUP COURSES OPEN · ALL OTHER COURSES PREVIEW ONLY</span></div>

      <section className="production-catalogue-hero">
        <p className="production-kicker">KAIZORA AI ACADEMY · COURSE CATALOGUE</p>
        <h1>Practical AI and technology learning, <em>built step by step.</em></h1>
        <p>Explore a curriculum covering artificial intelligence, prompt engineering, AI-powered content, automation, software development, cybersecurity, data and emerging technology. The academy is currently in production, so access is being released in stages.</p>
        {catalogue && (
          <div className="catalogue-access-summary">
            <span><b>{catalogue.availableCount}</b> Setup courses open</span>
            <span><b>{catalogue.previewCount}</b> courses preview only</span>
            <span><b>{catalogue.courses.length}</b> published catalogue entries</span>
          </div>
        )}
      </section>

      <section className="catalogue-access-note" aria-label="Course availability notice">
        <div className="note-stripe" />
        <div><strong>PLEASE NOTE: THIS ACADEMY IS STILL IN PRODUCTION.</strong><p>Only courses in the Setup Courses category are currently available for enrolment and learning. Other courses are curriculum previews. Their lesson content, assessments and enrolment are not open yet.</p></div>
      </section>

      <section className="production-course-list" aria-live="polite">
        {!catalogue ? (
          <div className="catalogue-status-panel"><h2>Catalogue connection in progress</h2><p>The course catalogue is temporarily unavailable. Please check back while the public catalogue connection is being restored.</p></div>
        ) : catalogue.courses.length === 0 ? (
          <div className="catalogue-status-panel"><h2>Courses are being prepared.</h2><p>Course information will appear here as it is reviewed and published.</p></div>
        ) : (
          <>
            {catalogue.categories.map((category) => {
              const courses = catalogue.courses.filter((course) => course.category_id === category.id);
              if (!courses.length) return null;
              const setupCategory = category.name === "Setup Courses";
              return (
                <section className={`production-course-category ${setupCategory ? "available-category" : "preview-only-category"}`} key={category.id} id={setupCategory ? "setup-courses" : undefined}>
                  <div className="production-course-category-heading">
                    <div><p className="production-kicker">{setupCategory ? "AVAILABLE NOW" : "CURRICULUM PREVIEW"}</p><h2>{category.name}</h2><p>{category.description}</p></div>
                    <span className={setupCategory ? "availability-open" : "availability-preview"}>{setupCategory ? "OPEN FOR LEARNING" : "PREVIEW ONLY"}</span>
                  </div>
                  <div className="production-course-grid">
                    {courses.map((course) => {
                      const available = isSetupCourse(course);
                      return (
                        <article className={`production-course-card ${available ? "course-available" : "course-preview-only"}`} key={course.id}>
                          <div className="course-card-status-row">
                            <span>{category.name}</span>
                            <b className={available ? "availability-open" : "availability-preview"}>{available ? "AVAILABLE" : "PREVIEW ONLY"}</b>
                          </div>
                          <h3>{course.title}</h3>
                          <p>{course.summary || course.description}</p>
                          <div className="production-course-meta">
                            <span>{formatDuration(course.estimated_minutes)}</span>
                            <span>{course.difficulty.replace("_", " ")}</span>
                          </div>
                          <Link href={`/courses/${course.slug}`} className={available ? "course-open-link" : "course-preview-link"}>
                            {available ? "View available course" : "View curriculum preview"} <span aria-hidden="true">→</span>
                          </Link>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </>
        )}
      </section>

      <footer className="site-footer"><Brand className="footer-brand" /><p>Learn. Build. Apply.</p><span>© {new Date().getFullYear()} Kaizora AI Academy</span></footer>
    </main>
  );
}
