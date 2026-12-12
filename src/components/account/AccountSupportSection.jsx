import React, { useState, useEffect, useCallback } from 'react';
import {
  HelpCircle,
  MessageSquare,
  Sparkles,
  Phone,
  Mail,
  Clock,
  ChevronDown,
  Check,
  AlertCircle,
  Package,
  CreditCard,
  RotateCcw,
  Shield,
} from 'lucide-react';
import {
  getAccountSupportWorkspace,
  createSupportTicket,
} from '../../services/api';
import { formatAccountDateTime, openVastraAiWithPrompt } from './accountUtils';

export default function AccountSupportSection({
  mode = 'support', // 'support' | 'contact' | 'faq'
  orders = [],
  authToken,
  onNavigateSection,
}) {
  const [workspace, setWorkspace] = useState({
    faqs: [],
    tickets: [],
    contact: {
      email: 'concierge@vastra-atelier.com',
      phone: '+91 (0) 80 4920 1800',
      hours: 'Monday – Sunday, 09:00 – 21:00 IST',
    },
    policies: {
      freeShippingThreshold: '999',
      standardShippingFee: '99',
      returnWindowDays: '15',
    },
  });
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [ticketForm, setTicketForm] = useState({
    category: 'Orders & Shipping',
    subject: '',
    orderNumber: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadSupport = useCallback(async () => {
    if (!authToken) return;
    try {
      const data = await getAccountSupportWorkspace(authToken);
      setWorkspace({
        faqs: data?.faqs || [],
        tickets: data?.tickets || [],
        contact: data?.contact || workspace.contact,
        policies: data?.policies || workspace.policies,
      });
    } catch {
      // Keep safe defaults if temporarily unreachable
    }
  }, [authToken]);

  useEffect(() => {
    setFeedback({ type: '', text: '' });
    loadSupport();
  }, [mode, loadSupport]);

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setFeedback({ type: '', text: '' });
      const created = await createSupportTicket(ticketForm, authToken);
      setTicketForm({ category: 'Orders & Shipping', subject: '', orderNumber: '', message: '' });
      setFeedback({ type: 'success', text: `Support request #${created.ticketNumber} submitted to VASTRA Concierge.` });
      await loadSupport();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to submit support ticket.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (mode === 'support') {
    const helpCards = [
      {
        title: 'Orders & Delivery Tracking',
        desc: 'Track courier status, download invoices, or manage pre-dispatch cancellations.',
        icon: Package,
        actionLabel: 'Go to My Orders',
        onClick: () => onNavigateSection('orders'),
      },
      {
        title: 'Payments & PayU Refunds',
        desc: 'Verify PayU Test Mode transaction history, COD eligibility, and refund timelines.',
        icon: CreditCard,
        actionLabel: 'Ask AI About Refunds',
        onClick: () => openVastraAiWithPrompt('Check my recent payment and refund status'),
      },
      {
        title: 'Returns & Size Exchanges',
        desc: `${workspace.policies.returnWindowDays}-day return and garment exchange assistance.`,
        icon: RotateCcw,
        actionLabel: 'Browse Return FAQs',
        onClick: () => onNavigateSection('faq'),
      },
      {
        title: 'Account & OTP Assistance',
        desc: 'Recover access, update verified email/phone, or sign out of other devices.',
        icon: Shield,
        actionLabel: 'Open Login & Security',
        onClick: () => onNavigateSection('security'),
      },
    ];

    return (
      <div className="vastra-acc-panel">
        <div className="vastra-acc-panel-header">
          <div>
            <span className="vastra-acc-eyebrow">VASTRA CLIENT CONCIERGE</span>
            <h2 className="vastra-acc-panel-heading">Help Centre</h2>
          </div>
          <button
            type="button"
            onClick={() => openVastraAiWithPrompt('Help me with my VASTRA account and recent orders')}
            className="vastra-acc-btn-primary"
          >
            <Sparkles size={14} /> Launch VASTRA AI Assistant
          </button>
        </div>

        <div className="vastra-acc-grid-2" style={{ marginBottom: '1.75rem' }}>
          {helpCards.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.title} className="vastra-acc-subcard" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.85rem' }}>
                <div>
                  <Icon size={20} color="#B8A58A" style={{ marginBottom: '0.5rem' }} />
                  <strong style={{ display: 'block', fontSize: '0.94rem', marginBottom: '0.3rem' }}>{c.title}</strong>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--aura-text-muted)', lineHeight: 1.5 }}>{c.desc}</p>
                </div>
                <button type="button" onClick={c.onClick} className="vastra-acc-btn-outline">
                  {c.actionLabel}
                </button>
              </div>
            );
          })}
        </div>

        <div className="vastra-acc-subcard" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <strong style={{ display: 'block', fontSize: '0.94rem' }}>Need Direct Tailor or Client Specialist Support?</strong>
            <span style={{ fontSize: '0.8rem', color: 'var(--aura-text-muted)' }}>
              Open a tracked concierge ticket or read quick store policy answers.
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button type="button" onClick={() => onNavigateSection('contact')} className="vastra-acc-btn-primary">
              <MessageSquare size={14} /> Contact Us
            </button>
            <button type="button" onClick={() => onNavigateSection('faq')} className="vastra-acc-btn-outline">
              <HelpCircle size={14} /> View FAQs
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'faq') {
    return (
      <div className="vastra-acc-panel">
        <div className="vastra-acc-panel-header">
          <div>
            <span className="vastra-acc-eyebrow">POLICY &amp; SERVICE GUIDE</span>
            <h2 className="vastra-acc-panel-heading">Frequently Asked Questions</h2>
          </div>
          <button
            type="button"
            onClick={() => openVastraAiWithPrompt('Explain VASTRA shipping, returns, and PayU refund policy')}
            className="vastra-acc-btn-primary"
          >
            <Sparkles size={14} /> Ask VASTRA AI
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {workspace.faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={idx} className="vastra-acc-subcard" style={{ padding: 0 }}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                  style={{
                    width: '100%',
                    padding: '1rem 1.25rem',
                    minHeight: '52px',
                    background: 'none',
                    border: 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                    textAlign: 'left',
                    color: 'var(--aura-text)',
                    cursor: 'pointer',
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.64rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: '#B8A58A', display: 'block', fontWeight: 700 }}>
                      {faq.category}
                    </span>
                    <strong style={{ fontSize: '0.9rem' }}>{faq.question}</strong>
                  </div>
                  <ChevronDown size={18} style={{ flexShrink: 0, transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }} />
                </button>
                {isOpen && (
                  <div style={{ padding: '0 1.25rem 1.15rem 1.25rem', fontSize: '0.82rem', color: 'var(--aura-text-muted)', lineHeight: 1.6 }}>
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Contact Us & Tickets
  return (
    <div className="vastra-acc-panel">
      <div className="vastra-acc-panel-header">
        <div>
          <span className="vastra-acc-eyebrow">DIRECT SUPPORT DESK</span>
          <h2 className="vastra-acc-panel-heading">Contact Us &amp; Support Requests</h2>
        </div>
        <button
          type="button"
          onClick={() => openVastraAiWithPrompt('I need help with an order')}
          className="vastra-acc-btn-outline"
        >
          <Sparkles size={14} /> Instant AI Help
        </button>
      </div>

      <div className="vastra-acc-grid-3" style={{ marginBottom: '1.75rem' }}>
        <div className="vastra-acc-subcard">
          <span className="vastra-acc-field-label"><Mail size={12} /> Atelier Email</span>
          <strong style={{ fontSize: '0.86rem', wordBreak: 'break-word' }}>{workspace.contact.email}</strong>
        </div>
        <div className="vastra-acc-subcard">
          <span className="vastra-acc-field-label"><Phone size={12} /> Concierge Line</span>
          <strong style={{ fontSize: '0.86rem' }}>{workspace.contact.phone}</strong>
        </div>
        <div className="vastra-acc-subcard">
          <span className="vastra-acc-field-label"><Clock size={12} /> Service Hours</span>
          <strong style={{ fontSize: '0.86rem' }}>{workspace.contact.hours}</strong>
        </div>
      </div>

      {feedback.text && (
        <div className={`vastra-acc-alert ${feedback.type === 'error' ? 'error' : 'success'}`}>
          {feedback.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
          {feedback.text}
        </div>
      )}

      <div className="vastra-acc-grid-2">
        <form onSubmit={handleSubmitTicket} className="vastra-acc-subcard" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h3 style={{ margin: 0, fontSize: '0.94rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Submit Support Request
          </h3>

          <div>
            <label className="vastra-acc-field-label">Topic Category</label>
            <select
              className="vastra-acc-select"
              value={ticketForm.category}
              onChange={(e) => setTicketForm((p) => ({ ...p, category: e.target.value }))}
            >
              <option value="Orders & Shipping">Orders &amp; Shipping</option>
              <option value="Payments & Refunds">Payments &amp; Refunds</option>
              <option value="Returns & Exchanges">Returns &amp; Exchanges</option>
              <option value="Account & Login">Account &amp; Login</option>
              <option value="Alterations & Care">Alterations &amp; Garment Care</option>
            </select>
          </div>

          {orders.length > 0 && (
            <div>
              <label className="vastra-acc-field-label">Related Order (Optional)</label>
              <select
                className="vastra-acc-select"
                value={ticketForm.orderNumber}
                onChange={(e) => setTicketForm((p) => ({ ...p, orderNumber: e.target.value }))}
              >
                <option value="">No specific order</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.orderNumber}>
                    #{o.orderNumber} — {o.orderStatus}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="vastra-acc-field-label">Subject *</label>
            <input
              type="text"
              required
              className="vastra-acc-input"
              placeholder="Brief summary of how we can help"
              value={ticketForm.subject}
              onChange={(e) => setTicketForm((p) => ({ ...p, subject: e.target.value }))}
            />
          </div>

          <div>
            <label className="vastra-acc-field-label">Message *</label>
            <textarea
              rows={4}
              required
              minLength={10}
              className="vastra-acc-textarea"
              placeholder="Include size, colour, delivery details, or payment reference..."
              value={ticketForm.message}
              onChange={(e) => setTicketForm((p) => ({ ...p, message: e.target.value }))}
            />
          </div>

          <button type="submit" disabled={submitting} className="vastra-acc-btn-primary">
            {submitting ? 'SUBMITTING REQUEST...' : 'SUBMIT SUPPORT TICKET'}
          </button>
        </form>

        <div className="vastra-acc-subcard">
          <h3 style={{ margin: '0 0 0.85rem 0', fontSize: '0.94rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Your Submitted Requests ({workspace.tickets.length})
          </h3>
          {workspace.tickets.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--aura-text-muted)' }}>
              No active concierge tickets. Submitted requests appear here with live status updates.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {workspace.tickets.map((t) => (
                <div key={t.id} style={{ backgroundColor: 'var(--aura-bg)', border: '1px solid var(--aura-border)', padding: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <strong style={{ fontSize: '0.82rem' }}>{t.ticketNumber}</strong>
                    <span className="vastra-acc-status-pill" style={{ backgroundColor: '#111111', color: '#FFFFFF' }}>
                      {t.status}
                    </span>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.84rem', marginTop: '0.25rem' }}>{t.subject}</div>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.76rem', color: 'var(--aura-text-muted)' }}>{t.message}</p>
                  <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--aura-text-muted)', marginTop: '0.4rem' }}>
                    {t.category} · {formatAccountDateTime(t.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
