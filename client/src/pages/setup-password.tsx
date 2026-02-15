import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { Activity, Lock, Eye, EyeOff, AlertCircle, ArrowRight } from "lucide-react";

export default function SetupPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { setupPassword } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    if (password.length < 6) {
      setFormError(t("auth.errorPasswordShort"));
      return;
    }
    if (password !== confirmPassword) {
      setFormError(t("auth.errorPasswordMismatch"));
      return;
    }

    setIsSubmitting(true);
    try {
      await setupPassword(password, confirmPassword);
      toast({ title: t("auth.passwordSetupSuccess") });
      setLocation("/dashboard");
    } catch (error: any) {
      setFormError(error.message || "Failed to set up password");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = async () => {
    try {
      const savedToken = localStorage.getItem("pcos_token");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (savedToken) headers["Authorization"] = `Bearer ${savedToken}`;

      const res = await fetch("/api/auth/skip-password-setup", {
        method: "POST",
        headers,
        credentials: "include",
      });
      if (res.ok) {
        await res.json();
        window.location.href = "/dashboard";
      } else {
        setLocation("/dashboard");
      }
    } catch {
      setLocation("/dashboard");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <Activity className="w-6 h-6 text-primary-foreground" />
          </div>
          <span className="font-bold text-2xl">{t("app.title")}</span>
        </div>

        <Card>
          <CardHeader className="text-center">
            <CardTitle data-testid="text-setup-password-title">
              {t("auth.setupPasswordTitle")}
            </CardTitle>
            <CardDescription data-testid="text-setup-password-subtitle">
              {t("auth.setupPasswordSubtitle")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {formError && (
              <div className="flex items-start gap-2 p-3 mb-4 rounded-md bg-destructive/10 text-destructive text-sm" data-testid="text-setup-error">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">{t("auth.newPassword")}</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setFormError(null); }}
                    placeholder={t("auth.passwordPlaceholder")}
                    required
                    minLength={6}
                    className="pr-10"
                    data-testid="input-new-password"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">{t("auth.passwordHint")}</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">{t("auth.confirmPassword")}</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => { setConfirmPassword(e.target.value); setFormError(null); }}
                    placeholder={t("auth.confirmPasswordPlaceholder")}
                    required
                    minLength={6}
                    className="pr-10"
                    data-testid="input-confirm-new-password"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full gap-2"
                disabled={isSubmitting}
                data-testid="button-setup-password"
              >
                <Lock className="w-4 h-4" />
                {isSubmitting ? t("common.loading") : t("auth.setPassword")}
              </Button>
            </form>

            <div className="mt-4">
              <Button
                type="button"
                variant="ghost"
                className="w-full gap-2 text-muted-foreground"
                onClick={handleSkip}
                data-testid="button-skip-password"
              >
                {t("auth.skipForNow")}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
