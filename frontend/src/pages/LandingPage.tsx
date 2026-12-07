import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  FileSpreadsheet,
  Menu,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { SeasonalBackdrop } from '../components/SeasonalBackdrop';
import { SocialIcons } from '../components/SocialIcons';
import { ThemeToggle } from '../context/ThemeContext';
import { ChartCanvas } from '../components/ChartCanvas';
import { ILLUSTRATIVE_CALIBRATION } from '../services/api';

export type AppRoute = 'landing' | 'login' | 'register' | 'dashboard' | 'team' | 'playground' | 'not-found';

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
  isSignedIn: boolean;
}

interface HeroSample {
  id: string;
  label: string;
  sub: string;
  shippingMode: string;
  region: string;
  market: string;
  category: string;
  paymentType: string;
  scheduledDays: number;
  orderHour: string;
  pLate: number;
  risk: 'Low' | 'Moderate' | 'High';
  note: string;
}

const HERO_SAMPLES: HeroSample[] = [
  {
    id: 'standard',
    label: 'Standard Class',
    sub: '4d schedule',
    shippingMode: 'Standard Class',
    region: 'Canada',
    market: 'USCA',
    category: "Men's Footwear",
    paymentType: 'DEBIT',
    scheduledDays: 4,
    orderHour: '10:00',
    pLate: 0.31,
    risk: 'Low',
    note: 'Generous 4-day scheduled window provides higher historical margin for on-time arrival.',
  },
  {
    id: 'sameday',
    label: 'Same Day',
    sub: '0d schedule',
    shippingMode: 'Same Day',
    region: 'Western Europe',
    market: 'Europe',
    category: 'Cleats',
    paymentType: 'PAYMENT',
    scheduledDays: 0,
    orderHour: '14:00',
    pLate: 0.46,
    risk: 'Moderate',
    note: 'Outcomes sit near the empirical midpoint; cutoff timing affects same-day fulfillment reliability.',
  },
  {
    id: 'second',
    label: 'Second Class',
    sub: '2d schedule',
    shippingMode: 'Second Class',
    region: 'South Asia',
    market: 'Pacific Asia',
    category: 'Electronics',
    paymentType: 'TRANSFER',
    scheduledDays: 2,
    orderHour: '19:00',
    pLate: 0.77,
    risk: 'High',
    note: 'Compressed 2-day scheduled target combined with regional transit history signals elevated delay probability.',
  },
];

const FEATURES = [
  {
    index: '01',
    icon: SlidersHorizontal,
    title: 'Single-Order Probability Scoring',
    body: 'Enter 12 pre-shipment order attributes—including shipping mode, region, scheduled days, price, and order hour—to estimate both P(Late) and P(On-Time).',
  },
  {
    index: '02',
    icon: BarChart3,
    title: 'Seller Delivery Analytics',
    body: 'Compare historical late-delivery rates across shipping classes, order regions, product categories, and calendar months to isolate fulfillment bottlenecks.',
  },
  {
    index: '03',
    icon: FileSpreadsheet,
    title: 'Multi-Format Batch Evaluation',
    body: 'Validate and upload CSV, Excel (.xlsx), or XML order sheets through the FastAPI backend to evaluate historical or queued shipment sets together.',
  },
  {
    index: '04',
    icon: ShieldCheck,
    title: 'Calibrated & Leakage-Free Modeling',
    body: 'Built on HistGradientBoosting evaluated with chronological train/test splitting, proper scoring via Brier Score, ROC-AUC, and zero post-shipment data leakage.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Capture Pre-Shipment Order Signals',
    body: 'Only variables known at order placement are accepted: shipping mode, scheduled window, region, market, category, segment, payment type, price, discount, quantity, and hour.',
  },
  {
    step: '02',
    title: 'Estimate Calibrated Probability',
    body: 'The HistGradientBoosting classifier outputs calibrated delay probabilities so that a reported 0.70 estimate aligns closely with a 70% observed late-delivery frequency.',
  },
  {
    step: '03',
    title: 'Inform Seller Fulfillment Decisions',
    body: 'Review individual probabilities, cohort rates, and risk classifications to choose shipping terms deliberately and communicate realistic delivery windows to buyers.',
  },
];

const STATS_CONCEPTS = [
  {
    tag: 'Calibration',
    title: 'Probability Calibration',
    formula: 'P(Y = 1 | p̂ = p) ≈ p',
    body: 'Ensures reported risk percentages behave as trustworthy frequencies rather than unscaled tree margins.',
  },
  {
    tag: 'Brier Score',
    title: 'Proper Probability Accuracy',
    formula: 'BS = (1/N) Σ (pᵢ − yᵢ)²',
    body: 'Measures mean squared error between predicted probability and realized outcome (0 = perfect, lower is better).',
  },
  {
    tag: 'ROC-AUC',
    title: 'Ranking Discrimination',
    formula: 'P(s(late) > s(on-time))',
    body: 'Quantifies how reliably the model ranks a randomly sampled delayed order above a randomly sampled on-time order.',
  },
  {
    tag: 'Temporal Split',
    title: 'Time-Based Split & Leakage Guard',
    formula: 't_train < t_cutoff ≤ t_test',
    body: 'Trained strictly on past orders and evaluated on later dates. Post-shipment fields (like actual delivery days) are excluded.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate, isSignedIn }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSampleId, setActiveSampleId] = useState<string>('second');

  const sample = HERO_SAMPLES.find((s) => s.id === activeSampleId) ?? HERO_SAMPLES[0];
  const pLatePct = Math.round(sample.pLate * 100);
  const pOnTimePct = 100 - pLatePct;

  const riskBadgeStyle =
    sample.risk === 'Low'
      ? {
          color: 'var(--risk-low-text)',
          backgroundColor: 'var(--risk-low-bg)',
          borderColor: 'var(--risk-low-border)',
        }
      : sample.risk === 'Moderate'
        ? {
            color: 'var(--risk-mod-text)',
            backgroundColor: 'var(--risk-mod-bg)',
            borderColor: 'var(--risk-mod-border)',
          }
        : {
            color: 'var(--risk-high-text)',
            backgroundColor: 'var(--risk-high-bg)',
            borderColor: 'var(--risk-high-border)',
          };

  const riskBarColor =
    sample.risk === 'Low'
      ? 'var(--risk-low-bar)'
      : sample.risk === 'Moderate'
        ? 'var(--risk-mod-bar)'
        : 'var(--risk-high-bar)';

  return (
    <div className="relative isolate min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}>
      <SeasonalBackdrop />
      {/* Navigation */}
      <header
        className="pg-nav sticky top-0 z-40 border-b backdrop-blur-md"
        style={{ backgroundColor: 'var(--bg-nav)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 h-[68px] flex items-center justify-between gap-4">
          <BrandLogo onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />

          <nav className="hidden md:flex items-center gap-7 text-[14px] font-medium" aria-label="Primary">
            <a href="#approach" className="pg-nav-link">
              Overview
            </a>
            <a href="#features" className="pg-nav-link">
              Features
            </a>
            <a href="#workflow" className="pg-nav-link">
              How It Works
            </a>
            <a href="#statistics" className="pg-nav-link">
              Statistics
            </a>
            <button
              type="button"
              onClick={() => onNavigate('team')}
              className="pg-nav-link border-0 bg-transparent p-0 cursor-pointer"
            >
              Team
            </button>
            <button
              type="button"
              onClick={() => onNavigate('playground')}
              className="pg-nav-link border-0 bg-transparent p-0 cursor-pointer"
            >
              Playground
            </button>
          </nav>

          {/* Right action group: Theme toggle placed strictly before Login and Get Started */}
          <div className="hidden md:flex items-center gap-2.5">
            <ThemeToggle />
            {isSignedIn ? (
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="pg-btn pg-btn-lime px-4 h-9"
              >
                Open Dashboard
                <ArrowRight size={15} />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="pg-btn pg-btn-ghost px-3.5 h-9"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="pg-btn pg-btn-lime px-4 h-9 font-bold"
                >
                  Get Started
                </button>
              </>
            )}
          </div>

          {/* Mobile controls */}
          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="pg-theme-toggle"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile slide-down drawer */}
        {mobileMenuOpen && (
          <div
            className="md:hidden border-t px-5 py-4 space-y-3"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex flex-col space-y-1 text-[15px] font-medium">
              {[
                { label: 'Overview', href: '#approach' },
                { label: 'Features', href: '#features' },
                { label: 'How It Works', href: '#workflow' },
                { label: 'Statistics', href: '#statistics' },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 rounded-md"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('team');
                }}
                className="py-2 rounded-md text-left border-0 bg-transparent cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                Team
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('playground');
                }}
                className="py-2 rounded-md text-left border-0 bg-transparent cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                Playground
              </button>
            </div>
            <div
              className="pt-3 border-t flex flex-col sm:flex-row gap-2.5"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {isSignedIn ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate('dashboard');
                  }}
                  className="pg-btn pg-btn-lime h-10 w-full"
                >
                  Open Dashboard
                  <ArrowRight size={15} />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('login');
                    }}
                    className="pg-btn pg-btn-secondary h-10 flex-1"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('register');
                    }}
                    className="pg-btn pg-btn-lime h-10 flex-1"
                  >
                    Get Started
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section
          className="pg-hero-grid border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="max-w-[1180px] mx-auto px-5 sm:px-8 py-14 sm:py-20 lg:py-24">
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Editorial copy */}
              <div className="lg:col-span-7">
                <div
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[6px] border mb-6"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: '#C4F013', boxShadow: '0 0 0 1px rgba(15,23,42,0.18)' }}
                  />
                  <span
                    className="font-mono-data text-[11px] font-medium tracking-[0.06em] uppercase"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Probabilistic Delivery Analytics
                  </span>
                </div>

                <h1
                  className="text-[38px] sm:text-[50px] lg:text-[54px] font-extrabold leading-[1.06] tracking-[-0.035em] mb-5"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Know the Risk.
                  <br />
                  Deliver with{' '}
                  <span
                    className="relative inline-block"
                    style={{ color: 'var(--brand-blue-accent)' }}
                  >
                    Confidence.
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 300 20"
                      preserveAspectRatio="none"
                      className="absolute left-[-2px] bottom-[-10px] w-[calc(100%+8px)] h-[12px] pointer-events-none"
                    >
                      <path
                        d="M4 12 C72 7 126 5 180 7 C226 8 266 12 296 18"
                        fill="none"
                        stroke="#C4F013"
                        strokeWidth="6"
                        strokeLinecap="round"
                        opacity="0.96"
                      />
                      <path
                        d="M8 15 C68 11 112 9 168 10 C216 10 254 14 292 18"
                        fill="none"
                        stroke="#C4F013"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        opacity="0.72"
                      />
                    </svg>
                  </span>
                </h1>

                <p
                  className="text-[16px] sm:text-[17.5px] leading-[1.65] max-w-[540px] mb-8"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Turn historical shipping data into actionable delivery-risk probabilities. Help
                  sellers anticipate delays, improve fulfillment decisions, and set more reliable
                  customer expectations.
                </p>

                <div className="flex flex-wrap items-center gap-3 mb-10">
                  <button
                    type="button"
                    onClick={() => onNavigate(isSignedIn ? 'dashboard' : 'register')}
                    className="pg-btn pg-btn-lime h-11 px-5 text-[14.5px] font-bold"
                  >
                    {isSignedIn ? 'Go to Dashboard' : 'Get Started'}
                    <ArrowRight size={16} strokeWidth={2.2} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="pg-btn pg-btn-secondary h-11 px-5 text-[14.5px]"
                  >
                    Seller Login
                  </button>
                </div>

                {/* Quiet specification rail */}
                <div
                  className="pt-6 border-t grid grid-cols-3 gap-4 max-w-[520px]"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div>
                    <div className="font-mono-data text-[18px] sm:text-[20px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                      12
                    </div>
                    <div className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      Pre-shipment features
                    </div>
                  </div>
                  <div>
                    <div className="font-mono-data text-[18px] sm:text-[20px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                      P(Y|X)
                    </div>
                    <div className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      Calibrated risk output
                    </div>
                  </div>
                  <div>
                    <div className="font-mono-data text-[18px] sm:text-[20px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                      3 Formats
                    </div>
                    <div className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      CSV, XLSX &amp; XML batch
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Interactive Sample Probabilistic Preview Card */}
              <div className="lg:col-span-5">
                <div className="pg-card-panel overflow-hidden">
                  {/* Top slim accent band */}
                  <div className="h-[3px] w-full" style={{ backgroundColor: '#1565D8' }} />

                  <div className="p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div>
                        <p
                          className="font-mono-data text-[10.5px] uppercase tracking-[0.08em]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Probability Estimate Preview
                        </p>
                        <h2 className="text-[15px] font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                          Order Risk Output
                        </h2>
                      </div>
                      <span className="pg-tag-demo">Sample Data</span>
                    </div>

                    {/* Interactive shipping profile tabs */}
                    <div
                      className="grid grid-cols-3 gap-1.5 p-1 rounded-[7px] mb-5 border"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-subtle)',
                      }}
                      role="tablist"
                      aria-label="Preview historical shipping modes"
                    >
                      {HERO_SAMPLES.map((item) => {
                        const active = item.id === activeSampleId;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setActiveSampleId(item.id)}
                            className="py-1.5 px-2 rounded-[5px] text-left cursor-pointer border transition-colors"
                            style={{
                              backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                              borderColor: active ? 'var(--border-subtle)' : 'transparent',
                              color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                            }}
                          >
                            <div className="text-[11.5px] font-semibold truncate">{item.label}</div>
                            <div className="font-mono-data text-[10px] opacity-80">{item.sub}</div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Paired Probability Display */}
                    <div className="flex items-end justify-between gap-3 mb-3">
                      <div>
                        <span className="text-[12px] block mb-0.5" style={{ color: 'var(--text-muted)' }}>
                          P(Late Delivery)
                        </span>
                        <span
                          className="font-mono-data text-[36px] font-semibold leading-none tracking-tight"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {pLatePct}%
                        </span>
                      </div>
                      <div className="text-right">
                        <span
                          className="inline-flex items-center px-2.5 py-1 rounded-[5px] border font-mono-data text-[11px] font-semibold mb-1.5"
                          style={riskBadgeStyle}
                        >
                          {sample.risk} Risk
                        </span>
                        <div className="font-mono-data text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                          On-Time: <strong>{pOnTimePct}%</strong>
                        </div>
                      </div>
                    </div>

                    {/* Visual probability distribution bar */}
                    <div className="mb-5">
                      <div
                        className="relative h-2.5 w-full rounded-full overflow-hidden flex"
                        style={{ backgroundColor: 'var(--bg-subtle)' }}
                        aria-label={`Late probability ${pLatePct} percent, on-time ${pOnTimePct} percent`}
                      >
                        <div
                          className="h-full transition-all duration-300"
                          style={{ width: `${pLatePct}%`, backgroundColor: riskBarColor }}
                        />
                        <div
                          className="h-full transition-all duration-300"
                          style={{ width: `${pOnTimePct}%`, backgroundColor: 'var(--brand-blue)' }}
                        />
                      </div>
                      <div
                        className="flex justify-between font-mono-data text-[10px] mt-1.5"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span>0.00 On-Time</span>
                        <span>0.35</span>
                        <span>0.65</span>
                        <span>1.00 Late</span>
                      </div>
                    </div>

                    {/* Real feature readout */}
                    <div
                      className="grid grid-cols-2 gap-x-4 gap-y-2.5 py-3.5 border-y text-[12.5px]"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex justify-between gap-2">
                        <span style={{ color: 'var(--text-muted)' }}>Region</span>
                        <span className="font-medium text-right truncate">{sample.region}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span style={{ color: 'var(--text-muted)' }}>Window</span>
                        <span className="font-mono-data font-medium">{sample.scheduledDays}d</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span style={{ color: 'var(--text-muted)' }}>Category</span>
                        <span className="font-medium text-right truncate">{sample.category}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span style={{ color: 'var(--text-muted)' }}>Payment</span>
                        <span className="font-mono-data font-medium">{sample.paymentType}</span>
                      </div>
                    </div>

                    <p className="text-[12px] leading-[1.55] mt-3.5" style={{ color: 'var(--text-secondary)' }}>
                      {sample.note}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 01 // Probabilistic Approach */}
        <section id="approach" className="py-16 sm:py-20 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="max-w-[1180px] mx-auto px-5 sm:px-8">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <div className="lg:col-span-5">
                <p
                  className="font-mono-data text-[12px] font-medium tracking-[0.06em] uppercase mb-2.5"
                  style={{ color: 'var(--brand-blue-accent)' }}
                >
                  01 // Methodology
                </p>
                <h2 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] leading-[1.18]">
                  Probabilities instead of blind guesses
                </h2>
              </div>

              <div className="lg:col-span-7 space-y-5">
                <p className="text-[15.5px] leading-[1.7]" style={{ color: 'var(--text-secondary)' }}>
                  Shipping delays are inherently uncertain—even orders on the same route experience
                  variable fulfillment outcomes. A simple yes/no label hides how close a shipment sits
                  to missing its promised window. ParcelGoo approaches late delivery as a probability
                  estimation problem: learning{' '}
                  <span className="font-mono-data text-[14px]" style={{ color: 'var(--text-primary)' }}>
                    P(Late | X)
                  </span>{' '}
                  from historical order and shipping records available strictly prior to dispatch.
                </p>

                <div className="grid sm:grid-cols-2 gap-4 pt-1">
                  <div
                    className="p-4 rounded-[8px] border"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="font-mono-data text-[11px] uppercase tracking-[0.06em] mb-1.5" style={{ color: 'var(--text-muted)' }}>
                      Hard Binary Output
                    </div>
                    <div className="font-mono-data text-[15px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                      &ldquo;Late&rdquo; / &ldquo;On-Time&rdquo;
                    </div>
                    <p className="text-[13px] leading-[1.55]" style={{ color: 'var(--text-muted)' }}>
                      Treats a 0.51 borderline shipment identically to a 0.94 high-risk shipment, giving
                      sellers no basis to prioritize decisions.
                    </p>
                  </div>

                  <div
                    className="p-4 rounded-[8px] border"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--brand-blue-border)',
                    }}
                  >
                    <div className="font-mono-data text-[11px] uppercase tracking-[0.06em] mb-1.5" style={{ color: 'var(--brand-blue-accent)' }}>
                      ParcelGoo Probabilistic Output
                    </div>
                    <div className="font-mono-data text-[15px] font-semibold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                      P(Late) = 0.77 · P(On-Time) = 0.23
                    </div>
                    <p className="text-[13px] leading-[1.55]" style={{ color: 'var(--text-secondary)' }}>
                      Pairs calibrated delay probability with a clear risk band so sellers can weigh cost,
                      shipping class selection, and promise margins.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 02 // Key Features */}
        <section
          id="features"
          className="py-16 sm:py-20 border-b"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="max-w-[1180px] mx-auto px-5 sm:px-8">
            <div className="max-w-[600px] mb-11">
              <p
                className="font-mono-data text-[12px] font-medium tracking-[0.06em] uppercase mb-2.5"
                style={{ color: 'var(--brand-blue-accent)' }}
              >
                02 // Core Capabilities
              </p>
              <h2 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] leading-[1.18] mb-3">
                Built for clarity across every fulfillment decision
              </h2>
              <p className="text-[15px] leading-[1.6]" style={{ color: 'var(--text-secondary)' }}>
                Focused analytics tools rooted in real historical attributes—designed for sellers
                evaluating delivery risk before an order ships.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <article
                    key={feat.index}
                    className="p-6 rounded-[10px] border flex flex-col justify-between transition-colors"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <span
                          className="w-9 h-9 rounded-[7px] inline-flex items-center justify-center border"
                          style={{
                            backgroundColor: 'var(--brand-blue-soft)',
                            borderColor: 'var(--brand-blue-border)',
                            color: 'var(--brand-blue-accent)',
                          }}
                        >
                          <Icon size={17} strokeWidth={2} />
                        </span>
                        <span
                          className="font-mono-data text-[12px] font-medium"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {feat.index}
                        </span>
                      </div>
                      <h3 className="text-[16px] font-bold leading-[1.3] mb-2.5" style={{ color: 'var(--text-primary)' }}>
                        {feat.title}
                      </h3>
                      <p className="text-[13.5px] leading-[1.6]" style={{ color: 'var(--text-secondary)' }}>
                        {feat.body}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 03 // How It Works */}
        <section id="workflow" className="py-16 sm:py-20 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="max-w-[1180px] mx-auto px-5 sm:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-11">
              <div>
                <p
                  className="font-mono-data text-[12px] font-medium tracking-[0.06em] uppercase mb-2.5"
                  style={{ color: 'var(--brand-blue-accent)' }}
                >
                  03 // How It Works
                </p>
                <h2 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] leading-[1.18]">
                  From order record to calibrated delay probability
                </h2>
              </div>
              <p className="font-mono-data text-[12px]" style={{ color: 'var(--text-muted)' }}>
                FastAPI · HistGradientBoosting
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {STEPS.map((item) => (
                <div
                  key={item.step}
                  className="pg-card p-6 relative"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <span
                      className="font-mono-data text-[12px] font-semibold px-2.5 py-1 rounded-[5px]"
                      style={{
                        backgroundColor: item.step === '03' ? 'var(--brand-lime)' : 'var(--bg-subtle)',
                        color: item.step === '03' ? 'var(--brand-lime-ink)' : 'var(--text-primary)',
                      }}
                    >
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="text-[17px] font-bold mb-2.5 leading-[1.3]">
                    {item.title}
                  </h3>
                  <p className="text-[13.5px] leading-[1.65]" style={{ color: 'var(--text-secondary)' }}>
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 04 // Statistical Foundations */}
        <section
          id="statistics"
          className="py-16 sm:py-20 border-b"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="max-w-[1180px] mx-auto px-5 sm:px-8">
            <div className="max-w-[640px] mb-11">
              <p
                className="font-mono-data text-[12px] font-medium tracking-[0.06em] uppercase mb-2.5"
                style={{ color: 'var(--brand-blue-accent)' }}
              >
                04 // Statistical Integrity
              </p>
              <h2 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] leading-[1.18] mb-3">
                Grounded in probability &amp; proper evaluation
              </h2>
              <p className="text-[15px] leading-[1.6]" style={{ color: 'var(--text-secondary)' }}>
                Developed as a university Probability &amp; Statistics project, every dashboard score
                tracks directly back to calibrated statistical metrics rather than opaque claims.
              </p>
            </div>

            <div className="grid lg:grid-cols-12 gap-7 items-stretch">
              {/* Chart.js Reliability Curve Preview */}
              <div
                className="lg:col-span-6 p-6 rounded-[10px] border flex flex-col justify-between"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-[15px] font-bold">
                        <Scale size={16} style={{ color: 'var(--brand-blue-accent)' }} />
                        <span>Reliability Diagram (Calibration)</span>
                      </div>
                      <p className="text-[12.5px] mt-1" style={{ color: 'var(--text-muted)' }}>
                        Predicted probability vs. empirical fraction of delayed shipments
                      </p>
                    </div>
                    <span className="pg-tag-demo">Illustrative Curve</span>
                  </div>

                  <ChartCanvas
                    height={275}
                    ariaLabel="Illustrative probability calibration reliability curve comparing raw and calibrated curves against perfect calibration"
                    buildConfig={(t) => ({
                      type: 'line',
                      data: {
                        labels: ILLUSTRATIVE_CALIBRATION.bins.map((b) => b.toFixed(2)),
                        datasets: [
                          {
                            label: 'Ideal (y = x)',
                            data: ILLUSTRATIVE_CALIBRATION.perfect,
                            borderColor: t.textMuted,
                            borderDash: [5, 5],
                            borderWidth: 1.5,
                            pointRadius: 0,
                            fill: false,
                          },
                          {
                            label: 'Uncalibrated Model',
                            data: ILLUSTRATIVE_CALIBRATION.uncalibrated,
                            borderColor: t.rose,
                            backgroundColor: 'transparent',
                            borderWidth: 1.75,
                            pointRadius: 3,
                            pointBackgroundColor: t.rose,
                            tension: 0.2,
                          },
                          {
                            label: 'Calibrated Estimate',
                            data: ILLUSTRATIVE_CALIBRATION.calibrated,
                            borderColor: t.blue,
                            backgroundColor: t.blueSoft,
                            borderWidth: 2.5,
                            pointRadius: 3.5,
                            pointBackgroundColor: t.blue,
                            tension: 0.15,
                            fill: false,
                          },
                        ],
                      },
                      options: {
                        interaction: { mode: 'index', intersect: false },
                        plugins: {
                          legend: { position: 'bottom' },
                        },
                        scales: {
                          x: {
                            title: {
                              display: true,
                              text: 'Mean Predicted Probability',
                              color: t.textMuted,
                              font: { family: "'JetBrains Mono', monospace", size: 11 },
                            },
                            grid: { color: t.grid },
                            ticks: {
                              color: t.textMuted,
                              font: { family: "'JetBrains Mono', monospace", size: 10.5 },
                            },
                          },
                          y: {
                            min: 0,
                            max: 1,
                            title: {
                              display: true,
                              text: 'Observed Delay Rate',
                              color: t.textMuted,
                              font: { family: "'JetBrains Mono', monospace", size: 11 },
                            },
                            grid: { color: t.grid },
                            ticks: {
                              color: t.textMuted,
                              stepSize: 0.2,
                              font: { family: "'JetBrains Mono', monospace", size: 10.5 },
                            },
                          },
                        },
                      },
                    })}
                  />
                </div>

                <p
                  className="text-[11.5px] mt-4 pt-3 border-t leading-[1.5]"
                  style={{ color: 'var(--text-muted)', borderColor: 'var(--border-subtle)' }}
                >
                  Conceptual curve illustrating how calibration draws predicted probabilities toward the
                  diagonal. Live evaluation metrics appear inside the Dashboard when FastAPI is running.
                </p>
              </div>

              {/* Statistical concept directory */}
              <div className="lg:col-span-6 grid sm:grid-cols-2 gap-4">
                {STATS_CONCEPTS.map((item) => (
                  <div
                    key={item.tag}
                    className="p-5 rounded-[10px] border flex flex-col justify-between"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                  >
                    <div>
                      <span
                        className="font-mono-data text-[10.5px] font-medium uppercase tracking-[0.06em]"
                        style={{ color: 'var(--brand-blue-accent)' }}
                      >
                        {item.tag}
                      </span>
                      <h3 className="text-[15px] font-bold mt-1 mb-2">{item.title}</h3>
                      <p className="text-[13px] leading-[1.6]" style={{ color: 'var(--text-secondary)' }}>
                        {item.body}
                      </p>
                    </div>
                    <div
                      className="font-mono-data text-[11.5px] mt-4 px-2.5 py-1.5 rounded-[5px] border"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {item.formula}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA Strip — Restrained Carbon Ink band */}
        <section
          className="py-14 sm:py-16 border-b"
          style={{
            backgroundColor: '#0F172A',
            borderColor: '#1E293B',
            color: '#F8FAFC',
          }}
        >
          <div className="max-w-[1180px] mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-7">
            <div className="max-w-[560px]">
              <p className="font-mono-data text-[11.5px] uppercase tracking-[0.08em] mb-2" style={{ color: '#C4F013' }}>
                Seller Analytics Platform
              </p>
              <h2 className="text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] leading-[1.18] mb-2.5 text-white">
                Evaluate shipment delay risk before orders leave the shelf.
              </h2>
              <p className="text-[14.5px] leading-[1.6]" style={{ color: '#94A3B8' }}>
                Create a workspace account to score individual orders, analyze historical modes and
                regions, submit batch uploads, and examine model calibration.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate(isSignedIn ? 'dashboard' : 'register')}
                className="pg-btn pg-btn-lime h-11 px-5 text-[14px] font-bold"
              >
                {isSignedIn ? 'Open Dashboard' : 'Get Started'}
                <ArrowRight size={15} strokeWidth={2.2} />
              </button>
              {!isSignedIn && (
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="pg-btn h-11 px-5 text-[14px] font-semibold"
                  style={{
                    backgroundColor: 'transparent',
                    color: '#F8FAFC',
                    borderColor: '#334155',
                  }}
                >
                  Login
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Full site footer: brand + social icons, quick links, account & dashboard shortcuts */}
      <footer
        className="border-t pt-12 pb-7"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8">
          <div
            className="grid gap-10 sm:grid-cols-2 md:grid-cols-12 pb-9 border-b"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            {/* Brand + social */}
            <div className="md:col-span-5">
              <BrandLogo size="sm" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
              <p className="text-[13px] mt-3 max-w-[340px] leading-[1.6]" style={{ color: 'var(--text-muted)' }}>
                Probabilistic e-commerce delivery delay prediction and seller analytics. Built as a
                university Probability &amp; Statistics project on historical shipping records.
              </p>
              <div className="mt-5">
                <SocialIcons />
              </div>
            </div>

            {/* Quick links */}
            <div className="md:col-span-2">
              <h4 className="pg-footer-heading">Quick Links</h4>
              <a href="#approach" className="pg-footer-link">Methodology</a>
              <a href="#features" className="pg-footer-link">Features</a>
              <a href="#workflow" className="pg-footer-link">How It Works</a>
              <a href="#statistics" className="pg-footer-link">Statistics</a>
              <button type="button" className="pg-footer-link" onClick={() => onNavigate('team')}>
                Team
              </button>
              <button type="button" className="pg-footer-link" onClick={() => onNavigate('playground')}>
                Playground
              </button>
            </div>

            {/* Account */}
            <div className="md:col-span-2">
              <h4 className="pg-footer-heading">Account</h4>
              {isSignedIn ? (
                <button type="button" className="pg-footer-link" onClick={() => onNavigate('dashboard')}>
                  Dashboard
                </button>
              ) : (
                <>
                  <button type="button" className="pg-footer-link" onClick={() => onNavigate('login')}>
                    Login
                  </button>
                  <button
                    type="button"
                    className="pg-footer-link font-semibold"
                    style={{ color: 'var(--brand-blue-accent)' }}
                    onClick={() => onNavigate('register')}
                  >
                    Create Account
                  </button>
                </>
              )}
              <button type="button" className="pg-footer-link" onClick={() => onNavigate('landing')}>
                Back to Top
              </button>
            </div>

            {/* Dashboard shortcuts */}
            <div className="md:col-span-3">
              <h4 className="pg-footer-heading">Analytics</h4>
              {[
                'Individual Prediction',
                'Seller Insights',
                'Batch Analysis',
                'Model Performance',
              ].map((label) => (
                <button
                  key={label}
                  type="button"
                  className="pg-footer-link"
                  onClick={() => onNavigate(isSignedIn ? 'dashboard' : 'login')}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px]" style={{ color: 'var(--text-muted)' }}>
            <span>© {new Date().getFullYear()} ParcelGoo · All Rights Reserved</span>
              {/* <span className="inline-flex items-center gap-2 font-mono-data text-[11px]">
                <span className="w-2.5 h-2.5 rounded-[2px]" style={{ backgroundColor: '#1565D8' }} title="Primary Blue #1565D8" />
                <span className="w-2.5 h-2.5 rounded-[2px] border" style={{ backgroundColor: '#0F172A', borderColor: 'var(--border-strong)' }} title="Carbon Ink #0F172A" />
                <span className="w-2.5 h-2.5 rounded-[2px]" style={{ backgroundColor: '#C4F013' }} title="Volt Lime #C4F013" />
                <span className="ml-0.5">ParcelGoo Design System</span>
              </span> */}
          </div>
        </div>
      </footer>
    </div>
  );
};
