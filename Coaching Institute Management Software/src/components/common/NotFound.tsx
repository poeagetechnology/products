import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@/components/common/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--primary)]/12 text-[var(--primary)]">
        <Compass className="h-7 w-7" />
      </div>
      <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">Page not found</h1>
      <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">
        The route you opened does not exist in Poeage EduCoach360. Return to the main dashboard to continue.
      </p>
      <Link to="/dashboard" className="mt-5">
        <Button>Back to Dashboard</Button>
      </Link>
    </div>
  );
}
