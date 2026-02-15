import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Activity, Image, MessageSquare, Home, Moon, Sun, LogOut, Globe, User } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useI18n, LANGUAGES } from "@/lib/i18n";

export function Navigation() {
  const [location] = useLocation();
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const { user, logout, updateLanguage } = useAuth();
  const { t, language, setLanguage } = useI18n();

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');
    setTheme(initialTheme);
    document.documentElement.classList.toggle('dark', initialTheme === 'dark');
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  const isActive = (path: string) => {
    if (path === '/dashboard') return location === '/dashboard';
    return location.startsWith(path) && path !== '/dashboard';
  };

  const handleLogout = async () => {
    await logout();
    window.location.href = '/';
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex h-16 items-center justify-between gap-2">
          <div className="flex items-center gap-8">
            <Link href="/dashboard">
              <div className="flex items-center gap-2 cursor-pointer" data-testid="link-logo">
                <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                  <Activity className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="font-bold text-xl">{t("app.title")}</span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <Link href="/dashboard">
                <Button variant={isActive('/dashboard') ? 'default' : 'ghost'} className="gap-2" data-testid="nav-dashboard">
                  <Home className="w-4 h-4" />
                  {t("nav.dashboard")}
                </Button>
              </Link>
              <Link href="/assessment">
                <Button variant={isActive('/assessment') ? 'default' : 'ghost'} className="gap-2" data-testid="nav-assessment">
                  <Activity className="w-4 h-4" />
                  {t("nav.assessment")}
                </Button>
              </Link>
              <Link href="/ultrasound">
                <Button variant={isActive('/ultrasound') ? 'default' : 'ghost'} className="gap-2" data-testid="nav-ultrasound">
                  <Image className="w-4 h-4" />
                  {t("nav.ultrasound")}
                </Button>
              </Link>
              <Link href="/chat">
                <Button variant={isActive('/chat') ? 'default' : 'ghost'} className="gap-2" data-testid="nav-chat">
                  <MessageSquare className="w-4 h-4" />
                  {t("nav.chat")}
                </Button>
              </Link>
              <Link href="/profile">
                <Button variant={isActive('/profile') ? 'default' : 'ghost'} className="gap-2" data-testid="nav-profile">
                  <User className="w-4 h-4" />
                  {t("nav.profile")}
                </Button>
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Select value={language} onValueChange={(val) => {
              setLanguage(val as "en" | "hi" | "mr");
              if (user) updateLanguage(val);
            }}>
              <SelectTrigger className="w-auto gap-1" data-testid="select-nav-language">
                <Globe className="w-4 h-4" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((lang) => (
                  <SelectItem key={lang.code} value={lang.code} data-testid={`option-nav-lang-${lang.code}`}>
                    {lang.nativeLabel}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button variant="ghost" size="icon" onClick={toggleTheme} data-testid="button-theme-toggle" aria-label="Toggle theme">
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </Button>

            {user && (
              <div className="flex items-center gap-2">
                <Link href="/profile">
                  <Button variant="ghost" size="sm" className="hidden sm:flex items-center gap-1 text-sm text-muted-foreground" data-testid="button-user-profile">
                    <User className="w-4 h-4" />
                    <span data-testid="text-user-name">{user.name}</span>
                  </Button>
                </Link>
                <Button variant="ghost" size="icon" onClick={handleLogout} data-testid="button-logout" aria-label="Logout">
                  <LogOut className="w-5 h-5" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="md:hidden border-t px-6 py-2 flex items-center gap-1 overflow-x-auto">
        <Link href="/dashboard">
          <Button variant={isActive('/dashboard') ? 'default' : 'ghost'} size="sm" className="gap-2" data-testid="nav-mobile-dashboard">
            <Home className="w-4 h-4" />
            <span className="text-xs">{t("nav.dashboard")}</span>
          </Button>
        </Link>
        <Link href="/assessment">
          <Button variant={isActive('/assessment') ? 'default' : 'ghost'} size="sm" className="gap-2" data-testid="nav-mobile-assessment">
            <Activity className="w-4 h-4" />
            <span className="text-xs">{t("nav.assessment")}</span>
          </Button>
        </Link>
        <Link href="/ultrasound">
          <Button variant={isActive('/ultrasound') ? 'default' : 'ghost'} size="sm" className="gap-2" data-testid="nav-mobile-ultrasound">
            <Image className="w-4 h-4" />
            <span className="text-xs">{t("nav.ultrasound")}</span>
          </Button>
        </Link>
        <Link href="/chat">
          <Button variant={isActive('/chat') ? 'default' : 'ghost'} size="sm" className="gap-2" data-testid="nav-mobile-chat">
            <MessageSquare className="w-4 h-4" />
            <span className="text-xs">{t("nav.chat")}</span>
          </Button>
        </Link>
        <Link href="/profile">
          <Button variant={isActive('/profile') ? 'default' : 'ghost'} size="sm" className="gap-2" data-testid="nav-mobile-profile">
            <User className="w-4 h-4" />
            <span className="text-xs">{t("nav.profile")}</span>
          </Button>
        </Link>
      </div>
    </header>
  );
}
