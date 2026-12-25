import React from 'react';
import {
  ADULT_LOWER_LEFT, ADULT_LOWER_RIGHT, ADULT_UPPER_LEFT, ADULT_UPPER_RIGHT,
  PRIMARY_LOWER_LEFT, PRIMARY_LOWER_RIGHT, PRIMARY_UPPER_LEFT, PRIMARY_UPPER_RIGHT,
  TOOTH_STATUS_META, getToothMeta,
} from '@/config/dental';
import type { ToothRecord, ToothStatusLabel } from '@/types/models';
import { cn } from '@/utils/cn';

interface ToothButtonProps {
  fdi: number;
  record?: ToothRecord;
  selected: boolean;
  onSelect: (fdi: number) => void;
  compact?: boolean;
}

const ToothSVG: React.FC<{ status: ToothStatusLabel; shortType: string; isUpper: boolean }> = ({
  status,
  shortType,
  isUpper,
}) => {
  const meta = TOOTH_STATUS_META[status];
  const fill = status === 'Not Recorded' ? 'var(--color-tooth-base)' : meta.bg;
  const stroke = status === 'Not Recorded' ? '#94A3B8' : meta.border;

  const isMolar = shortType === 'molar';
  const isMissing = status === 'Missing Tooth Recorded';
  const isExtraction = status === 'Extraction Recorded';

  return (
    <svg viewBox="0 0 40 48" className="h-11 w-9 shrink-0" aria-hidden="true">
      <g opacity={isMissing ? 0.35 : 1}>
        {isMolar ? (
          <path
            d={
              isUpper
                ? 'M10 18 C7 8, 12 4, 15 11 C17 6, 23 6, 25 11 C28 4, 33 8, 30 18 L32 32 C32 40, 26 43, 20 41 C14 43, 8 40, 8 32 Z'
                : 'M8 16 C8 8, 14 5, 20 7 C26 5, 32 8, 32 16 L30 30 C33 40, 28 44, 24 36 C21 41, 19 41, 16 36 C12 44, 7 40, 10 30 Z'
            }
            fill={fill}
            stroke={stroke}
            strokeWidth="2"
          />
        ) : shortType === 'premolar' ? (
          <path
            d={
              isUpper
                ? 'M13 18 C11 7, 16 5, 20 12 C24 5, 29 7, 27 18 L29 31 C29 39, 24 42, 20 41 C16 42, 11 39, 11 31 Z'
                : 'M11 17 C11 9, 16 6, 20 7 C24 6, 29 9, 29 17 L27 30 C29 41, 24 43, 20 36 C16 43, 11 41, 13 30 Z'
            }
            fill={fill}
            stroke={stroke}
            strokeWidth="2"
          />
        ) : (
          <path
            d={
              isUpper
                ? 'M14 19 C14 7, 18 4, 20 4 C22 4, 26 7, 26 19 L28 33 C28 40, 24 42, 20 42 C16 42, 12 40, 12 33 Z'
                : 'M12 15 C12 8, 16 6, 20 6 C24 6, 28 8, 28 15 L26 29 C26 41, 22 44, 20 44 C18 44, 14 41, 14 29 Z'
            }
            fill={fill}
            stroke={stroke}
            strokeWidth="2"
          />
        )}
        {/* Implant screw hint */}
        {status === 'Implant Recorded' && (
          <g stroke={meta.color} strokeWidth="2">
            <line x1="16" y1="14" x2="24" y2="14" />
            <line x1="16" y1="19" x2="24" y2="19" />
            <line x1="17" y1="24" x2="23" y2="24" />
          </g>
        )}
        {/* Crown ring hint */}
        {status === 'Crown Recorded' && (
          <circle cx="20" cy={isUpper ? 31 : 17} r="4.5" fill="none" stroke={meta.color} strokeWidth="2" />
        )}
      </g>
      {(isMissing || isExtraction) && (
        <g stroke={isExtraction ? '#C24155' : '#64748B'} strokeWidth="2.5" strokeLinecap="round">
          <line x1="10" y1="12" x2="30" y2="36" />
          <line x1="30" y1="12" x2="10" y2="36" />
        </g>
      )}
    </svg>
  );
};

const ToothButton: React.FC<ToothButtonProps> = ({ fdi, record, selected, onSelect, compact }) => {
  const meta = getToothMeta(fdi);
  if (!meta) return null;
  const status = record?.statusLabel || 'Not Recorded';
  const statusMeta = TOOTH_STATUS_META[status];
  const isUpper = meta.arch === 'upper';

  return (
    <button
      type="button"
      onClick={() => onSelect(fdi)}
      aria-label={`Tooth FDI ${fdi}, ${meta.name}, ${status}`}
      aria-pressed={selected}
      className={cn(
        'group flex flex-col items-center rounded-lg border px-1 py-1.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        compact ? 'min-w-[40px]' : 'min-w-[46px]',
        selected
          ? 'border-primary bg-sidebar-active shadow-sm ring-1 ring-primary'
          : 'border-transparent hover:border-border hover:bg-surface-secondary/70'
      )}
    >
      {isUpper && (
        <span className={cn('text-[11px] font-bold tabular-nums', selected ? 'text-primary' : 'text-text-secondary')}>
          {fdi}
        </span>
      )}
      <ToothSVG status={status} shortType={meta.shortType} isUpper={isUpper} />
      {!isUpper && (
        <span className={cn('text-[11px] font-bold tabular-nums', selected ? 'text-primary' : 'text-text-secondary')}>
          {fdi}
        </span>
      )}
      <span
        className="mt-0.5 h-1.5 w-5 rounded-full"
        style={{ backgroundColor: status === 'Not Recorded' ? 'transparent' : statusMeta.color }}
        title={status}
      />
    </button>
  );
};

export interface InteractiveOdontogramProps {
  dentition: 'adult' | 'primary' | 'mixed';
  toothRecords: ToothRecord[];
  selectedTooth: number | null;
  onSelectTooth: (fdi: number) => void;
}

export const InteractiveOdontogram: React.FC<InteractiveOdontogramProps> = ({
  dentition,
  toothRecords,
  selectedTooth,
  onSelectTooth,
}) => {
  const latestByTooth = new Map<number, ToothRecord>();
  for (const r of toothRecords) {
    latestByTooth.set(r.toothNumber, r);
  }

  const showAdult = dentition === 'adult' || dentition === 'mixed';
  const showPrimary = dentition === 'primary' || dentition === 'mixed';

  return (
    <div className="space-y-4 overflow-x-auto pb-2">
      <div className="min-w-[760px] space-y-4 rounded-xl border border-border bg-surface-secondary/35 p-4">
        {/* Upper Arch */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-2 text-[11px] font-bold uppercase tracking-wider text-text-muted">
            <span>Upper Right (Q{dentition === 'primary' ? '5' : '1'})</span>
            <span className="text-primary">Upper Arch — Maxillary</span>
            <span>Upper Left (Q{dentition === 'primary' ? '6' : '2'})</span>
          </div>
          {showAdult && (
            <div className="flex items-center justify-center gap-0.5">
              {ADULT_UPPER_RIGHT.map((fdi) => (
                <ToothButton key={fdi} fdi={fdi} record={latestByTooth.get(fdi)} selected={selectedTooth === fdi} onSelect={onSelectTooth} />
              ))}
              <div className="mx-2 h-14 w-px bg-border" aria-hidden="true" />
              {ADULT_UPPER_LEFT.map((fdi) => (
                <ToothButton key={fdi} fdi={fdi} record={latestByTooth.get(fdi)} selected={selectedTooth === fdi} onSelect={onSelectTooth} />
              ))}
            </div>
          )}
          {showPrimary && (
            <div className="flex items-center justify-center gap-0.5 pt-1">
              {PRIMARY_UPPER_RIGHT.map((fdi) => (
                <ToothButton key={fdi} fdi={fdi} record={latestByTooth.get(fdi)} selected={selectedTooth === fdi} onSelect={onSelectTooth} compact />
              ))}
              <div className="mx-2 h-12 w-px bg-border" aria-hidden="true" />
              {PRIMARY_UPPER_LEFT.map((fdi) => (
                <ToothButton key={fdi} fdi={fdi} record={latestByTooth.get(fdi)} selected={selectedTooth === fdi} onSelect={onSelectTooth} compact />
              ))}
            </div>
          )}
        </div>

        {/* Midline divider */}
        <div className="flex items-center gap-3 px-2">
          <div className="h-px flex-1 bg-border" />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">FDI Occlusal Plane</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {/* Lower Arch */}
        <div className="space-y-1.5">
          {showPrimary && (
            <div className="flex items-center justify-center gap-0.5 pb-1">
              {PRIMARY_LOWER_RIGHT.map((fdi) => (
                <ToothButton key={fdi} fdi={fdi} record={latestByTooth.get(fdi)} selected={selectedTooth === fdi} onSelect={onSelectTooth} compact />
              ))}
              <div className="mx-2 h-12 w-px bg-border" aria-hidden="true" />
              {PRIMARY_LOWER_LEFT.map((fdi) => (
                <ToothButton key={fdi} fdi={fdi} record={latestByTooth.get(fdi)} selected={selectedTooth === fdi} onSelect={onSelectTooth} compact />
              ))}
            </div>
          )}
          {showAdult && (
            <div className="flex items-center justify-center gap-0.5">
              {ADULT_LOWER_RIGHT.map((fdi) => (
                <ToothButton key={fdi} fdi={fdi} record={latestByTooth.get(fdi)} selected={selectedTooth === fdi} onSelect={onSelectTooth} />
              ))}
              <div className="mx-2 h-14 w-px bg-border" aria-hidden="true" />
              {ADULT_LOWER_LEFT.map((fdi) => (
                <ToothButton key={fdi} fdi={fdi} record={latestByTooth.get(fdi)} selected={selectedTooth === fdi} onSelect={onSelectTooth} />
              ))}
            </div>
          )}
          <div className="flex items-center justify-between px-2 text-[11px] font-bold uppercase tracking-wider text-text-muted">
            <span>Lower Right (Q{dentition === 'primary' ? '8' : '4'})</span>
            <span className="text-primary">Lower Arch — Mandibular</span>
            <span>Lower Left (Q{dentition === 'primary' ? '7' : '3'})</span>
          </div>
        </div>
      </div>

      {/* Status Legend */}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(TOOTH_STATUS_META) as ToothStatusLabel[]).map((st) => (
          <div key={st} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] text-text-secondary">
            <span className="h-2.5 w-2.5 rounded-full border" style={{ backgroundColor: TOOTH_STATUS_META[st].bg, borderColor: TOOTH_STATUS_META[st].border }} />
            <span>{st}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
