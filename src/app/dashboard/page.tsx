'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { getCurrentSession } from '@/lib/auth';
import { getClaimsByUser } from '@/lib/db';
import { Claim, DashboardStats } from '@/lib/types';

// Animated counter component
function AnimatedCounter({ value, prefix = '', suffix = '', duration = 1000 }: {
    value: number;
    prefix?: string;
    suffix?: string;
    duration?: number;
}) {
    const [displayValue, setDisplayValue] = useState(0);

    useEffect(() => {
        const startTime = Date.now();
        const startValue = displayValue;

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Easing function for smooth animation
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = startValue + (value - startValue) * eased;

            setDisplayValue(current);

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        requestAnimationFrame(animate);
    }, [value, duration]);

    const formattedValue = prefix === '$'
        ? displayValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : Math.round(displayValue).toString();

    return <span>{prefix}{formattedValue}{suffix}</span>;
}

// Status badge component
function StatusBadge({ status }: { status: string }) {
    const statusClass = status.toLowerCase().replace(' ', '-');
    return <span className={`badge badge-${statusClass}`}>{status}</span>;
}

// Format date helper
function formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

// Format currency helper
function formatCurrency(amount: number): string {
    return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function DashboardPage() {
    const [stats, setStats] = useState<DashboardStats>({
        totalCredited: 0,
        totalClaims: 0,
        approvedClaims: 0,
        creditedClaims: 0,
        processingClaims: 0,
    });
    const [recentClaims, setRecentClaims] = useState<Claim[]>([]);
    const [loading, setLoading] = useState(true);

    const loadDashboardData = useCallback(() => {
        const session = getCurrentSession();
        if (!session) return;

        const claims = getClaimsByUser(session.userId);

        // Calculate stats
        const creditedClaims = claims.filter(c => c.status === 'Credited');
        const approvedClaims = claims.filter(c => c.status === 'Approved' || c.status === 'Credited');
        const processingClaims = claims.filter(c => c.status === 'Processing');

        const totalCredited = creditedClaims.reduce((sum, c) => sum + (c.creditedAmount || 0), 0);

        setStats({
            totalCredited,
            totalClaims: claims.length,
            approvedClaims: approvedClaims.length,
            creditedClaims: creditedClaims.length,
            processingClaims: processingClaims.length,
        });

        // Get recent claims (sorted by submitted date, most recent first)
        const sorted = [...claims].sort((a, b) =>
            new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
        );
        setRecentClaims(sorted.slice(0, 5));
        setLoading(false);
    }, []);

    useEffect(() => {
        loadDashboardData();
        // Poll for updates every 3 seconds to show real-time changes
        const interval = setInterval(loadDashboardData, 3000);
        return () => clearInterval(interval);
    }, [loadDashboardData]);

    if (loading) {
        return (
            <div className="flex-center" style={{ minHeight: '50vh' }}>
                <div className="spinner" style={{ width: 48, height: 48 }}></div>
            </div>
        );
    }

    return (
        <div className="animate-fade-in">
            <div className="page-header">
                <h1 className="page-title">Dashboard</h1>
                <p className="page-subtitle">
                    Track your insurance claims and credited settlements
                </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-4" style={{ marginBottom: 'var(--spacing-2xl)' }}>
                <div className="stat-card animate-fade-in stagger-1">
                    <div className="stat-card-icon">💰</div>
                    <div className="stat-card-value credited">
                        <AnimatedCounter value={stats.totalCredited} prefix="$" />
                    </div>
                    <div className="stat-card-label">Total Credited</div>
                </div>

                <div className="stat-card animate-fade-in stagger-2">
                    <div className="stat-card-icon">📄</div>
                    <div className="stat-card-value">
                        <AnimatedCounter value={stats.totalClaims} />
                    </div>
                    <div className="stat-card-label">Total Claims</div>
                </div>

                <div className="stat-card animate-fade-in stagger-3">
                    <div className="stat-card-icon">✅</div>
                    <div className="stat-card-value">
                        <AnimatedCounter value={stats.approvedClaims} />
                    </div>
                    <div className="stat-card-label">Approved</div>
                </div>

                <div className="stat-card animate-fade-in stagger-4">
                    <div className="stat-card-icon">⏳</div>
                    <div className="stat-card-value">
                        <AnimatedCounter value={stats.processingClaims} />
                    </div>
                    <div className="stat-card-label">Processing</div>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="card" style={{ marginBottom: 'var(--spacing-2xl)' }}>
                <div className="card-header">
                    <h2 className="card-title">Quick Actions</h2>
                </div>
                <div className="flex gap-md" style={{ flexWrap: 'wrap' }}>
                    <Link href="/dashboard/submit" className="btn btn-primary">
                        <span>📝</span> Submit New Claim
                    </Link>
                    <Link href="/dashboard/claims" className="btn btn-secondary">
                        <span>📋</span> View All Claims
                    </Link>
                </div>
            </div>

            {/* Recent Activity */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">Recent Activity</h2>
                    <Link href="/dashboard/claims" className="btn btn-ghost btn-sm">
                        View All →
                    </Link>
                </div>

                {recentClaims.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state-icon">📋</div>
                        <h3 className="empty-state-title">No claims yet</h3>
                        <p className="empty-state-description">
                            Submit your first insurance claim to get started
                        </p>
                        <Link href="/dashboard/submit" className="btn btn-primary">
                            Submit Claim
                        </Link>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                        {recentClaims.map((claim, index) => (
                            <div
                                key={claim.claimId}
                                className="claim-item animate-fade-in"
                                style={{ animationDelay: `${index * 0.1}s` }}
                            >
                                <div className="claim-header">
                                    <div>
                                        <h3 className="claim-title">{claim.title}</h3>
                                        <span className="claim-policy">{claim.policyNumber}</span>
                                    </div>
                                    <StatusBadge status={claim.status} />
                                </div>

                                <div className="claim-amounts">
                                    <div className="claim-amount">
                                        <div className="claim-amount-label">Requested</div>
                                        <div className="claim-amount-value">
                                            {formatCurrency(claim.requestedAmount)}
                                        </div>
                                    </div>
                                    <div className="claim-amount">
                                        <div className="claim-amount-label">Approved</div>
                                        <div className={`claim-amount-value ${claim.approvedAmount ? '' : 'pending'}`}>
                                            {claim.approvedAmount ? formatCurrency(claim.approvedAmount) : '—'}
                                        </div>
                                    </div>
                                    <div className="claim-amount">
                                        <div className="claim-amount-label">Credited</div>
                                        <div className={`claim-amount-value ${claim.creditedAmount ? 'credited' : 'pending'}`}>
                                            {claim.creditedAmount ? formatCurrency(claim.creditedAmount) : '—'}
                                        </div>
                                    </div>
                                </div>

                                <div className="claim-footer">
                                    <div className="claim-dates">
                                        <div className="claim-date">
                                            Submitted: <span>{formatDate(claim.submittedAt)}</span>
                                        </div>
                                        {claim.creditedAt && (
                                            <div className="claim-date">
                                                Credited: <span>{formatDate(claim.creditedAt)}</span>
                                            </div>
                                        )}
                                    </div>
                                    {claim.settlementReference && (
                                        <div className="claim-settlement">
                                            {claim.settlementReference}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
