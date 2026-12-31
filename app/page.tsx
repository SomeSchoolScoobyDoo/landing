import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing-shell";
import { getPublishedCatalogue, isSetupCourse } from "@/lib/courses/catalogue";

export const metadata: Metadata = {
  title: "Kaizora AI Academy | Practical AI & Technology Courses",
  description:
    "Kaizora AI Academy is a practical AI and technology learning platform in Nigeria. Explore AI literacy, prompt engineering, AI automation, software development, cybersecurity and more. The academy is in production: Setup courses are open and all other courses are preview only.",
  keywords: [
    "AI courses in Nigeria",
    "artificial intelligence education",
    "AI literacy",
    "prompt engineering course",
    "AI automation training",
    "AI agents",
    "software development",
    "cybersecurity education",
    "data literacy",
    "practical technology courses",
    "Kaizora AI Academy",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: "Kaizora AI Academy | Practical AI & Technology Courses",
    description:
      "Practical learning in AI, automation, software and cybersecurity. Kaizora is in production: Setup courses are open; the wider catalogue is preview only.",
    url: "https://www.kaizoraaiacademy.com/",
    siteName: "Kaizora AI Academy",
    type: "website",
    locale: "en_NG",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kaizora AI Academy | Practical AI & Technology Courses",
    description:
      "Explore practical AI and technology learning in Nigeria. Currently in production, with Setup courses open and the wider curriculum in preview.",
  },
};

export default async function HomePage() {
  let catalogue: Awaited<ReturnType<typeof getPublishedCatalogue>> | null = null;
  try {
    catalogue = await getPublishedCatalogue();
  } catch {
    catalogue = null;
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: "Kaizora AI Academy",
    url: "https://www.kaizoraaiacademy.com/",
    description:
      "A practical AI and technology learning platform in Nigeria covering AI literacy, prompt engineering, AI automation, software development, cybersecurity, data and emerging technology.",
    educationalCredentialAwarded: "Course completion badges and certificates where available",
    areaServed: "Nigeria",
    knowsAbout: [
      "Artificial intelligence",
      "Prompt engineering",
      "AI automation",
      "AI agents",
      "Software development",
      "Cybersecurity",
      "Data literacy",
      "Robotics",
      "Voice AI",
    ],
  };

  return (
    <MarketingShell>
      <main className="production-home">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <section className="production-hero">
          <div className="production-hero-copy">
            <p className="production-kicker"><span className="status-light" /> KAIZORA AI ACADEMY · IN PRODUCTION</p>
            <h1>Learn AI. Build useful skills. <em>Put knowledge to work.</em></h1>
            <p className="production-lede">
              A practical learning platform for artificial intelligence, automation and modern technology.
              Learn the foundations, work with real tools and develop skills you can apply beyond the classroom.
            </p>
            <div className="production-actions">
              <Link className="production-primary" href="/courses#setup-courses">Explore available courses <span>→</span></Link>
              <Link className="production-secondary" href="/courses#course-preview">Explore the curriculum preview ↗</Link>
            </div>
            <div className="production-stats">
              <div><strong>{catalogue?.availableCount ?? 5}</strong><span>Setup courses open</span></div>
              <div><strong>{catalogue?.previewCount ?? 32}</strong><span>Courses in preview</span></div>
              <div><strong>01</strong><span>Academy in production</span></div>
            </div>
          </div>
          <aside className="production-hero-panel">
            <div className="panel-tape">CAUTION · DEVELOPMENT IN PROGRESS</div>
            <p className="panel-label">CURRENT ACCESS STATUS</p>
            <div className="access-status"><span className="access-dot live" /><div><strong>Setup courses</strong><small>Available to enrol in</small></div><b>OPEN</b></div>
            <div className="access-status"><span className="access-dot preview" /><div><strong>All other courses</strong><small>Catalogue and curriculum previews only</small></div><b>PREVIEW</b></div>
            <p className="panel-footnote">Course access is being released in stages. Preview labels are intentional, not broken links.</p>
          </aside>
        </section>

        <section className="production-intro">
          <p>BUILT AROUND PRACTICAL LEARNING</p>
          <h2>Understand the idea. Use the tools. <em>Build something real.</em></h2>
          <p>Kaizora connects clear explanations with guided practice, exercises and assessments. The goal is not to collect course videos. It is to help learners understand what they are doing and why it works.</p>
        </section>

        <section className="production-catalogue" id="course-preview">
          <div className="production-section-heading">
            <div><p className="production-kicker">THE KAIZORA CURRICULUM</p><h2>Explore the learning areas.</h2></div>
            <p>The full curriculum is visible while the academy is being built. Only the Setup Courses are currently open for learning. Every other course is clearly marked Preview Only.</p>
          </div>
          {catalogue ? (
            <div className="production-category-grid">
              {catalogue.categories.map((category, index) => {
                const courses = catalogue.courses.filter((course) => course.category_id === category.id);
                if (!courses.length) return null;
                const isSetupCategory = category.name === "Setup Courses";
                return (
                  <article className={`production-category-card ${isSetupCategory ? "setup-category" : "preview-category"}`} key={category.id} id={isSetupCategory ? "setup-courses" : undefined}>
                    <div className="category-card-heading">
                      <span className="category-number">{String(index + 1).padStart(2, "0")}</span>
                      <span className={isSetupCategory ? "availability-open" : "availability-preview"}>{isSetupCategory ? "OPEN NOW" : "PREVIEW ONLY"}</span>
                    </div>
                    <h3>{category.name}</h3>
                    <p>{category.description}</p>
                    <ul>
                      {courses.map((course) => (
                        <li key={course.id}>
                          <Link href={`/courses/${course.slug}`}>{course.title}</Link>
                          <span>{isSetupCourse(course) ? "OPEN" : "PREVIEW"}</span>
                        </li>
                      ))}
                    </ul>
                    <Link className="category-view-link" href={isSetupCategory ? "/courses#setup-courses" : "/courses#course-preview"}>
                      {isSetupCategory ? "View available courses" : "Browse preview catalogue"} <span>→</span>
                    </Link>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="catalogue-status-panel"><strong>Course catalogue is being prepared.</strong><p>The public curriculum will appear here as the catalogue connection is restored. Setup course access remains the only live learning route.</p></div>
          )}
        </section>

        <section className="production-audience">
          <div><p className="production-kicker">WHO KAIZORA IS FOR</p><h2>Built for independent learners. Designed to grow with institutions and teams.</h2></div>
          <div className="audience-list">
            <article><span>01</span><div><h3>Individual learners</h3><p>Build practical skills at your pace, follow structured lessons and track your learning progress.</p></div></article>
            <article><span>02</span><div><h3>Schools and training institutes</h3><p>Institutional learning, instructor workflows and learner oversight are part of the platform roadmap.</p><small>IN DEVELOPMENT</small></div></article>
            <article><span>03</span><div><h3>Companies and organisations</h3><p>Team learning and training coordination are being developed for organisations that want to grow digital capability.</p><small>IN DEVELOPMENT</small></div></article>
          </div>
        </section>

        <section className="production-final-cta">
          <div className="final-tape">PREVIEW MEANS PREVIEW · ACCESS IS LIMITED</div>
          <p className="production-kicker">START WITH THE FOUNDATIONS</p>
          <h2>Get your learning environment ready.</h2>
          <p>Begin with the Setup Courses currently available on Kaizora. The wider AI and technology curriculum will open as it passes review and release checks.</p>
          <Link className="production-primary" href="/courses#setup-courses">See the Setup Courses <span>→</span></Link>
        </section>
      </main>
    </MarketingShell>
  );
}
