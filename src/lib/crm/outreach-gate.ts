/**
 * Outreach eligibility gate — Blueprint v2 p.31 and p.48, master brief §14.
 *
 * READY only when every requirement passes. Any missing, unclear or expired
 * requirement → HOLD. Any suppression / opt-out / do-not-contact → SUPPRESSED,
 * which overrides everything else.
 *
 * This module is the readable reference implementation used for UI
 * explanations and unit tests. The authoritative value is computed by the
 * database function `crm.compute_outreach_gate()` (Phase 5); a parity test
 * runs both against the same cases so they cannot drift apart.
 *
 * Fixes the workbook defect noted on p.31: the spreadsheet formula only
 * checked Compliance Status (col N) and never required Permission Basis
 * (col M). Here they are independent requirements.
 */

export type ResearchStatus =
  'not_started' | 'in_progress' | 'verified' | 'inconclusive' | 'recheck_required';
export type ComplianceStatus =
  | 'not_assessed'
  | 'permission_basis_verified'
  | 'consent_required'
  | 'do_not_contact'
  | 'opted_out';
export type PermissionBasis =
  | 'express_consent_documented'
  | 'existing_business_relationship_reviewed'
  | 'implied_deemed_consent_reviewed'
  | 'other_legally_reviewed_basis'
  | 'unknown';
export type AiReviewStatus = 'not_started' | 'draft_generated' | 'reviewed' | 'rejected';
export type HumanApproval = 'pending' | 'approved' | 'rejected';
export type OutreachGate = 'HOLD' | 'READY' | 'SUPPRESSED';

export interface GateInput {
  /** Organization-level */
  identityVerified: boolean;
  researchStatus: ResearchStatus;
  /** Most recent check date of the evidence used to verify the business. */
  evidenceCheckedAt: Date | null;
  /** One specific, evidence-backed business problem with a source. */
  verifiedProblem: { text: string; evidenceUrl: string | null } | null;

  /** Contact-level */
  contactIdentified: boolean;
  email: string | null;
  emailSourceUrl: string | null;

  /** Latest permission review for this contact (separate record). */
  permissionReview: {
    basis: PermissionBasis | null;
    jurisdiction: string | null;
    complianceStatus: ComplianceStatus;
    reviewedAt: Date | null;
    reviewerId: string | null;
  } | null;

  /** AI assistance — `aiUsed` false means no AI review is required. */
  aiUsed: boolean;
  aiReviewStatus: AiReviewStatus;

  /** Human approval of the exact message version that would be sent. */
  messageApproval: {
    status: HumanApproval;
    approvedById: string | null;
    /** Approval is bound to a version; edits after approval invalidate it. */
    approvedVersion: number | null;
    currentVersion: number | null;
  } | null;

  /** Suppression state (email, domain, phone or organization scope). */
  suppressionMatch: boolean;
  contactOptedOut: boolean;
  doNotContact: boolean;
}

export interface GatePolicy {
  /** Maximum age of verification evidence before it is treated as stale. */
  evidenceMaxAgeDays: number;
  /** Maximum age of a permission review before it must be redone. */
  permissionReviewMaxAgeDays: number;
}

export const DEFAULT_GATE_POLICY: GatePolicy = {
  evidenceMaxAgeDays: 30,
  permissionReviewMaxAgeDays: 180,
};

export type GateReasonCode =
  | 'suppression_match'
  | 'contact_opted_out'
  | 'do_not_contact'
  | 'identity_unverified'
  | 'research_not_verified'
  | 'evidence_missing'
  | 'evidence_expired'
  | 'contact_not_identified'
  | 'email_missing'
  | 'email_source_missing'
  | 'permission_review_missing'
  | 'permission_basis_missing'
  | 'jurisdiction_missing'
  | 'compliance_review_incomplete'
  | 'permission_review_expired'
  | 'problem_missing'
  | 'problem_evidence_missing'
  | 'ai_review_incomplete'
  | 'human_approval_missing'
  | 'approval_outdated';

export const GATE_REASON_TEXT: Record<GateReasonCode, string> = {
  suppression_match: 'Matches a suppression entry (email, domain, phone or organization).',
  contact_opted_out: 'Contact has opted out.',
  do_not_contact: 'Marked do not contact.',
  identity_unverified: 'Business identity is not verified.',
  research_not_verified: 'Research status is not Verified.',
  evidence_missing: 'No dated verification evidence.',
  evidence_expired: 'Verification evidence is older than the freshness policy.',
  contact_not_identified: 'No identified contact person/role.',
  email_missing: 'Contact email is missing.',
  email_source_missing: 'Contact email has no source URL.',
  permission_review_missing: 'No permission review recorded for this contact.',
  permission_basis_missing: 'Permission basis is missing or Unknown.',
  jurisdiction_missing: 'Recipient jurisdiction is not recorded.',
  compliance_review_incomplete: 'Compliance review result is not "Permission basis verified".',
  permission_review_expired: 'Permission review is older than the review policy.',
  problem_missing: 'No specific business problem recorded.',
  problem_evidence_missing: 'Business problem has no supporting evidence URL.',
  ai_review_incomplete: 'AI-assisted analysis has not been human-reviewed.',
  human_approval_missing: 'Exact message has not been approved by a named person.',
  approval_outdated: 'Message was edited after approval; re-approval required.',
};

export interface GateResult {
  gate: OutreachGate;
  reasons: GateReasonCode[];
}

const DAY_MS = 86_400_000;

function isStale(date: Date | null, maxAgeDays: number, now: Date): boolean {
  if (!date) return true;
  if (date.getTime() > now.getTime() + DAY_MS) return true; // future-dated → untrustworthy
  return now.getTime() - date.getTime() > maxAgeDays * DAY_MS;
}

const blank = (s: string | null | undefined) => !s || s.trim().length === 0;

export function computeOutreachGate(
  input: GateInput,
  policy: GatePolicy = DEFAULT_GATE_POLICY,
  now: Date = new Date(),
): GateResult {
  // 1. Suppression always wins.
  const suppressed: GateReasonCode[] = [];
  if (input.suppressionMatch) suppressed.push('suppression_match');
  if (input.contactOptedOut || input.permissionReview?.complianceStatus === 'opted_out')
    suppressed.push('contact_opted_out');
  if (input.doNotContact || input.permissionReview?.complianceStatus === 'do_not_contact')
    suppressed.push('do_not_contact');
  if (suppressed.length) return { gate: 'SUPPRESSED', reasons: suppressed };

  const r: GateReasonCode[] = [];

  // Business identity and research
  if (!input.identityVerified) r.push('identity_unverified');
  if (input.researchStatus !== 'verified') r.push('research_not_verified');
  if (!input.evidenceCheckedAt) r.push('evidence_missing');
  else if (isStale(input.evidenceCheckedAt, policy.evidenceMaxAgeDays, now))
    r.push('evidence_expired');

  // Contact
  if (!input.contactIdentified) r.push('contact_not_identified');
  if (blank(input.email)) r.push('email_missing');
  if (blank(input.emailSourceUrl)) r.push('email_source_missing');

  // Permission basis AND compliance review — independent requirements
  const pr = input.permissionReview;
  if (!pr) {
    r.push('permission_review_missing');
  } else {
    if (!pr.basis || pr.basis === 'unknown') r.push('permission_basis_missing');
    if (blank(pr.jurisdiction)) r.push('jurisdiction_missing');
    if (pr.complianceStatus !== 'permission_basis_verified' || !pr.reviewerId)
      r.push('compliance_review_incomplete');
    if (isStale(pr.reviewedAt, policy.permissionReviewMaxAgeDays, now))
      r.push('permission_review_expired');
  }

  // Specific evidence-backed problem
  if (!input.verifiedProblem || blank(input.verifiedProblem.text)) r.push('problem_missing');
  else if (blank(input.verifiedProblem.evidenceUrl)) r.push('problem_evidence_missing');

  // AI review only required when AI was used
  if (input.aiUsed && input.aiReviewStatus !== 'reviewed') r.push('ai_review_incomplete');

  // Human approval of the exact version
  const ma = input.messageApproval;
  if (!ma || ma.status !== 'approved' || !ma.approvedById) r.push('human_approval_missing');
  else if (ma.approvedVersion === null || ma.approvedVersion !== ma.currentVersion)
    r.push('approval_outdated');

  return r.length ? { gate: 'HOLD', reasons: r } : { gate: 'READY', reasons: [] };
}
