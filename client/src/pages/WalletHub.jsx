import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { LogOut, Wallet, RefreshCw, Activity, ToggleLeft, ToggleRight, ArrowLeft, Copy, CheckCircle2, AlertTriangle, Zap } from 'lucide-react';
import { useLanguage, LanguageToggle } from '../components/AdminLayout';

export default function WalletHub() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [balances, setBalances] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [copied, setCopied] = useState('');

  const token = localStorage.getItem('adminToken');
  const headers = { Authorization: `Bearer ${token}` };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    navigate('/admin/login');
  };

  const fetchState = useCallback(async () => {
    try {
      const res = await axios.get('/api/wallet/state', { headers });
      setState(res.data);
    } catch (e) {}
  }, []);

  const fetchAssignments = useCallback(async () => {
    try {
      const res = await axios.get('/api/wallet/assignments', { headers });
      setAssignments(res.data);
    } catch (e) {}
  }, []);

  const fetchBalances = useCallback(async () => {
    setBalanceLoading(true);
    try {
      const res = await axios.get('/api/wallet/balance/', { headers });
      setBalances(res.data);
      setLastUpdated(new Date());
    } catch (e) {
    } finally {
      setBalanceLoading(false);
      setLoading(false);
    }
  }, []);

  const toggleAutoTransfer = async () => {
    if (!state) return;
    const newVal = !state.autoTransferEnabled;
    await axios.post('/api/wallet/auto-transfer', { enabled: newVal }, { headers });
    setState(prev => ({ ...prev, autoTransferEnabled: newVal }));
  };

  const copyAddress = (addr) => {
    navigator.clipboard.writeText(addr);
    setCopied(addr);
    setTimeout(() => setCopied(''), 2000);
  };

  useEffect(() => {
    fetchState();
    fetchAssignments();
    fetchBalances();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchBalances();
      fetchAssignments();
    }, 10000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchBalances, fetchAssignments]);

  const masterWallet = balances.find(b => b.isTransferWallet && b.index === 0);
  const generatedWallets = balances.filter(b => !b.isTransferWallet);

  const getAssignment = (address) =>
    assignments.find(a => a.wallet_address?.toLowerCase() === address?.toLowerCase());

  const bnbOk = masterWallet ? parseFloat(masterWallet.bnbBalance) >= 0.001 : false;
  const totalUsdt = generatedWallets.reduce((s, w) => s + parseFloat(w.usdtBalance || 0), 0);
  const walletsWithUsdt = generatedWallets.filter(w => parseFloat(w.usdtBalance) > 0).length;

  return (
    <div className="admin-container">
      {/* Header */}
      <div className="admin-header">
        <div className="header-left">
          <Link to="/admin/dashboard" className="back-btn">
            <ArrowLeft size={20} />
          </Link>
          <h1>WalletHub 모니터링</h1>
          <LanguageToggle />
        </div>
        <div className="header-right">
          <button
            className={`auto-refresh-btn ${autoRefresh ? 'active' : ''}`}
            onClick={() => setAutoRefresh(v => !v)}
          >
            <RefreshCw size={16} className={balanceLoading ? 'spinning' : ''} />
            {autoRefresh ? '자동갱신 ON' : '자동갱신 OFF'}
          </button>
          <button className="icon-btn logout" onClick={handleLogout} title="로그아웃">
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* Summary stats */}
      <div className="stats-summary-bar">
        <div className="summary-item">
          <span className="summary-label">모니터링</span>
          <span className={`summary-value ${state?.monitoring ? 'status-active' : 'status-inactive'}`}>
            {state?.monitoring ? '● 실행중' : '● 중지됨'}
          </span>
        </div>
        <div className="summary-divider" />
        <div className="summary-item">
          <span className="summary-label">자동전송</span>
          <button className="toggle-inline-btn" onClick={toggleAutoTransfer}>
            {state?.autoTransferEnabled
              ? <><ToggleRight size={18} className="toggle-on" /> ON</>
              : <><ToggleLeft size={18} className="toggle-off" /> OFF</>}
          </button>
        </div>
        <div className="summary-divider" />
        <div className="summary-item">
          <span className="summary-label">할당 지갑</span>
          <span className="summary-value">{generatedWallets.length}개</span>
        </div>
        <div className="summary-divider" />
        <div className="summary-item">
          <span className="summary-label">입금 대기</span>
          <span className="summary-value" style={{ color: walletsWithUsdt > 0 ? '#f59e0b' : undefined }}>
            {walletsWithUsdt}개
          </span>
        </div>
        <div className="summary-divider" />
        <div className="summary-item">
          <span className="summary-label">미전송 USDT</span>
          <span className="summary-value" style={{ color: totalUsdt > 0 ? '#f59e0b' : undefined }}>
            {totalUsdt.toFixed(2)}
          </span>
        </div>
        <div className="summary-divider" />
        <div className="summary-item">
          <span className="summary-label">갱신</span>
          <span className="summary-value" style={{ fontSize: '0.82rem' }}>
            <span style={{ display: 'inline-block', minWidth: '78px', fontVariantNumeric: 'tabular-nums', fontFamily: 'monospace' }}>
              {lastUpdated ? lastUpdated.toLocaleTimeString('ko-KR') : '-'}
            </span>
            <button
              onClick={() => { fetchBalances(); fetchAssignments(); fetchState(); }}
              className="icon-btn"
              style={{ marginLeft: '6px', padding: '2px 4px' }}
              disabled={balanceLoading}
              title="새로고침"
            >
              <RefreshCw size={13} className={balanceLoading ? 'spinning' : ''} />
            </button>
          </span>
        </div>
      </div>

      {/* Master Wallet Banner */}
      {masterWallet && (
        <div className={`master-wallet-banner ${bnbOk ? 'banner-ok' : 'banner-warn'}`}>
          <div className="banner-icon">
            {bnbOk ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
          </div>
          <div className="banner-content">
            <span className="banner-label">마스터 지갑 (가스비)</span>
            <span className="banner-address" title={masterWallet.address}>
              {masterWallet.address.slice(0, 10)}...{masterWallet.address.slice(-8)}
            </span>
            <button onClick={() => copyAddress(masterWallet.address)} className="copy-btn-inline" title="주소 복사">
              {copied === masterWallet.address ? <CheckCircle2 size={13} /> : <Copy size={13} />}
            </button>
          </div>
          <div className="banner-balance">
            <Wallet size={14} />
            <span style={{ fontWeight: 700 }}>{parseFloat(masterWallet.bnbBalance).toFixed(6)} BNB</span>
            {!bnbOk && <span className="banner-warn-text">BNB 부족 — 충전 필요</span>}
          </div>
        </div>
      )}

      {/* Wallet Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>사이트코드</th>
              <th>구매자명</th>
              <th>지갑주소</th>
              <th>BNB</th>
              <th>USDT 잔액</th>
              <th>상태</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                  <RefreshCw size={20} className="spinning" style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                  잔액 조회 중...
                </td>
              </tr>
            )}
            {!loading && generatedWallets.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                  할당된 지갑이 없습니다. 세션을 생성하면 자동으로 지갑이 할당됩니다.
                </td>
              </tr>
            )}
            {generatedWallets.map(w => {
              const assign = getAssignment(w.address);
              const hasUsdt = parseFloat(w.usdtBalance) > 0;
              const hasBnb = parseFloat(w.bnbBalance) > 0;
              return (
                <tr key={w.index} className={hasUsdt ? 'row-highlight' : ''}>
                  <td style={{ color: '#64748b', fontSize: '0.85rem' }}>#{w.index}</td>
                  <td>
                    {assign?.site_code
                      ? <span className="badge-site">{assign.site_code}</span>
                      : <span style={{ color: '#64748b' }}>-</span>}
                  </td>
                  <td style={{ fontWeight: 500 }}>{assign?.buyer_name || '-'}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: '#94a3b8' }}>
                        {w.address.slice(0, 10)}...{w.address.slice(-8)}
                      </span>
                      <button
                        onClick={() => copyAddress(w.address)}
                        className="copy-btn-inline"
                        title={w.address}
                      >
                        {copied === w.address ? <CheckCircle2 size={12} /> : <Copy size={12} />}
                      </button>
                    </div>
                  </td>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: hasBnb ? '#22c55e' : '#64748b' }}>
                    {parseFloat(w.bnbBalance).toFixed(6)}
                  </td>
                  <td style={{ fontWeight: hasUsdt ? 700 : 400, color: hasUsdt ? '#f59e0b' : '#64748b', fontFamily: 'monospace' }}>
                    {parseFloat(w.usdtBalance).toFixed(2)}
                  </td>
                  <td>
                    {hasUsdt ? (
                      <span className="status-badge status-pending">
                        <Zap size={12} /> 입금됨
                      </span>
                    ) : (
                      <span className="status-badge status-waiting">대기중</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
