export type IdentifierType = 'phone' | 'upi' | 'url';
export type ReportSource = 'seed' | 'ai' | 'user';
export type ScamVerdict = 'High Risk' | 'Suspicious' | 'Likely Safe';
export type FlagSeverity = 'high' | 'medium' | 'low';

export interface ScamReport {
  id: string;
  identifier: string;
  identifierType: IdentifierType;
  category: string;
  description: string;
  reportCount: number;
  source: ReportSource;
  createdAt: string;
}

export interface RedFlag {
  label: string;
  severity: FlagSeverity;
  explanation: string;
}

export interface ScamAnalysisResult {
  riskScore: number;
  verdict: ScamVerdict;
  scamCategory: string;
  extractedIdentifier: string;
  identifierType: IdentifierType | 'none';
  redFlags: RedFlag[];
  nextStep: string;
  summary: string;
  whatsappWarning: string;
}

export type NavTab =
  | 'home'
  | 'how-to-use'
  | 'check-number'
  | 'ai-detector'
  | 'report-scam'
  | 'community'
  | 'stay-safe'
  | 'family-code';
