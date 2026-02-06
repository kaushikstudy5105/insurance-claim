// User type definition
export interface User {
  userId: string;
  fullName: string;
  email: string;
  policyHolderId: string;
  password: string;
  createdAt: string;
}

// Claim status enum
export type ClaimStatus = 'Submitted' | 'Processing' | 'Approved' | 'Credited' | 'Rejected';

// Claim type definition
export interface Claim {
  claimId: string;
  userId: string;
  policyNumber: string;
  title: string;
  description: string;
  requestedAmount: number;
  approvedAmount: number | null;
  creditedAmount: number | null;
  status: ClaimStatus;
  incidentDate: string;
  additionalNotes?: string;
  submittedAt: string;
  approvedAt: string | null;
  creditedAt: string | null;
  settlementReference: string | null;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

// Session type
export interface Session {
  userId: string;
  email: string;
  fullName: string;
  policyHolderId: string;
  expiresAt: number;
}

// Form data types
export interface RegisterFormData {
  fullName: string;
  email: string;
  policyHolderId: string;
  password: string;
  confirmPassword: string;
}

export interface LoginFormData {
  email: string;
  password: string;
}

export interface ClaimFormData {
  policyNumber: string;
  title: string;
  description: string;
  requestedAmount: number;
  incidentDate: string;
  additionalNotes?: string;
}

// Dashboard stats
export interface DashboardStats {
  totalCredited: number;
  totalClaims: number;
  approvedClaims: number;
  creditedClaims: number;
  processingClaims: number;
}
