import {
  Boxes,
  Building2,
  Camera,
  ClipboardCheck,
  ClipboardList,
  HardHat,
  IndianRupee,
  Ruler,
  ShieldAlert,
  Truck,
  UserPlus,
  AlertTriangle,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../../stores/appStore';
import { Modal } from '../ui/Modal';

const QUICK_ACTIONS = [
  { label: 'New Construction Site', path: '/sites', icon: Building2, tone: 'text-teal-600' },
  { label: 'Add Labour Worker', path: '/labour', icon: UserPlus, tone: 'text-orange-600' },
  { label: 'Mark Daily Attendance', path: '/labour/attendance', icon: ClipboardCheck, tone: 'text-emerald-600' },
  { label: 'Allocate Labour Crew', path: '/labour/allocation', icon: HardHat, tone: 'text-sky-600' },
  { label: 'Daily Progress Report', path: '/progress/daily-reports', icon: ClipboardList, tone: 'text-teal-600' },
  { label: 'Request Materials', path: '/materials/requests', icon: Boxes, tone: 'text-amber-600' },
  { label: 'Goods Receipt (GRN)', path: '/materials/receipts', icon: Truck, tone: 'text-sky-600' },
  { label: 'Issue Materials', path: '/materials/issues', icon: Boxes, tone: 'text-orange-600' },
  { label: 'Add Measurement (MB)', path: '/progress/measurements', icon: Ruler, tone: 'text-indigo-600' },
  { label: 'Record Site Expense', path: '/finance/expenses', icon: IndianRupee, tone: 'text-emerald-600' },
  { label: 'Report Site Issue', path: '/progress/issues', icon: AlertTriangle, tone: 'text-red-600' },
  { label: 'Safety Observation', path: '/safety/observations', icon: ShieldAlert, tone: 'text-amber-600' },
  { label: 'Site Photographs', path: '/progress/photos', icon: Camera, tone: 'text-teal-600' },
];

export function QuickCreateModal() {
  const open = useAppStore((s) => s.quickCreateOpen);
  const setOpen = useAppStore((s) => s.setQuickCreateOpen);
  const navigate = useNavigate();

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Quick Operational Action"
      subtitle="Jump directly to any daily site workflow."
      size="md"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {QUICK_ACTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.path + item.label}
              type="button"
              onClick={() => {
                navigate(item.path);
                setOpen(false);
              }}
              className="flex items-center gap-2.5 rounded-lg border border-border bg-surface p-2.5 text-left hover:border-primary/40 hover:bg-surface-muted/60 transition-colors"
            >
              <div className="rounded-md bg-surface-muted p-2 shrink-0">
                <Icon className={`h-4 w-4 ${item.tone}`} />
              </div>
              <span className="text-xs font-medium text-text">{item.label}</span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
