import type { Metadata } from "next";
import { AudiencePage } from "@/components/marketing-shell";
export const metadata: Metadata = { title: "For Organisations | Kaizora AI Academy", description: "Explore organisational learning and workforce development with Kaizora AI Academy." };
export default function OrganisationsPage() {
  return <AudiencePage
    eyebrow="FOR ORGANISATIONS"
    title="Make learning part of how your team"
    accent="grows."
    description="A dedicated space for organisations to coordinate learning, support teams and connect development activity to practical outcomes."
    bullets={[
      "Organise employees into teams with named team leads.",
      "Give general administrators an organisation-wide progress view.",
      "Assign practical learning pathways to each team.",
      "Invite colleagues with secure links and verified team membership.",
    ]}
    cta="Open organisation workspace"
    href="/workspace?type=corporation"
  />;
}
