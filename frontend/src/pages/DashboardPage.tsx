import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Server,
  SlidersHorizontal,
  WifiOff,
  X,
} from 'lucide-react';
import { Mascot } from 'page-mascot';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../context/ThemeContext';
import type { AuthUser } from '../services/auth';
import {
  checkBackendHealth,
  fetchDatasetAnalytics,
  getDefaultApiBaseUrl,
  getApiBaseUrl,
  setApiBaseUrl,
  type ApiHealthResult,
  type DatasetAnalytics,
} from '../services/api';
import { OverviewSection, type DashboardTab } from './dashboard/OverviewSection';
import { PredictionSection } from './dashboard/PredictionSection';
import { InsightsSection } from './dashboard/InsightsSection';
import { BatchSection } from './dashboard/BatchSection';
import { ModelPerformanceSection } from './dashboard/ModelPerformanceSection';

interface DashboardPageProps {
  user: AuthUser;
  onLogout: () => void;
  onGoHome: () => void;
}

const NAV_ITEMS: Array<{
  id: DashboardTab;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}> = [
  {
    id: 'overview',
    label: 'Overview',
    subtitle: 'Delivery performance KPIs and quick access to analysis workflows',
    icon: LayoutDashboard,
  },
  {
    id: 'predict',
    label: 'Individual Prediction',
    subtitle: 'Estimate single-order late and on-time probability from 12 pre-shipment inputs',
    icon: SlidersHorizontal,
  },
  {
    id: 'insights',
    label: 'Seller Insights',
    subtitle: 'Historical patterns by shipping mode, region, category, and month',
    icon: BarChart3,
  },
  {
    id: 'batch',
    label: 'Batch Analysis',
    subtitle: 'Validate and score CSV, Excel (.xlsx), or XML shipment files via FastAPI',
    icon: FileSpreadsheet,
  },
  {
    id: 'model',
    label: 'Model Performance',
    subtitle: 'HistGradientBoosting metrics, probability calibration, and leakage prevention',
    icon: Activity,
  },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ user, onLogout, onGoHome }) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [apiModalOpen, setApiModalOpen] = useState(false);

  const [apiBaseUrl, setBaseUrlState] = useState<string>(getApiBaseUrl);
  const [apiUrlDraft, setApiUrlDraft] = useState<string>(getApiBaseUrl);
  const [health, setHealth] = useState<ApiHealthResult>({
    connected: false,
    message: 'Not checked yet',
  });
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [analytics, setAnalytics] = useState<DatasetAnalytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  const profileRef = useRef<HTMLDivElement | null>(null);

  const pingBackend = useCallback(async (url: string) => {
    setCheckingHealth(true);
    try {
      const result = await checkBackendHealth(url);
      setHealth(result);
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    pingBackend(apiBaseUrl);
  }, [apiBaseUrl, pingBackend]);

  useEffect(() => {
    let active = true;
    setAnalyticsLoading(true);
    setAnalyticsError(null);
    fetchDatasetAnalytics(apiBaseUrl)
      .then((data) => {
        if (active) setAnalytics(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setAnalytics(null);
        setAnalyticsError(err instanceof Error ? err.message : 'Unable to load dataset analytics.');
      })
      .finally(() => {
        if (active) setAnalyticsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiBaseUrl]);

  // Close profile dropdown on outside click or Escape
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileOpen(false);
        setApiModalOpen(false);
        setMobileNavOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const handleSaveApiUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = setApiBaseUrl(apiUrlDraft);
    setBaseUrlState(cleaned);
    setApiUrlDraft(cleaned);
    await pingBackend(cleaned);
  };

  const renderSidebarBody = (closeOnSelect: boolean) => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div
        className="h-[64px] px-5 flex items-center justify-between border-b shrink-0"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <BrandLogo size="sm" onClick={onGoHome} />
        {closeOnSelect && (
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="pg-btn pg-btn-ghost p-1.5"
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Dashboard sections">
        <div
          className="px-3 pb-2 font-mono-data text-[10px] uppercase tracking-[0.08em]"
          style={{ color: 'var(--text-muted)' }}
        >
          Analytics
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                if (closeOnSelect) setMobileNavOpen(false);
              }}
              aria-current={active ? 'page' : undefined}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[7px] text-[13.5px] font-medium border-0 cursor-pointer text-left transition-colors relative"
              style={{
                backgroundColor: active ? 'var(--brand-blue-soft)' : 'transparent',
                color: active ? 'var(--brand-blue-accent)' : 'var(--text-secondary)',
                fontWeight: active ? 600 : 500,
              }}
            >
              {active && (
                <span
                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full"
                  style={{ backgroundColor: 'var(--brand-blue)' }}
                />
              )}
              <Icon size={16} strokeWidth={active ? 2.2 : 1.85} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="flex justify-center shrink-0 pb-2">
        <Mascot
          directions="/mascots/crt-directions.webp"
          reactions="/mascots/crt-reactions.webp"
          size={150}
          label="CRT mascot"
        />
      </div>

      {/* Bottom Backend connection card + Logout */}
      <div className="p-3 border-t space-y-1.5" style={{ borderColor: 'var(--border-subtle)' }}>
        <button
          type="button"
          onClick={() => {
            setApiUrlDraft(apiBaseUrl);
            setApiModalOpen(true);
            if (closeOnSelect) setMobileNavOpen(false);
          }}
          className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[7px] border text-left cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                backgroundColor: health.connected ? 'var(--risk-low-bar)' : 'var(--text-muted)',
              }}
            />
            <div className="min-w-0">
              <div className="text-[11.5px] font-semibold truncate">
                {health.connected ? 'FastAPI Online' : 'FastAPI Offline'}
              </div>
              <div className="font-mono-data text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                {apiBaseUrl.replace(/^https?:\/\//, '')}
              </div>
            </div>
          </div>
          <Server size={13} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[7px] text-[13px] font-medium bg-transparent border-0 cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <LogOut size={15} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen flex"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      {/* Desktop Fixed Sidebar */}
      <aside
        className="pg-sidebar hidden lg:block w-[248px] shrink-0 border-r sticky top-0 h-screen"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="relative z-10 w-[264px] max-w-[85vw] h-full border-r"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            aria-label="Mobile dashboard sidebar"
          >
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Workspace Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header
          className="pg-nav sticky top-0 z-30 h-[64px] px-4 sm:px-7 border-b flex items-center justify-between gap-4 backdrop-blur-md"
          style={{ backgroundColor: 'var(--bg-nav)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden pg-theme-toggle"
              aria-label="Open sidebar navigation"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[16px] sm:text-[17px] font-bold tracking-[-0.015em] truncate">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Compact backend status trigger */}
            <button
              type="button"
              onClick={() => {
                setApiUrlDraft(apiBaseUrl);
                setApiModalOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[6px] border font-mono-data text-[11px] cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: health.connected ? 'var(--risk-low-text)' : 'var(--text-muted)',
              }}
              title="Inspect or update FastAPI backend base URL"
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{
                  backgroundColor: health.connected ? 'var(--risk-low-bar)' : 'var(--text-muted)',
                }}
              />
              {health.connected ? 'API Connected' : 'API Offline'}
            </button>

            <ThemeToggle />

            {/* User Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 h-9 pl-1.5 pr-2.5 rounded-[7px] border cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <span
                  className="w-6 h-6 rounded-[5px] inline-flex items-center justify-center font-mono-data text-[10.5px] font-semibold text-white shrink-0"
                  style={{ backgroundColor: '#1565D8' }}
                >
                  {getInitials(user.name)}
                </span>
                <span className="hidden md:inline text-[13px] font-medium max-w-[130px] truncate">
                  {user.name}
                </span>
                <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-[236px] rounded-[9px] border py-1.5 z-50"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    boxShadow: 'var(--shadow-dropdown)',
                  }}
                >
                  <div className="px-3.5 py-2.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                    <div className="text-[13px] font-semibold truncate">{user.name}</div>
                    <div className="text-[11.5px] truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {user.email}
                    </div>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      setApiUrlDraft(apiBaseUrl);
                      setApiModalOpen(true);
                    }}
                    className="w-full px-3.5 py-2 text-left text-[13px] flex items-center gap-2 bg-transparent border-0 cursor-pointer hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <Server size={14} />
                    API Endpoint Settings
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      onGoHome();
                    }}
                    className="w-full px-3.5 py-2 text-left text-[13px] flex items-center gap-2 bg-transparent border-0 cursor-pointer hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <LayoutDashboard size={14} />
                    Landing Page
                  </button>

                  <div className="my-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                    className="w-full px-3.5 py-2 text-left text-[13px] flex items-center gap-2 bg-transparent border-0 cursor-pointer hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--risk-high-text)' }}
                  >
                    <LogOut size={14} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Subtitle + Active View */}
        <main className="flex-1 px-4 sm:px-7 py-6 max-w-[1280px] w-full mx-auto">
          <div className="mb-6">
            <p className="text-[13.5px]" style={{ color: 'var(--text-secondary)' }}>
              {currentNav.subtitle}
            </p>
          </div>

          {activeTab === 'overview' && (
            <OverviewSection
              onSelectTab={setActiveTab}
              apiConnected={health.connected}
              analytics={analytics}
              analyticsLoading={analyticsLoading}
              analyticsError={analyticsError}
            />
          )}
          {activeTab === 'predict' && (
            <PredictionSection
              apiBaseUrl={apiBaseUrl}
              apiConnected={health.connected}
              onOpenApiModal={() => {
                setApiUrlDraft(apiBaseUrl);
                setApiModalOpen(true);
              }}
            />
          )}
          {activeTab === 'insights' && (
            <InsightsSection
              analytics={analytics}
              analyticsLoading={analyticsLoading}
              analyticsError={analyticsError}
            />
          )}
          {activeTab === 'batch' && (
            <BatchSection
              apiBaseUrl={apiBaseUrl}
              onOpenApiModal={() => {
                setApiUrlDraft(apiBaseUrl);
                setApiModalOpen(true);
              }}
            />
          )}
          {activeTab === 'model' && (
            <ModelPerformanceSection
              apiBaseUrl={apiBaseUrl}
              apiConnected={health.connected}
              onOpenApiModal={() => {
                setApiUrlDraft(apiBaseUrl);
                setApiModalOpen(true);
              }}
            />
          )}
        </main>
      </div>

      {/* FastAPI Backend Configuration Modal */}
      {apiModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="api-modal-title"
          onClick={() => setApiModalOpen(false)}
        >
          <div
            className="pg-card-panel w-full max-w-[500px] p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="api-modal-title" className="text-[16.5px] font-bold">
                  FastAPI Backend Integration
                </h2>
                <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Configure the base URL pointing to your running Python FastAPI server.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApiModalOpen(false)}
                className="pg-btn pg-btn-ghost p-1.5"
                aria-label="Close modal"
              >
                <X size={17} />
              </button>
            </div>

            {/* Connection badge */}
            <div
              className="flex items-start gap-2.5 p-3.5 rounded-[7px] border text-[12.5px]"
              style={{
                backgroundColor: health.connected ? 'var(--risk-low-bg)' : 'var(--bg-subtle)',
                borderColor: health.connected ? 'var(--risk-low-border)' : 'var(--border-subtle)',
                color: health.connected ? 'var(--risk-low-text)' : 'var(--text-secondary)',
              }}
            >
              {health.connected ? (
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              ) : (
                <WifiOff size={16} className="shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-semibold">
                  {health.connected
                    ? `Connected (${health.latencyMs ?? 0} ms)`
                    : 'Not Connected'}
                </div>
                <div className="text-[12px] mt-0.5 opacity-90">{health.message}</div>
              </div>
            </div>

            <form onSubmit={handleSaveApiUrl} className="space-y-3">
              <div>
                <label htmlFor="api-base-url" className="block text-[12.5px] font-semibold mb-1.5">
                  API_BASE_URL
                </label>
                <input
                  id="api-base-url"
                  type="url"
                  value={apiUrlDraft}
                  onChange={(e) => setApiUrlDraft(e.target.value)}
                  placeholder={getDefaultApiBaseUrl()}
                  className="pg-input font-mono-data text-[13px]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setApiUrlDraft(getDefaultApiBaseUrl())}
                  className="pg-btn pg-btn-ghost h-9 px-2.5 text-[12px]"
                >
                  Reset to localhost:8000
                </button>
                <button
                  type="submit"
                  disabled={checkingHealth}
                  className="pg-btn pg-btn-primary h-9 px-4 text-[13px]"
                >
                  <RefreshCw size={13} className={checkingHealth ? 'animate-spin' : ''} />
                  Save &amp; Test Connection
                </button>
              </div>
            </form>

            {/* Endpoint map */}
            <div
              className="pt-4 border-t text-[11.5px] space-y-1.5"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
            >
              <div className="font-semibold text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                Expected FastAPI Endpoints
              </div>
              <div className="font-mono-data space-y-1">
                <div>GET  /api/health — backend/model availability check</div>
                <div>GET  /api/analytics — live dataset statistics and charts</div>
                <div>POST /api/predict — 12-feature JSON single prediction</div>
                <div>POST /api/predict-batch — multipart CSV / XLSX / XML</div>
                <div>GET  /api/meta — model evaluation metrics</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
