import type { IdentifierType, ReportSource, ScamReport } from '../types/scam';

export const STORAGE_KEY = 'scambrake_reports';

export const SEED_REPORTS: ScamReport[] = [
  {
    id: 'seed-1',
    identifier: '+91 90000 11111',
    identifierType: 'phone',
    category: 'Fake TRAI / Digital Arrest',
    description:
      'Caller claims a parcel in your name has illegal items and demands money on video call to avoid arrest.',
    reportCount: 47,
    source: 'seed',
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'seed-2',
    identifier: 'sbi-kyc-update.in',
    identifierType: 'url',
    category: 'Bank KYC Phishing',
    description:
      'SMS says your SBI account will be blocked today unless you update KYC through this link.',
    reportCount: 112,
    source: 'seed',
    createdAt: '2026-12-01T10:30:00.000Z',
  },
  {
    id: 'seed-3',
    identifier: 'refund-upi@okaxis',
    identifierType: 'upi',
    category: 'UPI Collect Trap',
    description:
      'Fake refund; you are asked to approve a collect request, which takes money out of your account.',
    reportCount: 63,
    source: 'seed',
    createdAt: '2026-12-02T08:15:00.000Z',
  },
  {
    id: 'seed-4',
    identifier: '+91 80000 22222',
    identifierType: 'phone',
    category: 'Fake Courier / Customs Parcel',
    description:
      'Pretends to be a courier company asking for a small fee to release a held parcel.',
    reportCount: 29,
    source: 'seed',
    createdAt: '2026-12-02T14:20:00.000Z',
  },
  {
    id: 'seed-5',
    identifier: 'jio-recharge-offer.in',
    identifierType: 'url',
    category: 'Fake Offer / Lottery Link',
    description:
      'Promises free recharge or a prize if you click and enter bank details.',
    reportCount: 38,
    source: 'seed',
    createdAt: '2026-12-03T11:45:00.000Z',
  },
];

export function inferIdentifierType(raw: string): IdentifierType {
  const value = raw.trim().toLowerCase();
  if (value.includes('@') && !value.startsWith('http')) {
    return 'upi';
  }
  if (
    value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('www.') ||
    /[a-z0-9-]+\.[a-z]{2,}/i.test(value)
  ) {
    return 'url';
  }
  return 'phone';
}

export function normalizeIdentifier(raw: string, explicitType?: IdentifierType): string {
  let value = raw.trim().toLowerCase();
  if (!value) return '';

  const type = explicitType ?? inferIdentifierType(value);

  if (type === 'url') {
    value = value.replace(/^https?:\/\//, '').replace(/^www\./, '');
    const pathSplit = value.split(/[?#]/)[0];
    value = pathSplit.replace(/\/+$/, '');
  }

  // Strip spaces and dashes as specified
  value = value.replace(/[\s-]+/g, '');

  if (type === 'phone') {
    value = value.replace(/^\+91/, '');
    value = value.replace(/^0+/, '');
    if (value.length === 12 && value.startsWith('91')) {
      value = value.slice(2);
    }
  }

  return value;
}

function saveReports(reports: ScamReport[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getReports(): ScamReport[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveReports(SEED_REPORTS);
      return [...SEED_REPORTS];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      saveReports(SEED_REPORTS);
      return [...SEED_REPORTS];
    }
    return parsed as ScamReport[];
  } catch {
    saveReports(SEED_REPORTS);
    return [...SEED_REPORTS];
  }
}

export function findByIdentifier(
  query: string,
  reportsList?: ScamReport[]
): ScamReport | undefined {
  const trimmed = query.trim();
  if (!trimmed) return undefined;

  const list = reportsList ?? getReports();
  const inferred = inferIdentifierType(trimmed);
  const normalizedQuery = normalizeIdentifier(trimmed, inferred);
  if (!normalizedQuery) return undefined;

  return list.find((report) => {
    const normalizedStored = normalizeIdentifier(report.identifier, report.identifierType);
    return normalizedStored === normalizedQuery;
  });
}

export interface AddReportInput {
  identifier: string;
  identifierType?: IdentifierType;
  category: string;
  description: string;
  source: ReportSource;
}

export function addReport(input: AddReportInput): {
  reports: ScamReport[];
  record: ScamReport;
  incremented: boolean;
} {
  const reports = getReports();
  const type = input.identifierType ?? inferIdentifierType(input.identifier);
  const normalizedId = normalizeIdentifier(input.identifier, type);

  const existing = reports.find(
    (r) => normalizeIdentifier(r.identifier, r.identifierType) === normalizedId
  );

  if (existing) {
    const updatedReports = reports.map((r) =>
      r.id === existing.id ? { ...r, reportCount: r.reportCount + 1 } : r
    );
    saveReports(updatedReports);
    const updatedRecord = updatedReports.find((r) => r.id === existing.id) ?? existing;
    return { reports: updatedReports, record: updatedRecord, incremented: true };
  }

  const newRecord: ScamReport = {
    id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    identifier: normalizedId || input.identifier.trim().toLowerCase(),
    identifierType: type,
    category: input.category.trim() || 'Suspicious Activity',
    description: input.description.trim(),
    reportCount: 1,
    source: input.source,
    createdAt: new Date().toISOString(),
  };

  const updatedReports = [newRecord, ...reports];
  saveReports(updatedReports);
  return { reports: updatedReports, record: newRecord, incremented: false };
}

export function incrementReport(identifierOrId: string): {
  reports: ScamReport[];
  record?: ScamReport;
} {
  const reports = getReports();
  const trimmed = identifierOrId.trim();
  const inferred = inferIdentifierType(trimmed);
  const normalized = normalizeIdentifier(trimmed, inferred);

  const target = reports.find(
    (r) =>
      r.id === trimmed ||
      normalizeIdentifier(r.identifier, r.identifierType) === normalized
  );

  if (!target) {
    return { reports };
  }

  const updatedReports = reports.map((r) =>
    r.id === target.id ? { ...r, reportCount: r.reportCount + 1 } : r
  );
  saveReports(updatedReports);
  return {
    reports: updatedReports,
    record: updatedReports.find((r) => r.id === target.id),
  };
}
