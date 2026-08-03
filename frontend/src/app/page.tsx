'use client';

import * as React from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { ChatMessage } from '@/types/chat';
import { checkBackendHealth, validateAPIConfig } from '@/services/api';
import { AlertTriangle, Server, ExternalLink } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function Home() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = React.useState<string | undefined>(undefined);
  const [providerName, setProviderName] = React.useState<string>('Mock');
  const [isBackendHealthy, setIsBackendHealthy] = React.useState<boolean | null>(null);
  const [lastLatencyMs, setLastLatencyMs] = React.useState<number | null>(null);

  // Configuration check for NEXT_PUBLIC_API_URL
  const configCheck = React.useMemo(() => validateAPIConfig(), []);

  const fetchHealth = React.useCallback(async () => {
    setIsBackendHealthy(null);
    try {
      const health = await checkBackendHealth();
      // 'degraded' means backend is running but database is unavailable — still consider backend online
      if (health.status === 'healthy' || health.status === 'degraded') {
        setIsBackendHealthy(true);
        if (health.provider) {
          setProviderName(health.provider);
        }
      } else {
        setIsBackendHealthy(false);
      }
    } catch {
      setIsBackendHealthy(false);
    }
  }, []);

  // Poll backend health on initial load
  React.useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed((prev) => !prev);
  };

  const handleNewChat = () => {
    setMessages([]);
    setConversationId(undefined);
  };

  // If environment configuration is invalid, show configuration error page instead of crashing
  if (!configCheck.valid && configCheck.message?.includes('Invalid')) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background p-4">
        <Card className="max-w-md w-full border-destructive/40 bg-card text-card-foreground shadow-xl">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-2">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <CardTitle className="text-lg font-bold">Configuration Error</CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Frontend API Configuration Invalid
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs text-muted-foreground text-center">
            <p>{configCheck.message}</p>
            <div className="p-3 bg-muted rounded-md text-left font-mono text-[11px] text-foreground">
              NEXT_PUBLIC_API_URL="http://localhost:8000/api/v1"
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background">
      {/* Collapsible Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
        onNewChat={handleNewChat}
      />

      {/* Main Content Workspace Area */}
      <div className="flex flex-col flex-1 h-full overflow-hidden">
        <Header
          onNewChat={handleNewChat}
          providerName={providerName}
          isBackendHealthy={isBackendHealthy}
          lastLatencyMs={lastLatencyMs}
          onRefreshHealth={fetchHealth}
        />
        <main className="flex-1 overflow-hidden">
          <ChatWindow
            messages={messages}
            setMessages={setMessages}
            conversationId={conversationId}
            setConversationId={setConversationId}
            setProviderName={setProviderName}
            setLastLatencyMs={setLastLatencyMs}
            isBackendHealthy={isBackendHealthy}
            onRefreshHealth={fetchHealth}
          />
        </main>
      </div>
    </div>
  );
}
