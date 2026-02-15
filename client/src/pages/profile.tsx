import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  User, Mail, Calendar, Globe, Activity, Heart, TrendingUp,
  ArrowRight, Scale, Ruler, Clock, Utensils, Scissors,
  Droplets, Sun, AlertTriangle, CheckCircle2, XCircle,
  MessageSquare, SmilePlus, Meh, Frown, ShieldCheck
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

interface Assessment {
  id: number;
  age: number;
  weight: number;
  height: number;
  bmi: number | null;
  cycleRegularity: string;
  cycleLength: number | null;
  hairGrowth: boolean | null;
  pimples: boolean | null;
  hairLoss: boolean | null;
  weightGain: boolean | null;
  skinDarkening: boolean | null;
  marriageStatus: number | null;
  fastFood: boolean | null;
  hasPcos: boolean | null;
  confidence: number | null;
  createdAt: string;
}

interface SentimentSummary {
  positive: number;
  neutral: number;
  negative: number;
  total: number;
}

function getBmiCategory(bmi: number, t: (key: string) => string): { label: string; color: string } {
  if (bmi < 18.5) return { label: t("profile.bmiUnderweight"), color: "text-blue-600 dark:text-blue-400" };
  if (bmi < 25) return { label: t("profile.bmiNormal"), color: "text-green-600 dark:text-green-400" };
  if (bmi < 30) return { label: t("profile.bmiOverweight"), color: "text-yellow-600 dark:text-yellow-400" };
  return { label: t("profile.bmiObese"), color: "text-red-600 dark:text-red-400" };
}

function SymptomIndicator({ active, label, icon: Icon, presentLabel, normalLabel }: { active: boolean | null; label: string; icon: typeof Heart; presentLabel: string; normalLabel: string }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-md bg-muted/50" data-testid={`symptom-${label.toLowerCase().replace(/\s/g, '-')}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${active ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-emerald-100 dark:bg-emerald-900/30'}`}>
        <Icon className={`w-4 h-4 ${active ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`} />
      </div>
      <div className="flex-1">
        <span className="text-sm font-medium">{label}</span>
      </div>
      {active ? (
        <Badge variant="outline" className="text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-700">
          <AlertTriangle className="w-3 h-3 mr-1" />
          {presentLabel}
        </Badge>
      ) : (
        <Badge variant="outline" className="text-emerald-600 dark:text-emerald-400 border-emerald-300 dark:border-emerald-700">
          <CheckCircle2 className="w-3 h-3 mr-1" />
          {normalLabel}
        </Badge>
      )}
    </div>
  );
}

export default function Profile() {
  const { user } = useAuth();
  const { t } = useI18n();

  const { data: assessments, isLoading: assessmentsLoading } = useQuery<Assessment[]>({
    queryKey: ["/api/assessments/recent"],
  });

  const { data: sentimentSummary } = useQuery<SentimentSummary>({
    queryKey: ["/api/sentiment/summary"],
  });

  const latest = assessments && assessments.length > 0 ? assessments[0] : null;
  const totalAssessments = assessments?.length || 0;
  const initials = user?.name ? user.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) : "U";

  return (
    <div className="min-h-screen bg-background">
      <div className="relative bg-gradient-to-br from-primary/10 via-background to-accent/10 border-b">
        <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <Avatar className="w-20 h-20 border-4 border-background shadow-lg" data-testid="avatar-user">
              <AvatarFallback className="text-2xl font-bold bg-primary text-primary-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-1" data-testid="text-profile-name">
                {user?.name}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5" data-testid="text-profile-email">
                  <Mail className="w-4 h-4" />
                  {user?.email}
                </span>
                <span className="flex items-center gap-1.5">
                  <Globe className="w-4 h-4" />
                  {user?.preferredLanguage === "hi" ? t("profile.langHindi") : user?.preferredLanguage === "mr" ? t("profile.langMarathi") : t("profile.langEnglish")}
                </span>
                {user?.googleId && (
                  <Badge variant="outline" className="gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    {t("profile.googleLinked")}
                  </Badge>
                )}
              </div>
            </div>
            <Link href="/assessment">
              <Button className="gap-2" data-testid="button-new-assessment">
                <Activity className="w-4 h-4" />
                {t("dashboard.startAssessment")}
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <Card data-testid="stat-total-assessments">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="text-2xl font-bold">{totalAssessments}</div>
                <div className="text-xs text-muted-foreground">{t("profile.totalAssessments")}</div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="stat-bmi">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center">
                <Scale className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              </div>
              <div>
                <div className="text-2xl font-bold">{latest?.bmi?.toFixed(1) || "--"}</div>
                <div className="text-xs text-muted-foreground">{t("profile.currentBmi")}</div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="stat-pcos-status">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                latest?.hasPcos ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-emerald-100 dark:bg-emerald-900/30'
              }`}>
                <Heart className={`w-5 h-5 ${
                  latest?.hasPcos ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                }`} />
              </div>
              <div>
                <div className="text-sm font-bold">
                  {latest ? (latest.hasPcos ? t("profile.pcosDetected") : t("profile.noPcos")) : "--"}
                </div>
                <div className="text-xs text-muted-foreground">{t("profile.pcosStatus")}</div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="stat-chat-messages">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <div className="text-2xl font-bold">{sentimentSummary?.total || 0}</div>
                <div className="text-xs text-muted-foreground">{t("profile.chatInteractions")}</div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {latest ? (
              <>
                <Card data-testid="card-pcos-overview">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <CardTitle className="text-xl">{t("profile.pcosOverview")}</CardTitle>
                        <CardDescription>{t("profile.latestAssessmentDate").replace("{date}", new Date(latest.createdAt).toLocaleDateString())}</CardDescription>
                      </div>
                      <Badge variant={latest.hasPcos ? "destructive" : "default"} className="text-sm gap-1" data-testid="badge-pcos-result">
                        {latest.hasPcos ? <AlertTriangle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        {latest.hasPcos ? t("assessment.pcosDetected") : t("assessment.noPcos")}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex flex-col sm:flex-row gap-6">
                      <div className="flex-1 p-4 rounded-md bg-muted/50">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">{t("profile.riskConfidence")}</span>
                          <span className="text-2xl font-bold">{((latest.confidence || 0) * 100).toFixed(0)}%</span>
                        </div>
                        <div className="w-full bg-background rounded-full h-2.5 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-500 rounded-full ${
                              (latest.confidence || 0) >= 0.7 ? 'bg-amber-500' :
                              (latest.confidence || 0) >= 0.5 ? 'bg-yellow-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${(latest.confidence || 0) * 100}%` }}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                          {(latest.confidence || 0) >= 0.7 ? t("profile.highRisk") :
                           (latest.confidence || 0) >= 0.5 ? t("profile.moderateRisk") :
                           t("profile.lowRisk")}
                        </p>
                      </div>

                      <div className="flex-1 p-4 rounded-md bg-muted/50">
                        <div className="text-sm font-medium mb-3">{t("profile.bodyMetrics")}</div>
                        <div className="grid grid-cols-3 gap-3">
                          <div className="text-center">
                            <Ruler className="w-4 h-4 mx-auto text-muted-foreground mb-1" />
                            <div className="text-lg font-bold">{latest.height}</div>
                            <div className="text-xs text-muted-foreground">cm</div>
                          </div>
                          <div className="text-center">
                            <Scale className="w-4 h-4 mx-auto text-muted-foreground mb-1" />
                            <div className="text-lg font-bold">{latest.weight}</div>
                            <div className="text-xs text-muted-foreground">kg</div>
                          </div>
                          <div className="text-center">
                            <TrendingUp className="w-4 h-4 mx-auto text-muted-foreground mb-1" />
                            <div className={`text-lg font-bold ${latest.bmi ? getBmiCategory(latest.bmi, t).color : ''}`}>
                              {latest.bmi?.toFixed(1)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {latest.bmi ? getBmiCategory(latest.bmi, t).label : "BMI"}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="text-sm font-medium mb-2">{t("profile.aboutPcos")}</div>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {t("profile.pcosDescription")}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card data-testid="card-clinical-parameters">
                  <CardHeader>
                    <CardTitle className="text-xl">{t("profile.clinicalParameters")}</CardTitle>
                    <CardDescription>{t("profile.symptomProfile")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <SymptomIndicator active={latest.cycleRegularity === "irregular"} label={t("profile.irregularCycle")} icon={Clock} presentLabel={t("profile.present")} normalLabel={t("profile.normal")} />
                      <SymptomIndicator active={latest.hairGrowth} label={t("assessment.hairGrowth")} icon={Scissors} presentLabel={t("profile.present")} normalLabel={t("profile.normal")} />
                      <SymptomIndicator active={latest.pimples} label={t("assessment.pimples")} icon={Droplets} presentLabel={t("profile.present")} normalLabel={t("profile.normal")} />
                      <SymptomIndicator active={latest.hairLoss} label={t("assessment.hairLoss")} icon={Scissors} presentLabel={t("profile.present")} normalLabel={t("profile.normal")} />
                      <SymptomIndicator active={latest.weightGain} label={t("assessment.weightGain")} icon={Scale} presentLabel={t("profile.present")} normalLabel={t("profile.normal")} />
                      <SymptomIndicator active={latest.skinDarkening} label={t("assessment.skinDarkening")} icon={Sun} presentLabel={t("profile.present")} normalLabel={t("profile.normal")} />
                      <SymptomIndicator active={latest.fastFood} label={t("assessment.fastFood")} icon={Utensils} presentLabel={t("profile.present")} normalLabel={t("profile.normal")} />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6 p-4 rounded-md bg-muted/30">
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">{t("assessment.age")}</div>
                        <div className="text-lg font-bold">{latest.age}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">{t("assessment.cycleRegularity")}</div>
                        <div className="text-lg font-bold capitalize">
                          {latest.cycleRegularity === "regular" ? t("assessment.regular") : t("assessment.irregular")}
                        </div>
                      </div>
                      {latest.cycleLength && (
                        <div>
                          <div className="text-xs text-muted-foreground mb-1">{t("assessment.cycleLength")}</div>
                          <div className="text-lg font-bold">{latest.cycleLength}</div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card data-testid="card-no-assessment">
                <CardContent className="p-12 text-center">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <Activity className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{t("profile.noAssessmentTitle")}</h3>
                  <p className="text-muted-foreground mb-6 max-w-sm mx-auto">{t("profile.noAssessmentDesc")}</p>
                  <Link href="/assessment">
                    <Button className="gap-2" data-testid="button-first-assessment">
                      <Activity className="w-4 h-4" />
                      {t("dashboard.startAssessment")}
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )}

            {assessments && assessments.length > 1 && (
              <Card data-testid="card-assessment-history">
                <CardHeader>
                  <CardTitle className="text-xl">{t("profile.assessmentHistory")}</CardTitle>
                  <CardDescription>{t("profile.trackProgress")}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {assessments.map((a, idx) => (
                      <div key={a.id} className="flex items-center justify-between gap-4 p-3 rounded-md bg-muted/50" data-testid={`row-history-${a.id}`}>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground">
                            #{idx + 1}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">
                                {a.hasPcos ? t("assessment.pcosDetected") : t("assessment.noPcos")}
                              </span>
                              {idx === 0 && (
                                <Badge variant="secondary" className="text-xs">{t("profile.latest")}</Badge>
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              BMI: {a.bmi?.toFixed(1)} | {t("assessment.confidence")}: {((a.confidence || 0) * 100).toFixed(0)}%
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className={`w-2.5 h-2.5 rounded-full ${a.hasPcos ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                          <span className="text-xs text-muted-foreground">
                            {new Date(a.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            <Card data-testid="card-mood-summary">
              <CardHeader>
                <CardTitle className="text-lg">{t("sentiment.title")}</CardTitle>
                <CardDescription>{t("profile.moodOverview")}</CardDescription>
              </CardHeader>
              <CardContent>
                {sentimentSummary && sentimentSummary.total > 0 ? (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <MoodBar label={t("sentiment.positive")} count={sentimentSummary.positive} total={sentimentSummary.total} color="bg-green-500" icon={SmilePlus} />
                      <MoodBar label={t("sentiment.neutral")} count={sentimentSummary.neutral} total={sentimentSummary.total} color="bg-yellow-500" icon={Meh} />
                      <MoodBar label={t("sentiment.negative")} count={sentimentSummary.negative} total={sentimentSummary.total} color="bg-red-500" icon={Frown} />
                    </div>
                    <div className="text-center pt-2">
                      <div className="text-2xl font-bold">{sentimentSummary.total}</div>
                      <div className="text-xs text-muted-foreground">{t("sentiment.total")}</div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <Meh className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">{t("profile.noMoodData")}</p>
                    <Link href="/chat">
                      <Button variant="outline" size="sm" className="mt-3 gap-1" data-testid="button-start-chat-mood">
                        <MessageSquare className="w-3.5 h-3.5" />
                        {t("dashboard.chat")}
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card data-testid="card-quick-actions">
              <CardHeader>
                <CardTitle className="text-lg">{t("profile.quickActions")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link href="/assessment">
                  <Button variant="outline" className="w-full justify-between gap-2" data-testid="button-action-assessment">
                    <span className="flex items-center gap-2">
                      <Activity className="w-4 h-4" />
                      {t("dashboard.clinical")}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link href="/ultrasound">
                  <Button variant="outline" className="w-full justify-between gap-2" data-testid="button-action-ultrasound">
                    <span className="flex items-center gap-2">
                      <Heart className="w-4 h-4" />
                      {t("dashboard.ultrasound")}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link href="/chat">
                  <Button variant="outline" className="w-full justify-between gap-2" data-testid="button-action-chat">
                    <span className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" />
                      {t("dashboard.chat")}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {latest && (
              <Card data-testid="card-pcos-info">
                <CardHeader>
                  <CardTitle className="text-lg">{t("profile.whatIsPcos")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("profile.pcosInfoDetail")}
                  </p>
                  <div className="p-3 rounded-md bg-primary/5 border border-primary/10">
                    <p className="text-xs text-muted-foreground">
                      <strong className="text-foreground">{t("profile.keySymptoms")}:</strong>{" "}
                      {t("profile.keySymptomsList")}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <div className="mt-8 p-6 bg-muted/50 rounded-md border border-border">
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">{t("profile.disclaimer")}:</strong>{" "}
            {t("profile.disclaimerText")}
          </p>
        </div>
      </div>
    </div>
  );
}

function MoodBar({ label, count, total, color, icon: Icon }: {
  label: string; count: number; total: number; color: string; icon: typeof SmilePlus;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-1.5">
          <Icon className="w-3.5 h-3.5" />
          {label}
        </span>
        <span className="text-muted-foreground">{count} ({pct}%)</span>
      </div>
      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
