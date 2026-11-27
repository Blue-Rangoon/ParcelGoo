import { ArrowLeft } from 'lucide-react';

interface NotFoundPageProps {
  onGoHome: () => void;
}

export function NotFoundPage({ onGoHome }: NotFoundPageProps) {
  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-black">
      <img
        src="/404.gif"
        alt="404 error - page not found"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <button
        type="button"
        onClick={onGoHome}
        className="absolute left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-2 rounded-lg border border-lime-c20000 bg-blue-700 px-6 py-3 font-semibold text-white shadow-lg transition-colors hover:bg-lime-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        style={{ bottom: 'clamp(1rem, 6vh, 11rem)' }}
      >
        <ArrowLeft size={18} aria-hidden="true" />
        Go Back
      </button>
    </main>
  );
}
