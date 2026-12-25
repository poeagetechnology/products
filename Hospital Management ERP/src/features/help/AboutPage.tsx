import React from 'react';
import { BrandLogo, DemoEnvironmentNotice, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/FormControls';
import { PageHeader } from '@/components/shared/StateViews';

export const AboutPage: React.FC = () => (
  <div className="space-y-4 max-w-3xl">
    <PageHeader
      title="About Poeage Hospital Management ERP"
      description="Product identity, developer attribution, and demonstration safety boundaries."
    />

    <Card>
      <CardContent className="pt-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <BrandLogo surface="light" className="h-14 max-w-[190px] p-2" />
        <div className="space-y-1">
          <h2 className="font-heading text-xl font-bold text-foreground">Poeage Hospital Management ERP</h2>
          <p className="text-sm font-medium text-primary">Connected Operations. Coordinated Care.</p>
          <p className="text-xs text-muted-foreground">
            Developed by <strong>Poeage</strong> — <em>Where Innovation Meets Excellence</em>
          </p>
          <p className="text-xs">
            Official Website:{' '}
            <a
              href="https://poeagetechnology.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary font-medium hover:underline"
            >
              https://poeagetechnology.com
            </a>
          </p>
          <p className="text-xs text-muted-foreground pt-1">
            Application Version: 1.0.0 (Static Demonstration Edition) • <PoweredByPoeage />
          </p>
        </div>
      </CardContent>
    </Card>

    <DemoEnvironmentNotice />

    <Card>
      <CardHeader><CardTitle>Demonstration Safety & Limitations</CardTitle></CardHeader>
      <CardContent className="space-y-2 text-xs text-muted-foreground">
        <p>• All patients, doctors, staff, clinical entries, pharmacy formulations, and financial transactions are fictional.</p>
        <p>• No backend server, external database, payment gateway, SMS/WhatsApp dispatch, or clinical device integration is connected.</p>
        <p>• Frontend role switching is simulated for demonstration convenience and is not production-grade authentication or security.</p>
        <p>• Does not provide automated diagnosis, clinical interpretation, medicine/dosage recommendations, or emergency triage decisions.</p>
        <p>• Does not claim production HIPAA, ABDM, DPDP, NABH, or statutory tax/payroll compliance.</p>
      </CardContent>
    </Card>
  </div>
);
