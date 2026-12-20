import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import AppFooter from "@/components/AppFooter";
import Analytics from "@/components/Analytics";
import OnboardingGuide from "@/components/OnboardingGuide";

export const metadata: Metadata = {
  title: "RepoPitch - GitHub repo to pitch deck",
  description:
    "Paste a public GitHub repository and get an 8-slide pitch deck with architecture diagrams, talking points, and PDF and PowerPoint export.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="dark h-full antialiased" data-theme="dark">
      <body className="min-h-full flex flex-col">
        <AuthProvider>
          {children}
          <OnboardingGuide />
        </AuthProvider>
        <AppFooter />
        <Analytics />
      </body>
    </html>
  );
}
