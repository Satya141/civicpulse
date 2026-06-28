export type IssueCategory =
  | 'pothole'
  | 'water_leakage'
  | 'streetlight'
  | 'garbage'
  | 'sewage'
  | 'road_damage'
  | 'encroachment'
  | 'other';

export type IssueSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IssueStatus = 'reported' | 'verified' | 'in_progress' | 'resolved';

export interface Location {
  lat: number;
  lng: number;
  address: string;
  ward?: string;
  zone?: string;
}

export interface AIAnalysis {
  category: IssueCategory;
  severity: IssueSeverity;
  confidence: number;
  description: string;
  estimatedResolutionDays: number;
  authority: string;
  authorityContact: string;
  suggestedAction: string;
  tags: string[];
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  severity: IssueSeverity;
  status: IssueStatus;
  location: Location;
  imageUrl?: string;
  imageBase64?: string;
  aiAnalysis: AIAnalysis;
  upvotes: number;
  reportedBy: string;
  reportedAt: string;
  updatedAt: string;
  complaintDraft?: string;
}

export interface IssueStats {
  total: number;
  reported: number;
  verified: number;
  inProgress: number;
  resolved: number;
  critical: number;
}