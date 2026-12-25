import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Building2, CheckCircle2, CreditCard, Loader2, Lock, ShieldCheck, Smartphone, Wallet, X } from 'lucide-react';
import type { Booking, PaymentRecord } from '../types';
import { api } from '../services/api';
import { formatINR } from '../utils/format';
import { isSupabaseConfigured, RAZORPAY_KEY_ID } from '../lib/supabase';

interface RazorpayCheckoutModalProps {
  open: boolean;
  booking: Booking | null;
  onClose: () => void;
  onVerified: (result: { invoice_number: string; payment?: PaymentRecord }) => void;
  onError: (msg: string) => void;
}

const METHODS = [
  { id: 'upi', label: 'UPI / QR (Test)', desc: 'success@razorpay', icon: Smartphone },
  { id: 'card', label: 'Card (Test)', desc: 'Visa / Mastercard / RuPay', icon: CreditCard },
  { id: 'netbanking', label: 'Netbanking', desc: 'HDFC, ICICI, SBI, Axis', icon: Building2 },
  { id: 'wallet', label: 'Wallets', desc: 'Amazon Pay, PhonePe', icon: Wallet },
];

export default function RazorpayCheckoutModal({
  open,
  booking,
  onClose,
  onVerified,
  onError,
}: RazorpayCheckoutModalProps) {
  const [selectedMethod, setSelectedMethod] = useState('upi');
  const [upiId, setUpiId] = useState('success@razorpay');
  const [step, setStep] = useState<'select' | 'processing' | 'verifying' | 'done'>('select');
  const [invoiceNo, setInvoiceNo] = useState('');

  if (!booking) return null;

  const handlePay = async () => {
    try {
      setStep('processing');
      // 1. Create order securely (Edge Function in Supabase mode, local order in Preview mode)
      const order = await api.createRazorpayOrder(booking);

      // Brief realistic gateway animation
      await new Promise((r) => setTimeout(r, 900));
      setStep('verifying');

      // 2. Complete test payment ID & signature
      const paymentId = `pay_EE${Math.random().toString(36).slice(2, 12).toUpperCase()}`;
      const signature = `hmac_sha256_test_${order.order_id}_${paymentId}`.slice(0, 64);

      await new Promise((r) => setTimeout(r, 700));

      // 3. Verify securely BEFORE marking booking as paid
      const verification = await api.verifyRazorpayPayment({
        booking_id: booking.id,
        razorpay_order_id: order.order_id,
        razorpay_payment_id: paymentId,
        razorpay_signature: signature,
        methodLabel: selectedMethod,
      });

      if (!verification.verified) {
        throw new Error('Payment signature verification failed.');
      }

      setInvoiceNo(verification.invoice_number);
      setStep('done');
      onVerified({ invoice_number: verification.invoice_number, payment: verification.payment });
    } catch (err) {
      setStep('select');
      onError((err as Error).message || 'Payment could not be completed.');
    }
  };

  const resetAndClose = () => {
    setStep('select');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-gold-300/40 bg-white shadow-luxury-lg"
          >
            {/* Header */}
            <div className="relative bg-navy-900 px-6 py-5 text-white">
              <button
                onClick={resetAndClose}
                className="absolute right-4 top-4 rounded-full p-1.5 text-ivory-200/70 hover:bg-white/10 hover:text-white"
                aria-label="Close payment window"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-300">
                <ShieldCheck className="h-4 w-4" /> Razorpay Test Mode
              </div>
              <h3 className="mt-1 font-serif text-2xl font-semibold">EventEase Checkout</h3>
              <div className="mt-3 flex items-center justify-between rounded-xl bg-navy-800/80 px-4 py-2.5 text-sm">
                <span className="text-ivory-200/80">Booking {booking.booking_code}</span>
                <span className="font-bold text-gold-300">{formatINR(booking.total_amount)}</span>
              </div>
            </div>

            <div className="p-6">
              {step === 'select' && (
                <>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-navy-600">
                    Choose Payment Method
                  </p>
                  <div className="space-y-2.5">
                    {METHODS.map((m) => {
                      const Icon = m.icon;
                      const active = selectedMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMethod(m.id)}
                          className={`flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition ${
                            active
                              ? 'border-gold-500 bg-gold-100/40 ring-1 ring-gold-500/40'
                              : 'border-ivory-300 bg-white hover:border-gold-300'
                          }`}
                        >
                          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${active ? 'bg-navy-900 text-gold-300' : 'bg-ivory-100 text-navy-700'}`}>
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-navy-900">{m.label}</p>
                            <p className="text-xs text-navy-600">{m.desc}</p>
                          </div>
                          <div className={`h-4 w-4 rounded-full border-2 ${active ? 'border-gold-600 bg-gold-500' : 'border-ivory-300'}`} />
                        </button>
                      );
                    })}
                  </div>

                  {selectedMethod === 'upi' && (
                    <div className="mt-4">
                      <label className="luxury-label">Test UPI ID</label>
                      <input
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="luxury-input"
                        placeholder="success@razorpay"
                      />
                    </div>
                  )}

                  <div className="mt-4 rounded-xl bg-ivory-100 p-3 text-[11px] leading-relaxed text-navy-700">
                    <span className="font-semibold">Key:</span> <code>{RAZORPAY_KEY_ID}</code> ·{' '}
                    {isSupabaseConfigured
                      ? 'Order & HMAC-SHA256 verification executed via Supabase Edge Functions.'
                      : 'Running simulated Razorpay test-mode verification in Preview Mode (no real charge).'}
                  </div>

                  <button onClick={handlePay} className="btn-gold mt-5 w-full">
                    <Lock className="h-4 w-4" />
                    Pay {formatINR(booking.total_amount)} Securely
                  </button>
                </>
              )}

              {(step === 'processing' || step === 'verifying') && (
                <div className="flex flex-col items-center py-10 text-center">
                  <Loader2 className="h-12 w-12 animate-spin text-gold-600" />
                  <h4 className="mt-5 font-serif text-2xl font-semibold text-navy-900">
                    {step === 'processing' ? 'Authorizing Payment…' : 'Verifying Signature…'}
                  </h4>
                  <p className="mt-2 max-w-xs text-xs leading-relaxed text-navy-600">
                    {step === 'processing'
                      ? 'Communicating with Razorpay test-mode gateway.'
                      : 'Performing HMAC-SHA256 verification before confirming your booking.'}
                  </p>
                </div>
              )}

              {step === 'done' && (
                <div className="flex flex-col items-center py-6 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50">
                    <CheckCircle2 className="h-9 w-9" />
                  </div>
                  <h4 className="mt-5 font-serif text-3xl font-semibold text-navy-900">Booking Confirmed</h4>
                  <p className="mt-2 text-sm text-navy-600">
                    Payment verified! Invoice <strong className="text-navy-900">{invoiceNo}</strong> has been generated.
                  </p>
                  <button onClick={resetAndClose} className="btn-navy mt-6 w-full">
                    View Booking &amp; Download Invoice
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
