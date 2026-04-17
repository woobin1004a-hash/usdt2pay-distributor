import { useState, useEffect } from 'react';
import { CheckCircle, Clock, XCircle, ExternalLink, RefreshCw, Copy, Check } from 'lucide-react';
import axios from 'axios';

const STATUS_ICONS = {
  pending: <Clock size={48} className="status-icon pending" />,
  matched: <Clock size={48} className="status-icon matched" />,
  confirmed: <Clock size={48} className="status-icon confirmed" />,
  completed: <CheckCircle size={48} className="status-icon completed" />,
  expired: <XCircle size={48} className="status-icon expired" />,
  cancelled: <XCircle size={48} className="status-icon cancelled" />
};

export default function PaymentStatus({ sessionData, onReset, language = 'ko', translations }) {
  const [status, setStatus] = useState(sessionData);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const t = translations[language];

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`/api/external-payment/sessions/${sessionData.sessionId}`);
      if (response.data.success) {
        console.log('Session status:', response.data.data.status);
        setStatus(prev => ({
          ...prev,
          ...response.data.data
        }));
      }
    } catch (err) {
      console.error('Error fetching status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      if (status.status !== 'completed' && status.status !== 'expired') {
        fetchStatus();
      }
    }, 3000); // 3ì´ë¡ ì¤ì

    return () => clearInterval(interval);
  }, [status.status]);

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  const checkExpired = () => {
    if (status.expiresAt && new Date(status.expiresAt) < new Date()) {
      return true;
    }
    return false;
  };

  const handleReset = async () => {
    onReset();
  };

  const handleManualComplete = async () => {
    try {
      await axios.post(`/api/external-payment/sessions/${sessionData.sessionId}/update-status`, {
        status: 'completed'
      });
      fetchStatus();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const isExpired = checkExpired();

  return (
    <div className="payment-status-container">
      <div className="status-header">
        {isExpired ? STATUS_ICONS.expired : (STATUS_ICONS[status.status] || STATUS_ICONS.pending)}
        <h2>{isExpired ? t.status.expired : (t.status[status.status] || t.status.pending)}</h2>
      </div>

      <div className="status-details">
        <div className="detail-row">
          <span className="label">{t.status.orderRef}:</span>
          <span className="value">{status.orderRef || 'N/A'}</span>
        </div>

        <div className="detail-row">
          <span className="label">USDT:</span>
          <span className="value">{status.amount}</span>
        </div>

        {status.fiatAmount && (
          <div className="detail-row">
            <span className="label">KRW:</span>
            <span className="value">{status.fiatAmount.toLocaleString()} KRW</span>
          </div>
        )}

        {status.buyerId && (
          <div className="detail-row">
            <span className="label">êµ¬ë§¤?ID:</span>
            <span className="value">{status.buyerId}</span>
          </div>
        )}

        {status.expiresAt && (
          <div className="detail-row">
            <span className="label">{t.status.expiresAt}:</span>
            <span className="value">{formatDate(status.expiresAt)}</span>
          </div>
        )}

        {status.completedAt && (
          <div className="detail-row">
            <span className="label">{t.status.completedAt}:</span>
            <span className="value">{formatDate(status.completedAt)}</span>
          </div>
        )}
      </div>

      <div className="action-buttons">
        {status.paymentUrl && status.status !== 'completed' && status.status !== 'expired' && (
          <a 
            href={status.paymentUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="payment-link-btn"
          >
            {t.status.openPayment}
            <ExternalLink size={20} />
          </a>
        )}

        <button onClick={handleReset} className="reset-btn">
          {t.status.createNew}
        </button>
      </div>
    </div>
  );
}
