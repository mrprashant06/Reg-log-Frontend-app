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
  RefreshCw,
  ShoppingBag,
  MapPin,
} from 'lucide-react';
import vastraMascotImg from '../assets/vastra-ai-mascot.jpg';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  sendVastraChat,
  getVastraChatHistory,
  clearVastraChatHistory,
  getVastraChatStatus,
} from '../services/api';

const GUEST_SESSION_STORAGE_KEY = 'vastra_chat_guest_session_id';

function buildWelcomeMessage(isAuthenticated, customerName) {
  return {
    id: 'welcome-msg',
    role: 'assistant',
    isWelcome: true,
    text: isAuthenticated
      ? `Hello ${customerName || 'Member'}! May I help you? Ask about products (size/color/budget), check your cart or PIN code delivery, track orders, verify PayU/COD payments, or review returns.`
      : `Hello! May I help you? Ask naturally about garments (e.g. "black shirts under ₹1,000"), sizes, stock, PIN code delivery, store policies, or sign in to check your bag & orders.`,
    actions: isAuthenticated
      ? [
          { label: 'Trending Looks', type: 'SUGGEST_PROMPT', target: 'Show me trending outfits right now' },
          { label: 'Show My Bag', type: 'SUGGEST_PROMPT', target: 'What is in my cart?' },
          { label: 'Show Orders', type: 'CHAT_ACTION', target: 'SHOW_ORDERS' },
          { label: 'Check PIN Delivery', type: 'FOCUS_INPUT', target: 'Do you deliver to PIN code 560038?' },
          { label: 'Returns & Policy', type: 'CHAT_ACTION', target: 'POLICIES' },
        ]
      : [
          { label: "Black Shirts < ₹1,000", type: 'SUGGEST_PROMPT', target: "Show me men's black shirts under ₹1,000" },
          { label: 'Check Sale', type: 'CHAT_ACTION', target: 'CHECK_SALE' },
          { label: 'Check PIN Delivery', type: 'FOCUS_INPUT', target: 'Do you deliver to PIN code 110001?' },
          { label: 'Returns & Policy', type: 'CHAT_ACTION', target: 'POLICIES' },
          { label: 'Account Login', type: 'ROUTE', target: '/login' },
        ],
    products: [],
    orders: [],
    paymentRefs: {},
  };
}

export default function VastraAiChatbot() {
  const { authToken, currentUser, user, isAuthenticated } = useAuth();
  const { refreshCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const activeUser = user || currentUser;

  const [sessionId, setSessionId] = useState(() => {
    try {
      return localStorage.getItem(GUEST_SESSION_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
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

  // Sync live backend AI provider status
  useEffect(() => {
    let cancelled = false;
    getVastraChatStatus()
      .then((status) => {
        if (!cancelled && status?.activeMode) {
          setAiMode(status.activeMode);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Load isolated persisted conversation history when auth identity changes
  useEffect(() => {
    let cancelled = false;
    const firstName = activeUser?.fullName?.split(' ')[0];
    const effectiveGuestId = isAuthenticated ? null : sessionId || null;

    if (!isAuthenticated) {
      setShowOrderSearchBox(false);
    }

    (async () => {
      try {
        if (isAuthenticated || effectiveGuestId) {
          const pastTurns = await getVastraChatHistory(effectiveGuestId, authToken);
          if (cancelled) return;
          if (Array.isArray(pastTurns) && pastTurns.length > 0) {
            const restored = pastTurns.map((turn, idx) => ({
              id: `hist-${idx}-${Date.now()}`,
              role: turn.role === 'user' ? 'user' : 'assistant',
              text: turn.content || '',
              products: [],
              orders: [],
              paymentRefs: {},
              actions: [],
            }));
            setMessages([buildWelcomeMessage(isAuthenticated, firstName), ...restored]);
            return;
          }
        }
      } catch {
        // Ignore silent history fetch failures and start cleanly
      }
      if (!cancelled) {
        setMessages([buildWelcomeMessage(isAuthenticated, firstName)]);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, activeUser?.id, activeUser?.fullName, authToken]);

  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  useEffect(() => {
    const handleOpenAi = (event) => {
      setIsOpen(true);
      const prefill = event?.detail?.prompt;
      if (prefill && typeof prefill === 'string') {
        setInputText(prefill);
      }
      setTimeout(() => inputRef.current?.focus(), 120);
    };
    window.addEventListener('vastra-open-ai', handleOpenAi);
    return () => window.removeEventListener('vastra-open-ai', handleOpenAi);
  }, []);

  // Keep Admin Portal workspace uncluttered
  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  const pushUserAndFetch = async ({
    userLabel,
    message = '',
    action = null,
    confirmed = false,
    skipUserBubble = false,
  }) => {
    if (loading) return;
    const displayLabel = userLabel || message;
    const retryPayload = { userLabel: displayLabel, message, action, confirmed };

    const history = messages
      .filter((m) => !m.isWelcome && !m.isError && m.text)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.text }));

    if (!skipUserBubble) {
      setMessages((prev) => [
        ...prev,
        {
          id: `u-${Date.now()}`,
          role: 'user',
          text: displayLabel,
        },
      ]);
    }
    setLoading(true);

    try {
      const data = await sendVastraChat(
        {
          message,
          action,
          history,
          sessionId: isAuthenticated ? null : sessionId || null,
          confirmed,
        },
        authToken
      );

      if (data.sessionId && !isAuthenticated) {
        setSessionId(data.sessionId);
        try {
          localStorage.setItem(GUEST_SESSION_STORAGE_KEY, data.sessionId);
        } catch {
          // Ignore storage quota errors
        }
      }

      if (action === 'CONFIRM_CART_ACTION' || (confirmed && !data.requiresConfirmation)) {
        refreshCart?.().catch(() => {});
      }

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
          requiresConfirmation: Boolean(data.requiresConfirmation),
          mode: data.mode,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          isError: true,
          retryPayload,
          text: err.message || 'Unable to connect to VASTRA AI right now. Please try again.',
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
      const prefill =
        actionObj.target && actionObj.target !== 'SEARCH_PRODUCTS'
          ? actionObj.target
          : "Show me black shirts under ₹1,500";
      setInputText(prefill);
      setTimeout(() => inputRef.current?.focus(), 60);
      return;
    }
    if (actionObj.type === 'SUGGEST_PROMPT') {
      setShowOrderSearchBox(false);
      pushUserAndFetch({
        userLabel: actionObj.target,
        message: actionObj.target,
        action: null,
      });
      return;
    }
    if (actionObj.type === 'CHAT_ACTION') {
      setShowOrderSearchBox(false);
      const isConfirm = actionObj.target === 'CONFIRM_CART_ACTION';
      pushUserAndFetch({
        userLabel: actionObj.label,
        message: actionObj.label,
        action: actionObj.target,
        confirmed: isConfirm,
      });
    }
  };

  const handleRetryFailed = (retryPayload) => {
    if (!retryPayload || loading) return;
    setMessages((prev) => prev.filter((m) => !m.isError));
    pushUserAndFetch({ ...retryPayload, skipUserBubble: true });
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

  const handleResetChat = async () => {
    setShowOrderSearchBox(false);
    setOrderSearchQuery('');
    try {
      await clearVastraChatHistory(isAuthenticated ? null : sessionId || null, authToken);
    } catch {
      // Proceed with local clear even if offline
    }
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
        { label: 'My Bag', type: 'SUGGEST_PROMPT', target: 'What is in my cart?', Icon: ShoppingBag },
        { label: 'Delivery PIN', type: 'FOCUS_INPUT', target: 'Do you deliver to 560038?', Icon: MapPin },
        { label: 'Check Sale', type: 'CHAT_ACTION', target: 'CHECK_SALE', Icon: Tag },
        { label: 'Payment Status', type: 'CHAT_ACTION', target: 'PAYMENT_STATUS', Icon: CreditCard },
        { label: 'Policies', type: 'CHAT_ACTION', target: 'POLICIES', Icon: ShieldCheck },
      ]
    : [
        { label: 'Account Login', type: 'ROUTE', target: '/login', Icon: LogIn },
        { label: 'Sign Up', type: 'ROUTE', target: '/signup', Icon: UserPlus },
        { label: 'Check Sale', type: 'CHAT_ACTION', target: 'CHECK_SALE', Icon: Tag },
        { label: 'Search Products', type: 'FOCUS_INPUT', target: "Show me black shirts under ₹1,500", Icon: Search },
        { label: 'Delivery PIN', type: 'FOCUS_INPUT', target: 'Do you deliver to 560038?', Icon: MapPin },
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
                  alt="VASTRA AI concierge mascot"
                  width="40"
                  height="40"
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
                <p className="vastra-ai-subtitle">Shopping &amp; Concierge Support</p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <button
                type="button"
                onClick={handleResetChat}
                className="vastra-ai-icon-btn"
                title="Clear conversation"
                aria-label="Clear conversation"
                style={{ minWidth: '38px', minHeight: '38px' }}
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="vastra-ai-icon-btn"
                title="Close VASTRA AI"
                aria-label="Close VASTRA AI"
                style={{ minWidth: '38px', minHeight: '38px' }}
              >
                <X size={18} />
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
                placeholder="Enter order # (e.g. VASTRA-20261202-8988)"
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
                      alt="VASTRA AI concierge greeting"
                      width="56"
                      height="56"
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

                  {/* Product / Sale Cards with Stock & Sizes */}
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
                            <div className="vastra-ai-prod-meta">
                              {p.availableStock > 0 ? `${p.availableStock} in stock` : 'Out of stock'}
                              {Array.isArray(p.availableSizes) && p.availableSizes.length > 0
                                ? ` · Sizes: ${p.availableSizes.slice(0, 4).join(', ')}`
                                : ''}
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

                  {/* Retry Button for Failed Calls */}
                  {msg.isError && msg.retryPayload && (
                    <div>
                      <button
                        type="button"
                        onClick={() => handleRetryFailed(msg.retryPayload)}
                        className="vastra-ai-retry-btn"
                      >
                        <RefreshCw size={12} />
                        <span>Retry Request</span>
                      </button>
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
                          style={
                            act.target === 'CONFIRM_CART_ACTION'
                              ? { backgroundColor: '#111111', color: '#FFFFFF', borderColor: '#111111' }
                              : undefined
                          }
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
                  <span className="vastra-ai-typing">VASTRA AI is checking live store records...</span>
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
                  ? 'Ask garments, cart, PIN delivery, orders, or policies...'
                  : 'Ask products, sizes, PIN delivery, or policies...'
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

      {/* Floating Mascot Launcher (hidden when chat drawer is open so mobile Send button is unobstructed) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="vastra-ai-launcher"
          aria-label="Open VASTRA AI - Hello! May I help you?"
        >
          <div className="vastra-ai-launcher-tooltip">
            Hello! May I help you?
          </div>
          <div className="vastra-ai-launcher-badge">
            <img
              src={vastraMascotImg}
              alt="VASTRA AI Assistant"
              width="54"
              height="54"
              className="vastra-ai-launcher-img"
            />
          </div>
        </button>
      )}
    </div>
  );
}
