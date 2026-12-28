export type StructureType = "canopy" | "curtain-wall" | "pavilion";

export type FrameFinishId = "ruthenium" | "stainless" | "corten" | "slate";

export type GlazingSpecId = "low-iron" | "solar-bronze" | "acoustic" | "frosted";

export type LoadZoneId = "standard" | "coastal-130" | "heavy-snow";

export type CameraPreset = "three-quarter" | "front" | "top";

export type ActiveTab = "configure" | "quote" | "crm" | "about";

export type AppMode = "standalone" | "wordpress";

export type ProjectTimeline =
  | "immediate"
  | "3-6-months"
  | "6-12-months"
  | "budgeting";

export type CampaignPresetId = "google-ads" | "linkedin" | "organic" | "direct";

export interface WpRuntimeConfig {
  restUrl: string;
  nonce: string;
  defaultPreset?: StructureType;
  defaultCrm?: string;
  mode?: AppMode;
}

export interface AppMountProps {
  mode?: AppMode;
  initialPreset?: StructureType;
  title?: string;
  accentColor?: string;
  wpConfig?: WpRuntimeConfig;
}

export interface SubmitLeadResult {
  ok: boolean;
  mode: "wordpress" | "simulated";
  leadId: string;
  statusCode?: number;
  dispatchMode?: string;
  error?: string;
}

export interface StructureConfig {
  structure: StructureType;
  widthFt: number;
  depthFt: number;
  heightFt: number;
  finish: FrameFinishId;
  glazing: GlazingSpecId;
  loadZone: LoadZoneId;
}

export interface EngineeringEstimate {
  coverageSqFt: number;
  glassPanelCount: number;
  bayCount: number;
  steelWeightLbs: number;
  glassWeightLbs: number;
  totalDeadLoadLbs: number;
  leadTimeWeeks: number;
  budgetLowUsd: number;
  budgetHighUsd: number;
  budgetMidUsd: number;
  specCode: string;
}

export interface AttributionData {
  channel: string;
  source: string;
  medium: string;
  campaign: string;
  term: string;
  content: string;
  gclid: string;
  referrer?: string;
  landingPath: string;
  capturedAtIso: string;
}

export interface QuoteContactInput {
  fullName: string;
  workEmail: string;
  company: string;
  phone: string;
  timeline: ProjectTimeline;
  notes: string;
}

export interface ScoreFactor {
  id: string;
  label: string;
  points: number;
  maxPoints: number;
  detail: string;
}

export type LeadTier = "Hot" | "Warm" | "Nurture";

export interface LeadScoreResult {
  total: number;
  tier: LeadTier;
  factors: ScoreFactor[];
  emailDomain: string;
  isCorporateEmail: boolean;
}

export interface CrmLeadRecord {
  id: string;
  createdAtIso: string;
  contact: QuoteContactInput;
  config: StructureConfig;
  estimate: EngineeringEstimate;
  attribution: AttributionData;
  score: LeadScoreResult;
  isSeeded?: boolean;
}

export interface HubSpotV3Payload {
  properties: Record<string, string | number>;
}

export interface SalesforceRestPayload {
  LastName: string;
  FirstName: string;
  Company: string;
  Email: string;
  Phone: string;
  LeadSource: string;
  Rating: "Hot" | "Warm" | "Cold";
  Status: string;
  Description: string;
  Trussline_Spec_Code__c: string;
  Trussline_Structure__c: string;
  Trussline_Estimate_Mid__c: number;
  Trussline_Lead_Score__c: number;
  UTM_Source__c: string;
  UTM_Medium__c: string;
  UTM_Campaign__c: string;
  GCLID__c: string;
}
