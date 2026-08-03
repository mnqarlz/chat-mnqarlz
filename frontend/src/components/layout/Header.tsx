'use client';

import * as React from 'react';
import { Menu, Sun, Moon, Sparkles, Activity, Server, Clock, WifiOff } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { SidebarContent } from '@/components/layout/Sidebar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface HeaderProps {
  onNewChat: () => void;
  providerName?: string;
  isBackendHealthy: boolean | null;
  lastLatencyMs?: number | null;
  onRefreshHealth: () => void;
}

export function Header({
  onNewChat,
  providerName = 'Mock',
  isBackendHealthy,
  lastLatencyMs,
  onRefreshHealth,
}: HeaderProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-md select-none">
      <div className="flex items-center gap-3">
        {/* Mobile Menu Sheet */}
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden h-8 w-8">
              <Menu className="h-4 w-4" />
              <span className="sr-only">Toggle Sidebar</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-72">
            <SidebarContent isCollapsed={false} onNewChat={onNewChat} />
          </SheetContent>
        </Sheet>

        {/* Model Indicator */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-secondary text-secondary-foreground border border-border text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>Enterprise AI</span>
            <span className="text-muted-foreground font-normal">|</span>
            <span className="text-muted-foreground text-[11px]">
              {providerName.toLowerCase() === 'qwen' ? 'Local Enterprise AI' : 'Prototype Mode'}
            </span>
          </div>

          {/* Backend Connection Health Badge */}
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={onRefreshHealth}
                  className="cursor-pointer focus:outline-none"
                >
                  {isBackendHealthy === true ? (
                    <Badge variant="outline" className="inline-flex gap-1 text-[11px] font-normal py-0.5 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 hover:bg-emerald-500/10 transition-colors">
                      <Activity className="w-3 h-3 text-emerald-500 animate-pulse" />
                      <span>Enterprise Platform Healthy</span>
                    </Badge>
                  ) : isBackendHealthy === false ? (
                    <Badge variant="destructive" className="inline-flex gap-1 text-[11px] font-normal py-0.5 animate-bounce">
                      <WifiOff className="w-3 h-3" />
                      <span>Backend Offline</span>
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="inline-flex gap-1 text-[11px] font-normal py-0.5 border-border text-muted-foreground">
                      <Activity className="w-3 h-3 text-muted-foreground animate-spin" />
                      <span>Checking Health...</span>
                    </Badge>
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                Click to re-verify GET /health endpoint
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2">
        {/* Active Latency Metric Badge */}
        {lastLatencyMs != null && (
          <Badge variant="outline" className="hidden lg:inline-flex gap-1 text-[11px] font-mono border-border text-muted-foreground">
            <Clock className="w-3 h-3 text-primary" />
            <span>{lastLatencyMs}ms</span>
          </Badge>
        )}

        {/* Active Provider Badge */}
        <Badge variant="secondary" className="hidden sm:inline-flex gap-1 text-[11px] border border-border font-mono">
          <Server className="w-3 h-3 text-muted-foreground" />
          <span>Provider: {providerName}</span>
        </Badge>

        {/* Theme Toggle Button */}
        {mounted && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            title="Toggle theme"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" />
            )}
            <span className="sr-only">Toggle Theme</span>
          </Button>
        )}
      </div>
    </header>
  );
}
