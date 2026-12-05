import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  addReport as storeAddReport,
  findByIdentifier as storeFindByIdentifier,
  getReports as storeGetReports,
  incrementReport as storeIncrementReport,
  STORAGE_KEY,
  type AddReportInput,
} from '../lib/scamStore';
import type { ScamReport } from '../types/scam';

interface ScamStoreContextValue {
  reports: ScamReport[];
  totalCommunityReports: number;
  findByIdentifier: (identifier: string) => ScamReport | undefined;
  addReport: (input: AddReportInput) => { record: ScamReport; incremented: boolean };
  incrementReport: (identifierOrId: string) => ScamReport | undefined;
}

const ScamStoreContext = createContext<ScamStoreContextValue | null>(null);

export function ScamStoreProvider({ children }: { children: React.ReactNode }) {
  const [reports, setReports] = useState<ScamReport[]>(() => storeGetReports());

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setReports(storeGetReports());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const findByIdentifier = useCallback(
    (identifier: string) => storeFindByIdentifier(identifier, reports),
    [reports]
  );

  const addReport = useCallback((input: AddReportInput) => {
    const result = storeAddReport(input);
    setReports(result.reports);
    return { record: result.record, incremented: result.incremented };
  }, []);

  const incrementReport = useCallback((identifierOrId: string) => {
    const result = storeIncrementReport(identifierOrId);
    setReports(result.reports);
    return result.record;
  }, []);

  const totalCommunityReports = useMemo(
    () => reports.reduce((sum, item) => sum + item.reportCount, 0),
    [reports]
  );

  const value = useMemo(
    () => ({
      reports,
      totalCommunityReports,
      findByIdentifier,
      addReport,
      incrementReport,
    }),
    [reports, totalCommunityReports, findByIdentifier, addReport, incrementReport]
  );

  return <ScamStoreContext.Provider value={value}>{children}</ScamStoreContext.Provider>;
}

export function useScamStore(): ScamStoreContextValue {
  const ctx = useContext(ScamStoreContext);
  if (!ctx) {
    throw new Error('useScamStore must be used inside ScamStoreProvider');
  }
  return ctx;
}
