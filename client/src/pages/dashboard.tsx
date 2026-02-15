import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Activity, Image, MessageSquare, FileText, CheckCircle2, Circle, SmilePlus, Meh, Frown } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { OnboardingTour } from "@/components/onboarding-tour";

export default function Dashboard() {
  const { user } = useAuth();
  const { t } = useI18n();
  const showOnboarding = user && !user.onboardingCompleted;
  const { data: assessments } = useQuery<any[]>({
    queryKey: ["/api/assessments/recent"],
  });
  const { data: sentimentSummary, isLoading: sentimentLoading } = useQuery<{
    positive: number; neutral: number; negative: number; total: number;
    recentLogs: Array<{ id: number; sentiment: string; confidence: number | null; message: string; createdAt: string }>;
  }>({
    queryKey: ["/api/sentiment/summary"],
  });

  const hasCompletedClinical = assessments && assessments.length > 0;

  return (
    <div className="min-h-screen bg-background">
      {showOnboarding && <OnboardingTour />}
      <div className="relative bg-gradient-to-br from-primary/10 via-background to-accent/10 border-b">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
          <div className="max-w-3xl">
            <h1 className="text-4xl lg:text-5xl font-bold text-foreground mb-4" data-testid="text-dashboard-title">
              {t("dashboard.welcome")}, {user?.name}
            </h1>
            <p className="text-lg text-muted-foreground mb-8" data-testid="text-dashboard-subtitle">
              {t("dashboard.subtitle")}
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/assessment">
                <Button size="lg" className="gap-2" data-testid="button-start-assessment">
                  <Activity className="w-5 h-5" />
                  {t("dashboard.startAssessment")}
                </Button>
              </Link>
              <Link href="/chat">
                <Button size="lg" variant="outline" className="gap-2" data-testid="button-lifestyle-chat">
                  <MessageSquare className="w-5 h-5" />
                  {t("dashboard.chat")}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-12">
          <h2 className="text-2xl font-semibold mb-6">{t("dashboard.yourJourney")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StepCard icon={Activity} title={t("dashboard.clinical")} description={t("dashboard.stepClinicalDesc")} completed={!!hasCompletedClinical} step={1} t={t} />
            <StepCard icon={Image} title={t("dashboard.ultrasound")} description={t("dashboard.stepUltrasoundDesc")} completed={false} step={2} t={t} />
            <StepCard icon={FileText} title={t("dashboard.stepResultsTitle")} description={t("dashboard.stepResultsDesc")} completed={!!hasCompletedClinical} step={3} t={t} />
            <StepCard icon={MessageSquare} title={t("dashboard.chat")} description={t("dashboard.stepChatDesc")} completed={false} step={4} t={t} />
          </div>
        </div>

        <div className="mb-12">
          <h2 className="text-2xl font-semibold mb-6">{t("dashboard.quickAccess")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <QuickAccessCard icon={Activity} title={t("dashboard.clinical")} description={t("dashboard.clinicalDesc")} link="/assessment" buttonText={t("dashboard.startAssessment")} testId="card-clinical" />
            <QuickAccessCard icon={Image} title={t("dashboard.ultrasound")} description={t("dashboard.ultrasoundDesc")} link="/ultrasound" buttonText={t("ultrasound.upload")} testId="card-ultrasound" />
            <QuickAccessCard icon={MessageSquare} title={t("dashboard.chat")} description={t("dashboard.chatDesc")} link="/chat" buttonText={t("chat.send")} testId="card-chat" />
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-semibold mb-6">{t("dashboard.recentAssessments")}</h2>
          <Card>
            <CardContent className="p-8">
              {!assessments || assessments.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <Activity className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto" data-testid="text-no-assessments">
                    {t("dashboard.noAssessments")}
                  </p>
                  <Link href="/assessment">
                    <Button data-testid="button-get-started">{t("dashboard.startAssessment")}</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {assessments.map((a: any) => (
                    <div key={a.id} className="flex items-center justify-between gap-4 p-3 rounded-md bg-muted/50" data-testid={`row-assessment-${a.id}`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${a.hasPcos ? 'bg-destructive' : 'bg-green-500'}`} />
                        <div>
                          <div className="text-sm font-medium">
                            {a.hasPcos ? t("assessment.pcosDetected") : t("assessment.noPcos")}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {t("assessment.bmi")}: {a.bmi?.toFixed(1)} | {t("assessment.confidence")}: {((a.confidence || 0) * 100).toFixed(0)}%
                          </div>
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {a.createdAt ? new Date(a.createdAt).toLocaleDateString() : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-12">
          <h2 className="text-2xl font-semibold mb-6">{t("sentiment.title")}</h2>
          <Card>
            <CardContent className="p-8">
              {sentimentLoading ? (
                <div className="text-center py-12" data-testid="sentiment-loading">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse" />
                  <p className="text-muted-foreground">{t("common.loading")}</p>
                </div>
              ) : !sentimentSummary || sentimentSummary.total === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <Meh className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto" data-testid="text-no-sentiment">
                    {t("sentiment.noData")}
                  </p>
                  <Link href="/chat">
                    <Button data-testid="button-start-chat-sentiment">{t("dashboard.chat")}</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <SentimentStat
                      icon={SmilePlus}
                      label={t("sentiment.positive")}
                      count={sentimentSummary.positive}
                      total={sentimentSummary.total}
                      color="text-green-600 dark:text-green-400"
                      bgColor="bg-green-100 dark:bg-green-900/30"
                      testId="stat-positive"
                    />
                    <SentimentStat
                      icon={Meh}
                      label={t("sentiment.neutral")}
                      count={sentimentSummary.neutral}
                      total={sentimentSummary.total}
                      color="text-yellow-600 dark:text-yellow-400"
                      bgColor="bg-yellow-100 dark:bg-yellow-900/30"
                      testId="stat-neutral"
                    />
                    <SentimentStat
                      icon={Frown}
                      label={t("sentiment.negative")}
                      count={sentimentSummary.negative}
                      total={sentimentSummary.total}
                      color="text-red-600 dark:text-red-400"
                      bgColor="bg-red-100 dark:bg-red-900/30"
                      testId="stat-negative"
                    />
                  </div>
                  {sentimentSummary.recentLogs.length > 0 && (
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground mb-3">{t("sentiment.recent")}</h3>
                      <div className="space-y-2">
                        {sentimentSummary.recentLogs.slice(0, 5).map((log) => (
                          <div key={log.id} className="flex items-center justify-between gap-4 p-3 rounded-md bg-muted/50" data-testid={`row-sentiment-${log.id}`}>
                            <div className="flex items-center gap-3 min-w-0">
                              {log.sentiment === 'Positive' && <SmilePlus className="w-4 h-4 text-green-600 dark:text-green-400 shrink-0" />}
                              {log.sentiment === 'Neutral' && <Meh className="w-4 h-4 text-yellow-600 dark:text-yellow-400 shrink-0" />}
                              {log.sentiment === 'Negative' && <Frown className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />}
                              <span className="text-sm truncate" data-testid={`text-sentiment-msg-${log.id}`}>{log.message}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={`text-xs font-medium ${
                                log.sentiment === 'Positive' ? 'text-green-600 dark:text-green-400' :
                                log.sentiment === 'Negative' ? 'text-red-600 dark:text-red-400' :
                                'text-yellow-600 dark:text-yellow-400'
                              }`} data-testid={`text-sentiment-type-${log.id}`}>
                                {log.sentiment === 'Positive' ? t("sentiment.positive") :
                                 log.sentiment === 'Negative' ? t("sentiment.negative") :
                                 t("sentiment.neutral")}
                              </span>
                              <span className="text-xs text-muted-foreground" data-testid={`text-sentiment-date-${log.id}`}>
                                {log.createdAt ? new Date(log.createdAt).toLocaleDateString() : ''}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-12 p-6 bg-muted/50 rounded-md border border-border">
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">{t("dashboard.disclaimer")}:</strong> {t("dashboard.disclaimerText")}
          </p>
        </div>
      </div>
    </div>
  );
}

function StepCard({ icon: Icon, title, description, completed, step, t }: {
  icon: any; title: string; description: string; completed: boolean; step: number; t: (key: string) => string;
}) {
  return (
    <Card className={`transition-all ${completed ? 'border-primary' : ''}`}>
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3 mb-2">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${completed ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
            {completed ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
          </div>
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{t("dashboard.step")} {step}</div>
        </div>
        <CardTitle className="text-base flex items-center gap-2">
          <Icon className="w-4 h-4" />
          {title}
        </CardTitle>
        <CardDescription className="text-sm">{description}</CardDescription>
      </CardHeader>
    </Card>
  );
}

function SentimentStat({ icon: Icon, label, count, total, color, bgColor, testId }: {
  icon: any; label: string; count: number; total: number; color: string; bgColor: string; testId: string;
}) {
  const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-4 p-4 rounded-md bg-muted/50" data-testid={testId}>
      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${bgColor}`}>
        <Icon className={`w-5 h-5 ${color}`} />
      </div>
      <div>
        <div className="text-sm font-medium" data-testid={`${testId}-label`}>{label}</div>
        <div className="text-2xl font-bold" data-testid={`${testId}-count`}>{count}</div>
        <div className="text-xs text-muted-foreground" data-testid={`${testId}-percent`}>{percentage}%</div>
      </div>
    </div>
  );
}

function QuickAccessCard({ icon: Icon, title, description, link, buttonText, testId }: {
  icon: any; title: string; description: string; link: string; buttonText: string; testId: string;
}) {
  return (
    <Card className="hover-elevate transition-all" data-testid={testId}>
      <CardHeader className="pb-4">
        <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center mb-4">
          <Icon className="w-6 h-6 text-primary" />
        </div>
        <CardTitle className="text-xl">{title}</CardTitle>
        <CardDescription className="text-sm leading-relaxed">{description}</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <Link href={link}>
          <Button variant="outline" className="w-full" data-testid={`${testId}-button`}>{buttonText}</Button>
        </Link>
      </CardContent>
    </Card>
  );
}
