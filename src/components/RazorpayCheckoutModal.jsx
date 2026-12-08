import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, CreditCard, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { paymentsApi } from '../services/apiClient';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function RazorpayCheckoutModal({
  isOpen,
  purposeType,
  purposeId,
  user,
  onClose,
  onSuccess,
}) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);

  useEffect(() => {
    if (!isOpen || !purposeType || !purposeId) return;
    let active = true;

    async function initOrder() {
      setLoading(true);
      setError(null);
      setStatusMessage(null);
      try {
        const res = await paymentsApi.createOrder({ purposeType, purposeId });
        if (active && res.data?.order) {
          setOrder(res.data.order);
        }
      } catch (err) {
        if (active) setError(err.message || 'Could not initialize payment order');
      } finally {
        if (active) setLoading(false);
      }
    }

    initOrder();
    return () => {
      active = false;
    };
  }, [isOpen, purposeType, purposeId]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleProceedRazorpay = async () => {
    if (!order) return;
    setError(null);
    setProcessing(true);

    try {
      if (!order.mockMode) {
        const loaded = await loadRazorpayScript();
        if (!loaded) {
          throw new Error('Unable to load Razorpay Checkout SDK. Please check your connection.');
        }
        const options = {
          key: order.keyId,
          amount: order.amountPaise,
          currency: order.currency,
          name: 'JAMIT',
          description: order.purposeTitle,
          order_id: order.orderId,
          prefill: {
            name: user?.fullName || '',
            email: user?.email || '',
            contact: user?.mobile || '',
          },
          theme: { color: '#dfa06e' },
          handler: async (response) => {
            try {
              const verified = await paymentsApi.verify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });
              setStatusMessage('Payment verified and confirmed!');
              onSuccess?.(verified.data);
            } catch (verErr) {
              setError(verErr.message || 'Payment signature verification failed');
            } finally {
              setProcessing(false);
            }
          },
          modal: {
            ondismiss: () => setProcessing(false),
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', async (resp) => {
          await paymentsApi.markFailed({
            orderId: order.orderId,
            reason: resp?.error?.description || 'Payment failed',
          }).catch(() => {});
          setError(resp?.error?.description || 'Payment failed');
          setProcessing(false);
        });
        rzp.open();
        return;
      }

      // Test/Mock mode: trigger backend signature verification cleanly
      const res = await paymentsApi.mockComplete({ orderId: order.orderId, outcome: 'success' });
      setStatusMessage('Payment verified & booking confirmed!');
      setTimeout(() => {
        onSuccess?.(res.data);
      }, 600);
    } catch (err) {
      setError(err.message || 'Payment failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleSimulateFailure = async () => {
    if (!order) return;
    setProcessing(true);
    setError(null);
    try {
      await paymentsApi.mockComplete({ orderId: order.orderId, outcome: 'failed' });
      setError('Payment failed at gateway. Your booking remains unpaid.');
    } catch (err) {
      setError(err.message || 'Failed to record payment failure');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
    >
      <div
        className="relative w-full max-w-md glass-modal rounded-3xl p-6 border border-white/10 shadow-2xl text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close modal"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 text-[#b5aba0] hover:text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#dfa06e] mb-1">
          <CreditCard className="w-4 h-4" />
          <span>Secure Razorpay Checkout</span>
        </div>
        <h3 className="text-xl font-bold text-[#f6f2ec]">Review & Pay</h3>

        {loading ? (
          <div className="py-10 text-center text-xs text-[#b5aba0]">Preparing verified payment order…</div>
        ) : error && !order ? (
          <div className="mt-4 p-4 rounded-2xl bg-red-950/30 border border-red-500/30 text-xs text-red-300">
            {error}
          </div>
        ) : order && (
          <div className="mt-5 space-y-4">
            <div className="p-4 rounded-2xl bg-[#14110e] border border-white/10 space-y-2 text-xs">
              <div>
                <span className="text-[10px] uppercase text-[#787067] block">Payment Purpose</span>
                <span className="text-sm font-semibold text-[#f6f2ec]">{order.purposeTitle}</span>
              </div>

              <div className="pt-2 border-t border-white/5 space-y-1.5">
                <div className="flex justify-between text-[#b5aba0]">
                  <span>Base Amount</span>
                  <span>₹{order.subtotalAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-[#b5aba0]">
                  <span>GST / Platform Tax (18%)</span>
                  <span>₹{order.taxAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-white/10 text-sm font-extrabold text-[#dfa06e]">
                  <span>Total Payable</span>
                  <span>₹{order.amount.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#1b1612] border border-white/5 flex items-start gap-2 text-[11px] text-[#b5aba0]">
              <Info className="w-4 h-4 text-[#dfa06e] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#f6f2ec] block">Refund Policy</strong>
                <span>{order.refundPolicy}</span>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-2xl bg-red-950/30 border border-red-500/30 flex items-start gap-2 text-xs text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {statusMessage && (
              <div className="p-3 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}

            <button
              onClick={handleProceedRazorpay}
              disabled={processing || Boolean(statusMessage)}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm shadow-xl shadow-[#dfa06e]/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {processing
                  ? 'Verifying Payment…'
                  : order.mockMode
                  ? `Pay ₹${order.amount.toLocaleString('en-IN')} (Razorpay Test Mode)`
                  : `Pay ₹${order.amount.toLocaleString('en-IN')} with Razorpay`}
              </span>
            </button>

            {order.mockMode && !statusMessage && (
              <button
                type="button"
                onClick={handleSimulateFailure}
                disabled={processing}
                className="w-full py-2 rounded-full bg-white/5 hover:bg-red-950/30 text-[11px] text-[#b5aba0] hover:text-red-300 border border-white/10 cursor-pointer"
              >
                Simulate Failed Payment (Test Mode)
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
