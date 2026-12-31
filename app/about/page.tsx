import type { Metadata } from "next";
import { AudiencePage } from "@/components/marketing-shell";

export const metadata: Metadata = {
  title: "About Kaizora",
  description: "Kaizora AI Academy is a practical AI and technology education platform in production in Nigeria, built around guided learning, responsible tool use and skills learners can apply.",
};

export default function AboutPage() {
  return <AudiencePage
    eyebrow="ABOUT KAIZORA · IN PRODUCTION"
    title="Technology education should create"
    accent="capability."
    description="Kaizora AI Academy is being built around practical learning: understand the idea, use the tools, test your work and build something you can explain. The academy is currently in production, with five Setup courses open and the wider curriculum available as previews."
    bullets={[
      "Practical, project-led learning instead of passive content collection.",
      "Structured lessons, exercises and assessments in the available Setup courses.",
      "Responsible AI use, verification, security and human judgement.",
      "A wider AI and technology curriculum released in stages as it passes review.",
    ]}
    cta="Explore available courses"
    href="/courses#setup-courses"
  />;
}
