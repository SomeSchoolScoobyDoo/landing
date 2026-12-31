import type { Metadata } from "next";
import { AudiencePage } from "@/components/marketing-shell";

export const metadata: Metadata = {
  title: "For Organisations",
  description: "Kaizora AI Academy is developing team learning and workforce training tools for organisations. Explore the AI and technology curriculum while organisational workspaces remain in production.",
};

export default function OrganisationsPage() {
  return <AudiencePage
    eyebrow="FOR ORGANISATIONS · IN DEVELOPMENT"
    title="Practical technology learning for"
    accent="growing teams."
    description="Organisational workspaces are still in development. The planned experience will help companies coordinate team learning, assign development pathways and connect training activity to practical outcomes."
    bullets={[
      "Planned employee teams and team-lead roles.",
      "Organisation-wide learning oversight for administrators.",
      "Assigned learning pathways for different teams.",
      "Secure invitations and verified team membership.",
    ]}
    cta="Explore the current course catalogue"
    href="/courses"
  />;
}
