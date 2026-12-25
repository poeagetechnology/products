import React from 'react';
import { ExternalLink, ShieldAlert } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { Card, PageHeader } from '@/components/ui/primitives';

export const AboutPage: React.FC = () => (
  <div className="space-y-5 max-w-4xl">
    <PageHeader title="Help & About Software" description="Product identity, architecture notes and demonstration disclaimers." />

    <Card className="p-6 flex flex-col sm:flex-row items-center gap-6">
      <img
        src={BRAND.logoLocal}
        onError={(e) => { (e.currentTarget as HTMLImageElement).src = BRAND.logoRemote; }}
        alt="Poeage Logo"
        className="h-24 w-auto object-contain rounded-lg border border-border bg-white p-2"
      />
      <div className="text-center sm:text-left">
        <h2 className="text-xl font-bold text-primary">{BRAND.fullName}</h2>
        <p className="text-sm font-medium text-gold mt-0.5">{BRAND.tagline}</p>
        <p className="text-xs text-foreground-secondary mt-2">
          Powered by{' '}
          <a href={BRAND.website} target="_blank" rel="noopener noreferrer" className="text-primary font-semibold hover:underline inline-flex items-center gap-1">
            {BRAND.company} <ExternalLink className="w-3 h-3" />
          </a>{' '}
          — {BRAND.companyTagline}
        </p>
        <p className="text-[11px] text-muted mt-1">Currency: INR (₹) • Time Zone: Asia/Kolkata • Date Format: DD/MM/YYYY</p>
      </div>
    </Card>

    <Card className="p-6 space-y-3">
      <h3 className="text-base font-bold flex items-center gap-2 text-warning">
        <ShieldAlert className="w-5 h-5" /> Demonstration Environment Disclosures
      </h3>
      <ul className="list-disc pl-5 text-sm text-foreground-secondary space-y-1.5">
        <li>All data is fictional and stored exclusively inside this browser&apos;s IndexedDB storage.</li>
        <li>No backend server, external database, SMS/email/WhatsApp gateway, or real payment processor is connected.</li>
        <li>Clearing browser storage removes local changes; data does not synchronize across devices.</li>
        <li>Demo user roles simulate workflow permissions for demonstration and are not production authentication.</li>
        <li>Generated PDF receipts, quotations, agreements and tax calculations are illustrative only and not legally binding or statutory compliance filings.</li>
        <li>Special-date / Muhurtham entries are manually configured fictional demonstration dates, not religiously authoritative calendar guidance.</li>
      </ul>
    </Card>
  </div>
);
