import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Navigation } from "@/components/navigation";
import { AuthProvider, useAuth } from "@/lib/auth";
import { I18nProvider } from "@/lib/i18n";
import LandingPage from "@/pages/landing-page";
import Dashboard from "@/pages/dashboard";
import ClinicalAssessment from "@/pages/clinical-assessment";
import UltrasoundAnalysis from "@/pages/ultrasound-analysis";
import LifestyleChat from "@/pages/lifestyle-chat";
import AuthPage from "@/pages/auth-page";
import Profile from "@/pages/profile";
import NotFound from "@/pages/not-found";
import type { ReactNode } from "react";

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  return (
    <>
      <Navigation />
      {children}
    </>
  );
}

function AppRoutes() {
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/login">
        <AuthPage mode="login" />
      </Route>
      <Route path="/signup">
        <AuthPage mode="signup" />
      </Route>
      <Route path="/dashboard">
        <ProtectedRoute><Dashboard /></ProtectedRoute>
      </Route>
      <Route path="/assessment">
        <ProtectedRoute><ClinicalAssessment /></ProtectedRoute>
      </Route>
      <Route path="/ultrasound">
        <ProtectedRoute><UltrasoundAnalysis /></ProtectedRoute>
      </Route>
      <Route path="/chat">
        <ProtectedRoute><LifestyleChat /></ProtectedRoute>
      </Route>
      <Route path="/profile">
        <ProtectedRoute><Profile /></ProtectedRoute>
      </Route>
      <Route component={NotFound} />
    </Switch>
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
