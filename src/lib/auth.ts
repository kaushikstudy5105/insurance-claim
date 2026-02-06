import { getSession, createSession, clearSession, findUserByEmail, createUser } from './db';
import { Session, RegisterFormData, LoginFormData, ApiResponse, User } from './types';

// Validation helpers
export function validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

export function validatePolicyNumber(policyNumber: string): boolean {
    // Accept any non-empty policy number
    return policyNumber.trim().length > 0;
}

export function validatePassword(password: string): { valid: boolean; message: string } {
    if (password.length < 8) {
        return { valid: false, message: 'Password must be at least 8 characters' };
    }
    if (!/[A-Z]/.test(password)) {
        return { valid: false, message: 'Password must contain at least one uppercase letter' };
    }
    if (!/[a-z]/.test(password)) {
        return { valid: false, message: 'Password must contain at least one lowercase letter' };
    }
    if (!/[0-9]/.test(password)) {
        return { valid: false, message: 'Password must contain at least one number' };
    }
    return { valid: true, message: '' };
}

// Auth functions
export function register(data: RegisterFormData): ApiResponse<User> {
    // Validate all fields
    if (!data.fullName.trim()) {
        return { success: false, error: 'Full name is required' };
    }

    if (!validateEmail(data.email)) {
        return { success: false, error: 'Invalid email address' };
    }

    if (!data.policyHolderId.trim()) {
        return { success: false, error: 'Policyholder ID is required' };
    }

    const passwordValidation = validatePassword(data.password);
    if (!passwordValidation.valid) {
        return { success: false, error: passwordValidation.message };
    }

    if (data.password !== data.confirmPassword) {
        return { success: false, error: 'Passwords do not match' };
    }

    // Check if user exists
    if (findUserByEmail(data.email)) {
        return { success: false, error: 'An account with this email already exists' };
    }

    // Create user
    const user = createUser({
        fullName: data.fullName.trim(),
        email: data.email.toLowerCase().trim(),
        policyHolderId: data.policyHolderId.trim(),
        password: data.password, // In production, this would be hashed
    });

    return { success: true, data: user };
}

export function login(data: LoginFormData): ApiResponse<Session> {
    if (!validateEmail(data.email)) {
        return { success: false, error: 'Invalid email address' };
    }

    if (!data.password) {
        return { success: false, error: 'Password is required' };
    }

    const user = findUserByEmail(data.email);
    if (!user) {
        return { success: false, error: 'Invalid email or password' };
    }

    if (user.password !== data.password) {
        return { success: false, error: 'Invalid email or password' };
    }

    const session = createSession(user);
    return { success: true, data: session };
}

export function logout(): void {
    clearSession();
}

export function getCurrentSession(): Session | null {
    return getSession();
}

export function isAuthenticated(): boolean {
    return getSession() !== null;
}
