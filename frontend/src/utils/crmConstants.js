export const CONTACT_SOURCES = [
  'Website',
  'Referral',
  'LinkedIn',
  'Cold Call',
  'Advertisement',
  'Other',
];

export const LEAD_STAGES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Won',
  'Lost',
];

export const STAGE_COLORS = {
  New: 'secondary',
  Contacted: 'info',
  Qualified: 'primary',
  Proposal: 'warning',
  Won: 'success',
  Lost: 'danger',
};

export const PRIORITY_COLORS = {
  low: 'secondary',
  medium: 'warning',
  high: 'danger',
};

export const TASK_TYPES = ['Call', 'Meeting', 'Email', 'Follow-up', 'Demo'];

export const TASK_STATUSES = [
  { value: 'pending', label: 'Pending', badge: 'warning' },
  { value: 'in_progress', label: 'In Progress', badge: 'info' },
  { value: 'completed', label: 'Completed', badge: 'success' },
];

export function formatCurrency(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}
