import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { LogOut, ArrowLeft, RefreshCw, Wallet, BarChart3, Calendar, Filter, RotateCcw } from 'lucide-react';
import { useLanguage, LanguageToggle } from '../components/AdminLayout';

export default function SiteDashboard() {
  const { t, language, toggleLanguage } = useLanguage();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: ''
  });

  const siteCode = localStorage.getItem('siteCode');
  const siteName = localStorage.getItem('siteName');

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => {
      if (autoRefresh) {
        fetchData();
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.get('/api/admin/site/sessions', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (response.data.success) {
        let filteredSessions = response.data.data;

        // Apply date filters
        if (filters.startDate) {
          filteredSessions = filteredSessions.filter(
            session => new Date(session.created_at) >= new Date(filters.startDate)
          );
        }

        if (filters.endDate) {
          filteredSessions = filteredSessions.filter(
            session => new Date(session.created_at) <= new Date(filters.endDate + 'T23:59:59')
          );
        }

        setSessions(filteredSessions);
      }
    } catch (error) {
      if (error.response?.status === 401) {
        handleLogout();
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
    fetchData();
  };

  const handleResetFilters = () => {
    setFilters({
      startDate: '',
      endDate: ''
    });
    setTimeout(() => fetchData(), 100);
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUsername');
    localStorage.removeItem('userRole');
    localStorage.removeItem('siteCode');
    localStorage.removeItem('siteName');
    navigate('/admin/login');
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="admin-container">
      <div className="admin-header dashboard-header">
        <div className="header-left">
          {/* 비어?�음 */}
        </div>
        <div className="header-center-dashboard">
          <div className="site-title-center">
            <h1>{siteName}</h1>
            <span className="site-code-sub">{siteCode}</span>
          </div>
        </div>
        <div className="header-right icon-buttons">
          <button onClick={toggleLanguage} className="icon-btn" title={language === 'ko' ? 'English' : '?�국??}>
            <span className="lang-icon">{language === 'ko' ? 'EN' : 'KO'}</span>
          </button>
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`icon-btn ${autoRefresh ? 'active' : ''}`}
            title="?�동 ?�로고침"
          >
            <RefreshCw size={18} className={autoRefresh ? 'spinning' : ''} />
          </button>
          <button onClick={handleLogout} className="icon-btn logout" title="로그?�웃">
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* 금일 ?�션 / 금일 총금??*/}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon settlement-icon-green">
            <Calendar size={24} />
          </div>
          <div className="stat-content">
            <h3>금일 ?�션</h3>
            <p className="stat-value">{sessions.filter(s => new Date(s.created_at).toDateString() === new Date().toDateString()).length}�?/p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon settlement-icon">
            <Wallet size={24} />
          </div>
          <div className="stat-content">
            <h3>금일 총금??/h3>
            <p className="stat-value">
              {sessions.filter(s => new Date(s.created_at).toDateString() === new Date().toDateString()).reduce((sum, s) => sum + (s.fiat_amount || 0), 0).toLocaleString()} KRW
              <span className="usdt-secondary"> ({sessions.filter(s => new Date(s.created_at).toDateString() === new Date().toDateString()).reduce((sum, s) => sum + s.amount, 0).toFixed(2)} USDT)</span>
            </p>
          </div>
        </div>
      </div>

      {/* ??�??�션 / ??총금??*/}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon settlement-icon-purple">
            <BarChart3 size={24} />
          </div>
          <div className="stat-content">
            <h3>??�??�션</h3>
            <p className="stat-value">{sessions.filter(s => new Date(s.created_at).getMonth() === new Date().getMonth()).length}�?/p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon settlement-icon-purple">
            <Wallet size={24} />
          </div>
          <div className="stat-content">
            <h3>??총금??/h3>
            <p className="stat-value">
              {sessions.filter(s => new Date(s.created_at).getMonth() === new Date().getMonth()).reduce((sum, s) => sum + (s.fiat_amount || 0), 0).toLocaleString()} KRW
              <span className="usdt-secondary"> ({sessions.filter(s => new Date(s.created_at).getMonth() === new Date().getMonth()).reduce((sum, s) => sum + s.amount, 0).toFixed(2)} USDT)</span>
            </p>
          </div>
        </div>
      </div>

      <div className="form-card">
        <div className="settlements-filter-grid">
          <div className="settlements-filter-group date-full-width">
            <label>기간 ?�택</label>
            <div className="settlements-date-range">
              <div className="settlements-date-input-wrapper">
                <Calendar size={16} className="date-icon" />
                <input
                  type="date"
                  name="startDate"
                  value={filters.startDate}
                  onChange={handleFilterChange}
                  className="settlements-date-input"
                  placeholder="?�작??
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
                  placeholder="종료??
                />
              </div>
            </div>
          </div>

          <div className="settlements-filter-actions">
            <button onClick={handleApplyFilters} className="settlements-filter-btn">
              <Filter size={16} />
              ?�용
            </button>
            <button onClick={handleResetFilters} className="settlements-reset-btn">
              <RotateCcw size={16} />
              초기??            </button>
          </div>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>구매??ID</th>
              <th>주문 번호</th>
              <th>금액</th>
              <th>?�태</th>
              <th>?�성??/th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((session) => (
              <tr key={session.id}>
                <td><code>{session.buyer_id || '-'}</code></td>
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
              </tr>
            ))}
          </tbody>
        </table>

        {sessions.length === 0 && (
          <div className="empty-state">
            <p>?�션 ?�음</p>
          </div>
        )}
      </div>
    </div>
  );
}
