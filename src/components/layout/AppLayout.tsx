import { Outlet, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import AppSidebar from "./AppSidebar";
import TopBar from "./TopBar";
import Breadcrumbs from "./Breadcrumbs";
import FloatingActionButton from "./FloatingActionButton";
import PageTransition from "./PageTransition";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";
import FeedbackWidget from "@/components/feedback/FeedbackWidget";
import { SidebarProvider } from "@/components/ui/sidebar";

export default function AppLayout() {
  const location = useLocation();

  return (
    <SidebarProvider>
      {/* Skip to content link for keyboard/screen-reader users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:text-sm focus:font-medium focus:shadow-lg"
      >
        Skip to main content
      </a>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <main className="flex-1 overflow-y-auto flex flex-col" role="main">
          <TopBar />
          <div id="main-content" className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-4 sm:py-6">
            <Breadcrumbs />
            <AnimatePresence mode="wait">
              <PageTransition key={location.pathname}>
                <Outlet />
              </PageTransition>
            </AnimatePresence>
          </div>
        </main>
      </div>
      <FloatingActionButton />
      <FeedbackWidget />
      <OnboardingWizard />
    </SidebarProvider>
  );
}
