'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { register, validateEmail, validatePassword } from '@/lib/auth';
import { RegisterFormData } from '@/lib/types';

export default function RegisterPage() {
    const router = useRouter();
    const [formData, setFormData] = useState<RegisterFormData>({
        fullName: '',
        email: '',
        policyHolderId: '',
        password: '',
        confirmPassword: '',
    });
    const [errors, setErrors] = useState<Partial<RegisterFormData>>({});
    const [generalError, setGeneralError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);

    const validateField = (name: string, value: string): string => {
        switch (name) {
            case 'fullName':
                return value.trim() ? '' : 'Full name is required';
            case 'email':
                return validateEmail(value) ? '' : 'Please enter a valid email';
            case 'policyHolderId':
                return value.trim() ? '' : 'Policyholder ID is required';
            case 'password':
                const pwResult = validatePassword(value);
                return pwResult.valid ? '' : pwResult.message;
            case 'confirmPassword':
                return value === formData.password ? '' : 'Passwords do not match';
            default:
                return '';
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        // Clear errors on change
        setErrors(prev => ({ ...prev, [name]: '' }));
        setGeneralError('');
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const error = validateField(name, value);
        if (error) {
            setErrors(prev => ({ ...prev, [name]: error }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setGeneralError('');

        // Validate all fields
        const newErrors: Partial<RegisterFormData> = {};
        Object.keys(formData).forEach(key => {
            const error = validateField(key, formData[key as keyof RegisterFormData]);
            if (error) {
                newErrors[key as keyof RegisterFormData] = error;
            }
        });

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            setIsLoading(false);
            return;
        }

        const result = register(formData);

        if (result.success) {
            setShowSuccess(true);
            setTimeout(() => {
                router.push('/');
            }, 2000);
        } else {
            setGeneralError(result.error || 'Registration failed');
            setIsLoading(false);
        }
    };

    if (showSuccess) {
        return (
            <div className="auth-container">
                <div className="auth-card animate-fade-in" style={{ textAlign: 'center' }}>
                    <div style={{
                        fontSize: '64px',
                        marginBottom: 'var(--spacing-lg)'
                    }}>
                        ✅
                    </div>
                    <h1 className="auth-title">Account Created!</h1>
                    <p className="auth-subtitle">
                        Redirecting you to the login page...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="auth-container">
            <div className="auth-card animate-fade-in">
                <div className="auth-logo">
                    <div className="auth-logo-icon">🏛️</div>
                    <span className="auth-logo-text">Horizon Claims</span>
                </div>

                <h1 className="auth-title">Create Account</h1>
                <p className="auth-subtitle">Join Horizon to manage your insurance claims</p>

                <form onSubmit={handleSubmit}>
                    {generalError && (
                        <div className="form-error" style={{
                            background: 'var(--color-error-bg)',
                            padding: 'var(--spacing-md)',
                            borderRadius: 'var(--border-radius-md)',
                            marginBottom: 'var(--spacing-lg)',
                            textAlign: 'center'
                        }}>
                            {generalError}
                        </div>
                    )}

                    <div className="form-group">
                        <label htmlFor="fullName" className="form-label">Full Name</label>
                        <input
                            type="text"
                            id="fullName"
                            name="fullName"
                            className={`form-input ${errors.fullName ? 'error' : ''}`}
                            placeholder="John Smith"
                            value={formData.fullName}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            required
                        />
                        {errors.fullName && <span className="form-error">{errors.fullName}</span>}
                    </div>

                    <div className="form-group">
                        <label htmlFor="email" className="form-label">Email Address</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            className={`form-input ${errors.email ? 'error' : ''}`}
                            placeholder="you@example.com"
                            value={formData.email}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            required
                        />
                        {errors.email && <span className="form-error">{errors.email}</span>}
                    </div>

                    <div className="form-group">
                        <label htmlFor="policyHolderId" className="form-label">Policyholder ID</label>
                        <input
                            type="text"
                            id="policyHolderId"
                            name="policyHolderId"
                            className={`form-input ${errors.policyHolderId ? 'error' : ''}`}
                            placeholder="Your unique policyholder ID"
                            value={formData.policyHolderId}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            required
                        />
                        {errors.policyHolderId && <span className="form-error">{errors.policyHolderId}</span>}
                    </div>

                    <div className="form-group">
                        <label htmlFor="password" className="form-label">Password</label>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            className={`form-input ${errors.password ? 'error' : ''}`}
                            placeholder="Min. 8 characters"
                            value={formData.password}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            required
                        />
                        {errors.password && <span className="form-error">{errors.password}</span>}
                    </div>

                    <div className="form-group">
                        <label htmlFor="confirmPassword" className="form-label">Confirm Password</label>
                        <input
                            type="password"
                            id="confirmPassword"
                            name="confirmPassword"
                            className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
                            placeholder="Repeat your password"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            required
                        />
                        {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary btn-full btn-lg"
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <>
                                <span className="spinner"></span>
                                Creating Account...
                            </>
                        ) : (
                            'Create Account'
                        )}
                    </button>
                </form>

                <p className="auth-footer">
                    Already have an account?{' '}
                    <Link href="/">Sign In</Link>
                </p>
            </div>
        </div>
    );
}
