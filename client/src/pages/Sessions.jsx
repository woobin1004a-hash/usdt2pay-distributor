import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Filter, RefreshCw } from 'lucide-react';
import { useLanguage, LanguageToggle } from '../components/AdminLayout';

export default function Sessions() {
  const { t } = useLanguage();
  const [sessions, setSessions] = useState([]);
  const [siteCodes, setSiteCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [filters, setFilters] = useState({
    site_code: '',
    status: ''
  });
  const navigate = useNavigate();

  const truncateSessionId = (sessionId) => {
    if (!sessionId) return 'N/A';
    return sessionId.substring(0, 8);
  };

  useEffect(() => {
    fetchSiteCodes();
    fetchSessions();
  }, []);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        fetchSessions();
      }, 3000);

      return () => clearInterval(interval);
    }
  }, [autoRefresh, filters]);

  const fetchSiteCodes = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.get('/api/admin/site-codes', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.data.success) {
        setSiteCodes(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch site codes:', error);
    }
  };

  const fetchSessions = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const params = new URLSearchParams();
      
      if (filters.site_code) params.append('site_code', filters.site_code);
      if (filters.status) params.append('status', filters.status);

      const response = await axios.get(`/api/admin/sessions?${params}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.data.success) {
        setSessions(response.data.data);
      }
    } catch (error) {
      if (error.response?.status === 401) {
        navigate('/admin/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const applyFilters = () => {
    setLoading(true);
    fetchSessions();
  };

  const clearFilters = () => {
    setFilters({
      site_code: '',
      status: ''
    });
    fetchSessions();
  };

  const handleDelete = async (sessionId) => {
    if (!confirm('???¸ì???? ?ìê² ìµ?ê¹?')) {
      return;
    }

    try {
      const token = localStorage.getItem('adminToken');
      await axios.delete(`/api/external-payment/sessions/${sessionId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      fetchSessions();
    } catch (error) {
      alert('?¸ì ??  ?¤í¨');
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="admin-container">
      <div className="admin-header">
        <div className="header-left">
          <Link to="/admin/dashboard" className="back-btn">
            <ArrowLeft size={20} />
          </Link>
          <h1>{t.admin.sessions.title}</h1>
          <LanguageToggle />
        </div>
        <div className="header-right">
          <button
            className={`auto-refresh-btn ${autoRefresh ? 'active' : ''}`}
            onClick={() => setAutoRefresh(!autoRefresh)}
          >
            <RefreshCw size={16} className={autoRefresh ? 'spinning' : ''} />
            {autoRefresh ? t.admin.dashboard.autoRefreshOn : t.admin.dashboard.autoRefreshOff}
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <label>{t.admin.sessions.siteCode}</label>
          <select name="site_code" value={filters.site_code} onChange={handleFilterChange}>
            <option value="">{t.admin.sessions.all}</option>
            {siteCodes.map(sc => (
              <option key={sc.id} value={sc.code}>{sc.code} - {sc.name}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>{t.admin.sessions.status}</label>
          <select name="status" value={filters.status} onChange={handleFilterChange}>
            <option value="">{t.admin.sessions.all}</option>
            <option value="pending">Pending</option>
            <option value="matched">Matched</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <button onClick={applyFilters} className="filter-btn">
          <Filter size={16} />
          {t.admin.sessions.apply}
        </button>
        <button onClick={clearFilters} className="clear-btn">
          {t.admin.sessions.clear}
        </button>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t.admin.sessions.buyerId || 'êµ¬ë§¤??ID'}</th>
              <th>{t.admin.sessions.siteCode}</th>
              <th>{t.admin.sessions.orderRef}</th>
              <th>{t.admin.sessions.amount}</th>
              <th>{t.admin.sessions.status}</th>
              <th>{t.admin.sessions.createdAt}</th>
              <th>?ì</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((session) => (
              <tr key={session.id}>
                <td><code>{session.buyer_id || '-'}</code></td>
                <td><code>{session.site_code}</code></td>
                <td>{session.order_ref}</td>
                <td>
                  <span>{session.fiat_amount?.toLocaleString() || 0} KRW</span>
                  <span className="usdt-secondary"> ({session.amount?.toFixed(2) || 0} USDT)</span>
                </td>
                <td>
                  <span className={`status-badge ${session.status}`}>
                    {session.status}
                  </span>
                </td>
                <td>{new Date(session.created_at).toLocaleString('ko-KR', { timeZone: 'UTC' })}</td>
                <td className="actions">
                  <button
                    onClick={() => handleDelete(session.session_id)}
                    className="delete-btn"
                  >
                    ?? 
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {sessions.length === 0 && (
          <div className="empty-state">
            <p>{t.admin.sessions.empty}</p>
          </div>
        )}
      </div>
    </div>
  );
}
