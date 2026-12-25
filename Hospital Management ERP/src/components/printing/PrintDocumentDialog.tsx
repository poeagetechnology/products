import React from 'react';
import { Printer } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { BrandLogo, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { useAppContext } from '@/hooks/useAppContext';

interface PrintDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  referenceNumber: string;
  watermarkText?: string;
  children: React.ReactNode;
}

export const PrintDocumentDialog: React.FC<PrintDocumentDialogProps> = ({
  open,
  onOpenChange,
  title,
  referenceNumber,
  watermarkText = 'DEMONSTRATION ONLY — FICTIONAL RECORDS — NOT FOR CLINICAL USE',
  children,
}) => {
  const { hospitalProfile } = useAppContext();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl" className="bg-white text-[#172B3A]">
        <DialogHeader className="no-print flex flex-row items-center justify-between border-b border-border pb-3">
          <div>
            <DialogTitle className="text-[#172B3A]">{title}</DialogTitle>
            <DialogDescription>
              A4 Print Preview — Reference {referenceNumber}
            </DialogDescription>
          </div>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print A4 Document
          </Button>
        </DialogHeader>

        <div className="relative rounded-lg border border-slate-200 bg-white p-6 text-[#172B3A]">
          <div
            aria-hidden="true"
            className="pointer-events-none mb-4 rounded border border-amber-300 bg-amber-50 px-3 py-1.5 text-center text-[11px] font-semibold tracking-wide text-amber-900"
          >
            {watermarkText}
          </div>

          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4 mb-5">
            <div className="flex items-center gap-3">
              <BrandLogo surface="light" />
              <div>
                <h2 className="font-heading text-lg font-bold text-[#102D40]">
                  {hospitalProfile?.name ?? 'Poeage Multispeciality Hospital — Demo'}
                </h2>
                <p className="text-xs text-slate-600">
                  {hospitalProfile?.address}, {hospitalProfile?.city}, {hospitalProfile?.state}
                </p>
                <p className="text-[11px] text-slate-500">
                  {hospitalProfile?.contactNumber} • {hospitalProfile?.email}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#087F8C]">
                {title}
              </p>
              <p className="font-mono text-sm font-bold text-[#172B3A] tabular-nums">
                {referenceNumber}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                Generated: {new Date().toLocaleString('en-IN')}
              </p>
            </div>
          </header>

          <div className="space-y-4 text-sm">{children}</div>

          <footer className="mt-8 border-t border-slate-200 pt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              Poeage Hospital Management ERP — Demonstration environment (fictional records only).
            </span>
            <PoweredByPoeage />
          </footer>
        </div>
      </DialogContent>
    </Dialog>
  );
};
