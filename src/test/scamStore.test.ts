import { beforeEach, describe, expect, it } from 'vitest';
import {
  addReport,
  findByIdentifier,
  getReports,
  incrementReport,
  inferIdentifierType,
  normalizeIdentifier,
  SEED_REPORTS,
  STORAGE_KEY,
} from '../lib/scamStore';

describe('scamStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('seeds 5 Indian scam reports on first load when localStorage is empty', () => {
    const reports = getReports();
    expect(reports).toHaveLength(5);
    expect(reports.map((r) => r.identifier)).toEqual(
      SEED_REPORTS.map((r) => r.identifier)
    );
    expect(localStorage.getItem(STORAGE_KEY)).toBeTruthy();
  });

  it('normalizes phone numbers, UPI IDs, and URLs consistently', () => {
    expect(normalizeIdentifier(' +91 90000-11111 ', 'phone')).toBe('9000011111');
    expect(normalizeIdentifier('090000 11111', 'phone')).toBe('9000011111');
    expect(normalizeIdentifier('https://www.SBI-KYC-Update.in/', 'url')).toBe('sbikycupdate.in');
    expect(normalizeIdentifier(' Refund-UPI@OKAXIS ', 'upi')).toBe('refundupi@okaxis');
  });

  it('infers identifier types accurately', () => {
    expect(inferIdentifierType('+91 98765 43210')).toBe('phone');
    expect(inferIdentifierType('refund-upi@okaxis')).toBe('upi');
    expect(inferIdentifierType('sbi-kyc-update.in')).toBe('url');
  });

  it('finds seeded records across formatting variations', () => {
    expect(findByIdentifier('9000011111')?.category).toBe('Fake TRAI / Digital Arrest');
    expect(findByIdentifier('090000-11111')?.reportCount).toBe(47);
    expect(findByIdentifier('https://sbi-kyc-update.in/')?.reportCount).toBe(112);
    expect(findByIdentifier('REFUND-UPI@OKAXIS')?.reportCount).toBe(63);
    expect(findByIdentifier('unknown-safe-site.example')).toBeUndefined();
  });

  it('increments existing record instead of duplicating on matching identifier', () => {
    const res = addReport({
      identifier: '090000 11111',
      identifierType: 'phone',
      category: 'Fake TRAI / Digital Arrest',
      description: 'Duplicate call report',
      source: 'user',
    });

    expect(res.incremented).toBe(true);
    expect(res.record.reportCount).toBe(48);
    expect(getReports()).toHaveLength(5);
  });

  it('adds a new normalized report and supports incrementReport', () => {
    const added = addReport({
      identifier: '+91 98765-43210',
      identifierType: 'phone',
      category: 'OTP / PIN Theft',
      description: 'Asked for card OTP over phone.',
      source: 'user',
    });

    expect(added.incremented).toBe(false);
    expect(added.record.identifier).toBe('9876543210');
    expect(added.record.reportCount).toBe(1);
    expect(getReports()).toHaveLength(6);

    const updated = incrementReport('9876543210');
    expect(updated.record?.reportCount).toBe(2);
  });
});
