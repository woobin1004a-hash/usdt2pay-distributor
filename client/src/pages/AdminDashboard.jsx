import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { LogOut, Code, FileText, DollarSign, RefreshCw, Wallet, Clock, CheckCircle2, Layers, ShieldCheck, Calendar, TrendingUp } from 'lucide-react';
import { useLanguage, LanguageToggle } from '../components/AdminLayout';

export default function AdminDashboard() {
  const { t, language, toggleLanguage } = useLanguage();
  const [stats, setStats] = useState(null);
  const [siteStats, setSiteStats] = useState([]);
  const [allSites, setAllSites] = useState([]);
  const [dailyStats, setDailyStats] = useState({ krw: 0, usdt: 0 });
  const [monthlyStats, setMonthlyStats] = useState({ krw: 0, usdt: 0 });
  const [totalStats, setTotalStats] = useState({ krw: 0, usdt: 0 });
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'XTraders ?´ëë¯???ë³´??;
  }, []);

  useEffect(() => {
    fetchStats();
    fetchSiteStats();
  }, []);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        fetchStats();
        fetchSiteStats();
      }, 5000); // 5ì´ë§???ë¡ê³ ì¹¨

      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.get('/api/admin/stats', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      if (error.response?.status === 401) {
        handleLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchSiteStats = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      
      // Get site-wise stats
      const siteResponse = await axios.get('/api/admin/stats/site-wise', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (siteResponse.data.success) {
        const sitesWithStats = siteResponse.data.data.sites || [];
        setSiteStats(sitesWithStats);
        setDailyStats(siteResponse.data.data.daily || { krw: 0, usdt: 0 });
        setMonthlyStats(siteResponse.data.data.monthly || { krw: 0, usdt: 0 });
        setTotalStats(siteResponse.data.data.total || { krw: 0, usdt: 0 });
        
        // Get all sites and merge with stats
        const allSitesResponse = await axios.get('/api/admin/site-codes', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (allSitesResponse.data.success) {
          const allSiteCodes = allSitesResponse.data.data || [];
          // Merge all sites with their stats (if no stats, show 0)
          const mergedSites = allSiteCodes.map(site => {
            const stat = sitesWithStats.find(s => s.site_code === site.code);
            return {
              site_code: site.code,
              site_name: site.name,
              total_krw: stat?.total_krw || 0,
              total_usdt: stat?.total_usdt || 0,
              completed_count: stat?.completed_count || 0
            };
          });
          setAllSites(mergedSites);
        }
      }
    } catch (error) {
      console.error('Error fetching site stats:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUsername');
    navigate('/admin/login');
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="admin-container">
      <div className="admin-header dashboard-header">
        <div className="header-left">
          {/* ë¹?ê³µê° */}
        </div>
        <div className="header-center-dashboard">
          <div className="dashboard-title-wrapper">
            <div className="dashboard-icon-wrapper">
              <ShieldCheck size={28} />
            </div>
            <h1>{t.admin.dashboard.title}</h1>
          </div>
        </div>
        <div className="header-right icon-buttons">
          <button onClick={toggleLanguage} className="icon-btn" title={language === 'ko' ? 'English' : '?êµ­??}>
            <span className="lang-icon">{language === 'ko' ? 'EN' : 'KO'}</span>
          </button>
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`icon-btn ${autoRefresh ? 'active' : ''}`}
            title="?ë ?ë¡ê³ ì¹¨"
          >
            <RefreshCw size={18} className={autoRefresh ? 'spinning' : ''} />
          </button>
          <button onClick={handleLogout} className="icon-btn logout" title="ë¡ê·¸?ì">
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* 1. ?¤ë¹ê²ì´????*/}
      <div className="admin-nav">
        <Link to="/admin/site-codes" className="nav-card">
          <div className="nav-icon-wrapper">
            <Code size={32} />
          </div>
          <div className="nav-text">
            <div className="nav-title">{t.admin.dashboard.siteCodes}</div>
            <div className="nav-desc">{t.admin.dashboard.siteCodesDesc}</div>
          </div>
        </Link>

        <Link to="/admin/sessions" className="nav-card">
          <div className="nav-icon-wrapper purple">
            <FileText size={32} />
          </div>
          <div className="nav-text">
            <div className="nav-title">{t.admin.dashboard.sessions}</div>
            <div className="nav-desc">{t.admin.dashboard.sessionsDesc}</div>
          </div>
        </Link>

        <Link to="/admin/settlements" className="nav-card">
          <div className="nav-icon-wrapper pink">
            <DollarSign size={32} />
          </div>
          <div className="nav-text">
            <div className="nav-title">{t.admin.dashboard.settlements}</div>
            <div className="nav-desc">{t.admin.dashboard.settlementsDesc}</div>
          </div>
        </Link>
      </div>

      {/* 2. ?¸ì ?µê³ (3ê°? */}
      <div className="stats-grid three-columns">
        <div className="stat-card">
          <div className="stat-icon settlement-icon">
            <Layers size={24} />
          </div>
          <div className="stat-content">
            <h3>{t.admin.dashboard.totalSessions}</h3>
            <p className="stat-value">{stats?.totalSessions || 0}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon settlement-icon-purple">
            <Clock size={24} />
          </div>
          <div className="stat-content">
            <h3>{t.admin.dashboard.pending}</h3>
            <p className="stat-value">{stats?.pendingSessions || 0}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon settlement-icon-green">
            <CheckCircle2 size={24} />
          </div>
          <div className="stat-content">
            <h3>{t.admin.dashboard.completed}</h3>
            <p className="stat-value">{stats?.completedSessions || 0}</p>
          </div>
        </div>
      </div>

      {/* 3. ê¸ì¡ ?µê³ (2ê°? */}
      <div className="stats-grid two-columns large">
        <div className="stat-card highlight">
          <div className="stat-icon settlement-icon-green">
            <Calendar size={24} />
          </div>
          <div className="stat-content">
            <h3>ê¸ì¼ ì´ê¸??/h3>
            <p className="stat-value">{dailyStats.krw?.toLocaleString() || 0} KRW</p>
            <p className="stat-sub-value">{dailyStats.usdt?.toFixed(2) || 0} USDT</p>
          </div>
        </div>

        <div className="stat-card highlight">
          <div className="stat-icon settlement-icon-purple">
            <TrendingUp size={24} />
          </div>
          <div className="stat-content">
            <h3>??ì´ê¸??/h3>
            <p className="stat-value">{monthlyStats.krw?.toLocaleString() || 0} KRW</p>
            <p className="stat-sub-value">{monthlyStats.usdt?.toFixed(2) || 0} USDT</p>
          </div>
        </div>
      </div>

      {/* 4. ?¬ì´?¸ë³ ?ì° ?í© (ëª¨ë  ?¬ì´?? */}
      <div className="site-stats-section">
        <div className="section-header">
          <h2>?¬ì´?¸ë³ ì´??ì° ê¸ì¡</h2>
        </div>
        <div className="site-stats-grid">
          {allSites.length > 0 ? (
            allSites.map((site, index) => (
              <div key={site.site_code} className="site-stat-card">
                <div className="site-stat-header">
                  <span className="site-name">{site.site_name || site.site_code}</span>
                  <span className="site-rank">#{index + 1}</span>
                </div>
                <div className="site-stat-body">
                  <p className="site-code-small">{site.site_code}</p>
                  <p className="site-amount-krw">{site.total_krw?.toLocaleString() || 0} KRW</p>
                  <p className="site-amount-usdt">{site.total_usdt?.toFixed(2) || 0} USDT</p>
                  <p className="site-count">?ë£ {site.completed_count || 0}ê±?/p>
                </div>
              </div>
            ))
          ) : (
            <div className="no-data">
              <p>?±ë¡???¬ì´?¸ê? ?ìµ?ë¤</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
