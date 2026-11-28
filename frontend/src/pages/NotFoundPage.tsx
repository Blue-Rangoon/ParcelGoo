import { ArrowLeft } from 'lucide-react';
import './NotFoundPage.css';

interface NotFoundPageProps {
  onGoHome: () => void;
}

export function NotFoundPage({ onGoHome }: NotFoundPageProps) {
  return (
    <main className="not-found-page" aria-labelledby="not-found-title">
      <div className="not-found-content">
        <section className="not-found-copy">
          <p className="not-found-code">Error 404</p>
          <h1 id="not-found-title">Hey Buddy</h1>
          <p className="not-found-message">
            We can&apos;t seem to find the page
            <br className="not-found-desktop-break" /> you are looking for.
          </p>
          <button type="button" className="not-found-home" onClick={onGoHome}>
            <ArrowLeft size={18} aria-hidden="true" />
            Go Home
          </button>
        </section>

        <div className="not-found-illustration">
          <img src="/404-ghost.png" alt="" />
        </div>
      </div>
    </main>
  );
}
