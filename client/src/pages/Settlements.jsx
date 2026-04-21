import { useState, useEffect } from 'react';

import { useNavigate, Link } from 'react-router-dom';

import axios from 'axios';

import { ArrowLeft, RefreshCw, Wallet, Calendar, Filter, RotateCcw } from 'lucide-react';

import { useLanguage, LanguageToggle } from '../components/AdminLayout';

const toKST = (dateStr) => {
  if (!dateStr) return 'N/A';
  const utc = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T') + 'Z';
  return new Date(utc).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
};



export default function Settlements() {

  const { t } = useLanguage();

  const [sessions, setSessions] = useState([]);

  const [siteCodes, setSiteCodes] = useState([]);

  const [loading, setLoading] = useState(true);

  const [autoRefresh, setAutoRefresh] = useState(true);

  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);

  const today = new Date().toISOString().split('T')[0];
  const [filters, setFilters] = useState({

    siteCode: '',

    startDate: today,

    endDate: today

  });

  const navigate = useNavigate();



  useEffect(() => {

    fetchSiteCodes();

    fetchSessions();

  }, []);



  useEffect(() => {

    if (autoRefresh) {

      const interval = setInterval(() => {

        fetchSessions(true);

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



  const fetchSessions = async (silent = false) => {

    try {

      if (!silent) setLoading(true);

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

          const startDate = new Date(filters.startDate + 'T00:00:00+09:00');
          filteredSessions = filteredSessions.filter(

            session => {
              const sessionDate = session.completed_at.includes('T') ? new Date(session.completed_at) : new Date(session.completed_at.replace(' ', 'T') + 'Z');
              return sessionDate >= startDate;
            }

          );

        }



        if (filters.endDate) {

          const endDate = new Date(filters.endDate + 'T23:59:59+09:00');
          filteredSessions = filteredSessions.filter(

            session => {
              const sessionDate = session.completed_at.includes('T') ? new Date(session.completed_at) : new Date(session.completed_at.replace(' ', 'T') + 'Z');
              return sessionDate <= endDate;
            }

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

            <h3>{t.admin.settlements.completedSessions || '완료된 세션'}</h3>

            <p className="stat-value">{sessions.length}건</p>

          </div>

        </div>

        <div className="stat-card">

          <div className="stat-icon settlement-icon-purple">

            <Calendar size={24} />

          </div>

          <div className="stat-content">

            <h3>{t.admin.settlements.totalAmount || '총금액'}</h3>

            <p className="stat-value">

              {sessions.reduce((sum, s) => sum + (s.fiat_amount || 0), 0).toLocaleString()} KRW

              <span className="usdt-secondary"> ({sessions.reduce((sum, s) => sum + s.amount, 0).toFixed(2)} USDT)</span>

            </p>

          </div>

        </div>

      </div>



      <div className="form-card">

        <div className="table-header-actions">

          <div className="items-per-page-selector">

            <label>표시 개수:</label>

            <select value={itemsPerPage} onChange={(e) => { setItemsPerPage(parseInt(e.target.value)); setCurrentPage(1); }}>

              <option value={20}>20</option>

              <option value={30}>30</option>

              <option value={50}>50</option>

              <option value={100}>100</option>

            </select>

          </div>

        </div>

        <div className="settlements-filter-grid">

          <div className="settlements-filter-group">

            <label>{t.admin.settlements.siteCode || '사이트 코드'}</label>

            <div className="settlements-select-wrapper">

              <select

                name="siteCode"

                value={filters.siteCode}

                onChange={handleFilterChange}

                className="settlements-select"

              >

                <option value="">{t.admin.settlements.all || '전체'}</option>

                {siteCodes.map(sc => (

                  <option key={sc.id} value={sc.code}>{sc.code} - {sc.name}</option>

                ))}

              </select>

            </div>

          </div>



          <div className="settlements-filter-group date-full-width">

            <label>{t.admin.settlements.dateRange || '기간 선택'}</label>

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

              {t.admin.settlements.apply || '적용'}

            </button>

            <button onClick={handleResetFilters} className="settlements-reset-btn">

              <RotateCcw size={16} />

              {t.admin.settlements.reset || 'Reset'}

            </button>

          </div>

        </div>

      </div>



      <div className="table-container">

        <table className="data-table">

          <thead>

            <tr>

              <th>{t.admin.settlements.buyerId || '구매자 ID'}</th>

              <th>{t.admin.settlements.siteCode}</th>

              <th>{t.admin.settlements.orderRef}</th>

              <th>{t.admin.settlements.amount}</th>

              <th>{t.admin.settlements.completedAt}</th>

            </tr>

          </thead>

          <tbody>

            {sessions.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((session) => (

              <tr key={session.id}>

                <td><code>{session.buyer_id || '-'}</code></td>

                <td><code>{session.site_code}</code></td>

                <td>{session.order_ref}</td>

                <td>

                  <span>{session.fiat_amount?.toLocaleString() || 0} KRW</span>

                  <span className="usdt-secondary"> ({session.amount?.toFixed(2) || 0} USDT)</span>

                </td>

                <td>{toKST(session.completed_at)}</td>

              </tr>

            ))}

          </tbody>

        </table>

        {sessions.length > 0 && (
          <div className="pagination">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="pagination-btn"
            >
              이전
            </button>
            <span className="pagination-info">
              {currentPage} / {Math.ceil(sessions.length / itemsPerPage)} 페이지
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(sessions.length / itemsPerPage)))}
              disabled={currentPage === Math.ceil(sessions.length / itemsPerPage)}
              className="pagination-btn"
            >
              다음
            </button>
          </div>
        )}



        {sessions.length === 0 && (

          <div className="empty-state">

            <p>{t.admin.settlements.empty || '완료된 세션이 없습니다'}</p>

          </div>

        )}

      </div>

    </div>

  );

}

