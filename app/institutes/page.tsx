import type { Metadata } from "next";
import { AudiencePage } from "@/components/marketing-shell";
export const metadata: Metadata = { title: "For Institutes | Kaizora AI Academy", description: "Discover how institutes can use Kaizora to organise learning programmes and support learners." };
export default function InstitutesPage() {
  return <AudiencePage
    eyebrow="FOR INSTITUTES"
    title="Bring structured digital learning into"
    accent="your institute."
    description="A dedicated workspace for institutes to organise programmes, support learners and keep learning activity visible."
    bullets={[
      "Organise learners into classes with clear student rosters.",
      "Give instructors and class administrators scoped access.",
      "Monitor learner progress across classes and assigned courses.",
      "Invite students with secure links that connect them to the right class.",
    ]}
    cta="Open institute workspace"
    href="/workspace?type=school"
  />;
}
