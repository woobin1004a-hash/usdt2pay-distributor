import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, RefreshCw, Wallet, Calendar, Filter, RotateCcw } from 'lucide-react';
import { useLanguage, LanguageToggle } from '../components/AdminLayout';

export default function Settlements() {
  const { t } = useLanguage();
  const [sessions, setSessions] = useState([]);
  const [siteCodes, setSiteCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [filters, setFilters] = useState({
    siteCode: '',
    startDate: '',
    endDate: ''
  });
  const navigate = useNavigate();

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
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setSiteCodes(response.data.data);
      }
    } catch (error) {
      if (error.response?.status === 401) {
        navigate('/admin/login');
      }
    }
  };

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');

      let url = '/api/admin/sessions/completed';

      if (filters.siteCode) {
        url += `?site_code=${filters.siteCode}`;
      }

      const response = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        let filteredSessions = response.data.data;

        // Apply date filters
        if (filters.startDate) {
          filteredSessions = filteredSessions.filter(
            session => new Date(session.completed_at) >= new Date(filters.startDate)
          );
        }

        if (filters.endDate) {
          filteredSessions = filteredSessions.filter(
            session => new Date(session.completed_at) <= new Date(filters.endDate + 'T23:59:59')
          );
        }

        setSessions(filteredSessions);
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
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const handleApplyFilters = () => {
    fetchSessions();
  };

  const handleResetFilters = () => {
    setFilters({
      siteCode: '',
      startDate: '',
      endDate: ''
    });
    // Reset and fetch all sessions
    setTimeout(() => fetchSessions(), 100);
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
          <h1>{t.admin.settlements.title}</h1>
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

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon settlement-icon">
            <Wallet size={24} />
          </div>
          <div className="stat-content">
            <h3>{t.admin.settlements.completedSessions || '?ë£???¸ì'}</h3>
            <p className="stat-value">{sessions.length}ê±?/p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon settlement-icon-purple">
            <Calendar size={24} />
          </div>
          <div className="stat-content">
            <h3>{t.admin.settlements.totalAmount || 'ì´?ê¸ì¡'}</h3>
            <p className="stat-value">
              {sessions.reduce((sum, s) => sum + (s.fiat_amount || 0), 0).toLocaleString()} KRW
              <span className="usdt-secondary"> ({sessions.reduce((sum, s) => sum + s.amount, 0).toFixed(2)} USDT)</span>
            </p>
          </div>
        </div>
      </div>

      <div className="form-card">
        <div className="settlements-filter-grid">
          <div className="settlements-filter-group">
            <label>{t.admin.settlements.siteCode || '?¬ì´??ì½ë'}</label>
            <div className="settlements-select-wrapper">
              <select
                name="siteCode"
                value={filters.siteCode}
                onChange={handleFilterChange}
                className="settlements-select"
              >
                <option value="">{t.admin.settlements.all || '?ì²´'}</option>
                {siteCodes.map(sc => (
                  <option key={sc.id} value={sc.code}>{sc.code} - {sc.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="settlements-filter-group date-full-width">
            <label>{t.admin.settlements.dateRange || 'ê¸°ê° ? í'}</label>
            <div className="settlements-date-range">
              <div className="settlements-date-input-wrapper">
                <Calendar size={16} className="date-icon" />
                <input
                  type="date"
                  name="startDate"
                  value={filters.startDate}
                  onChange={handleFilterChange}
                  className="settlements-date-input"
                />
              </div>
              <span className="settlements-date-separator">~</span>
              <div className="settlements-date-input-wrapper">
                <Calendar size={16} className="date-icon" />
                <input
                  type="date"
                  name="endDate"
                  value={filters.endDate}
                  onChange={handleFilterChange}
                  className="settlements-date-input"
                />
              </div>
            </div>
          </div>

          <div className="settlements-filter-actions">
            <button onClick={handleApplyFilters} className="settlements-filter-btn">
              <Filter size={16} />
              {t.admin.settlements.apply || '?ì©'}
            </button>
            <button onClick={handleResetFilters} className="settlements-reset-btn">
              <RotateCcw size={16} />
              {t.admin.settlements.reset || 'ì´ê¸°??}
            </button>
          </div>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t.admin.settlements.buyerId || 'êµ¬ë§¤??ID'}</th>
              <th>{t.admin.settlements.siteCode}</th>
              <th>{t.admin.settlements.orderRef}</th>
              <th>{t.admin.settlements.amount}</th>
              <th>{t.admin.settlements.completedAt}</th>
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
                <td>{session.completed_at ? new Date(session.completed_at).toLocaleString() : 'N/A'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {sessions.length === 0 && (
          <div className="empty-state">
            <p>{t.admin.settlements.empty || '?ë£???¸ì???ìµ?ë¤'}</p>
          </div>
        )}
      </div>
    </div>
  );
}
