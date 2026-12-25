import React from 'react';
import { ExternalLink, ShieldAlert } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { DeveloperCredit } from '@/components/branding/DeveloperCredit';
import { PageHeader } from '@/components/common/PageHeader';

export function AboutPage() {
  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader title={`About ${BRAND.shortName}`} subtitle={BRAND.fullName} />

      <div className="rounded-[10px] border border-border bg-surface p-6 shadow-subtle flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <BrandLogo size="lg" />
        <div className="space-y-1">
          <h2 className="font-heading text-2xl font-bold text-foreground">{BRAND.fullName}</h2>
          <p className="text-[14px] text-primary dark:text-[#A7CD72] font-medium">{BRAND.productTagline}</p>
          <p className="text-[12px] text-text-muted">Version {BRAND.version} · Frontend-Only Demonstration Edition</p>
          <div className="pt-1 flex items-center gap-4 flex-wrap">
            <DeveloperCredit />
            <a
              href={BRAND.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
            >
              Visit {BRAND.companyName} <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      <div className="rounded-[8px] border border-amber/40 bg-warm p-5 space-y-2 text-[13px] text-[#5C3D00] dark:text-[#F4BE4F]">
        <div className="flex items-center gap-2 font-heading text-base font-bold">
          <ShieldAlert className="h-5 w-5" />
          Demonstration Environment Notice
        </div>
        <ul className="list-disc pl-5 space-y-1">
          <li>All customers, farms, machinery models, specifications, prices, and transactions are fictional demonstration data.</li>
          <li>Records persist locally inside your browser using IndexedDB (Dexie.js). Do not store real confidential or sensitive personal documents.</li>
          <li>No backend server, REST API, live machinery telematics, GPS tracking, bank/lender integration, or government subsidy portal exists.</li>
          <li>Operating-hour readings are manually entered. Pre-delivery inspection and service records do not certify safe machinery operation.</li>
          <li>Role permissions are simulated on the frontend for demonstration purposes only.</li>
        </ul>
      </div>

      <div className="rounded-[8px] border border-border bg-surface p-5 text-[13px] space-y-2">
        <h3 className="font-heading text-lg font-bold">Technology Stack</h3>
        <p className="text-text-secondary">
          Built with React 18, TypeScript (strict mode), Vite, Tailwind CSS, Radix UI, Lucide Icons, React Router, Recharts, Zustand, Dexie.js (IndexedDB), TanStack Table, jsPDF + AutoTable, ExcelJS, JsBarcode, date-fns, and Sonner notifications.
        </p>
      </div>
    </div>
  );
}
