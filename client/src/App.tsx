/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { useEffect } from 'react';
import { Route, Switch, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import ErrorBoundary from './components/ErrorBoundary';
import { ThemeProvider } from './contexts/ThemeContext';
import { apiFetch } from './lib/api';

import LandingPage from './pages/LandingPage';
import {
  ForgotPasswordPage,
  InviteAcceptPage,
  LoginPage,
  ResetPasswordPage,
  SignupPage,
} from './pages/AuthPages';
import {
  DocsPage,
  ExtensionGuidePage,
  GuidesPage,
  LegalPage,
  LinkDevicePage,
  TryPage,
} from './pages/PublicPages';
import BrandsDashboard from './pages/BrandsDashboard';
import BrandDetailPage from './pages/BrandDetailPage';
import WriteEditorPage from './pages/WriteEditorPage';
import ScorePage from './pages/ScorePage';
import ReviewQueuePage from './pages/ReviewQueuePage';
import IntegrationsPage from './pages/IntegrationsPage';
import { ActivityPage, UsagePage } from './pages/UsageActivityPages';
import SettingsPage from './pages/SettingsPage';
import {
  AboutPage,
  AdminConsolePage,
  DesignSystemPage,
} from './pages/SystemAndAdminPages';
import NotFound from './pages/NotFound';

function FirstBrandRedirect({ target }: { target: 'write' | 'score' }) {
  const [, setLocation] = useLocation();
  const { data, isLoading } = useQuery({
    queryKey: ['brands'],
    queryFn: () => apiFetch<{ brands: any[] }>('/api/v1/brands'),
  });

  useEffect(() => {
    if (!isLoading) {
      const firstId = data?.brands?.[0]?.id;
      if (firstId) setLocation(`/app/brands/${firstId}/${target}`);
      else setLocation('/app');
    }
  }, [data, isLoading, setLocation, target]);

  return null;
}

function Router() {
  return (
    <Switch>
      {/* Public pages */}
      <Route path="/" component={LandingPage} />
      <Route path="/try" component={TryPage} />
      <Route path="/docs" component={DocsPage} />
      <Route path="/extension" component={ExtensionGuidePage} />
      <Route path="/link" component={LinkDevicePage} />
      <Route path="/guides" component={GuidesPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/signup" component={SignupPage} />
      <Route path="/forgot-password" component={ForgotPasswordPage} />
      <Route path="/reset-password/:token" component={ResetPasswordPage} />
      <Route path="/invite/:token" component={InviteAcceptPage} />
      <Route path="/privacy">{() => <LegalPage kind="privacy" />}</Route>
      <Route path="/terms">{() => <LegalPage kind="terms" />}</Route>

      {/* Workspace app pages */}
      <Route path="/app" component={BrandsDashboard} />
      <Route path="/app/write">{() => <FirstBrandRedirect target="write" />}</Route>
      <Route path="/app/score">{() => <FirstBrandRedirect target="score" />}</Route>
      <Route path="/app/brands/:id" component={BrandDetailPage} />
      <Route path="/app/brands/:id/write" component={WriteEditorPage} />
      <Route path="/app/brands/:id/score" component={ScorePage} />
      <Route path="/app/review" component={ReviewQueuePage} />
      <Route path="/app/integrations" component={IntegrationsPage} />
      <Route path="/app/usage" component={UsagePage} />
      <Route path="/app/activity" component={ActivityPage} />
      <Route path="/app/settings" component={SettingsPage} />
      <Route path="/app/design-system" component={DesignSystemPage} />
      <Route path="/app/about" component={AboutPage} />

      {/* Admin console */}
      <Route path="/admin" component={AdminConsolePage} />

      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
