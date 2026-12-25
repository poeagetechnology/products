import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export const NotFoundPage: React.FC = () => (
  <div className="flex min-h-[55vh] flex-col items-center justify-center text-center p-6">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface text-primary">
      <Compass className="h-6 w-6" />
    </div>
    <h1 className="font-heading text-2xl font-semibold text-foreground">Page Not Found</h1>
    <p className="mt-1 max-w-md text-xs text-muted-foreground">
      The requested hospital ERP route does not exist or may have moved.
    </p>
    <Button asChild size="sm" className="mt-4">
      <Link to="/">Return to Command Dashboard</Link>
    </Button>
  </div>
);
