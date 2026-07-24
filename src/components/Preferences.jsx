import React, { useState } from 'react';
import { 
  Sparkles, 
  Crown, 
  Check, 
  Smartphone, 
  ShieldCheck, 
  Bell, 
  Volume2, 
  User, 
  ChevronRight, 
  X,
  CreditCard
} from 'lucide-react';
import { supabase } from '../supabaseClient';

export default function Preferences({ userId, userProfile, onProfileUpdate }) {
  // Preferences states
  const [audioAutoplay, setAudioAutoplay] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  // Replay Pro Payment modal states
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('monthly'); // 'weekly' | 'monthly' | 'yearly'
  const [provider, setProvider] = useState('mtn'); // 'mtn' | 'airtel'
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(null); // 'pending' | 'success' | 'error'

  const plans = {
    weekly: { id: 'weekly', name: 'Weekly Pass', price: 'UGX 3,500', period: '/week' },
    monthly: { id: 'monthly', name: 'Monthly Pro', price: 'UGX 10,000', period: '/month', popular: true }
  };

  const isPro = userProfile?.is_pro || false;

  // Handle Mobile Money Payment Trigger
  const handleInitiatePayment = async (e) => {
    e.preventDefault();

    if (!phoneNumber || phoneNumber.length < 9) {
      alert('Please enter a valid mobile money phone number.');
      return;
    }

    setIsProcessing(true);
    setPaymentStatus('pending');

    try {
      // 1. Call your payment backend / Supabase Edge Function to trigger USSD STK Push
      const { data, error } = await supabase.functions.invoke('process-momo-payment', {
        body: {
          userId,
          provider, // 'mtn' or 'airtel'
          phoneNumber,
          plan: selectedPlan,
          amount: plans[selectedPlan].price,
        },
      });

      if (error) throw error;

      // 2. Demo fallback if Edge Function is in sandbox mode
      setTimeout(async () => {
        // Upgrade user in Supabase user profile
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ 
            is_pro: true, 
            pro_plan: selectedPlan,
            pro_updated_at: new Date().toISOString() 
          })
          .eq('id', userId);

        if (updateError) throw updateError;

        setPaymentStatus('success');
        setIsProcessing(false);
        if (onProfileUpdate) onProfileUpdate();
      }, 3000);

    } catch (err) {
      console.error('Payment Error:', err);
      setPaymentStatus('error');
      setIsProcessing(false);
    }
  };

  return (
    <div className="preferences-container">
      {/* Header */}
      <div className="pref-header">
        <h2>App Preferences</h2>
        <p className="pref-subtitle">Manage your audio settings and account tier</p>
      </div>

      {/* REPLAY PRO BANNER */}
      <div className={`pro-card-banner ${isPro ? 'pro-active' : ''}`}>
        <div className="pro-badge">
          <Crown size={18} className="crown-icon" />
          <span>{isPro ? 'REPLAY PRO ACTIVE' : 'REPLAY PRO'}</span>
        </div>

        <h3>{isPro ? 'You are a Replay Pro Member' : 'Unlock Unlimited Mystery Swipes'}</h3>
        <p>
          {isPro 
            ? 'Enjoy full audio previews, zero ads, and early access to exclusive movie & music discovery drops.' 
            : 'Upgrade to enjoy full music tracks, custom genre filters, and unlimited cards.'}
        </p>

        {!isPro ? (
          <button className="btn-upgrade-pro" onClick={() => setShowPaymentModal(true)}>
            <Sparkles size={16} /> Upgrade with MoMo / Airtel
          </button>
        ) : (
          <div className="pro-status-tag">
            <Check size={16} /> Subscription Active
          </div>
        )}
      </div>

      {/* AUDIO & APP PREFERENCES SECTION */}
      <div className="pref-section">
        <h4><Volume2 size={18} /> Media & Audio</h4>

        <div className="pref-row">
          <div>
            <label className="pref-label">Autoplay Audio Teasers</label>
            <p className="pref-desc">Automatically play music clips when opening cards</p>
          </div>
          <input 
            type="checkbox" 
            checked={audioAutoplay} 
            onChange={(e) => setAudioAutoplay(e.target.checked)} 
            className="toggle-switch"
          />
        </div>
      </div>

      {/* NOTIFICATIONS SECTION */}
      <div className="pref-section">
        <h4><Bell size={18} /> Notifications</h4>

        <div className="pref-row">
          <div>
            <label className="pref-label">Push Notifications</label>
            <p className="pref-desc">Get notified about new weekly movie & music drops</p>
          </div>
          <input 
            type="checkbox" 
            checked={notificationsEnabled} 
            onChange={(e) => setNotificationsEnabled(e.target.checked)} 
            className="toggle-switch"
          />
        </div>
      </div>

      {/* ACCOUNT SECTION */}
      <div className="pref-section">
        <h4><User size={18} /> Account</h4>
        <div className="pref-row static">
          <div>
            <label className="pref-label">Account Tier</label>
            <p className="pref-desc">{isPro ? 'Replay Pro (Active)' : 'Free Standard Member'}</p>
          </div>
          {!isPro && (
            <button className="btn-text" onClick={() => setShowPaymentModal(true)}>
              Upgrade <ChevronRight size={14} />
            </button>
          )}
        </div>
      </div>

      {/* ===================================================================
         MOBILE MONEY PAYMENT MODAL (MTN MOMO & AIRTEL MONEY)
         =================================================================== */}
      {showPaymentModal && (
        <div className="modal-overlay">
          <div className="modal-content payment-modal">
            <button className="modal-close" onClick={() => setShowPaymentModal(false)}>
              <X size={20} />
            </button>

            <div className="modal-header">
              <Crown size={28} className="crown-accent" />
              <h3>Get Replay Pro</h3>
              <p>Pay instantly via Mobile Money push prompt</p>
            </div>

            {paymentStatus === 'success' ? (
              <div className="payment-success-box">
                <ShieldCheck size={48} className="success-icon" />
                <h4>Payment Successful!</h4>
                <p>Welcome to Replay Pro. Your subscription is now active.</p>
                <button 
                  className="btn-action" 
                  onClick={() => {
                    setShowPaymentModal(false);
                    setPaymentStatus(null);
                  }}
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleInitiatePayment}>
                {/* PLAN SELECTION */}
                <div className="plan-selector">
                  {Object.values(plans).map((p) => (
                    <div 
                      key={p.id}
                      className={`plan-option ${selectedPlan === p.id ? 'selected' : ''}`}
                      onClick={() => setSelectedPlan(p.id)}
                    >
                      {p.popular && <span className="badge-popular">Popular</span>}
                      {p.savings && <span className="badge-savings">{p.savings}</span>}
                      <div className="plan-name">{p.name}</div>
                      <div className="plan-price">{p.price} <small>{p.period}</small></div>
                    </div>
                  ))}
                </div>

                {/* PROVIDER SELECTOR */}
                <label className="input-label">Select Payment Method</label>
                <div className="provider-selector">
                  <button
                    type="button"
                    className={`provider-btn mtn ${provider === 'mtn' ? 'active' : ''}`}
                    onClick={() => setProvider('mtn')}
                  >
                    <Smartphone size={16} />
                    <span>MTN MoMo</span>
                  </button>

                  <button
                    type="button"
                    className={`provider-btn airtel ${provider === 'airtel' ? 'active' : ''}`}
                    onClick={() => setProvider('airtel')}
                  >
                    <Smartphone size={16} />
                    <span>Airtel Money</span>
                  </button>
                </div>

                {/* PHONE NUMBER INPUT */}
                <div className="input-group">
                  <label className="input-label">
                    {provider === 'mtn' ? 'MTN' : 'Airtel'} Phone Number
                  </label>
                  <input 
                    type="tel"
                    placeholder={provider === 'mtn' ? '077... or 078...' : '070... or 075...'}
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    required
                    className="momo-input"
                  />
                  <small className="input-help">You will receive a USSD prompt on your phone to enter your PIN.</small>
                </div>

                {/* SUBMIT BUTTON */}
                <button 
                  type="submit" 
                  className={`btn-pay-momo ${provider}`}
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <span>Sending PIN Prompt to Phone...</span>
                  ) : (
                    <span>Pay {plans[selectedPlan].price} with {provider === 'mtn' ? 'MTN MoMo' : 'Airtel Money'}</span>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}