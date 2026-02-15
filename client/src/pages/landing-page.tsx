import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Activity, MessageSquare, Image, Shield, Brain, Globe, ArrowRight, LogIn, UserPlus } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

export default function LandingPage() {
  const { user } = useAuth();
  const { t } = useI18n();

  const features = [
    {
      icon: Activity,
      title: t("landing.featureClinicalTitle"),
      description: t("landing.featureClinicalDesc"),
    },
    {
      icon: Image,
      title: t("landing.featureUltrasoundTitle"),
      description: t("landing.featureUltrasoundDesc"),
    },
    {
      icon: MessageSquare,
      title: t("landing.featureChatTitle"),
      description: t("landing.featureChatDesc"),
    },
    {
      icon: Brain,
      title: t("landing.featureMLTitle"),
      description: t("landing.featureMLDesc"),
    },
    {
      icon: Shield,
      title: t("landing.featurePrivacyTitle"),
      description: t("landing.featurePrivacyDesc"),
    },
    {
      icon: Globe,
      title: t("landing.featureMultilingualTitle"),
      description: t("landing.featureMultilingualDesc"),
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex h-16 items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                <Activity className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-bold text-xl" data-testid="text-landing-logo">{t("app.title")}</span>
            </div>
            <div className="flex items-center gap-2">
              {user ? (
                <Link href="/dashboard">
                  <Button className="gap-2" data-testid="button-go-dashboard">
                    {t("landing.goToDashboard")}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/login">
                    <Button variant="ghost" className="gap-2" data-testid="button-header-login">
                      <LogIn className="w-4 h-4" />
                      {t("auth.login")}
                    </Button>
                  </Link>
                  <Link href="/signup">
                    <Button className="gap-2" data-testid="button-header-signup">
                      <UserPlus className="w-4 h-4" />
                      {t("auth.signup")}
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <section className="relative bg-gradient-to-br from-primary/10 via-background to-accent/10 border-b">
        <div className="max-w-7xl mx-auto px-6 py-20 lg:py-32">
          <div className="max-w-3xl">
            <h1 className="text-4xl lg:text-6xl font-bold text-foreground mb-6" data-testid="text-landing-headline">
              {t("landing.headline")}
            </h1>
            <p className="text-lg lg:text-xl text-muted-foreground mb-10 leading-relaxed" data-testid="text-landing-subheadline">
              {t("landing.subheadline")}
            </p>
            <div className="flex flex-wrap gap-4">
              {user ? (
                <Link href="/dashboard">
                  <Button size="lg" className="gap-2" data-testid="button-hero-dashboard">
                    {t("landing.goToDashboard")}
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/signup">
                    <Button size="lg" className="gap-2" data-testid="button-hero-signup">
                      <UserPlus className="w-5 h-5" />
                      {t("landing.getStarted")}
                    </Button>
                  </Link>
                  <Link href="/login">
                    <Button size="lg" variant="outline" className="gap-2" data-testid="button-hero-login">
                      <LogIn className="w-5 h-5" />
                      {t("landing.alreadyHaveAccount")}
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4" data-testid="text-features-heading">{t("landing.featuresHeading")}</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">{t("landing.featuresSubheading")}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, idx) => (
            <Card key={idx} className="hover-elevate" data-testid={`card-feature-${idx}`}>
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-t bg-muted/30">
        <div className="max-w-7xl mx-auto px-6 py-20 text-center">
          <h2 className="text-3xl font-bold mb-4" data-testid="text-cta-heading">{t("landing.ctaHeading")}</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto mb-10">{t("landing.ctaSubheading")}</p>
          {user ? (
            <Link href="/dashboard">
              <Button size="lg" className="gap-2" data-testid="button-cta-dashboard">
                {t("landing.goToDashboard")}
                <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
          ) : (
            <Link href="/signup">
              <Button size="lg" className="gap-2" data-testid="button-cta-signup">
                {t("landing.getStarted")}
                <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
          )}
        </div>
      </section>

      <footer className="border-t">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-primary rounded-md flex items-center justify-center">
                <Activity className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-semibold">{t("app.title")}</span>
            </div>
            <p className="text-sm text-muted-foreground" data-testid="text-footer-disclaimer">
              {t("landing.footerDisclaimer")}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
