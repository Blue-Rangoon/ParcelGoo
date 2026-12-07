import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { SocialIcons } from '../components/SocialIcons';
import { ThemeToggle } from '../context/ThemeContext';
import type { AppRoute } from './LandingPage';
import './TeamPage.css';

interface TeamMember {
  name: string;
  role: string;
  image: string;
  social: {
    linkedin: string;
    github: string;
    gmail: string;
    instagram: string;
  };
}

const TEAM: TeamMember[] = [
  {
    name: 'Sadia Shoaib',
    role: 'Lead ML Engineer',
    image:
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTqY45ki02_20qZxFa4fLFz7gxY0nUUiEuNTKgFyX6k7ib_2Gek',
    social: {
      linkedin: 'https://linkedin.com/in/sadia-shoaib-/',
      gmail: 'mailto:sadiashoaib985@gmail.com',
      instagram: 'https://instagram.com/edits_by_sadia__/',
      github: 'https://github.com/sadia-shoaib/',
    },
  },
  {
    name: 'Saad Ali Rizvi',
    role: 'Frontend Designer',
    image:
      'https://images.assetsdelivery.com/compings_v2/gmast3r/gmast3r1411/gmast3r141100350.jpg',
    social: {
      linkedin: 'https://linkedin.com/in/saad-ali-rizvi/',
      gmail: 'mailto:saadalirizvi2@gmail.com',
      instagram: 'https://instagram.com/whoamisaad/',
      github: 'https://github.com/Blue-Rangoon/',
    },
  },
  {
    name: 'Laiba Idrees',
    role: 'Backend Engineer',
    image:
      'https://png.pngtree.com/png-vector/20220807/ourmid/pngtree-women-avatar-waring-hijab-png-image_6102780.png',
    social: {
      linkedin: 'https://linkedin.com/in/laiba-idrees-a14758319/',
      gmail: 'mailto:laibaidrees2006@gmail.com',
      instagram: 'https://instagram.com',
      github: 'https://github.com/laiba7826/',
    },
  },
  {
    name: 'Syed Anas Hasan',
    role: 'Research and Documentation',
    image:
      'https://thumbs.dreamstime.com/b/businessman-profile-icon-male-portrait-flat-design-vector-illustration-47075627.jpg',
    social: {
      linkedin: 'https://linkedin.com/in/anas19/',
      gmail: 'mailto:sanashasan1990@gmail.com',
      instagram: 'https://instagram.com',
      github: 'https://github.com/24fa-035-se-cell/',
    },
  },
];

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.5-3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.35.96.1-.75.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 2.87-.39c.97 0 1.95.13 2.87.39 2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.76.11 3.05.73.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.35.77 1.05.77 2.12 0 1.53-.01 2.76-.01 3.14 0 .3.2.67.8.55A10.52 10.52 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}

function BootstrapMailIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v.217l-8 4.8-8-4.8zm0 1.383V12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V5.383l-7.555 4.533a1 1 0 0 1-1.03 0z" />
    </svg>
  );
}

interface TeamPageProps {
  onNavigate: (route: AppRoute) => void;
  isSignedIn: boolean;
}

export function TeamPage({ onNavigate, isSignedIn }: TeamPageProps) {
  const navigateToLandingSection = (sectionId: string) => {
    onNavigate('landing');
    window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  return (
    <div className="team-page">
      <header className="team-header">
        <div className="team-header-inner">
          <BrandLogo onClick={() => onNavigate('landing')} />
          <div className="team-header-actions">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="pg-btn pg-btn-lime px-3.5 h-9"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Home
            </button>
          </div>
        </div>
      </header>

      <main className="team-main">
        <h1 className="team-heading">Meet The Devs</h1>
        <div className="team-grid">
          {TEAM.map((member) => (
            <article className="our-team" key={member.name}>
              <div className="picture">
                <img src={member.image} alt={member.name} />
              </div>
              <div className="team-content">
                <h2 className="name">{member.name}</h2>
                <span className="title">{member.role}</span>
              </div>
              <ul className="social" aria-label={`${member.name} social links`}>
                <li>
                  <a
                    href={member.social.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${member.name} on GitHub`}
                    title="GitHub"
                  >
                    <GitHubIcon />
                  </a>
                </li>
                <li>
                  <a
                    href={member.social.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${member.name} on LinkedIn`}
                    title="LinkedIn"
                  >
                    <LinkedInIcon />
                  </a>
                </li>
                <li>
                  <a href={member.social.gmail} aria-label={`Email ${member.name}`} title="Email">
                    <BootstrapMailIcon />
                  </a>
                </li>
                <li>
                  <a
                    href={member.social.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${member.name} on Instagram`}
                    title="Instagram"
                  >
                    <InstagramIcon />
                  </a>
                </li>
              </ul>
            </article>
          ))}
        </div>
      </main>

      <footer
        className="team-footer"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="team-footer-inner">
          <div className="team-footer-grid">
            <div className="team-footer-brand">
              <BrandLogo size="sm" onClick={() => onNavigate('landing')} />
              <p>
                Probabilistic e-commerce delivery delay prediction and seller analytics. Built as a
                university Probability &amp; Statistics project on historical shipping records.
              </p>
              <SocialIcons className="mt-5" />
            </div>

            <div>
              <h2 className="pg-footer-heading">Quick Links</h2>
              <button type="button" className="pg-footer-link" onClick={() => navigateToLandingSection('approach')}>
                Methodology
              </button>
              <button type="button" className="pg-footer-link" onClick={() => navigateToLandingSection('features')}>
                Features
              </button>
              <button type="button" className="pg-footer-link" onClick={() => navigateToLandingSection('workflow')}>
                How It Works
              </button>
              <button type="button" className="pg-footer-link" onClick={() => navigateToLandingSection('statistics')}>
                Statistics
              </button>
              <button type="button" className="pg-footer-link" onClick={() => onNavigate('team')}>
                Team
              </button>
              <button type="button" className="pg-footer-link" onClick={() => onNavigate('playground')}>
                Playground
              </button>
            </div>

            <div>
              <h2 className="pg-footer-heading">Account</h2>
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
              <button
                type="button"
                className="pg-footer-link"
                onClick={() => {
                  onNavigate('landing');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Back to Top
              </button>
            </div>

            <div>
              <h2 className="pg-footer-heading">Analytics</h2>
              {['Individual Prediction', 'Seller Insights', 'Batch Analysis', 'Model Performance'].map(
                (label) => (
                  <button
                    key={label}
                    type="button"
                    className="pg-footer-link"
                    onClick={() => onNavigate(isSignedIn ? 'dashboard' : 'login')}
                  >
                    {label}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="team-footer-bottom">
            <span>© {new Date().getFullYear()} ParcelGoo · All Rights Reserved</span>
            {/* <span className="team-footer-palette">
              <span title="Primary Blue #1565D8" style={{ backgroundColor: '#1565D8' }} />
              <span
                title="Carbon Ink #0F172A"
                style={{ backgroundColor: '#0F172A', borderColor: 'var(--border-strong)' }}
              />
              <span title="Volt Lime #C4F013" style={{ backgroundColor: '#C4F013' }} />
              <span>ParcelGoo Design System</span>
            </span> */}
          </div>
        </div>
      </footer>
    </div>
  );
}
