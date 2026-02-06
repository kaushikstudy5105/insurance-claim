import { User, Claim, ClaimStatus, Session } from './types';

// Storage keys
const USERS_KEY = 'horizon_users';
const CLAIMS_KEY = 'horizon_claims';
const SESSION_KEY = 'horizon_session';

// Generate unique ID
export function generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Generate settlement reference
export function generateSettlementRef(): string {
    const prefix = 'SET';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substr(2, 6).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
}

// User operations
export function getUsers(): User[] {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : [];
}

export function saveUsers(users: User[]): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function findUserByEmail(email: string): User | undefined {
    return getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
}

export function createUser(userData: Omit<User, 'userId' | 'createdAt'>): User {
    const users = getUsers();
    const newUser: User = {
        ...userData,
        userId: generateId(),
        createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    saveUsers(users);
    return newUser;
}

// Session operations
export function getSession(): Session | null {
    if (typeof window === 'undefined') return null;
    const data = localStorage.getItem(SESSION_KEY);
    if (!data) return null;

    const session: Session = JSON.parse(data);
    if (session.expiresAt < Date.now()) {
        clearSession();
        return null;
    }
    return session;
}

export function createSession(user: User): Session {
    const session: Session = {
        userId: user.userId,
        email: user.email,
        fullName: user.fullName,
        policyHolderId: user.policyHolderId,
        expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
    };
    if (typeof window !== 'undefined') {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
    return session;
}

export function clearSession(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(SESSION_KEY);
}

// Claim operations
export function getClaims(): Claim[] {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem(CLAIMS_KEY);
    return data ? JSON.parse(data) : [];
}

export function saveClaims(claims: Claim[]): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(CLAIMS_KEY, JSON.stringify(claims));
}

export function getClaimsByUser(userId: string): Claim[] {
    return getClaims().filter(c => c.userId === userId);
}

export function getClaimById(claimId: string): Claim | undefined {
    return getClaims().find(c => c.claimId === claimId);
}

export function createClaim(claimData: Omit<Claim, 'claimId' | 'status' | 'approvedAmount' | 'creditedAmount' | 'submittedAt' | 'approvedAt' | 'creditedAt' | 'settlementReference'>): Claim {
    const claims = getClaims();
    const newClaim: Claim = {
        ...claimData,
        claimId: generateId(),
        status: 'Processing',
        approvedAmount: null,
        creditedAmount: null,
        submittedAt: new Date().toISOString(),
        approvedAt: null,
        creditedAt: null,
        settlementReference: null,
    };
    claims.push(newClaim);
    saveClaims(claims);
    return newClaim;
}

export function updateClaimStatus(claimId: string, status: ClaimStatus, additionalData?: Partial<Claim>): Claim | null {
    const claims = getClaims();
    const index = claims.findIndex(c => c.claimId === claimId);
    if (index === -1) return null;

    claims[index] = {
        ...claims[index],
        status,
        ...additionalData,
    };
    saveClaims(claims);
    return claims[index];
}

// Simulate claim progression
export function simulateClaimProgression(claimId: string): void {
    // Move to Approved after 5 seconds
    setTimeout(() => {
        const claim = getClaimById(claimId);
        if (claim && claim.status === 'Processing') {
            const approvalRate = 0.8 + Math.random() * 0.2; // 80-100% approval
            const approvedAmount = Math.round(claim.requestedAmount * approvalRate * 100) / 100;
            updateClaimStatus(claimId, 'Approved', {
                approvedAmount,
                approvedAt: new Date().toISOString(),
            });

            // Move to Credited after another 5 seconds
            setTimeout(() => {
                const updatedClaim = getClaimById(claimId);
                if (updatedClaim && updatedClaim.status === 'Approved') {
                    updateClaimStatus(claimId, 'Credited', {
                        creditedAmount: updatedClaim.approvedAmount,
                        creditedAt: new Date().toISOString(),
                        settlementReference: generateSettlementRef(),
                    });
                }
            }, 5000);
        }
    }, 5000);
}

// Initialize demo data
export function initializeDemoData(userId: string): void {
    const existingClaims = getClaimsByUser(userId);
    if (existingClaims.length > 0) return;

    const demoClaims: Omit<Claim, 'claimId'>[] = [
        {
            userId,
            policyNumber: 'POL-789012',
            title: 'Vehicle Damage Claim',
            description: 'Minor collision damage to front bumper requiring repair',
            requestedAmount: 2500,
            approvedAmount: 2250,
            creditedAmount: 2250,
            status: 'Credited',
            incidentDate: '2026-01-15',
            submittedAt: '2026-01-16T10:30:00.000Z',
            approvedAt: '2026-01-18T14:20:00.000Z',
            creditedAt: '2026-01-20T09:15:00.000Z',
            settlementReference: 'SET-ABC123-XYZ789',
        },
        {
            userId,
            policyNumber: 'POL-789012',
            title: 'Medical Expenses Claim',
            description: 'Emergency room visit and follow-up treatment',
            requestedAmount: 5000,
            approvedAmount: 4800,
            creditedAmount: null,
            status: 'Approved',
            incidentDate: '2026-01-22',
            submittedAt: '2026-01-23T08:45:00.000Z',
            approvedAt: '2026-01-25T11:30:00.000Z',
            creditedAt: null,
            settlementReference: null,
        },
        {
            userId,
            policyNumber: 'POL-456789',
            title: 'Property Damage Assessment',
            description: 'Water damage to basement requiring repair',
            requestedAmount: 8500,
            approvedAmount: null,
            creditedAmount: null,
            status: 'Processing',
            incidentDate: '2026-01-28',
            submittedAt: '2026-01-29T16:00:00.000Z',
            approvedAt: null,
            creditedAt: null,
            settlementReference: null,
        },
    ];

    const claims = getClaims();
    demoClaims.forEach(claim => {
        claims.push({
            ...claim,
            claimId: generateId(),
        });
    });
    saveClaims(claims);
}
