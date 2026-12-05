import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  X,
  Send,
  LogIn,
  UserPlus,
  Package,
  Search,
  Tag,
  CreditCard,
  ShieldCheck,
  HelpCircle,
  Sparkles,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';
import vastraMascotImg from '../assets/vastra-ai-mascot.jpg';
import { useAuth } from '../context/AuthContext';
import { sendVastraChat } from '../services/api';

function buildWelcomeMessage(isAuthenticated, customerName) {
  return {
    id: 'welcome-msg',
    role: 'assistant',
    isWelcome: true,
    text: isAuthenticated
      ? `Hello ${customerName || 'Member'}! May I help you? I'm VASTRA AI — check your orders, search an order ID, verify payment status, explore sales, or ask any query.`
      : `Hello! May I help you? I'm VASTRA AI — sign in or create an account to manage orders and payments, or browse live sales, garments, and store policies right away.`,
    actions: isAuthenticated
      ? [
          { label: 'Show Orders', type: 'CHAT_ACTION', target: 'SHOW_ORDERS' },
          { label: 'Search Order', type: 'INLINE_ORDER_SEARCH', target: 'SEARCH_ORDER' },
          { label: 'Check Sale', type: 'CHAT_ACTION', target: 'CHECK_SALE' },
          { label: 'Payment Status', type: 'CHAT_ACTION', target: 'PAYMENT_STATUS' },
          { label: 'Returns & Policy', type: 'CHAT_ACTION', target: 'POLICIES' },
        ]
      : [
          { label: 'Account Login', type: 'ROUTE', target: '/login' },
          { label: 'Sign Up', type: 'ROUTE', target: '/signup' },
          { label: 'Check Sale', type: 'CHAT_ACTION', target: 'CHECK_SALE' },
          { label: 'Search Products', type: 'FOCUS_INPUT', target: 'SEARCH_PRODUCTS' },
          { label: 'Returns & Policy', type: 'CHAT_ACTION', target: 'POLICIES' },
        ],
    products: [],
    orders: [],
    paymentRefs: {},
  };
}

export default function VastraAiChatbot() {
  const { authToken, currentUser, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const activeUser = user || currentUser;

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => [
    buildWelcomeMessage(isAuthenticated, activeUser?.fullName?.split(' ')[0]),
  ]);
  const [inputText, setInputText] = useState('');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [showOrderSearchBox, setShowOrderSearchBox] = useState(false);
  const [loading, setLoading] = useState(false);
  const [aiMode, setAiMode] = useState('STORE_ASSISTANT');

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const orderInputRef = useRef(null);

  // Sync welcome prompt cleanly when auth state changes
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome-msg') {
        return [buildWelcomeMessage(isAuthenticated, activeUser?.fullName?.split(' ')[0])];
      }
      return prev;
    });
    if (!isAuthenticated) {
      setShowOrderSearchBox(false);
    }
  }, [isAuthenticated, activeUser?.fullName]);

  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  // Keep Admin Portal workspace uncluttered
  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  const pushUserAndFetch = async ({ userLabel, message = '', action = null }) => {
    if (loading) return;
    const displayLabel = userLabel || message;
    const userBubble = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: displayLabel,
    };

    const history = messages
      .filter((m) => !m.isWelcome && m.text)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.text }));

    setMessages((prev) => [...prev, userBubble]);
    setLoading(true);

    try {
      const data = await sendVastraChat({ message, action, history }, authToken);
      setAiMode(data.mode || 'STORE_ASSISTANT');
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          products: data.products || [],
          orders: data.orders || [],
          paymentRefs: data.paymentRefs || {},
          actions: data.actions || [],
          mode: data.mode,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: err.message || 'Unable to connect right now. Please try again in a moment.',
          actions: !isAuthenticated
            ? [
                { label: 'Account Login', type: 'ROUTE', target: '/login' },
                { label: 'Sign Up', type: 'ROUTE', target: '/signup' },
              ]
            : [{ label: 'Open My Orders', type: 'ROUTE', target: '/orders' }],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleActionClick = (actionObj) => {
    if (!actionObj) return;
    if (actionObj.type === 'ROUTE') {
      setIsOpen(false);
      navigate(actionObj.target);
      return;
    }
    if (actionObj.type === 'INLINE_ORDER_SEARCH') {
      setShowOrderSearchBox(true);
      setTimeout(() => orderInputRef.current?.focus(), 60);
      return;
    }
    if (actionObj.type === 'FOCUS_INPUT') {
      setInputText('Show shirts under ₹2500');
      setTimeout(() => inputRef.current?.focus(), 60);
      return;
    }
    if (actionObj.type === 'CHAT_ACTION') {
      setShowOrderSearchBox(false);
      pushUserAndFetch({
        userLabel: actionObj.label,
        message: actionObj.label,
        action: actionObj.target,
      });
    }
  };

  const handleSendSubmit = (e) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || loading) return;
    setInputText('');
    setShowOrderSearchBox(false);
    pushUserAndFetch({ userLabel: trimmed, message: trimmed, action: null });
  };

  const handleOrderSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = orderSearchQuery.trim();
    if (!trimmed || loading) return;
    setOrderSearchQuery('');
    setShowOrderSearchBox(false);
    pushUserAndFetch({
      userLabel: `Search order ${trimmed}`,
      message: `Search order ${trimmed}`,
      action: 'SEARCH_ORDER',
    });
  };

  const handleResetChat = () => {
    setShowOrderSearchBox(false);
    setOrderSearchQuery('');
    setMessages([buildWelcomeMessage(isAuthenticated, activeUser?.fullName?.split(' ')[0])]);
  };

  const modeLabel =
    aiMode === 'HUGGING_FACE'
      ? 'Hugging Face AI'
      : aiMode === 'LOCAL_MODEL'
      ? 'Local GGUF AI'
      : 'Concierge Live';

  const topQuickChips = isAuthenticated
    ? [
        { label: 'Show Orders', type: 'CHAT_ACTION', target: 'SHOW_ORDERS', Icon: Package },
        { label: 'Search Order', type: 'INLINE_ORDER_SEARCH', target: 'SEARCH_ORDER', Icon: Search },
        { label: 'Check Sale', type: 'CHAT_ACTION', target: 'CHECK_SALE', Icon: Tag },
        { label: 'Payment Status', type: 'CHAT_ACTION', target: 'PAYMENT_STATUS', Icon: CreditCard },
        { label: 'Policies', type: 'CHAT_ACTION', target: 'POLICIES', Icon: ShieldCheck },
      ]
    : [
        { label: 'Account Login', type: 'ROUTE', target: '/login', Icon: LogIn },
        { label: 'Sign Up', type: 'ROUTE', target: '/signup', Icon: UserPlus },
        { label: 'Check Sale', type: 'CHAT_ACTION', target: 'CHECK_SALE', Icon: Tag },
        { label: 'Search Products', type: 'FOCUS_INPUT', target: 'SEARCH_PRODUCTS', Icon: Search },
        { label: 'Policies', type: 'CHAT_ACTION', target: 'POLICIES', Icon: HelpCircle },
      ];

  return (
    <div className="vastra-ai-root" aria-live="polite">
      {/* Open Concierge Drawer */}
      {isOpen && (
        <section
          className="vastra-ai-drawer"
          aria-label="VASTRA AI Concierge"
        >
          {/* Header */}
          <div className="vastra-ai-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', minWidth: 0 }}>
              <div className="vastra-ai-avatar-ring">
                <img
                  src={vastraMascotImg}
                  alt="VASTRA AI waving concierge boy"
                  className="vastra-ai-avatar-img"
                />
                <span className="vastra-ai-status-dot" title={modeLabel} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span className="vastra-ai-brand">VASTRA AI</span>
                  <span className="vastra-ai-mode-pill">
                    <Sparkles size={10} />
                    {modeLabel}
                  </span>
                </div>
                <p className="vastra-ai-subtitle">Hello! May I help you?</p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <button
                type="button"
                onClick={handleResetChat}
                className="vastra-ai-icon-btn"
                title="Reset conversation"
                aria-label="Reset conversation"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="vastra-ai-icon-btn"
                title="Close VASTRA AI"
                aria-label="Close VASTRA AI"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          {/* Persistent Quick-Action Toolbar */}
          <div className="vastra-ai-toolbar">
            {topQuickChips.map((chip) => {
              const Icon = chip.Icon;
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => handleActionClick(chip)}
                  className="vastra-ai-chip"
                >
                  <Icon size={12} />
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>

          {/* Optional Order Search Micro-Bar (when Search Order clicked) */}
          {showOrderSearchBox && isAuthenticated && (
            <form onSubmit={handleOrderSearchSubmit} className="vastra-ai-order-search">
              <input
                ref={orderInputRef}
                type="text"
                placeholder="Enter order # (e.g. VASTRA-20261202-8988 or 8988)"
                value={orderSearchQuery}
                onChange={(e) => setOrderSearchQuery(e.target.value)}
                className="vastra-ai-order-search-input"
              />
              <button type="submit" className="vastra-ai-order-search-btn" disabled={loading}>
                FIND
              </button>
            </form>
          )}

          {/* Conversation Feed */}
          <div className="vastra-ai-feed">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`vastra-ai-msg-row ${msg.role === 'user' ? 'user' : 'assistant'}`}
              >
                {msg.isWelcome && (
                  <div className="vastra-ai-welcome-card">
                    <img
                      src={vastraMascotImg}
                      alt="VASTRA AI small boy greeting with both hands"
                      className="vastra-ai-welcome-img"
                    />
                    <div className="vastra-ai-welcome-copy">
                      <strong>VASTRA AI</strong>
                      <span>Hello! May I help you?</span>
                    </div>
                  </div>
                )}

                <div className={`vastra-ai-bubble ${msg.role === 'user' ? 'user' : 'assistant'}`}>
                  <p className="vastra-ai-bubble-text">{msg.text}</p>

                  {/* Product / Sale Cards */}
                  {Array.isArray(msg.products) && msg.products.length > 0 && (
                    <div className="vastra-ai-cards-stack">
                      {msg.products.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setIsOpen(false);
                            navigate(`/products/${p.id}`);
                          }}
                          className="vastra-ai-item-card"
                        >
                          {p.imageUrl && (
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              className="vastra-ai-item-thumb"
                            />
                          )}
                          <div className="vastra-ai-item-meta">
                            <span className="vastra-ai-item-brand">{p.brand}</span>
                            <span className="vastra-ai-item-name">{p.name}</span>
                            <div className="vastra-ai-item-price-row">
                              <strong>₹{Number(p.sellingPrice || 0).toLocaleString('en-IN')}</strong>
                              {p.discountPercentage > 0 && (
                                <span className="vastra-ai-discount-tag">{p.discountPercentage}% OFF</span>
                              )}
                            </div>
                          </div>
                          <ExternalLink size={13} style={{ flexShrink: 0, opacity: 0.65 }} />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Order & Payment Cards */}
                  {Array.isArray(msg.orders) && msg.orders.length > 0 && (
                    <div className="vastra-ai-cards-stack">
                      {msg.orders.map((o) => {
                        const txnRef = msg.paymentRefs?.[o.orderNumber];
                        return (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => {
                              setIsOpen(false);
                              navigate(`/orders/${o.id}`);
                            }}
                            className="vastra-ai-order-card"
                          >
                            <div className="vastra-ai-order-top">
                              <strong>#{o.orderNumber}</strong>
                              <span className="vastra-ai-status-pill">{(o.orderStatus || '').replace(/_/g, ' ')}</span>
                            </div>
                            <div className="vastra-ai-order-sub">
                              <span>₹{Number(o.totalAmount || 0).toLocaleString('en-IN')}</span>
                              <span>•</span>
                              <span>
                                {o.paymentMethod} ({o.paymentStatus})
                              </span>
                            </div>
                            {txnRef && (
                              <div className="vastra-ai-order-ref">Ref: {txnRef}</div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Action Buttons inside Assistant Message */}
                  {Array.isArray(msg.actions) && msg.actions.length > 0 && (
                    <div className="vastra-ai-msg-actions">
                      {msg.actions.map((act) => (
                        <button
                          key={`${msg.id}-${act.label}`}
                          type="button"
                          onClick={() => handleActionClick(act)}
                          className="vastra-ai-inline-action"
                        >
                          {act.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="vastra-ai-msg-row assistant">
                <div className="vastra-ai-bubble assistant">
                  <span className="vastra-ai-typing">VASTRA AI is checking store records...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Composer */}
          <form onSubmit={handleSendSubmit} className="vastra-ai-composer">
            <input
              ref={inputRef}
              type="text"
              placeholder={
                isAuthenticated
                  ? 'Ask orders, #VASTRA ID, payment, sale, or query...'
                  : 'Ask products, sales, login, or any query...'
              }
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="vastra-ai-input"
              maxLength={1000}
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="vastra-ai-send-btn"
              aria-label="Send message"
            >
              <Send size={15} />
            </button>
          </form>
        </section>
      )}

      {/* Floating Mascot Launcher */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="vastra-ai-launcher"
        aria-label={isOpen ? 'Close VASTRA AI' : 'Open VASTRA AI - Hello! May I help you?'}
      >
        <div className="vastra-ai-launcher-avatar-wrap">
          <img
            src={vastraMascotImg}
            alt="VASTRA AI mascot boy waving hello with both hands"
            className="vastra-ai-launcher-avatar"
          />
          <span className="vastra-ai-status-dot" />
        </div>
        <div className="vastra-ai-launcher-text">
          <span className="vastra-ai-launcher-title">VASTRA AI</span>
          <span className="vastra-ai-launcher-sub">Hello! May I help you?</span>
        </div>
      </button>
    </div>
  );
}
