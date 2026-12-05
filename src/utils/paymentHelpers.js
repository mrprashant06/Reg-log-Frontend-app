/**
 * Shared PayU payment and order retry helpers used across Checkout, My Orders,
 * Order Details, Payment Failure, and the VASTRA PayU Test Mode Gateway.
 */

const RETRYABLE_ORDER_STATUSES = new Set([
  'ORDER_PLACED',
  'PLACED',
  'CONFIRMED',
  'PROCESSING',
]);

const ONLINE_PAYMENT_METHODS = new Set(['PAYU', 'RAZORPAY', 'CARD']);

export const PAYU_TEST_SESSION_KEY = 'vastra_payu_test_session';

/**
 * Returns true only when an order uses an online payment method, is still unpaid,
 * and has not yet shipped, been delivered, cancelled, or returned.
 */
export function canRetryOrderPayment(order) {
  if (!order) return false;
  const orderStatus = String(order.orderStatus || order.status || 'ORDER_PLACED').toUpperCase();
  const paymentStatus = String(order.paymentStatus || 'PENDING').toUpperCase();
  const paymentMethod = String(order.paymentMethod || '').toUpperCase();

  return (
    ONLINE_PAYMENT_METHODS.has(paymentMethod) &&
    paymentStatus !== 'PAID' &&
    paymentStatus !== 'SUCCESS' &&
    RETRYABLE_ORDER_STATUSES.has(orderStatus)
  );
}

/**
 * Determines whether the backend PayU initiation payload points to sandbox/test mode.
 */
export function isPayuTestMode(payuData) {
  if (!payuData) return false;
  const mode = String(payuData.mode || '').toLowerCase();
  if (mode === 'test') return true;
  if (mode === 'live') return false;
  return String(payuData.paymentUrl || '').toLowerCase().includes('test.payu.in');
}

/**
 * Submits a standard hidden HTML POST form to PayU's hosted checkout endpoint.
 */
export function submitPayuHostedForm(payuData) {
  if (!payuData || !payuData.paymentUrl) {
    throw new Error('Could not initiate PayU hosted checkout');
  }

  const form = document.createElement('form');
  form.method = 'POST';
  form.action = payuData.paymentUrl;

  const fields = {
    key: payuData.key,
    txnid: payuData.txnid,
    amount: payuData.amount,
    productinfo: payuData.productinfo,
    firstname: payuData.firstname,
    email: payuData.email,
    phone: payuData.phone,
    surl: payuData.surl,
    furl: payuData.furl,
    hash: payuData.hash,
    udf1: payuData.udf1 || '',
    udf2: payuData.udf2 || '',
    udf3: payuData.udf3 || '',
    udf4: payuData.udf4 || '',
    udf5: payuData.udf5 || '',
  };

  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value ?? '';
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
}

/**
 * Routes PayU payments in test mode through the effortless interactive VASTRA Test
 * Gateway (with 1-click UPI/Card/COD and safe Return Back), while sending live mode
 * transactions directly to the signed PayU hosted checkout.
 */
export function navigateToPayuGateway(navigate, payuData, returnTo = '/orders') {
  if (!payuData || !payuData.paymentUrl) {
    throw new Error('Could not initiate PayU checkout');
  }

  if (isPayuTestMode(payuData) && typeof navigate === 'function') {
    const payload = { payuData, returnTo: returnTo || '/orders' };
    try {
      sessionStorage.setItem(PAYU_TEST_SESSION_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota / privacy mode errors; router state still carries payload.
    }
    navigate('/payment/test-checkout', { state: payload });
    return;
  }

  submitPayuHostedForm(payuData);
}
