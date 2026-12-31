import type { Metadata } from "next";
import { AudiencePage } from "@/components/marketing-shell";

export const metadata: Metadata = {
  title: "For Institutes",
  description: "Kaizora AI Academy is developing institutional learning workspaces for schools and training institutes. Explore the current AI and technology course catalogue while these tools remain in production.",
};

export default function InstitutesPage() {
  return <AudiencePage
    eyebrow="FOR INSTITUTES · IN DEVELOPMENT"
    title="Structured digital learning for"
    accent="institutes."
    description="Institution workspaces are part of the Kaizora roadmap and are not open for use yet. We are developing tools for programme organisation, learner support and progress visibility."
    bullets={[
      "Planned class and learner organisation for institute programmes.",
      "Scoped access for instructors and class administrators.",
      "Learner progress views across assigned courses.",
      "Secure invitations that connect students to the right learning group.",
    ]}
    cta="Explore the current course catalogue"
    href="/courses"
  />;
}
