'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getCurrentSession } from '@/lib/auth';
import { validatePolicyNumber } from '@/lib/auth';
import { createClaim, simulateClaimProgression } from '@/lib/db';
import { ClaimFormData } from '@/lib/types';

export default function SubmitClaimPage() {
    const router = useRouter();
    const [formData, setFormData] = useState<ClaimFormData>({
        policyNumber: '',
        title: '',
        description: '',
        requestedAmount: 0,
        incidentDate: '',
        additionalNotes: '',
    });
    const [errors, setErrors] = useState<Partial<Record<keyof ClaimFormData, string>>>({});
    const [generalError, setGeneralError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);

    const validateField = (name: string, value: string | number): string => {
        switch (name) {
            case 'policyNumber':
                if (!value) return 'Policy number is required';
                if (!validatePolicyNumber(value as string)) {
                    return 'Policy number is required';
                }
                return '';
            case 'title':
                if (!(value as string).trim()) return 'Claim title is required';
                if ((value as string).length < 5) return 'Title must be at least 5 characters';
                return '';
            case 'description':
                if (!(value as string).trim()) return 'Description is required';
                if ((value as string).length < 20) return 'Description must be at least 20 characters';
                return '';
            case 'requestedAmount':
                if (!value || (value as number) <= 0) return 'Amount must be greater than 0';
                if ((value as number) > 1000000) return 'Amount cannot exceed $1,000,000';
                return '';
            case 'incidentDate':
                if (!value) return 'Incident date is required';
                const date = new Date(value as string);
                const today = new Date();
                today.setHours(23, 59, 59, 999);
                if (date > today) return 'Incident date cannot be in the future';
                return '';
            default:
                return '';
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        const processedValue = type === 'number' ? parseFloat(value) || 0 : value;

        setFormData(prev => ({ ...prev, [name]: processedValue }));
        setErrors(prev => ({ ...prev, [name]: '' }));
        setGeneralError('');
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        const processedValue = type === 'number' ? parseFloat(value) || 0 : value;
        const error = validateField(name, processedValue);
        if (error) {
            setErrors(prev => ({ ...prev, [name]: error }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setGeneralError('');

        // Validate all required fields
        const newErrors: Partial<Record<keyof ClaimFormData, string>> = {};
        const fieldsToValidate: (keyof ClaimFormData)[] = [
            'policyNumber', 'title', 'description', 'requestedAmount', 'incidentDate'
        ];

        fieldsToValidate.forEach(key => {
            const value = formData[key];
            const error = validateField(key, value as string | number);
            if (error) {
                newErrors[key] = error;
            }
        });

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            setIsLoading(false);
            return;
        }

        // Get current session
        const session = getCurrentSession();
        if (!session) {
            setGeneralError('Session expired. Please log in again.');
            setIsLoading(false);
            return;
        }

        try {
            // Create the claim
            const claim = createClaim({
                userId: session.userId,
                policyNumber: formData.policyNumber.toUpperCase(),
                title: formData.title.trim(),
                description: formData.description.trim(),
                requestedAmount: formData.requestedAmount,
                incidentDate: formData.incidentDate,
                additionalNotes: formData.additionalNotes?.trim(),
            });

            // Start the simulation for claim progression
            simulateClaimProgression(claim.claimId);

            setShowSuccess(true);
        } catch {
            setGeneralError('Failed to submit claim. Please try again.');
            setIsLoading(false);
        }
    };

    if (showSuccess) {
        return (
            <div className="animate-fade-in" style={{ textAlign: 'center', paddingTop: 'var(--spacing-3xl)' }}>
                <div style={{
                    fontSize: '80px',
                    marginBottom: 'var(--spacing-xl)'
                }}>
                    ✅
                </div>
                <h1 style={{ fontSize: 'var(--font-size-3xl)', marginBottom: 'var(--spacing-md)' }}>
                    Claim Submitted Successfully!
                </h1>
                <p style={{
                    color: 'var(--color-text-secondary)',
                    marginBottom: 'var(--spacing-md)',
                    maxWidth: '500px',
                    margin: '0 auto var(--spacing-xl)'
                }}>
                    Your claim is now being processed. You'll receive updates as it progresses through our approval system.
                </p>
                <div style={{
                    background: 'var(--color-info-bg)',
                    border: '1px solid var(--color-info)',
                    borderRadius: 'var(--border-radius-md)',
                    padding: 'var(--spacing-lg)',
                    maxWidth: '400px',
                    margin: '0 auto var(--spacing-2xl)',
                    textAlign: 'left'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)', marginBottom: 'var(--spacing-sm)' }}>
                        <span>ℹ️</span>
                        <strong>What happens next?</strong>
                    </div>
                    <ul style={{ color: 'var(--color-text-secondary)', paddingLeft: 'var(--spacing-lg)', margin: 0 }}>
                        <li>Processing: ~5 seconds</li>
                        <li>Approval: ~5 more seconds</li>
                        <li>Credit: ~5 more seconds</li>
                    </ul>
                </div>
                <div className="flex-center gap-md">
                    <Link href="/dashboard" className="btn btn-primary">
                        Go to Dashboard
                    </Link>
                    <Link href="/dashboard/claims" className="btn btn-secondary">
                        View All Claims
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="animate-fade-in">
            <div className="page-header">
                <h1 className="page-title">Submit New Claim</h1>
                <p className="page-subtitle">
                    Fill out the form below to submit your insurance claim
                </p>
            </div>

            <div className="card" style={{ maxWidth: '700px' }}>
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
                        <label htmlFor="policyNumber" className="form-label">
                            Insurance Policy Number *
                        </label>
                        <input
                            type="text"
                            id="policyNumber"
                            name="policyNumber"
                            className={`form-input ${errors.policyNumber ? 'error' : ''}`}
                            placeholder="Enter your policy number"
                            value={formData.policyNumber}
                            onChange={handleChange}
                            onBlur={handleBlur}
                        />
                        {errors.policyNumber && (
                            <span className="form-error">{errors.policyNumber}</span>
                        )}
                    </div>

                    <div className="form-group">
                        <label htmlFor="title" className="form-label">
                            Claim Title *
                        </label>
                        <input
                            type="text"
                            id="title"
                            name="title"
                            className={`form-input ${errors.title ? 'error' : ''}`}
                            placeholder="e.g., Vehicle Damage Claim"
                            value={formData.title}
                            onChange={handleChange}
                            onBlur={handleBlur}
                        />
                        {errors.title && <span className="form-error">{errors.title}</span>}
                    </div>

                    <div className="form-group">
                        <label htmlFor="description" className="form-label">
                            Claim Description *
                        </label>
                        <textarea
                            id="description"
                            name="description"
                            className={`form-textarea ${errors.description ? 'error' : ''}`}
                            placeholder="Provide a detailed description of the incident and the damages or losses incurred..."
                            value={formData.description}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            rows={4}
                        />
                        {errors.description && <span className="form-error">{errors.description}</span>}
                    </div>

                    <div className="grid grid-cols-2" style={{ gap: 'var(--spacing-lg)' }}>
                        <div className="form-group">
                            <label htmlFor="requestedAmount" className="form-label">
                                Amount Requested ($) *
                            </label>
                            <input
                                type="number"
                                id="requestedAmount"
                                name="requestedAmount"
                                className={`form-input ${errors.requestedAmount ? 'error' : ''}`}
                                placeholder="0.00"
                                min="0"
                                step="0.01"
                                value={formData.requestedAmount || ''}
                                onChange={handleChange}
                                onBlur={handleBlur}
                            />
                            {errors.requestedAmount && <span className="form-error">{errors.requestedAmount}</span>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="incidentDate" className="form-label">
                                Incident Date *
                            </label>
                            <input
                                type="date"
                                id="incidentDate"
                                name="incidentDate"
                                className={`form-input ${errors.incidentDate ? 'error' : ''}`}
                                value={formData.incidentDate}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                max={new Date().toISOString().split('T')[0]}
                            />
                            {errors.incidentDate && <span className="form-error">{errors.incidentDate}</span>}
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="additionalNotes" className="form-label">
                            Additional Notes (Optional)
                        </label>
                        <textarea
                            id="additionalNotes"
                            name="additionalNotes"
                            className="form-textarea"
                            placeholder="Any additional information that might be relevant to your claim..."
                            value={formData.additionalNotes}
                            onChange={handleChange}
                            rows={3}
                        />
                    </div>

                    <div style={{
                        display: 'flex',
                        gap: 'var(--spacing-md)',
                        marginTop: 'var(--spacing-xl)',
                        flexWrap: 'wrap'
                    }}>
                        <button
                            type="submit"
                            className="btn btn-primary btn-lg"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <>
                                    <span className="spinner"></span>
                                    Submitting...
                                </>
                            ) : (
                                <>
                                    <span>📤</span>
                                    Submit Claim
                                </>
                            )}
                        </button>
                        <Link href="/dashboard" className="btn btn-secondary btn-lg">
                            Cancel
                        </Link>
                    </div>
                </form>
            </div>
        </div>
    );
}
