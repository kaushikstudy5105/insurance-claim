'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { getCurrentSession } from '@/lib/auth';
import { getClaimsByUser } from '@/lib/db';
import { Claim, ClaimStatus } from '@/lib/types';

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

type SortField = 'submittedAt' | 'requestedAmount' | 'status';
type SortOrder = 'asc' | 'desc';

export default function ClaimsHistoryPage() {
    const [claims, setClaims] = useState<Claim[]>([]);
    const [filteredClaims, setFilteredClaims] = useState<Claim[]>([]);
    const [loading, setLoading] = useState(true);

    // Filter states
    const [statusFilter, setStatusFilter] = useState<ClaimStatus | 'all'>('all');
    const [sortField, setSortField] = useState<SortField>('submittedAt');
    const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const loadClaims = useCallback(() => {
        const session = getCurrentSession();
        if (!session) return;

        const userClaims = getClaimsByUser(session.userId);
        setClaims(userClaims);
        setLoading(false);
    }, []);

    useEffect(() => {
        loadClaims();
        // Poll for updates every 3 seconds
        const interval = setInterval(loadClaims, 3000);
        return () => clearInterval(interval);
    }, [loadClaims]);

    // Apply filters and sorting
    useEffect(() => {
        let result = [...claims];

        // Filter by status
        if (statusFilter !== 'all') {
            result = result.filter(c => c.status === statusFilter);
        }

        // Sort
        result.sort((a, b) => {
            let comparison = 0;

            switch (sortField) {
                case 'submittedAt':
                    comparison = new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
                    break;
                case 'requestedAmount':
                    comparison = a.requestedAmount - b.requestedAmount;
                    break;
                case 'status':
                    const statusOrder = ['Processing', 'Approved', 'Credited', 'Rejected'];
                    comparison = statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status);
                    break;
            }

            return sortOrder === 'asc' ? comparison : -comparison;
        });

        setFilteredClaims(result);
        setCurrentPage(1); // Reset to first page on filter change
    }, [claims, statusFilter, sortField, sortOrder]);

    // Pagination calculations
    const totalPages = Math.ceil(filteredClaims.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedClaims = filteredClaims.slice(startIndex, startIndex + itemsPerPage);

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
                <div className="flex-between" style={{ flexWrap: 'wrap', gap: 'var(--spacing-md)' }}>
                    <div>
                        <h1 className="page-title">Claims History</h1>
                        <p className="page-subtitle">
                            View and track all your insurance claims
                        </p>
                    </div>
                    <Link href="/dashboard/submit" className="btn btn-primary">
                        <span>📝</span> Submit New Claim
                    </Link>
                </div>
            </div>

            {/* Filters */}
            <div className="filters">
                <select
                    className="filter-select"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as ClaimStatus | 'all')}
                    aria-label="Filter by status"
                >
                    <option value="all">All Statuses</option>
                    <option value="Processing">Processing</option>
                    <option value="Approved">Approved</option>
                    <option value="Credited">Credited</option>
                    <option value="Rejected">Rejected</option>
                </select>

                <select
                    className="filter-select"
                    value={sortField}
                    onChange={(e) => setSortField(e.target.value as SortField)}
                    aria-label="Sort by"
                >
                    <option value="submittedAt">Sort by Date</option>
                    <option value="requestedAmount">Sort by Amount</option>
                    <option value="status">Sort by Status</option>
                </select>

                <select
                    className="filter-select"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                    aria-label="Sort order"
                >
                    <option value="desc">Newest First</option>
                    <option value="asc">Oldest First</option>
                </select>

                <span style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)', alignSelf: 'center' }}>
                    {filteredClaims.length} claim{filteredClaims.length !== 1 ? 's' : ''} found
                </span>
            </div>

            {/* Claims List */}
            {filteredClaims.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon">📋</div>
                        <h3 className="empty-state-title">
                            {statusFilter !== 'all' ? 'No claims match your filter' : 'No claims yet'}
                        </h3>
                        <p className="empty-state-description">
                            {statusFilter !== 'all'
                                ? 'Try adjusting your filters to see more claims'
                                : 'Submit your first insurance claim to get started'}
                        </p>
                        {statusFilter !== 'all' ? (
                            <button
                                className="btn btn-secondary"
                                onClick={() => setStatusFilter('all')}
                            >
                                Clear Filters
                            </button>
                        ) : (
                            <Link href="/dashboard/submit" className="btn btn-primary">
                                Submit Claim
                            </Link>
                        )}
                    </div>
                </div>
            ) : (
                <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
                        {paginatedClaims.map((claim, index) => (
                            <div
                                key={claim.claimId}
                                className="claim-item animate-fade-in"
                                style={{ animationDelay: `${index * 0.05}s` }}
                            >
                                <div className="claim-header">
                                    <div>
                                        <h3 className="claim-title">{claim.title}</h3>
                                        <span className="claim-policy">{claim.policyNumber}</span>
                                    </div>
                                    <StatusBadge status={claim.status} />
                                </div>

                                <p className="claim-description">{claim.description}</p>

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
                                            {claim.creditedAmount ? (
                                                <span className="credit-success">
                                                    {formatCurrency(claim.creditedAmount)}
                                                </span>
                                            ) : '—'}
                                        </div>
                                    </div>
                                </div>

                                <div className="claim-footer">
                                    <div className="claim-dates">
                                        <div className="claim-date">
                                            Submitted: <span>{formatDate(claim.submittedAt)}</span>
                                        </div>
                                        {claim.approvedAt && (
                                            <div className="claim-date">
                                                Approved: <span>{formatDate(claim.approvedAt)}</span>
                                            </div>
                                        )}
                                        {claim.creditedAt && (
                                            <div className="claim-date">
                                                Credited: <span>{formatDate(claim.creditedAt)}</span>
                                            </div>
                                        )}
                                    </div>
                                    {claim.settlementReference && (
                                        <div className="claim-settlement">
                                            Ref: {claim.settlementReference}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="pagination">
                            <button
                                className="pagination-btn"
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                            >
                                ← Previous
                            </button>

                            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                                <button
                                    key={page}
                                    className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                                    onClick={() => setCurrentPage(page)}
                                >
                                    {page}
                                </button>
                            ))}

                            <button
                                className="pagination-btn"
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                            >
                                Next →
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
