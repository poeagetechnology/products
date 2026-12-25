import { BRAND } from '@/config/brand';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function AboutPage() {
  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title={`About ${BRAND.shortName}`}
        description={BRAND.fullName}
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'About' }]}
      />

      <Card>
        <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <BrandLogo size="lg" />
          <div className="space-y-1">
            <h2 className="font-heading text-xl font-semibold text-foreground">{BRAND.fullName}</h2>
            <p className="text-sm font-medium text-primary">{BRAND.tagline}</p>
            <p className="text-xs text-muted-foreground">Version {BRAND.version} • {BRAND.companyTagline}</p>
            <div className="pt-1"><DeveloperCredit /></div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Technology Stack</CardTitle></CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-1.5">
            <div>React 18 • Vite • TypeScript (Strict Mode)</div>
            <div>Tailwind CSS • Radix UI • Lucide Icons</div>
            <div>Dexie.js (IndexedDB) • Zustand • TanStack Table</div>
            <div>Recharts • jsPDF • ExcelJS • JsBarcode • Vitest</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Demonstration Scope &amp; Notice</CardTitle></CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1.5 leading-relaxed">
            <p>This is a frontend-only enterprise software demonstration powered entirely by local browser storage (IndexedDB).</p>
            <p>No backend server, external database, payment gateway, live inverter monitoring, utility portal, or government subsidy integration is connected.</p>
            <p>Solar energy estimates, financial savings, prices, and application statuses are fictional and illustrative only.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
