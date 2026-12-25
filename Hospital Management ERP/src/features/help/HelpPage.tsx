import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/FormControls';
import { PageHeader } from '@/components/shared/StateViews';

export const HelpPage: React.FC = () => (
  <div className="space-y-4 max-w-4xl">
    <PageHeader
      title="Help & Demonstration User Guide"
      description="Quick walkthrough of interconnected administrative workflows inside Poeage Hospital Management ERP."
    />

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
      <Card>
        <CardHeader><CardTitle>Workflow A: Outpatient Journey</CardTitle></CardHeader>
        <CardContent className="space-y-1.5 text-muted-foreground">
          <p>1. Register a fictional patient under <strong>Patient Registration</strong>.</p>
          <p>2. Book an appointment slot in <strong>Appointments</strong> (blocks overlaps & leave).</p>
          <p>3. Click <strong>Check In</strong> to generate an OPD queue token & encounter.</p>
          <p>4. Open the OPD Workspace to record manual notes, Lab requests, or Demo Prescriptions.</p>
          <p>5. Issue the linked invoice and record simulated partial or full payments.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Workflow B: Inpatient & Bed Turnover</CardTitle></CardHeader>
        <CardContent className="space-y-1.5 text-muted-foreground">
          <p>1. Admit a patient to an Available bed via <strong>Admission Management</strong> or <strong>Bed Map</strong>.</p>
          <p>2. Perform atomic bed transfers (previous bed moves to Cleaning).</p>
          <p>3. Record discharge from the Admission Workspace — room charges finalize automatically and a Housekeeping task is created.</p>
          <p>4. Complete the Housekeeping task to return the bed to Available.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Workflow C: Pharmacy & Procurement</CardTitle></CardHeader>
        <CardContent className="space-y-1.5 text-muted-foreground">
          <p>1. Receive Purchase Orders partially or fully via <strong>Purchase Orders</strong> (updates stock & batches).</p>
          <p>2. Fulfil recorded prescriptions in <strong>Pharmacy</strong> using non-expired FEFO batches.</p>
          <p>3. Process returns with explicit Restock or Quarantine decisions.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Data Persistence & Backup</CardTitle></CardHeader>
        <CardContent className="space-y-1.5 text-muted-foreground">
          <p>All records persist locally in browser IndexedDB via Dexie.js.</p>
          <p>Note: Browser site-data clearing or storage eviction removes local demonstration changes. Use <strong>Settings → Data Management</strong> to export/restore JSON backups or reset demo data.</p>
        </CardContent>
      </Card>
    </div>
  </div>
);
