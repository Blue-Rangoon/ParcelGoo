import { useCallback, useEffect, useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { LandingPage, type AppRoute } from './pages/LandingPage';
import { CreateAccountPage, LoginPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { TeamPage } from './pages/TeamPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { getActiveSession, logoutUser, type AuthUser } from './services/auth';
import SaberCursor from './SaberCursor';

const ROUTE_TO_PATH: Record<AppRoute, string> = {
  landing: '/',
  login: '/login',
  register: '/create-account',
  dashboard: '/dashboard',
  team: '/team',
  playground: '/playground',
  'not-found': '/404',
};

const ROUTE_TITLES: Record<AppRoute, string> = {
  landing: 'ParcelGoo — Probabilistic Delivery Risk & Seller Analytics',
  login: 'Login — ParcelGoo',
  register: 'Create Account — ParcelGoo',
  dashboard: 'Dashboard — ParcelGoo',
  team: 'Team — ParcelGoo',
  playground: 'Playground — ParcelGoo',
  'not-found': '404 — Page Not Found',
};

/**
 * Accepts both clean paths (/login, /create-account.html) and legacy hash
 * routes (#/login, #/create-account) so every entry point loads reliably
 * regardless of how the SPA is served (vite preview, dev, or FastAPI fallback).
 */
const ROUTE_PATHS: Array<[string, AppRoute]> = [
  ['/404', 'not-found'],
  ['/login.html', 'login'],
  ['/login', 'login'],
  ['/create-account.html', 'register'],
  ['/create-account', 'register'],
  ['/register', 'register'],
  ['/signup', 'register'],
  ['/dashboard.html', 'dashboard'],
  ['/dashboard', 'dashboard'],
  ['/team', 'team'],
  ['/playground', 'playground'],
];

function normalizeSegment(raw: string): string {
  let s = raw.toLowerCase().trim();
  if (!s.startsWith('/')) s = `/${s}`;
  s = s.replace(/\/+$/, '');
  return s === '' ? '/' : s;
}

function parseRouteFromLocation(): AppRoute {
  const path = normalizeSegment(window.location.pathname);
  for (const [p, r] of ROUTE_PATHS) {
    if (p === path) return r;
  }

  const rawHash = window.location.hash;
  if (rawHash.startsWith('#/')) {
    const hash = normalizeSegment(rawHash.slice(1));
    if (hash !== '/') {
      for (const [p, r] of ROUTE_PATHS) {
        if (p === hash) return r;
      }
      return 'not-found';
    }
  }

  return path === '/' || path === '/index.html' ? 'landing' : 'not-found';
}

function resolveInitialRoute(): AppRoute {
  const parsed = parseRouteFromLocation();
  if (parsed === 'dashboard' && !getActiveSession()) return 'login';
  return parsed;
}

function ParcelGooApp() {
  const [user, setUser] = useState<AuthUser | null>(() => getActiveSession());
  const [route, setRoute] = useState<AppRoute>(resolveInitialRoute);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    const target = ROUTE_TO_PATH[next];
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Keep the document title aligned with the active view
  useEffect(() => {
    document.title = ROUTE_TITLES[route];
  }, [route]);

  // Sync on browser back/forward and legacy hash navigation
  useEffect(() => {
    const syncRoute = () => {
      if (window.location.hash && !window.location.hash.startsWith('#/')) return;

      const next = parseRouteFromLocation();
      if (next === 'dashboard' && !getActiveSession()) {
        setRoute('login');
        if (window.location.pathname !== ROUTE_TO_PATH.login) {
          window.history.replaceState({}, '', ROUTE_TO_PATH.login);
        }
        return;
      }
      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const handleAuthSuccess = useCallback(
    (authUser: AuthUser) => {
      setUser(authUser);
      navigate('dashboard');
    },
    [navigate]
  );

  const handleLogout = useCallback(() => {
    logoutUser();
    setUser(null);
    navigate('landing');
  }, [navigate]);

  if (route === 'login') {
    return <LoginPage onNavigate={navigate} onAuthSuccess={handleAuthSuccess} />;
  }

  if (route === 'register') {
    return <CreateAccountPage onNavigate={navigate} onAuthSuccess={handleAuthSuccess} />;
  }

  if (route === 'dashboard') {
    if (user) {
      return (
        <DashboardPage
          user={user}
          onLogout={handleLogout}
          onGoHome={() => navigate('landing')}
        />
      );
    }
    // Direct /dashboard visit without a session falls back to login
    return <LoginPage onNavigate={navigate} onAuthSuccess={handleAuthSuccess} />;
  }

  if (route === 'team') {
    return <TeamPage onNavigate={navigate} isSignedIn={Boolean(user)} />;
  }

  if (route === 'playground') {
    return <PlaygroundPage onNavigate={navigate} />;
  }

  if (route === 'not-found') {
    return <NotFoundPage onGoHome={() => navigate('landing')} />;
  }

  return <LandingPage onNavigate={navigate} isSignedIn={Boolean(user)} />;
}

export function App() {
  return (
    <ThemeProvider>
      <SaberCursor />
      <ParcelGooApp />
    </ThemeProvider>
  );
}

export default App;
