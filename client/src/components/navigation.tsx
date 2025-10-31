import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Activity, Image, MessageSquare, Home, Moon, Sun } from "lucide-react";
import { useState, useEffect } from "react";

export function Navigation() {
  const [location] = useLocation();
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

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
    if (path === '/') return location === '/';
    return location.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/">
              <div className="flex items-center gap-2 cursor-pointer" data-testid="link-logo">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Activity className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="font-bold text-xl font-heading">PCOS Care</span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <Link href="/">
                <Button
                  variant={isActive('/') && location === '/' ? 'default' : 'ghost'}
                  className="gap-2"
                  data-testid="nav-dashboard"
                >
                  <Home className="w-4 h-4" />
                  Dashboard
                </Button>
              </Link>
              <Link href="/assessment">
                <Button
                  variant={isActive('/assessment') ? 'default' : 'ghost'}
                  className="gap-2"
                  data-testid="nav-assessment"
                >
                  <Activity className="w-4 h-4" />
                  Clinical Assessment
                </Button>
              </Link>
              <Link href="/ultrasound">
                <Button
                  variant={isActive('/ultrasound') ? 'default' : 'ghost'}
                  className="gap-2"
                  data-testid="nav-ultrasound"
                >
                  <Image className="w-4 h-4" />
                  Ultrasound
                </Button>
              </Link>
              <Link href="/chat">
                <Button
                  variant={isActive('/chat') ? 'default' : 'ghost'}
                  className="gap-2"
                  data-testid="nav-chat"
                >
                  <MessageSquare className="w-4 h-4" />
                  Lifestyle Chat
                </Button>
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              data-testid="button-theme-toggle"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? (
                <Moon className="w-5 h-5" />
              ) : (
                <Sun className="w-5 h-5" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden border-t px-6 py-2 flex items-center gap-1 overflow-x-auto">
        <Link href="/">
          <Button
            variant={isActive('/') && location === '/' ? 'default' : 'ghost'}
            size="sm"
            className="gap-2"
            data-testid="nav-mobile-dashboard"
          >
            <Home className="w-4 h-4" />
            <span className="text-xs">Dashboard</span>
          </Button>
        </Link>
        <Link href="/assessment">
          <Button
            variant={isActive('/assessment') ? 'default' : 'ghost'}
            size="sm"
            className="gap-2"
            data-testid="nav-mobile-assessment"
          >
            <Activity className="w-4 h-4" />
            <span className="text-xs">Assessment</span>
          </Button>
        </Link>
        <Link href="/ultrasound">
          <Button
            variant={isActive('/ultrasound') ? 'default' : 'ghost'}
            size="sm"
            className="gap-2"
            data-testid="nav-mobile-ultrasound"
          >
            <Image className="w-4 h-4" />
            <span className="text-xs">Ultrasound</span>
          </Button>
        </Link>
        <Link href="/chat">
          <Button
            variant={isActive('/chat') ? 'default' : 'ghost'}
            size="sm"
            className="gap-2"
            data-testid="nav-mobile-chat"
          >
            <MessageSquare className="w-4 h-4" />
            <span className="text-xs">Chat</span>
          </Button>
        </Link>
      </div>
    </header>
  );
}
