import { describe, expect, it } from 'vitest';
import {
  computeOutreachGate,
  DEFAULT_GATE_POLICY,
  type GateInput,
  type GateReasonCode,
} from '@/lib/crm/outreach-gate';

const NOW = new Date('2026-12-05T12:00:00Z');
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000);

/** A fully eligible contact. Every test mutates exactly one requirement. */
function eligible(): GateInput {
  return {
    identityVerified: true,
    researchStatus: 'verified',
    evidenceCheckedAt: daysAgo(3),
    verifiedProblem: {
      text: 'Quote form returns an error on mobile.',
      evidenceUrl: 'https://example.test/evidence/1',
    },
    contactIdentified: true,
    email: 'owner@example.test',
    emailSourceUrl: 'https://example.test/contact',
    permissionReview: {
      basis: 'express_consent_documented',
      jurisdiction: 'CA',
      complianceStatus: 'permission_basis_verified',
      reviewedAt: daysAgo(5),
      reviewerId: 'user-1',
    },
    aiUsed: true,
    aiReviewStatus: 'reviewed',
    messageApproval: {
      status: 'approved',
      approvedById: 'user-1',
      approvedVersion: 2,
      currentVersion: 2,
    },
    suppressionMatch: false,
    contactOptedOut: false,
    doNotContact: false,
  };
}

const gate = (i: GateInput) => computeOutreachGate(i, DEFAULT_GATE_POLICY, NOW);

describe('computeOutreachGate — READY baseline', () => {
  it('is READY only when every requirement passes', () => {
    expect(gate(eligible())).toEqual({ gate: 'READY', reasons: [] });
  });

  it('does not require AI review when AI was not used', () => {
    expect(gate({ ...eligible(), aiUsed: false, aiReviewStatus: 'not_started' }).gate).toBe(
      'READY',
    );
  });
});

describe('computeOutreachGate — every individual failure produces HOLD', () => {
  const cases: [string, (i: GateInput) => GateInput, GateReasonCode][] = [
    [
      'business identity unverified',
      (i) => ({ ...i, identityVerified: false }),
      'identity_unverified',
    ],
    [
      'research in progress',
      (i) => ({ ...i, researchStatus: 'in_progress' }),
      'research_not_verified',
    ],
    [
      'research inconclusive',
      (i) => ({ ...i, researchStatus: 'inconclusive' }),
      'research_not_verified',
    ],
    [
      'research recheck required',
      (i) => ({ ...i, researchStatus: 'recheck_required' }),
      'research_not_verified',
    ],
    ['evidence missing', (i) => ({ ...i, evidenceCheckedAt: null }), 'evidence_missing'],
    ['evidence expired', (i) => ({ ...i, evidenceCheckedAt: daysAgo(31) }), 'evidence_expired'],
    [
      'evidence future-dated',
      (i) => ({ ...i, evidenceCheckedAt: daysAgo(-5) }),
      'evidence_expired',
    ],
    [
      'contact not identified',
      (i) => ({ ...i, contactIdentified: false }),
      'contact_not_identified',
    ],
    ['email missing', (i) => ({ ...i, email: null }), 'email_missing'],
    ['email blank', (i) => ({ ...i, email: '   ' }), 'email_missing'],
    ['email source missing', (i) => ({ ...i, emailSourceUrl: null }), 'email_source_missing'],
    [
      'no permission review',
      (i) => ({ ...i, permissionReview: null }),
      'permission_review_missing',
    ],
    [
      'permission basis missing although compliance says verified (workbook defect)',
      (i) => ({ ...i, permissionReview: { ...i.permissionReview!, basis: null } }),
      'permission_basis_missing',
    ],
    [
      'permission basis Unknown',
      (i) => ({ ...i, permissionReview: { ...i.permissionReview!, basis: 'unknown' } }),
      'permission_basis_missing',
    ],
    [
      'jurisdiction missing',
      (i) => ({ ...i, permissionReview: { ...i.permissionReview!, jurisdiction: null } }),
      'jurisdiction_missing',
    ],
    [
      'compliance not assessed although basis recorded',
      (i) => ({
        ...i,
        permissionReview: { ...i.permissionReview!, complianceStatus: 'not_assessed' },
      }),
      'compliance_review_incomplete',
    ],
    [
      'compliance says consent required',
      (i) => ({
        ...i,
        permissionReview: { ...i.permissionReview!, complianceStatus: 'consent_required' },
      }),
      'compliance_review_incomplete',
    ],
    [
      'compliance review has no reviewer',
      (i) => ({ ...i, permissionReview: { ...i.permissionReview!, reviewerId: null } }),
      'compliance_review_incomplete',
    ],
    [
      'permission review expired',
      (i) => ({ ...i, permissionReview: { ...i.permissionReview!, reviewedAt: daysAgo(181) } }),
      'permission_review_expired',
    ],
    ['problem missing', (i) => ({ ...i, verifiedProblem: null }), 'problem_missing'],
    [
      'problem has no evidence',
      (i) => ({ ...i, verifiedProblem: { text: 'Slow site', evidenceUrl: null } }),
      'problem_evidence_missing',
    ],
    [
      'AI draft not reviewed',
      (i) => ({ ...i, aiReviewStatus: 'draft_generated' }),
      'ai_review_incomplete',
    ],
    ['AI analysis rejected', (i) => ({ ...i, aiReviewStatus: 'rejected' }), 'ai_review_incomplete'],
    ['no message approval', (i) => ({ ...i, messageApproval: null }), 'human_approval_missing'],
    [
      'approval pending',
      (i) => ({ ...i, messageApproval: { ...i.messageApproval!, status: 'pending' } }),
      'human_approval_missing',
    ],
    [
      'approval rejected',
      (i) => ({ ...i, messageApproval: { ...i.messageApproval!, status: 'rejected' } }),
      'human_approval_missing',
    ],
    [
      'approval has no named approver',
      (i) => ({ ...i, messageApproval: { ...i.messageApproval!, approvedById: null } }),
      'human_approval_missing',
    ],
    [
      'message edited after approval',
      (i) => ({ ...i, messageApproval: { ...i.messageApproval!, currentVersion: 3 } }),
      'approval_outdated',
    ],
  ];

  it.each(cases)('%s → HOLD', (_name, mutate, reason) => {
    const result = gate(mutate(eligible()));
    expect(result.gate).toBe('HOLD');
    expect(result.reasons).toContain(reason);
  });

  it('an empty record lists every missing requirement', () => {
    const result = gate({
      identityVerified: false,
      researchStatus: 'not_started',
      evidenceCheckedAt: null,
      verifiedProblem: null,
      contactIdentified: false,
      email: null,
      emailSourceUrl: null,
      permissionReview: null,
      aiUsed: false,
      aiReviewStatus: 'not_started',
      messageApproval: null,
      suppressionMatch: false,
      contactOptedOut: false,
      doNotContact: false,
    });
    expect(result.gate).toBe('HOLD');
    expect(result.reasons.length).toBeGreaterThanOrEqual(9);
  });
});

describe('computeOutreachGate — suppression overrides every positive status', () => {
  const suppressors: [string, (i: GateInput) => GateInput][] = [
    ['suppression list match', (i) => ({ ...i, suppressionMatch: true })],
    ['contact opted out', (i) => ({ ...i, contactOptedOut: true })],
    ['do not contact flag', (i) => ({ ...i, doNotContact: true })],
    [
      'compliance status opted out',
      (i) => ({
        ...i,
        permissionReview: { ...i.permissionReview!, complianceStatus: 'opted_out' },
      }),
    ],
    [
      'compliance status do not contact',
      (i) => ({
        ...i,
        permissionReview: { ...i.permissionReview!, complianceStatus: 'do_not_contact' },
      }),
    ],
  ];

  it.each(suppressors)('%s on an otherwise READY contact → SUPPRESSED', (_n, mutate) => {
    expect(gate(mutate(eligible())).gate).toBe('SUPPRESSED');
  });

  it.each(suppressors)('%s on an incomplete contact → SUPPRESSED (not HOLD)', (_n, mutate) => {
    expect(gate(mutate({ ...eligible(), identityVerified: false, email: null })).gate).toBe(
      'SUPPRESSED',
    );
  });
});
