import { Issue, IssueStats } from '@/types';

let issues: Issue[] = [
  {
    id: 'seed_1',
    title: 'Large pothole on Jubilee Hills Road No. 36',
    description: 'Deep pothole causing accidents near the petrol bunk. Multiple vehicles damaged.',
    category: 'pothole',
    severity: 'critical',
    status: 'in_progress',
    location: { lat: 17.4314, lng: 78.4077, address: 'Road No. 36, Jubilee Hills, Hyderabad', ward: 'Ward 74', zone: 'Khairatabad Zone' },
    aiAnalysis: {
      category: 'pothole', severity: 'critical', confidence: 0.97,
      description: 'Deep pothole approximately 2ft wide detected. Immediate safety hazard.',
      estimatedResolutionDays: 3,
      authority: 'GHMC Roads Department', authorityContact: '040-23225050',
      suggestedAction: 'Emergency road repair required within 24 hours',
      tags: ['road', 'safety', 'urgent', 'jubilee-hills'],
    },
    upvotes: 47, reportedBy: 'citizen_001',
    reportedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    updatedAt:  new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'seed_2',
    title: 'Street light not working — Banjara Hills',
    description: '5 consecutive street lights out on Road No. 12. Very dark at night, safety concern.',
    category: 'streetlight',
    severity: 'high',
    status: 'verified',
    location: { lat: 17.4156, lng: 78.4483, address: 'Road No. 12, Banjara Hills, Hyderabad', ward: 'Ward 67', zone: 'Khairatabad Zone' },
    aiAnalysis: {
      category: 'streetlight', severity: 'high', confidence: 0.94,
      description: 'Multiple consecutive streetlight outage detected. Night safety risk.',
      estimatedResolutionDays: 5,
      authority: 'TSSPDCL / GHMC Electrical Wing', authorityContact: '1912',
      suggestedAction: 'Electrical inspection and bulb/wire replacement needed',
      tags: ['lighting', 'safety', 'banjara-hills'],
    },
    upvotes: 23, reportedBy: 'citizen_002',
    reportedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    updatedAt:  new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: 'seed_3',
    title: 'Water leakage flooding footpath — Madhapur',
    description: 'Pipeline burst near Hitech City metro. Water wasting and creating waterlogging.',
    category: 'water_leakage',
    severity: 'high',
    status: 'reported',
    location: { lat: 17.4486, lng: 78.3908, address: 'Hitech City Main Road, Madhapur, Hyderabad', ward: 'Ward 55', zone: 'Serilingampally Zone' },
    aiAnalysis: {
      category: 'water_leakage', severity: 'high', confidence: 0.91,
      description: 'Active pipeline burst causing water loss and footpath flooding.',
      estimatedResolutionDays: 2,
      authority: 'HMWS&SB (Hyderabad Metro Water)', authorityContact: '155313',
      suggestedAction: 'Emergency pipe repair. Water supply may need temporary shutdown.',
      tags: ['water', 'pipeline', 'flooding', 'madhapur'],
    },
    upvotes: 31, reportedBy: 'citizen_003',
    reportedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    updatedAt:  new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'seed_4',
    title: 'Garbage pile not cleared for 5 days — Kukatpally',
    description: 'Massive garbage accumulation near KPHB Colony Phase 3. Stench and hygiene issue.',
    category: 'garbage',
    severity: 'medium',
    status: 'reported',
    location: { lat: 17.4947, lng: 78.3996, address: 'KPHB Colony Phase 3, Kukatpally, Hyderabad', ward: 'Ward 38', zone: 'Kukatpally Zone' },
    aiAnalysis: {
      category: 'garbage', severity: 'medium', confidence: 0.89,
      description: 'Uncollected garbage pile identified. Health hazard and vector breeding risk.',
      estimatedResolutionDays: 1,
      authority: 'GHMC Sanitation Department', authorityContact: '1800-425-5075',
      suggestedAction: 'Immediate garbage pickup and area sanitization required',
      tags: ['sanitation', 'hygiene', 'kukatpally'],
    },
    upvotes: 18, reportedBy: 'citizen_004',
    reportedAt: new Date(Date.now() - 86400000 * 7).toISOString(),
    updatedAt:  new Date(Date.now() - 86400000 * 6).toISOString(),
  },
  {
    id: 'seed_5',
    title: 'Sewage overflow on main road — Mehdipatnam',
    description: 'Sewage water overflowing onto main road. Extremely unhygienic and dangerous.',
    category: 'sewage',
    severity: 'critical',
    status: 'reported',
    location: { lat: 17.3946, lng: 78.4282, address: 'Mehdipatnam Main Road, Hyderabad', ward: 'Ward 69', zone: 'Charminar Zone' },
    aiAnalysis: {
      category: 'sewage', severity: 'critical', confidence: 0.95,
      description: 'Active sewage overflow detected on main road. Serious public health hazard.',
      estimatedResolutionDays: 1,
      authority: 'HMWS&SB Sewerage Division', authorityContact: '155313',
      suggestedAction: 'Emergency sewage containment and drain clearance required immediately.',
      tags: ['sewage', 'health', 'urgent', 'mehdipatnam'],
    },
    upvotes: 52, reportedBy: 'citizen_005',
    reportedAt: new Date(Date.now() - 86400000 * 6).toISOString(),
    updatedAt:  new Date(Date.now() - 86400000 * 5).toISOString(),
  },
];

export function getIssues(): Issue[] {
  return [...issues].sort((a, b) => new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime());
}

export function getIssueById(id: string): Issue | undefined {
  return issues.find(i => i.id === id);
}

export function addIssue(issue: Issue): void {
  issues.unshift(issue);
}

export function upvoteIssue(id: string): Issue | undefined {
  const issue = issues.find(i => i.id === id);
  if (issue) {
    issue.upvotes += 1;
    issue.updatedAt = new Date().toISOString();
  }
  return issue;
}

export function getStats(): IssueStats {
  return {
    total:      issues.length,
    reported:   issues.filter(i => i.status === 'reported').length,
    verified:   issues.filter(i => i.status === 'verified').length,
    inProgress: issues.filter(i => i.status === 'in_progress').length,
    resolved:   issues.filter(i => i.status === 'resolved').length,
    critical:   issues.filter(i => i.severity === 'critical').length,
  };
}

export function getEscalationCandidates(): Issue[] {
  const fortyEightHoursAgo = Date.now() - 86400000 * 2;
  return issues.filter(i =>
    i.status !== 'resolved' &&
    new Date(i.reportedAt).getTime() < fortyEightHoursAgo &&
    (i.severity === 'critical' || i.severity === 'high')
  );
}

export function getHotspotZones(issueList = issues) {
  const zones: Record<string, { count: number; categories: string[]; issues: Issue[] }> = {};
  issueList.forEach(issue => {
    const zone = issue.location.zone || 'Unknown Zone';
    if (!zones[zone]) zones[zone] = { count: 0, categories: [], issues: [] };
    zones[zone].count++;
    if (!zones[zone].categories.includes(issue.category)) zones[zone].categories.push(issue.category);
    zones[zone].issues.push(issue);
  });
  return Object.entries(zones)
    .map(([zone, data]) => ({
      zone, count: data.count, categories: data.categories,
      riskLevel:  data.count >= 3 ? 'high' : data.count === 2 ? 'medium' : 'low',
      prediction: data.count >= 2
        ? `High probability of new ${data.categories[0].replace('_', ' ')} issues in ${zone}`
        : `Monitor ${zone} for emerging issues`,
      issues: data.issues,
    }))
    .sort((a, b) => b.count - a.count);
}
