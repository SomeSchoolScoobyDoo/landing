import type { Metadata } from "next";
import { AudiencePage } from "@/components/marketing-shell";

export const metadata: Metadata = {
  title: "For Learners",
  description: "Start with Kaizora AI Academy's five available Setup courses. Explore the wider AI and technology curriculum as preview-only while the learning platform is in production.",
};

export default function LearnersPage() {
  return <AudiencePage
    eyebrow="FOR LEARNERS · IN PRODUCTION"
    title="Build practical skills, one step at a time."
    accent="Start here."
    description="Kaizora is opening its learning experience in stages. The five Setup courses are available now. Other AI and technology courses can be explored as curriculum previews, but their lessons and assessments are not open yet."
    bullets={[
      "Begin with computer, internet and digital readiness.",
      "Set up the AI tools and developer environment used across the academy.",
      "Prepare your automation workspace and learn Git and GitHub foundations.",
      "Explore the wider curriculum in preview while new courses move through review and release.",
    ]}
    cta="View available Setup courses"
    href="/courses#setup-courses"
  />;
}
