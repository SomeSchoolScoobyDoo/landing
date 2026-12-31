import type { MetadataRoute } from "next";
import { getPublishedCatalogue } from "@/lib/courses/catalogue";

const siteUrl = "https://www.kaizoraaiacademy.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/courses`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/learners`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/institutes`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/organisations`, changeFrequency: "monthly", priority: 0.6 },
  ];

  try {
    const catalogue = await getPublishedCatalogue();
    const coursePages = catalogue.courses.map((course) => ({
      url: `${siteUrl}/courses/${course.slug}`,
      changeFrequency: "weekly" as const,
      priority: course.course_categories?.[0]?.name === "Setup Courses" ? 0.8 : 0.55,
    }));
    return [...pages, ...coursePages];
  } catch {
    return pages;
  }
}
