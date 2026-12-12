export type MunicipalityId = 'san-miguel' | 'rengo';
export type ServiceDomain = 'dideco' | 'aps' | 'cogrid';
export type SafetyOutcome =
  | 'grounded'
  | 'clinical-refusal'
  | 'out-of-scope-refusal'
  | 'kill-switch-blocked';

export type Sender = 'citizen' | 'ai' | 'official' | 'system';
export type MessageKind = 'text' | 'voice' | 'image' | 'pdf' | 'geo';
export type CaseStatus = 'Pending' | 'In Review' | 'Approved' | 'Info Requested' | 'Escalated';

export interface GeoPoint {
  lat: number;
  lng: number;
  address: string;
}

export interface OcrSummary {
  provider: string;
  invoiceNumber: string;
  clientNumber: string;
  period: string;
  amount: string;
  status: string;
}

export interface ChatMessage {
  id: number;
  sender: Sender;
  kind: MessageKind;
  text?: string;
  judgeNote?: string;
  fileName?: string;
  fileMeta?: string;
  duration?: string;
  citation?: string;
  domain?: ServiceDomain;
  safetyOutcome?: SafetyOutcome;
  latencyMs?: number;
  faithfulness?: number;
  geoTag?: GeoPoint;
  imagePreviewUrl?: string;
  ocrSummary?: OcrSummary;
  piiRedactedCount?: number;
  time: string;
}

export interface ExtractedField {
  label: string;
  value: string;
  confidence: number;
  source: string;
}

export interface CaseDocument {
  name: string;
  type: 'image' | 'pdf' | 'geo';
  detail: string;
  previewUrl?: string;
}

export interface DossierCase {
  id: string;
  municipalityId: MunicipalityId;
  domain: ServiceDomain;
  citizen: string;
  rut: string;
  address: string;
  procedure: string;
  receivedAt: string;
  priority: 'High' | 'Medium' | 'Low';
  status: CaseStatus;
  vulnerability: number;
  ragConfidence: number;
  fromChat: boolean;
  fields: ExtractedField[];
  documents: CaseDocument[];
  decree?: string;
  officialNote?: string;
  geoTag?: GeoPoint;
  piiRedactedCount: number;
}

export interface MunicipalityProfile {
  id: MunicipalityId;
  name: string;
  shortName: string;
  region: string;
  casePrefix: string;
  utilityName: string;
  syntheticAddress: string;
  coordinates: { lat: number; lng: number };
  phoneFallback: string;
  addressFallback: string;
  pharmacyInfo: {
    name: string;
    hours: string;
    address: string;
    requirements: string;
  };
  decrees: Record<ServiceDomain, string>;
}

export interface KillSwitchState {
  globalPaused: boolean;
  services: Record<ServiceDomain, boolean>;
  updatedAt: string;
  reason?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  municipalityId: MunicipalityId;
  actor: 'resident' | 'ai' | 'staff' | 'system';
  domain: ServiceDomain | 'governance';
  action: string;
  redactedSummary: string;
  piiTokensMasked: number;
  safetyOutcome?: SafetyOutcome;
  latencyMs?: number;
  faithfulness?: number;
}

export interface EvalMetrics {
  faithfulnessAvg: number;
  avgLatencyMs: number;
  escalationRatePct: number;
  safetyRefusalsCount: number;
  piiTokensRedactedCount: number;
  totalQueries: number;
}
