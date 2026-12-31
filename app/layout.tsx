import type { Metadata } from "next";
import { ThemeToggle } from "@/components/theme-toggle";
import "./globals.css";
import "./dark-theme.css";
import "./marketing.css";
import "./dark-mode-overrides.css";
import "./preview/preview.css";
import "./preview/dark-preview.css";
import "./workspace/workspace.css";

const siteUrl = "https://www.kaizoraaiacademy.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Kaizora AI Academy | Practical AI & Technology Courses",
    template: "%s | Kaizora AI Academy",
  },
  description:
    "Practical AI and technology education in Nigeria. Explore AI literacy, prompt engineering, AI automation, software development, cybersecurity, data and emerging technology. Kaizora is in production: Setup courses are open and all other courses are preview only.",
  keywords: [
    "Kaizora AI Academy",
    "AI courses in Nigeria",
    "artificial intelligence education",
    "AI literacy",
    "prompt engineering",
    "AI automation training",
    "AI agents",
    "software development courses",
    "cybersecurity training",
    "data literacy",
    "practical technology education",
  ],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Kaizora AI Academy | Practical AI & Technology Courses",
    description:
      "Practical learning in AI, automation, software and cybersecurity. Setup courses are open; the wider curriculum is preview only while Kaizora is in production.",
    url: siteUrl,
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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-NG" suppressHydrationWarning><body>{children}<ThemeToggle /></body></html>;
}
