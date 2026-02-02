// =====================================================
// SITES MANAGEMENT COMPONENT
// Admin interface for managing blocked/allowed sites
// =====================================================

import { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';

function SitesManagement() {
    const [blockedSites, setBlockedSites] = useState([]);
    const [allowedSites, setAllowedSites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('blocked');
    const [showAddModal, setShowAddModal] = useState(false);
    const [newSite, setNewSite] = useState({ url_pattern: '', category: '', description: '' });
    const [saving, setSaving] = useState(false);

    // Load sites
    useEffect(() => {
        loadSites();
    }, []);

    const loadSites = async () => {
        setLoading(true);
        try {
            const [blockedRes, allowedRes] = await Promise.all([
                supabase.from('blocked_sites').select('*').order('created_at', { ascending: false }),
                supabase.from('allowed_sites').select('*').order('created_at', { ascending: false })
            ]);

            if (blockedRes.data) setBlockedSites(blockedRes.data);
            if (allowedRes.data) setAllowedSites(allowedRes.data);
        } catch (error) {
            console.error('Error loading sites:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddSite = async () => {
        if (!newSite.url_pattern || !newSite.category) return;

        setSaving(true);
        try {
            const table = activeTab === 'blocked' ? 'blocked_sites' : 'allowed_sites';
            const { error } = await supabase.from(table).insert([{
                url_pattern: newSite.url_pattern.toLowerCase().trim(),
                category: newSite.category,
                description: newSite.description,
                is_active: true
            }]);

            if (error) throw error;

            setNewSite({ url_pattern: '', category: '', description: '' });
            setShowAddModal(false);
            loadSites();
        } catch (error) {
            console.error('Error adding site:', error);
            alert('Failed to add site: ' + error.message);
        } finally {
            setSaving(false);
        }
    };

    const handleToggleSite = async (site, table) => {
        try {
            const { error } = await supabase
                .from(table)
                .update({ is_active: !site.is_active })
                .eq('id', site.id);

            if (error) throw error;
            loadSites();
        } catch (error) {
            console.error('Error toggling site:', error);
        }
    };

    const handleDeleteSite = async (site, table) => {
        if (!confirm(`Delete ${site.url_pattern}?`)) return;

        try {
            const { error } = await supabase.from(table).delete().eq('id', site.id);
            if (error) throw error;
            loadSites();
        } catch (error) {
            console.error('Error deleting site:', error);
        }
    };

    const currentSites = activeTab === 'blocked' ? blockedSites : allowedSites;
    const currentTable = activeTab === 'blocked' ? 'blocked_sites' : 'allowed_sites';

    const categories = activeTab === 'blocked'
        ? ['social', 'entertainment', 'gaming', 'news', 'shopping', 'other']
        : ['education', 'reference', 'development', 'productivity', 'other'];

    // Styles
    const containerStyle = { padding: 'var(--space-6)' };

    const tabsStyle = {
        display: 'flex',
        gap: 'var(--space-2)',
        marginBottom: 'var(--space-6)'
    };

    const tabStyle = (isActive) => ({
        padding: 'var(--space-3) var(--space-5)',
        borderRadius: 'var(--radius-lg)',
        border: 'none',
        cursor: 'pointer',
        fontWeight: '600',
        fontSize: '0.95rem',
        transition: 'all 0.2s ease',
        background: isActive ? 'var(--color-primary)' : 'var(--color-surface)',
        color: isActive ? 'white' : 'var(--color-text-secondary)'
    });

    const tableStyle = {
        width: '100%',
        borderCollapse: 'collapse',
        background: 'var(--color-surface)',
        borderRadius: 'var(--radius-xl)',
        overflow: 'hidden'
    };

    const thStyle = {
        padding: 'var(--space-4)',
        textAlign: 'left',
        background: 'var(--color-surface-elevated)',
        fontWeight: '600',
        fontSize: '0.85rem',
        color: 'var(--color-text-secondary)',
        textTransform: 'uppercase',
        letterSpacing: '0.05em'
    };

    const tdStyle = {
        padding: 'var(--space-4)',
        borderTop: '1px solid var(--color-border)'
    };

    const badgeStyle = (category) => ({
        display: 'inline-block',
        padding: '4px 10px',
        borderRadius: 'var(--radius-full)',
        fontSize: '0.75rem',
        fontWeight: '500',
        background: getCategoryColor(category),
        color: 'white'
    });

    const toggleStyle = (isActive) => ({
        width: '44px',
        height: '24px',
        borderRadius: '12px',
        border: 'none',
        cursor: 'pointer',
        position: 'relative',
        transition: 'all 0.2s ease',
        background: isActive ? 'var(--color-primary)' : '#64748b'
    });

    const modalOverlayStyle = {
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
    };

    const modalStyle = {
        background: 'var(--color-surface)',
        borderRadius: 'var(--radius-xl)',
        padding: 'var(--space-6)',
        width: '100%',
        maxWidth: '450px',
        boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
    };

    const inputStyle = {
        width: '100%',
        padding: 'var(--space-3)',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--color-border)',
        background: 'var(--color-surface-elevated)',
        color: 'var(--color-text)',
        fontSize: '1rem',
        marginBottom: 'var(--space-4)'
    };

    function getCategoryColor(category) {
        const colors = {
            social: '#f43f5e',
            entertainment: '#8b5cf6',
            gaming: '#10b981',
            news: '#3b82f6',
            shopping: '#f59e0b',
            education: '#6366f1',
            reference: '#14b8a6',
            development: '#06b6d4',
            productivity: '#22c55e',
            other: '#64748b'
        };
        return colors[category] || colors.other;
    }

    if (loading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-12)' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div style={containerStyle}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
                <div>
                    <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: '700' }}>Sites Management</h2>
                    <p style={{ margin: '4px 0 0', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
                        Manage blocked and allowed sites for students
                    </p>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-2)',
                        padding: 'var(--space-3) var(--space-4)',
                        background: 'var(--color-primary)',
                        color: 'white',
                        border: 'none',
                        borderRadius: 'var(--radius-lg)',
                        fontWeight: '600',
                        cursor: 'pointer'
                    }}
                >
                    ➕ Add Site
                </button>
            </div>

            {/* Tabs */}
            <div style={tabsStyle}>
                <button style={tabStyle(activeTab === 'blocked')} onClick={() => setActiveTab('blocked')}>
                    🚫 Blocked Sites ({blockedSites.length})
                </button>
                <button style={tabStyle(activeTab === 'allowed')} onClick={() => setActiveTab('allowed')}>
                    ✅ Allowed Sites ({allowedSites.length})
                </button>
            </div>

            {/* Table */}
            <div style={{ borderRadius: 'var(--radius-xl)', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                <table style={tableStyle}>
                    <thead>
                        <tr>
                            <th style={thStyle}>Domain</th>
                            <th style={thStyle}>Category</th>
                            <th style={thStyle}>Description</th>
                            <th style={thStyle}>Status</th>
                            <th style={thStyle}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {currentSites.length === 0 ? (
                            <tr>
                                <td colSpan="5" style={{ ...tdStyle, textAlign: 'center', padding: 'var(--space-8)', color: 'var(--color-text-secondary)' }}>
                                    No sites configured yet
                                </td>
                            </tr>
                        ) : currentSites.map((site) => (
                            <tr key={site.id}>
                                <td style={tdStyle}>
                                    <span style={{ fontWeight: '500' }}>{site.url_pattern}</span>
                                </td>
                                <td style={tdStyle}>
                                    <span style={badgeStyle(site.category)}>{site.category}</span>
                                </td>
                                <td style={{ ...tdStyle, color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
                                    {site.description || '-'}
                                </td>
                                <td style={tdStyle}>
                                    <button
                                        style={toggleStyle(site.is_active)}
                                        onClick={() => handleToggleSite(site, currentTable)}
                                        title={site.is_active ? 'Active' : 'Inactive'}
                                    >
                                        <span style={{
                                            position: 'absolute',
                                            width: '18px',
                                            height: '18px',
                                            borderRadius: '50%',
                                            background: 'white',
                                            top: '3px',
                                            left: site.is_active ? '23px' : '3px',
                                            transition: 'left 0.2s ease'
                                        }}></span>
                                    </button>
                                </td>
                                <td style={tdStyle}>
                                    <button
                                        onClick={() => handleDeleteSite(site, currentTable)}
                                        style={{
                                            padding: 'var(--space-2) var(--space-3)',
                                            background: 'rgba(239, 68, 68, 0.1)',
                                            color: '#ef4444',
                                            border: 'none',
                                            borderRadius: 'var(--radius-md)',
                                            cursor: 'pointer',
                                            fontSize: '0.85rem'
                                        }}
                                    >
                                        🗑️ Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Add Modal */}
            {showAddModal && (
                <div style={modalOverlayStyle} onClick={() => setShowAddModal(false)}>
                    <div style={modalStyle} onClick={e => e.stopPropagation()}>
                        <h3 style={{ margin: '0 0 var(--space-5)', fontSize: '1.25rem' }}>
                            Add {activeTab === 'blocked' ? 'Blocked' : 'Allowed'} Site
                        </h3>

                        <label style={{ display: 'block', marginBottom: 'var(--space-2)', fontWeight: '500', fontSize: '0.9rem' }}>
                            Domain Pattern *
                        </label>
                        <input
                            type="text"
                            placeholder="e.g., facebook.com"
                            value={newSite.url_pattern}
                            onChange={e => setNewSite(prev => ({ ...prev, url_pattern: e.target.value }))}
                            style={inputStyle}
                        />

                        <label style={{ display: 'block', marginBottom: 'var(--space-2)', fontWeight: '500', fontSize: '0.9rem' }}>
                            Category *
                        </label>
                        <select
                            value={newSite.category}
                            onChange={e => setNewSite(prev => ({ ...prev, category: e.target.value }))}
                            style={inputStyle}
                        >
                            <option value="">Select category...</option>
                            {categories.map(cat => (
                                <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
                            ))}
                        </select>

                        <label style={{ display: 'block', marginBottom: 'var(--space-2)', fontWeight: '500', fontSize: '0.9rem' }}>
                            Description
                        </label>
                        <input
                            type="text"
                            placeholder="Optional description"
                            value={newSite.description}
                            onChange={e => setNewSite(prev => ({ ...prev, description: e.target.value }))}
                            style={inputStyle}
                        />

                        <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
                            <button
                                onClick={() => setShowAddModal(false)}
                                style={{
                                    flex: 1,
                                    padding: 'var(--space-3)',
                                    background: 'var(--color-surface-elevated)',
                                    border: '1px solid var(--color-border)',
                                    borderRadius: 'var(--radius-lg)',
                                    cursor: 'pointer',
                                    fontWeight: '500'
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleAddSite}
                                disabled={saving || !newSite.url_pattern || !newSite.category}
                                style={{
                                    flex: 1,
                                    padding: 'var(--space-3)',
                                    background: 'var(--color-primary)',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: 'var(--radius-lg)',
                                    cursor: saving ? 'not-allowed' : 'pointer',
                                    fontWeight: '600',
                                    opacity: saving || !newSite.url_pattern || !newSite.category ? 0.6 : 1
                                }}
                            >
                                {saving ? 'Adding...' : 'Add Site'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default SitesManagement;
