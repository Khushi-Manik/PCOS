import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Activity, Image, MessageSquare, FileText, CheckCircle2, Circle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

export default function Dashboard() {
  const { data: assessments } = useQuery<any[]>({
    queryKey: ["/api/assessments/recent"],
  });

  const hasCompletedClinical = assessments && assessments.length > 0;
  const hasCompletedUltrasound = false; // TODO: Track ultrasound completion
  const hasViewedResults = hasCompletedClinical;

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-primary/10 via-background to-accent/10 border-b">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
          <div className="max-w-3xl">
            <h1 className="text-4xl lg:text-5xl font-bold font-heading text-foreground mb-4">
              Welcome to PCOS Care
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              Your comprehensive AI-powered platform for PCOS diagnosis, analysis, and personalized lifestyle recommendations.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/assessment">
                <Button size="lg" className="gap-2" data-testid="button-start-assessment">
                  <Activity className="w-5 h-5" />
                  Start Clinical Assessment
                </Button>
              </Link>
              <Link href="/chat">
                <Button size="lg" variant="outline" className="gap-2" data-testid="button-lifestyle-chat">
                  <MessageSquare className="w-5 h-5" />
                  Lifestyle Chat
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Progress Tracker */}
        <div className="mb-12">
          <h2 className="text-2xl font-semibold font-heading mb-6">Your Journey</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StepCard
              icon={Activity}
              title="Clinical Assessment"
              description="Complete health questionnaire"
              completed={hasCompletedClinical}
              step={1}
            />
            <StepCard
              icon={Image}
              title="Ultrasound Upload"
              description="Upload ultrasound images"
              completed={hasCompletedUltrasound}
              step={2}
            />
            <StepCard
              icon={FileText}
              title="View Results"
              description="Review analysis results"
              completed={hasViewedResults}
              step={3}
            />
            <StepCard
              icon={MessageSquare}
              title="Get Guidance"
              description="Chat with AI assistant"
              completed={false}
              step={4}
            />
          </div>
        </div>

        {/* Quick Access Cards */}
        <div className="mb-12">
          <h2 className="text-2xl font-semibold font-heading mb-6">Quick Access</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <QuickAccessCard
              icon={Activity}
              title="Clinical Assessment"
              description="Answer questions about your health and symptoms to get an AI-powered PCOS prediction."
              link="/assessment"
              buttonText="Start Assessment"
              testId="card-clinical"
            />
            <QuickAccessCard
              icon={Image}
              title="Ultrasound Analysis"
              description="Upload ultrasound images for automated PCOS detection and follicle analysis."
              link="/ultrasound"
              buttonText="Upload Image"
              testId="card-ultrasound"
            />
            <QuickAccessCard
              icon={MessageSquare}
              title="Lifestyle Chat"
              description="Get personalized recommendations and answers to your PCOS-related questions."
              link="/chat"
              buttonText="Start Chat"
              testId="card-chat"
            />
          </div>
        </div>

        {/* Recent Activity */}
        <div>
          <h2 className="text-2xl font-semibold font-heading mb-6">Recent Activity</h2>
          <Card>
            <CardContent className="p-8">
              {!assessments || assessments.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <Activity className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No Activity Yet</h3>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    Start your PCOS journey by completing a clinical assessment or uploading an ultrasound image.
                  </p>
                  <Link href="/assessment">
                    <Button data-testid="button-get-started">Get Started</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Recent activity items will appear here */}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Disclaimer */}
        <div className="mt-12 p-6 bg-muted/50 rounded-lg border border-border">
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">Medical Disclaimer:</strong> This is a screening and educational tool.
            Results should not be used as a substitute for professional medical advice, diagnosis, or treatment.
            Always consult with a qualified healthcare provider for proper diagnosis and treatment.
          </p>
        </div>
      </div>
    </div>
  );
}

function StepCard({ icon: Icon, title, description, completed, step }: {
  icon: any;
  title: string;
  description: string;
  completed: boolean;
  step: number;
}) {
  return (
    <div className="relative">
      <Card className={`transition-all ${completed ? 'border-primary' : ''}`}>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3 mb-2">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              completed ? 'bg-primary text-primary-foreground' : 'bg-muted'
            }`}>
              {completed ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
            </div>
            <div className="flex-1">
              <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Step {step}</div>
            </div>
          </div>
          <CardTitle className="text-base flex items-center gap-2">
            <Icon className="w-4 h-4" />
            {title}
          </CardTitle>
          <CardDescription className="text-sm">{description}</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}

function QuickAccessCard({ icon: Icon, title, description, link, buttonText, testId }: {
  icon: any;
  title: string;
  description: string;
  link: string;
  buttonText: string;
  testId: string;
}) {
  return (
    <Card className="hover-elevate transition-all" data-testid={testId}>
      <CardHeader className="pb-4">
        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
          <Icon className="w-6 h-6 text-primary" />
        </div>
        <CardTitle className="text-xl font-heading">{title}</CardTitle>
        <CardDescription className="text-sm leading-relaxed">{description}</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <Link href={link}>
          <Button variant="outline" className="w-full" data-testid={`${testId}-button`}>
            {buttonText}
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
