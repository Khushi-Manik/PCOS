import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { Activity, Image, MessageSquare, Globe, ChevronRight, ChevronLeft, X, Sparkles } from "lucide-react";

interface OnboardingStep {
  titleKey: string;
  descriptionKey: string;
  icon: typeof Activity;
  color: string;
}

const STEPS: OnboardingStep[] = [
  {
    titleKey: "onboarding.welcomeTitle",
    descriptionKey: "onboarding.welcomeDesc",
    icon: Sparkles,
    color: "text-primary",
  },
  {
    titleKey: "onboarding.clinicalTitle",
    descriptionKey: "onboarding.clinicalDesc",
    icon: Activity,
    color: "text-blue-500",
  },
  {
    titleKey: "onboarding.ultrasoundTitle",
    descriptionKey: "onboarding.ultrasoundDesc",
    icon: Image,
    color: "text-violet-500",
  },
  {
    titleKey: "onboarding.chatTitle",
    descriptionKey: "onboarding.chatDesc",
    icon: MessageSquare,
    color: "text-green-500",
  },
  {
    titleKey: "onboarding.languageTitle",
    descriptionKey: "onboarding.languageDesc",
    icon: Globe,
    color: "text-orange-500",
  },
];

export function OnboardingTour() {
  const [currentStep, setCurrentStep] = useState(0);
  const { completeOnboarding } = useAuth();
  const { t } = useI18n();

  const handleComplete = async () => {
    await completeOnboarding();
  };

  const handleSkip = async () => {
    await completeOnboarding();
  };

  const step = STEPS[currentStep];
  const Icon = step.icon;
  const isLastStep = currentStep === STEPS.length - 1;
  const isFirstStep = currentStep === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" data-testid="onboarding-overlay">
      <Card className="w-full max-w-lg relative overflow-visible">
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-3 right-3"
          onClick={handleSkip}
          data-testid="button-onboarding-skip"
          aria-label={t("onboarding.skip")}
        >
          <X className="w-4 h-4" />
        </Button>

        <CardContent className="pt-8 pb-6 px-6">
          <div className="flex flex-col items-center text-center">
            <div className={`w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-6 ${step.color}`}>
              <Icon className="w-8 h-8" />
            </div>

            <h2 className="text-xl font-semibold mb-3" data-testid="text-onboarding-title">
              {t(step.titleKey)}
            </h2>

            <p className="text-muted-foreground leading-relaxed mb-8 max-w-sm" data-testid="text-onboarding-desc">
              {t(step.descriptionKey)}
            </p>

            <div className="flex items-center gap-1.5 mb-6">
              {STEPS.map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${
                    i === currentStep
                      ? "w-6 bg-primary"
                      : i < currentStep
                        ? "w-1.5 bg-primary/50"
                        : "w-1.5 bg-muted-foreground/30"
                  }`}
                  data-testid={`indicator-step-${i}`}
                />
              ))}
            </div>

            <div className="flex items-center gap-3 w-full">
              {!isFirstStep && (
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep((s) => s - 1)}
                  className="gap-1 flex-1"
                  data-testid="button-onboarding-prev"
                >
                  <ChevronLeft className="w-4 h-4" />
                  {t("onboarding.previous")}
                </Button>
              )}

              {isFirstStep && (
                <Button
                  variant="outline"
                  onClick={handleSkip}
                  className="flex-1"
                  data-testid="button-onboarding-skip-text"
                >
                  {t("onboarding.skip")}
                </Button>
              )}

              {isLastStep ? (
                <Button
                  onClick={handleComplete}
                  className="gap-1 flex-1"
                  data-testid="button-onboarding-finish"
                >
                  {t("onboarding.getStarted")}
                  <Sparkles className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  onClick={() => setCurrentStep((s) => s + 1)}
                  className="gap-1 flex-1"
                  data-testid="button-onboarding-next"
                >
                  {t("onboarding.next")}
                  <ChevronRight className="w-4 h-4" />
                </Button>
              )}
            </div>

            <p className="text-xs text-muted-foreground mt-4">
              {t("onboarding.stepOf")
                .replace("{current}", String(currentStep + 1))
                .replace("{total}", String(STEPS.length))}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
