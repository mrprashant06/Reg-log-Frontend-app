import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from './AdminLayout';
import { useAuth } from '../../context/AuthContext';
import {
  getAdminNotifications,
  retryAdminNotification,
  retryAllFailedNotifications,
} from '../../services/api';
import {
  Bell,
  Mail,
  MessageCircle,
  Search,
  RefreshCw,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';

export default function AdminNotifications() {
  const { authToken } = useAuth();
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({
    totalCount: 0,
    sentCount: 0,
    failedCount: 0,
    pendingCount: 0,
  });
  const [channelConfig, setChannelConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [bulkRetrying, setBulkRetrying] = useState(false);

  // Filters & Pagination
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  // Action & Preview state
  const [retryingId, setRetryingId] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const loadNotifications = useCallback(async () => {
    if (!authToken) return;
    try {
      setLoading(true);
      setError('');
      const data = await getAdminNotifications(
        {
          type: typeFilter,
          channel: channelFilter,
          status: statusFilter,
          query: appliedQuery,
          page,
          size: 15,
        },
        authToken
      );
      setRecords(data?.content || []);
      setSummary(
        data?.summary || {
          totalCount: 0,
          sentCount: 0,
          failedCount: 0,
          pendingCount: 0,
        }
      );
      setChannelConfig(data?.channelConfig || null);
      setTotalPages(Math.max(1, data?.totalPages || 1));
      setTotalElements(data?.totalElements || 0);
    } catch (err) {
      setError(err.message || 'Failed to load notification history');
    } finally {
      setLoading(false);
    }
  }, [authToken, typeFilter, channelFilter, statusFilter, appliedQuery, page]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleRetry = async (record) => {
    if (!record || record.messageStatus === 'SENT') return;
    try {
      setRetryingId(record.id);
      setError('');
      setToast('');
      const updated = await retryAdminNotification(record.id, authToken);
      setToast(
        updated?.messageStatus === 'SENT'
          ? `Notification #${record.id} delivered (${updated.channel})`
          : `Retry attempted for #${record.id}: status is ${updated?.messageStatus}`
      );
      await loadNotifications();
      if (selectedRecord?.id === record.id && updated) {
        setSelectedRecord(updated);
      }
    } catch (err) {
      setError(err.message || `Failed to retry notification #${record.id}`);
    } finally {
      setRetryingId(null);
    }
  };

  const handleRetryAllFailed = async () => {
    try {
      setBulkRetrying(true);
      setError('');
      setToast('');
      const res = await retryAllFailedNotifications(authToken);
      setToast(
        `Retried ${res?.totalAttempted || 0} failed notifications: ${res?.sentCount || 0} sent, ${res?.failedCount || 0} still failed.`
      );
      await loadNotifications();
    } catch (err) {
      setError(err.message || 'Bulk retry failed');
    } finally {
      setBulkRetrying(false);
    }
  };

  const formatDateTime = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatTypeLabel = (type) => {
    switch (type) {
      case 'ORDER_CONFIRMATION':
        return 'Order Confirmation';
      case 'ORDER_SHIPPED':
        return 'Order Shipped';
      case 'ORDER_OUT_FOR_DELIVERY':
        return 'Out for Delivery';
      case 'ORDER_DELIVERED':
        return 'Order Delivered';
      case 'ORDER_CANCELLATION':
        return 'Order Cancellation';
      default:
        return type || '—';
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    setAppliedQuery(searchInput.trim());
  };

  return (
    <AdminLayout title="Notification History" section="Fulfillment & CRM">
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h2>Order Notification Audit & Delivery Log</h2>
          <p>
            Track transactional Email & WhatsApp Cloud API alerts for Order Confirmation, Shipped, Out for Delivery, Delivered, and Cancelled events.
          </p>
        </div>
        <div className="admin-page-header-actions" style={{ display: 'flex', gap: '0.5rem' }}>
          {summary.failedCount > 0 && (
            <button
              onClick={handleRetryAllFailed}
              className="admin-btn admin-btn-primary admin-btn-sm"
              disabled={loading || bulkRetrying}
            >
              <RotateCcw size={14} className={bulkRetrying ? 'admin-spin' : ''} />
              <span>{bulkRetrying ? 'Retrying...' : `Retry All Failed (${summary.failedCount})`}</span>
            </button>
          )}
          <button
            onClick={loadNotifications}
            className="admin-btn admin-btn-secondary admin-btn-sm"
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'admin-spin' : ''} />
            <span>Sync Log</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            padding: '0.9rem 1.2rem',
            backgroundColor: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#DC2626',
            borderRadius: '10px',
            marginBottom: '1.25rem',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {toast && (
        <div
          style={{
            padding: '0.9rem 1.2rem',
            backgroundColor: '#ECFDF5',
            border: '1px solid #A7F3D0',
            color: '#065F46',
            borderRadius: '10px',
            marginBottom: '1.25rem',
            fontSize: '0.85rem',
            fontWeight: 600,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{toast}</span>
          <button
            onClick={() => setToast('')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#065F46' }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* KPI Metrics */}
      <div
        className="admin-metrics-grid"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}
      >
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">TOTAL DISPATCH RECORDS</span>
            <div className="admin-metric-icon-wrap">
              <Bell size={18} />
            </div>
          </div>
          <div className="admin-metric-value-row">
            <span className="admin-metric-value">{summary.totalCount ?? 0}</span>
          </div>
          <div className="admin-metric-footer">
            <span>Transactional outbox</span>
            <span>Email & WhatsApp</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">DELIVERED (SENT)</span>
            <div className="admin-metric-icon-wrap green">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="admin-metric-value-row">
            <span className="admin-metric-value">{summary.sentCount ?? 0}</span>
          </div>
          <div className="admin-metric-footer">
            <span>Verified provider acceptance</span>
            <span style={{ color: '#059669', fontWeight: 700 }}>Idempotent lock</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">PENDING / RETRY QUEUE</span>
            <div className="admin-metric-icon-wrap amber">
              <Clock size={18} />
            </div>
          </div>
          <div className="admin-metric-value-row">
            <span className="admin-metric-value">{summary.pendingCount ?? 0}</span>
          </div>
          <div className="admin-metric-footer">
            <span>Awaiting async dispatch</span>
            <span>30s sweep active</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">FAILED DELIVERIES</span>
            <div className="admin-metric-icon-wrap red">
              <XCircle size={18} />
            </div>
          </div>
          <div className="admin-metric-value-row">
            <span className="admin-metric-value">{summary.failedCount ?? 0}</span>
          </div>
          <div className="admin-metric-footer" style={{ gap: '0.5rem' }}>
            <span>Inspect or retry</span>
            <span style={{ color: '#DC2626', fontWeight: 700, whiteSpace: 'nowrap' }}>Channel isolated</span>
          </div>
        </div>
      </div>

      {/* Live Delivery Channel Readiness Banner */}
      {channelConfig && (!channelConfig.email?.configured || !channelConfig.whatsapp?.configured) && (
        <div
          style={{
            padding: '1.1rem 1.35rem',
            backgroundColor: '#FFFBEB',
            border: '1px solid #FDE68A',
            borderRadius: '10px',
            marginBottom: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.6rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontWeight: 700, color: '#92400E', fontSize: '0.9rem' }}>
            <AlertTriangle size={17} />
            <span>Action Needed: Configure Email SMTP &amp; WhatsApp Credentials in Backend <code>.env</code></span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem', fontSize: '0.8rem', color: '#78350F' }}>
            <div style={{ padding: '0.65rem 0.85rem', backgroundColor: '#FFFFFF', border: '1px solid #FDE68A', borderRadius: '8px' }}>
              <div style={{ fontWeight: 700, marginBottom: '0.2rem', color: channelConfig.email?.configured ? '#065F46' : '#991B1B' }}>
                Email (SMTP): {channelConfig.email?.configured ? 'Ready' : 'Not Configured'}
              </div>
              {channelConfig.email?.configured ? (
                <span>Host: <code>{channelConfig.email.host}</code></span>
              ) : (
                <span>Missing: <code>{(channelConfig.email?.missingFields || ['MAIL_HOST', 'MAIL_USERNAME', 'MAIL_PASSWORD']).join(', ')}</code></span>
              )}
            </div>
            <div style={{ padding: '0.65rem 0.85rem', backgroundColor: '#FFFFFF', border: '1px solid #FDE68A', borderRadius: '8px' }}>
              <div style={{ fontWeight: 700, marginBottom: '0.2rem', color: channelConfig.whatsapp?.configured ? '#065F46' : '#991B1B' }}>
                WhatsApp Cloud API: {channelConfig.whatsapp?.configured ? 'Ready' : 'Disabled / Unconfigured'}
              </div>
              {channelConfig.whatsapp?.configured ? (
                <span>API {channelConfig.whatsapp.apiVersion} connected</span>
              ) : (
                <span>Required: <code>{(channelConfig.whatsapp?.missingFields || ['WHATSAPP_ENABLED=true']).join(', ')}</code></span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Filter & History Table */}
      <div className="admin-table-container">
        <div className="admin-tabs" style={{ padding: '0 1.5rem', margin: 0, backgroundColor: '#FFFFFF', flexWrap: 'wrap' }}>
          {[
            { value: 'ALL', label: 'All Events' },
            { value: 'ORDER_CONFIRMATION', label: 'Confirmed' },
            { value: 'ORDER_SHIPPED', label: 'Shipped' },
            { value: 'ORDER_OUT_FOR_DELIVERY', label: 'Out for Delivery' },
            { value: 'ORDER_DELIVERED', label: 'Delivered' },
            { value: 'ORDER_CANCELLATION', label: 'Cancelled' },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => {
                setTypeFilter(tab.value);
                setPage(0);
              }}
              className={`admin-tab-btn ${typeFilter === tab.value ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          className="admin-table-toolbar"
          style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <form onSubmit={handleSearchSubmit} className="admin-table-search" style={{ flex: '1 1 280px', maxWidth: '420px' }}>
            <Search size={16} color="#64748B" />
            <input
              type="text"
              placeholder="Search order #, recipient, subject, or error..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                if (e.target.value === '') {
                  setAppliedQuery('');
                  setPage(0);
                }
              }}
              className="admin-input"
              style={{ height: '36px' }}
            />
          </form>

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              aria-label="Filter by channel"
              value={channelFilter}
              onChange={(e) => {
                setChannelFilter(e.target.value);
                setPage(0);
              }}
              className="admin-select"
              style={{ width: '165px', height: '36px', padding: '0.35rem 0.75rem' }}
            >
              <option value="ALL">All Channels</option>
              <option value="EMAIL">Email Only</option>
              <option value="WHATSAPP">WhatsApp Only</option>
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
              className="admin-select"
              style={{ width: '165px', height: '36px', padding: '0.35rem 0.75rem' }}
            >
              <option value="ALL">All Statuses</option>
              <option value="SENT">Sent</option>
              <option value="FAILED">Failed</option>
              <option value="PENDING">Pending</option>
            </select>

            <button
              type="button"
              onClick={handleSearchSubmit}
              className="admin-btn admin-btn-primary admin-btn-sm"
              style={{ height: '36px' }}
            >
              Apply Filters
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="admin-table-responsive">
          <table className="admin-table" style={{ minWidth: '880px' }}>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Order ID</th>
                <th>Event Type</th>
                <th>Channel</th>
                <th>Recipient</th>
                <th>Delivery Status</th>
                <th>Diagnostics / Message ID</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && records.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
                    Loading notification audit history...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
                    No notifications match the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((rec) => {
                  const isSent = rec.messageStatus === 'SENT';
                  const isFailed = rec.messageStatus === 'FAILED';
                  const statusBadge = isSent
                    ? 'admin-badge-success'
                    : isFailed
                    ? 'admin-badge-danger'
                    : 'admin-badge-warning';

                  return (
                    <tr key={rec.id}>
                      <td style={{ fontSize: '0.78rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                        <div style={{ color: '#0F172A', fontWeight: 600 }}>
                          {formatDateTime(rec.sentAt || rec.createdAt)}
                        </div>
                        <div style={{ fontSize: '0.7rem' }}>
                          {rec.sentAt ? 'Delivered' : `Created (${rec.retryCount || 0}/${rec.maxRetries || 3} tries)`}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.84rem' }}>
                          #{rec.orderNumber || rec.orderId}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#64748B' }}>Order PK: {rec.orderId}</div>
                      </td>
                      <td>
                        <span
                          className={`admin-badge ${
                            rec.notificationType === 'ORDER_CANCELLATION'
                              ? 'admin-badge-danger'
                              : rec.notificationType === 'ORDER_DELIVERED'
                              ? 'admin-badge-success'
                              : rec.notificationType === 'ORDER_SHIPPED' || rec.notificationType === 'ORDER_OUT_FOR_DELIVERY'
                              ? 'admin-badge-warning'
                              : 'admin-badge-blue'
                          }`}
                        >
                          {formatTypeLabel(rec.notificationType)}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, fontSize: '0.82rem' }}>
                          {rec.channel === 'EMAIL' ? (
                            <>
                              <Mail size={14} color="#0F172A" /> Email
                            </>
                          ) : (
                            <>
                              <MessageCircle size={14} color="#059669" /> WhatsApp
                            </>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0F172A', fontSize: '0.82rem' }}>
                          {rec.customerName || 'Customer'}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{rec.recipient}</div>
                      </td>
                      <td>
                        <span className={`admin-badge ${statusBadge}`}>{rec.messageStatus}</span>
                      </td>
                      <td style={{ maxWidth: '260px' }}>
                        {isFailed && rec.errorMessage ? (
                          <div
                            title={rec.errorMessage}
                            style={{
                              fontSize: '0.76rem',
                              color: '#DC2626',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {rec.errorMessage}
                          </div>
                        ) : rec.providerMessageId ? (
                          <div
                            title={rec.providerMessageId}
                            style={{
                              fontSize: '0.76rem',
                              color: '#059669',
                              fontFamily: 'monospace',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            ID: {rec.providerMessageId}
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                            {rec.nextRetryAt ? `Next retry: ${formatDateTime(rec.nextRetryAt)}` : 'Queued'}
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                          <button
                            onClick={() => setSelectedRecord(rec)}
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                            title="Inspect payload and delivery log"
                          >
                            <Eye size={13} /> Details
                          </button>
                          <button
                            onClick={() => handleRetry(rec)}
                            disabled={isSent || retryingId === rec.id}
                            className="admin-btn admin-btn-primary admin-btn-sm"
                            title={isSent ? 'Already sent notifications cannot be resent' : 'Retry delivery'}
                          >
                            <RotateCcw size={13} className={retryingId === rec.id ? 'admin-spin' : ''} />
                            {isSent ? 'Sent' : retryingId === rec.id ? 'Sending...' : 'Retry'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-table-footer">
          <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
            Showing {records.length} of {totalElements} notification audit record(s)
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page <= 0}
              className="admin-btn admin-btn-secondary admin-btn-sm"
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#0F172A' }}>
              Page {page + 1} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page + 1 >= totalPages}
              className="admin-btn admin-btn-secondary admin-btn-sm"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Notification Inspection Modal */}
      {selectedRecord && (
        <div className="admin-modal-overlay" onClick={() => setSelectedRecord(null)}>
          <div className="admin-modal-card wide" onClick={(e) => e.stopPropagation()}>
            <div className="admin-drawer-header">
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.08em', color: '#64748B' }}>
                  {selectedRecord.channel} • {formatTypeLabel(selectedRecord.notificationType).toUpperCase()}
                </span>
                <h3 className="admin-drawer-title">Order #{selectedRecord.orderNumber || selectedRecord.orderId}</h3>
              </div>
              <button onClick={() => setSelectedRecord(null)} className="admin-btn admin-btn-ghost admin-btn-icon">
                <X size={18} />
              </button>
            </div>

            <div className="admin-drawer-body" style={{ overflowY: 'auto', maxHeight: '72vh' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.9rem', marginBottom: '1rem' }}>
                <div style={{ padding: '0.85rem', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 700 }}>RECIPIENT</div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0F172A', marginTop: '0.2rem' }}>{selectedRecord.recipient}</div>
                </div>
                <div style={{ padding: '0.85rem', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 700 }}>STATUS & RETRIES</div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0F172A', marginTop: '0.2rem' }}>
                    {selectedRecord.messageStatus} ({selectedRecord.retryCount || 0}/{selectedRecord.maxRetries || 3})
                  </div>
                </div>
                <div style={{ padding: '0.85rem', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 700 }}>IDEMPOTENT EVENT KEY</div>
                  <div style={{ fontSize: '0.78rem', fontFamily: 'monospace', color: '#0F172A', marginTop: '0.2rem' }}>{selectedRecord.eventKey}</div>
                </div>
              </div>

              {selectedRecord.providerMessageId && (
                <div style={{ marginBottom: '1rem', padding: '0.75rem 1rem', backgroundColor: '#ECFDF5', borderRadius: '8px', border: '1px solid #A7F3D0', fontSize: '0.8rem', color: '#065F46' }}>
                  <strong>Provider Message ID:</strong> <span style={{ fontFamily: 'monospace' }}>{selectedRecord.providerMessageId}</span>
                </div>
              )}

              {selectedRecord.errorMessage && (
                <div style={{ marginBottom: '1rem', padding: '0.85rem 1rem', backgroundColor: '#FEF2F2', borderRadius: '8px', border: '1px solid #FECACA', fontSize: '0.82rem', color: '#991B1B' }}>
                  <strong>Last Delivery Error:</strong> {selectedRecord.errorMessage}
                </div>
              )}

              {selectedRecord.subject && (
                <div style={{ marginBottom: '0.75rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Subject</div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0F172A', marginTop: '0.2rem' }}>{selectedRecord.subject}</div>
                </div>
              )}

              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                  Message Content Snapshot
                </div>
                <pre
                  style={{
                    margin: 0,
                    padding: '1rem',
                    backgroundColor: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-wrap',
                    color: '#1E293B',
                    fontFamily: 'inherit',
                  }}
                >
                  {selectedRecord.messagePreview || 'Message preview will populate once dispatch runs.'}
                </pre>
              </div>
            </div>

            <div className="admin-drawer-footer">
              {selectedRecord.messageStatus !== 'SENT' && (
                <button
                  onClick={() => handleRetry(selectedRecord)}
                  disabled={retryingId === selectedRecord.id}
                  className="admin-btn admin-btn-primary admin-btn-sm"
                >
                  <RotateCcw size={14} className={retryingId === selectedRecord.id ? 'admin-spin' : ''} />
                  {retryingId === selectedRecord.id ? 'Sending...' : 'Retry Delivery'}
                </button>
              )}
              <button onClick={() => setSelectedRecord(null)} className="admin-btn admin-btn-secondary admin-btn-sm">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
