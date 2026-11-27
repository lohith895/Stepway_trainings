import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { AlertCircle, CheckCircle2, RefreshCw, Users, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import PortalHeader from './PortalHeader';
import AccountSidebar from './AccountSidebar';
import EnquiryFilters from './EnquiryFilters';
import EnquiryCard from './EnquiryCard';
import { API_ADMIN } from '../config/api';

const PAGE_SIZE = 20;

export default function AdminEnquiriesScreen({
  profile,
  onNavigate,
  onLogout,
  notificationsProps,
  enquiryBadgeCount = 0,
  sseRefreshKey = 0,
  onCountsUpdated
}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const parseFiltersFromUrl = useCallback(() => {
    const statusParam = searchParams.getAll('status');
    return {
      status: statusParam,
      stage: searchParams.get('stage') || '',
      batch: searchParams.get('batch') || '',
      followUpDate: searchParams.get('followUpDate') || '',
      followUpFrom: searchParams.get('followUpFrom') || '',
      followUpTo: searchParams.get('followUpTo') || '',
      followUpSlot: searchParams.get('followUpSlot') || '',
      enquiryFrom: searchParams.get('enquiryFrom') || '',
      enquiryTo: searchParams.get('enquiryTo') || '',
      search: searchParams.get('search') || '',
      sort: searchParams.get('sort') || 'newest',
      page: Number(searchParams.get('page') || 0)
    };
  }, [searchParams]);

  const [filters, setFilters] = useState(parseFiltersFromUrl);
  const [debouncedSearch, setDebouncedSearch] = useState(filters.search);
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({});
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const authHeaders = useMemo(() => ({
    'X-Admin-Email': profile?.email || '',
    'X-Admin-Token': profile?.sessionToken || ''
  }), [profile?.email, profile?.sessionToken]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(filters.search), 300);
    return () => clearTimeout(t);
  }, [filters.search]);

  // Sync filters to URL query params
  useEffect(() => {
    const next = new URLSearchParams();
    (filters.status || []).forEach((s) => next.append('status', s));
    if (filters.stage) next.set('stage', filters.stage);
    if (filters.batch) next.set('batch', filters.batch);
    if (filters.followUpDate) next.set('followUpDate', filters.followUpDate);
    if (filters.followUpFrom) next.set('followUpFrom', filters.followUpFrom);
    if (filters.followUpTo) next.set('followUpTo', filters.followUpTo);
    if (filters.followUpSlot) next.set('followUpSlot', filters.followUpSlot);
    if (filters.enquiryFrom) next.set('enquiryFrom', filters.enquiryFrom);
    if (filters.enquiryTo) next.set('enquiryTo', filters.enquiryTo);
    if (filters.search) next.set('search', filters.search);
    if (filters.sort && filters.sort !== 'newest') next.set('sort', filters.sort);
    if (filters.page > 0) next.set('page', String(filters.page));
    setSearchParams(next, { replace: true });
  }, [filters, setSearchParams]);

  const buildQueryParams = useCallback(() => {
    const params = new URLSearchParams();
    (filters.status || []).forEach((s) => params.append('status', s));
    if (filters.stage) params.set('stage', filters.stage);
    if (filters.batch) params.set('batch', filters.batch);
    if (filters.followUpDate) params.set('followUpDate', filters.followUpDate);
    if (filters.followUpFrom) params.set('followUpFrom', filters.followUpFrom);
    if (filters.followUpTo) params.set('followUpTo', filters.followUpTo);
    if (filters.followUpSlot) params.set('followUpSlot', filters.followUpSlot);
    if (filters.enquiryFrom) params.set('enquiryFrom', filters.enquiryFrom);
    if (filters.enquiryTo) params.set('enquiryTo', filters.enquiryTo);
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    params.set('sort', filters.sort || 'newest');
    params.set('page', String(filters.page || 0));
    params.set('size', String(PAGE_SIZE));
    return params;
  }, [filters, debouncedSearch]);

  const fetchEnquiries = useCallback(async (showSpinner = true) => {
    if (!profile?.email || !profile?.sessionToken) return;
    if (showSpinner) setLoading(true);
    try {
      const params = buildQueryParams();
      const res = await axios.get(`${API_ADMIN}/enquiries?${params.toString()}`, {
        headers: authHeaders
      });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
      setTotalPages(res.data?.totalPages || 0);
      setCounts(res.data?.counts || {});
      if (onCountsUpdated) onCountsUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load enquiries.'
      });
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [profile?.email, profile?.sessionToken, buildQueryParams, authHeaders, onCountsUpdated]);

  useEffect(() => {
    fetchEnquiries(true);
  }, [fetchEnquiries, sseRefreshKey]);

  const activeTab = useMemo(() => {
    if (filters.stage === 'due' && filters.status.length === 0) return 'due';
    if (filters.stage === 'scheduled' && filters.followUpDate === 'today') return 'scheduledToday';
    if (filters.status.length === 1 && !filters.stage && !filters.followUpDate) return filters.status[0];
    if (filters.status.length === 0 && !filters.stage && !filters.followUpDate && !filters.batch && !filters.followUpSlot) return 'all';
    return '';
  }, [filters]);

  const handleTabSelect = (tabKey) => {
    const base = {
      status: [],
      stage: '',
      batch: '',
      followUpDate: '',
      followUpFrom: '',
      followUpTo: '',
      followUpSlot: '',
      enquiryFrom: '',
      enquiryTo: '',
      search: filters.search,
      sort: filters.sort,
      page: 0
    };
    if (tabKey === 'new') base.status = ['new'];
    else if (tabKey === 'due') base.stage = 'due';
    else if (tabKey === 'scheduledToday') {
      base.stage = 'scheduled';
      base.followUpDate = 'today';
    } else if (['interested', 'moderately_interested', 'not_interested'].includes(tabKey)) {
      base.status = [tabKey];
    }
    setFilters(base);
  };

  const handleFilterChange = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleClearFilters = () => {
    setFilters({
      status: [],
      stage: '',
      batch: '',
      followUpDate: '',
      followUpFrom: '',
      followUpTo: '',
      followUpSlot: '',
      enquiryFrom: '',
      enquiryTo: '',
      search: '',
      sort: 'newest',
      page: 0
    });
  };

  const runOptimisticMutation = async (id, optimisticUpdate, apiCall, successText) => {
    const snapshot = items;
    setBusyId(id);
    setFeedback(null);
    setItems((prev) => prev.map((item) => (item.id === id ? optimisticUpdate(item) : item)));
    try {
      const res = await apiCall();
      if (res.data) {
        setItems((prev) => prev.map((item) => (item.id === id ? res.data : item)));
      }
      setFeedback({ type: 'success', message: successText });
      fetchEnquiries(false);
    } catch (err) {
      setItems(snapshot); // rollback
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Action rejected by server. Changes rolled back.'
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = (id, status) => {
    runOptimisticMutation(
      id,
      (item) => ({
        ...item,
        status,
        stage: status === 'interested' || status === 'not_interested' ? 'closed' : 'open'
      }),
      () => axios.patch(`${API_ADMIN}/enquiries/${id}/status`, { status }, { headers: authHeaders }),
      'Enquiry status updated.'
    );
  };

  const handleScheduleFollowUp = async (id, { date, slot }) => {
    await runOptimisticMutation(
      id,
      (item) => ({
        ...item,
        stage: 'scheduled',
        followUp: { ...(item.followUp || {}), date, slot }
      }),
      () => axios.patch(`${API_ADMIN}/enquiries/${id}/follow-up`, { date, slot }, { headers: authHeaders }),
      'Follow-up scheduled.'
    );
  };

  const handleCancelFollowUp = (id) => {
    runOptimisticMutation(
      id,
      (item) => ({ ...item, stage: 'open', followUp: null }),
      () => axios.delete(`${API_ADMIN}/enquiries/${id}/follow-up`, { headers: authHeaders }),
      'Follow-up cancelled.'
    );
  };

  const handleReopen = (id) => {
    runOptimisticMutation(
      id,
      (item) => ({ ...item, stage: 'open', status: 'new' }),
      () => axios.patch(`${API_ADMIN}/enquiries/${id}/reopen`, {}, { headers: authHeaders }),
      'Enquiry reopened.'
    );
  };

  const handleDeleteEnquiry = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete the enquiry for "${name || 'this student'}"?`)) {
      return;
    }
    try {
      setBusyId(id);
      await axios.delete(`${API_ADMIN}/enquiries/${id}`, { headers: authHeaders });
      setItems((prev) => prev.filter((item) => item.id !== id));
      setTotal((prev) => Math.max(0, prev - 1));
      setFeedback({ type: 'success', message: 'Enquiry deleted successfully.' });
      fetchEnquiries(false);
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to delete enquiry' });
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateRemarks = async (id, remarks) => {
    return runOptimisticMutation(
      id,
      (item) => ({ ...item, remarks, notes: remarks }),
      () => axios.patch(`${API_ADMIN}/enquiries/${id}/remarks`, { remarks }, { headers: authHeaders }),
      'Remarks updated successfully.'
    );
  };

  const handleExportCsv = () => {
    const params = buildQueryParams();
    params.delete('page');
    params.delete('size');
    params.set('email', profile?.email || '');
    params.set('token', profile?.sessionToken || '');
    window.open(`${API_ADMIN}/enquiries/export?${params.toString()}`, '_blank', 'noopener');
  };

  const handlePurgeAll = async () => {
    if (!window.confirm('Are you sure you want to remove all enquiry records and test data? This cannot be undone.')) {
      return;
    }
    try {
      setLoading(true);
      await axios.delete(`${API_ADMIN}/enquiries/purge-all`, { headers: authHeaders });
      setItems([]);
      setTotal(0);
      setCounts({});
      onCountsUpdated?.({});
      setFeedback({ type: 'success', message: 'All test and enquiry data have been removed.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to clear data' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="portal-screen-container">
      <PortalHeader
        profile={profile}
        activeScreen="enquiries"
        onNavigate={onNavigate}
        onLogout={onLogout}
        notificationsProps={notificationsProps}
      />

      <div className="portal-main-body">
        <AccountSidebar
          activeTab="enquiries"
          onNavigate={onNavigate}
          isAdmin={profile?.role === 'ADMIN'}
          enquiryBadgeCount={enquiryBadgeCount}
        />

        <main className="portal-content-area">
          <div className="enq-page-header">
            <div>
              <h1 className="portal-screen-title">Enquired Students</h1>
              <div className="portal-title-underline" />
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {total > 0 && (
                <button
                  type="button"
                  className="btn-refresh-approvals"
                  style={{ borderColor: '#ef4444', color: '#b91c1c' }}
                  onClick={handlePurgeAll}
                  disabled={loading}
                  title="Remove all test/dummy enquiries"
                >
                  <Trash2 size={16} />
                  <span>Clear All</span>
                </button>
              )}
              <button
                type="button"
                className="btn-refresh-approvals"
                onClick={() => fetchEnquiries(true)}
                disabled={loading}
              >
                <RefreshCw size={16} className={loading ? 'spin-icon' : ''} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {feedback && (
            <div className={`portal-alert alert-${feedback.type}`} role="status">
              {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
              <span>{feedback.message}</span>
            </div>
          )}

          <EnquiryFilters
            filters={filters}
            counts={counts}
            activeTab={activeTab}
            onTabSelect={handleTabSelect}
            onFilterChange={handleFilterChange}
            onClearFilters={handleClearFilters}
            onExportCsv={handleExportCsv}
          />

          {loading ? (
            <div className="enq-cards-grid">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="enq-card enq-skeleton-card" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="empty-approvals-card glossy-card">
              <Users size={44} className="empty-check-icon" />
              <h3>{total === 0 && !debouncedSearch ? 'No enquiries yet' : 'No matching enquiries'}</h3>
              <p>
                {total === 0 && !debouncedSearch
                  ? 'New student enquiries submitted from the website will appear here in real time.'
                  : 'Try adjusting your search or clearing the active filters.'}
              </p>
            </div>
          ) : (
            <>
              <div className="enq-cards-grid">
                {items.map((enquiry) => (
                  <EnquiryCard
                    key={enquiry.id}
                    enquiry={enquiry}
                    busy={busyId === enquiry.id}
                    onStatusChange={handleStatusChange}
                    onScheduleFollowUp={handleScheduleFollowUp}
                    onCancelFollowUp={handleCancelFollowUp}
                    onReopen={handleReopen}
                    onDelete={handleDeleteEnquiry}
                    onUpdateRemarks={handleUpdateRemarks}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="enq-pagination">
                  <button
                    type="button"
                    className="enq-btn-secondary"
                    disabled={filters.page <= 0}
                    onClick={() => handleFilterChange({ page: filters.page - 1 })}
                  >
                    <ChevronLeft size={16} /> Previous
                  </button>
                  <span className="enq-page-info">
                    Page {filters.page + 1} of {totalPages} ({total} total)
                  </span>
                  <button
                    type="button"
                    className="enq-btn-secondary"
                    disabled={filters.page + 1 >= totalPages}
                    onClick={() => handleFilterChange({ page: filters.page + 1 })}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
