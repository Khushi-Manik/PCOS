import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Navigation } from "@/components/navigation";
import { AuthProvider, useAuth } from "@/lib/auth";
import { I18nProvider } from "@/lib/i18n";
import Dashboard from "@/pages/dashboard";
import ClinicalAssessment from "@/pages/clinical-assessment";
import UltrasoundAnalysis from "@/pages/ultrasound-analysis";
import LifestyleChat from "@/pages/lifestyle-chat";
import AuthPage from "@/pages/auth-page";
import SetupPassword from "@/pages/setup-password";
import NotFound from "@/pages/not-found";

function AppRoutes() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  if (user.needsPasswordSetup) {
    return <SetupPassword />;
  }

  return (
    <>
      <Navigation />
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/assessment" component={ClinicalAssessment} />
        <Route path="/ultrasound" component={UltrasoundAnalysis} />
        <Route path="/chat" component={LifestyleChat} />
        <Route path="/auth" component={AuthPage} />
        <Route component={NotFound} />
      </Switch>
    </>
  );
}

function AppWithI18n() {
  const { user } = useAuth();
  return (
    <I18nProvider defaultLanguage={user?.preferredLanguage || "en"}>
      <AppRoutes />
      <Toaster />
    </I18nProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <AppWithI18n />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
