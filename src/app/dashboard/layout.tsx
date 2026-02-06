'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { getCurrentSession, logout } from '@/lib/auth';
import { initializeDemoData } from '@/lib/db';
import { Session } from '@/lib/types';

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const [session, setSession] = useState<Session | null>(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const currentSession = getCurrentSession();
        if (!currentSession) {
            router.push('/');
            return;
        }
        setSession(currentSession);
        // Initialize demo data for first-time users
        initializeDemoData(currentSession.userId);
        setLoading(false);
    }, [router]);

    const handleLogout = () => {
        logout();
        router.push('/');
    };

    const navItems = [
        { href: '/dashboard', icon: '📊', label: 'Dashboard' },
        { href: '/dashboard/submit', icon: '📝', label: 'Submit Claim' },
        { href: '/dashboard/claims', icon: '📋', label: 'Claims History' },
    ];

    if (loading) {
        return (
            <div className="flex-center" style={{ minHeight: '100vh' }}>
                <div className="spinner" style={{ width: 48, height: 48 }}></div>
            </div>
        );
    }

    return (
        <div className="dashboard-layout">
            {/* Mobile Menu Toggle */}
            <button
                className="mobile-menu-toggle"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                aria-label="Toggle menu"
            >
                {sidebarOpen ? '✕' : '☰'}
            </button>

            {/* Sidebar */}
            <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
                <div className="sidebar-logo">
                    <div className="sidebar-logo-icon">🏛️</div>
                    <span className="sidebar-logo-text">Horizon</span>
                </div>

                <nav className="sidebar-nav">
                    {navItems.map(item => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`nav-item ${pathname === item.href ? 'active' : ''}`}
                            onClick={() => setSidebarOpen(false)}
                        >
                            <span className="nav-item-icon">{item.icon}</span>
                            <span>{item.label}</span>
                        </Link>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <div className="user-info">
                        <div className="user-avatar">
                            {session?.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <div className="user-name">{session?.fullName}</div>
                            <div className="user-email">{session?.email}</div>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="btn btn-ghost btn-full"
                        style={{ justifyContent: 'flex-start', padding: 'var(--spacing-md)' }}
                    >
                        <span>🚪</span>
                        <span>Sign Out</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="main-content">
                {children}
            </main>

            {/* Overlay for mobile sidebar */}
            {sidebarOpen && (
                <div
                    style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(0,0,0,0.5)',
                        zIndex: 150,
                    }}
                    onClick={() => setSidebarOpen(false)}
                />
            )}
        </div>
    );
}
