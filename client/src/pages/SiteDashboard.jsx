import { useState, useEffect } from 'react';

import { useNavigate } from 'react-router-dom';

import axios from 'axios';

import { LogOut, ArrowLeft, RefreshCw, Wallet, BarChart3, Calendar, Filter, RotateCcw, Pencil, Check, X } from 'lucide-react';

import { useLanguage, LanguageToggle } from '../components/AdminLayout';

const toKST = (dateStr) => {
  if (!dateStr) return 'N/A';
  const utc = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T') + 'Z';
  return new Date(utc).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
};



export default function SiteDashboard() {

  const { t, language, toggleLanguage } = useLanguage();

  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [allSessions, setAllSessions] = useState([]);

  const [loading, setLoading] = useState(true);

  const [autoRefresh, setAutoRefresh] = useState(true);

  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);

  const today = new Date().toISOString().split('T')[0];
  const [filters, setFilters] = useState({

    startDate: today,

    endDate: today

  });



  const siteCode = localStorage.getItem('siteCode');

  const siteName = localStorage.getItem('siteName');

  const [siteProfile, setSiteProfile] = useState(null);

  const [editingWallet, setEditingWallet] = useState(false);

  const [newWalletAddress, setNewWalletAddress] = useState('');

  const [walletSaving, setWalletSaving] = useState(false);

  const [walletMessage, setWalletMessage] = useState('');

  const [editingEvmWallet, setEditingEvmWallet] = useState(false);

  const [newEvmWalletAddress, setNewEvmWalletAddress] = useState('');

  const [evmWalletSaving, setEvmWalletSaving] = useState(false);

  const [evmWalletMessage, setEvmWalletMessage] = useState('');



  useEffect(() => {

    document.title = 'XTraders 사이트 어드민';

    fetchSiteProfile();

    fetchData();

    const interval = setInterval(() => {

      if (autoRefresh) {

        fetchData();

      }

    }, 2000);



    return () => clearInterval(interval);

  }, [autoRefresh, filters]);



  const fetchSiteProfile = async () => {

    try {

      const token = localStorage.getItem('adminToken');

      const res = await axios.get('/api/admin/site/profile', {

        headers: { Authorization: `Bearer ${token}` }

      });

      if (res.data.success) {

        setSiteProfile(res.data.data);

      }

    } catch (error) {

      console.error('Profile fetch error:', error);

    }

  };



  const handleSaveWallet = async () => {

    if (!siteProfile) return;

    try {

      setWalletSaving(true);

      setWalletMessage('');

      const token = localStorage.getItem('adminToken');

      await axios.put(`/api/admin/site-codes/${siteProfile.id}`,

        { walletAddress: newWalletAddress },

        { headers: { Authorization: `Bearer ${token}` } }

      );

      setSiteProfile(prev => ({ ...prev, wallet_address: newWalletAddress }));

      setEditingWallet(false);

      setWalletMessage('저장되었습니다');

      setTimeout(() => setWalletMessage(''), 3000);

    } catch (error) {

      setWalletMessage('저장 실패: ' + (error.response?.data?.message || '오류'));

    } finally {

      setWalletSaving(false);

    }

  };



  const handleSaveEvmWallet = async () => {

    if (!siteProfile) return;

    try {

      setEvmWalletSaving(true);

      setEvmWalletMessage('');

      const token = localStorage.getItem('adminToken');

      await axios.put(`/api/admin/site-codes/${siteProfile.id}`,

        { evmWalletAddress: newEvmWalletAddress },

        { headers: { Authorization: `Bearer ${token}` } }

      );

      setSiteProfile(prev => ({ ...prev, evm_wallet_address: newEvmWalletAddress }));

      setEditingEvmWallet(false);

      setEvmWalletMessage('저장되었습니다');

      setTimeout(() => setEvmWalletMessage(''), 3000);

    } catch (error) {

      setEvmWalletMessage('저장 실패: ' + (error.response?.data?.message || '오류'));

    } finally {

      setEvmWalletSaving(false);

    }

  };



  const fetchData = async () => {

    try {

      const token = localStorage.getItem('adminToken');

      const response = await axios.get('/api/admin/site/sessions', {

        headers: {

          Authorization: `Bearer ${token}`

        }

      });

      if (response.data.success) {

        const allSessionsData = response.data.data;
        setAllSessions(allSessionsData);

        let filteredSessions = allSessionsData;



        // Apply date filters

        if (filters.startDate) {

          const startDate = new Date(filters.startDate + 'T00:00:00+09:00');
          filteredSessions = filteredSessions.filter(

            session => {
              const sessionDate = session.created_at.includes('T') ? new Date(session.created_at) : new Date(session.created_at.replace(' ', 'T') + 'Z');
              return sessionDate >= startDate;
            }

          );

        }



        if (filters.endDate) {

          const endDate = new Date(filters.endDate + 'T23:59:59+09:00');
          filteredSessions = filteredSessions.filter(

            session => {
              const sessionDate = session.created_at.includes('T') ? new Date(session.created_at) : new Date(session.created_at.replace(' ', 'T') + 'Z');
              return sessionDate <= endDate;
            }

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

          <button onClick={toggleLanguage} className="icon-btn" title={language === 'ko' ? 'English' : 'KO'}>

            <span className="lang-icon">{language === 'ko' ? 'EN' : 'KO'}</span>

          </button>

          <button

            onClick={() => setAutoRefresh(!autoRefresh)}

            className={`icon-btn ${autoRefresh ? 'active' : ''}`}

            title="자동 새로고침"

          >

            <RefreshCw size={18} className={autoRefresh ? 'spinning' : ''} />

          </button>

          <button onClick={handleLogout} className="icon-btn logout" title="로그아웃">

            <LogOut size={18} />

          </button>

        </div>

      </div>



      {/* 금일 세션 / 금일 총금액*/}

      <div className="stats-grid">

        <div className="stat-card">

          <div className="stat-icon settlement-icon-green">

            <Calendar size={24} />

          </div>

          <div className="stat-content">

            <h3>금일 세션</h3>

            <p className="stat-value">{sessions.filter(s => s.status === 'completed' && new Date(s.created_at).toDateString() === new Date().toDateString()).length}건</p>

          </div>

        </div>

        <div className="stat-card">

          <div className="stat-icon settlement-icon">

            <Wallet size={24} />

          </div>

          <div className="stat-content">

            <h3>금일 총금액</h3>

            <p className="stat-value">

              {sessions.filter(s => s.status === 'completed' && new Date(s.created_at).toDateString() === new Date().toDateString()).reduce((sum, s) => sum + (s.fiat_amount || 0), 0).toLocaleString()} KRW

              <span className="usdt-secondary"> ({sessions.filter(s => s.status === 'completed' && new Date(s.created_at).toDateString() === new Date().toDateString()).reduce((sum, s) => sum + s.amount, 0).toFixed(2)} USDT)</span>

            </p>

          </div>

        </div>

      </div>



      {/* 이달 세션 / 이달 총금액*/}

      <div className="stats-grid">

        <div className="stat-card">

          <div className="stat-icon settlement-icon-purple">

            <BarChart3 size={24} />

          </div>

          <div className="stat-content">

            <h3>이달 세션</h3>

            <p className="stat-value">{allSessions.filter(s => s.status === 'completed' && new Date(s.created_at).getMonth() === new Date().getMonth()).length}건</p>

          </div>

        </div>

        <div className="stat-card">

          <div className="stat-icon settlement-icon-purple">

            <Wallet size={24} />

          </div>

          <div className="stat-content">

            <h3>이달 총금액</h3>

            <p className="stat-value">

              {allSessions.filter(s => s.status === 'completed' && new Date(s.created_at).getMonth() === new Date().getMonth()).reduce((sum, s) => sum + (s.fiat_amount || 0), 0).toLocaleString()} KRW

              <span className="usdt-secondary"> ({allSessions.filter(s => s.status === 'completed' && new Date(s.created_at).getMonth() === new Date().getMonth()).reduce((sum, s) => sum + s.amount, 0).toFixed(2)} USDT)</span>

            </p>

          </div>

        </div>

      </div>



      {/* 트론 지갑 관리 */}

      <div className="admin-card">

        <div className="admin-card-header">

          <Wallet size={18} />

          <span>트론 지갑 (TRC20 USDT)</span>

          {walletMessage && (

            <span className={`wallet-toast ${walletMessage.includes('실패') ? 'error' : 'success'}`}>

              {walletMessage}

            </span>

          )}

        </div>

        {editingWallet ? (

          <div className="wallet-edit-box">

            <input

              type="text"

              value={newWalletAddress}

              onChange={e => setNewWalletAddress(e.target.value)}

              className="wallet-dark-input"

              placeholder="T... (TRC20 USDT 지갑 주소)"

              autoFocus

            />

            <div className="wallet-actions">

              <button onClick={handleSaveWallet} disabled={walletSaving} className="btn-primary">

                <Check size={15} /> {walletSaving ? '저장 중...' : '저장'}

              </button>

              <button onClick={() => setEditingWallet(false)} className="btn-secondary">

                <X size={15} /> 취소

              </button>

            </div>

          </div>

        ) : (

          <div className="wallet-display-box">

            <code className="wallet-code">{siteProfile?.wallet_address || '트론 지갑 주소가 설정되지 않았습니다'}</code>

            <button onClick={() => { setNewWalletAddress(siteProfile?.wallet_address || ''); setEditingWallet(true); }} className="btn-edit">

              <Pencil size={15} /> 수정

            </button>

          </div>

        )}

      </div>



      {/* 메타마스크 지갑 관리 */}

      <div className="admin-card">

        <div className="admin-card-header">

          <Wallet size={18} />

          <span>메타마스크 지갑 (BSC BEP20)</span>

          {evmWalletMessage && (

            <span className={`wallet-toast ${evmWalletMessage.includes('실패') ? 'error' : 'success'}`}>

              {evmWalletMessage}

            </span>

          )}

        </div>

        {editingEvmWallet ? (

          <div className="wallet-edit-box">

            <input

              type="text"

              value={newEvmWalletAddress}

              onChange={e => setNewEvmWalletAddress(e.target.value)}

              className="wallet-dark-input"

              placeholder="0x... (BSC BEP20 MetaMask 지갑 주소)"

              autoFocus

            />

            <div className="wallet-actions">

              <button onClick={handleSaveEvmWallet} disabled={evmWalletSaving} className="btn-primary">

                <Check size={15} /> {evmWalletSaving ? '저장 중...' : '저장'}

              </button>

              <button onClick={() => setEditingEvmWallet(false)} className="btn-secondary">

                <X size={15} /> 취소

              </button>

            </div>

          </div>

        ) : (

          <div className="wallet-display-box">

            <code className="wallet-code">{siteProfile?.evm_wallet_address || '메타마스크 지갑 주소가 설정되지 않았습니다'}</code>

            <button onClick={() => { setNewEvmWalletAddress(siteProfile?.evm_wallet_address || ''); setEditingEvmWallet(true); }} className="btn-edit">

              <Pencil size={15} /> 수정

            </button>

          </div>

        )}

      </div>



      {/* 필터 카드 - 테마 스타일 */}

      <div className="admin-card">

        <div className="filter-header">

          <Calendar size={18} />

          <span>기간 선택</span>

        </div>

        <div className="filter-row">

          <div className="date-range-box">

            <div className="date-input-dark">

              <Calendar size={16} className="input-icon" />

              <input

                type="date"

                name="startDate"

                value={filters.startDate}

                onChange={handleFilterChange}

                placeholder="시작일" />

            </div>

            <span className="date-tilde">~</span>

            <div className="date-input-dark">

              <Calendar size={16} className="input-icon" />

              <input

                type="date"

                name="endDate"

                value={filters.endDate}

                onChange={handleFilterChange}

                placeholder="종료일" />

            </div>

          </div>

          <div className="filter-btn-group">

            <button onClick={handleApplyFilters} className="btn-filter-apply">

              <Filter size={16} />
              적용

            </button>

            <button onClick={handleResetFilters} className="btn-filter-reset">

              <RotateCcw size={16} />
              초기화

            </button>

          </div>

        </div>

      </div>



      <div className="table-container">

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

        <table className="data-table">

          <thead>

            <tr>

              <th>구매자 ID</th>

              <th>주문 번호</th>

              <th>금액</th>

              <th>상태</th>

              <th>생성일</th>

            </tr>

          </thead>

          <tbody>

            {sessions.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((session) => (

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

                <td>{toKST(session.created_at)}</td>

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

            <p>세션 없음</p>

          </div>

        )}

      </div>

    </div>

  );

}

