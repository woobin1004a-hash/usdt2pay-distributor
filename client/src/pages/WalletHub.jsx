import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { LogOut, Wallet, RefreshCw, Activity, ToggleLeft, ToggleRight, ArrowLeft, Copy } from 'lucide-react';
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

  return (
    <div className="admin-container">
      <nav className="admin-nav">
        <div className="nav-brand">
          <Wallet size={20} />
          <span>WalletHub 모니터링</span>
        </div>
        <div className="nav-actions">
          <LanguageToggle />
          <Link to="/admin/dashboard" className="btn btn-ghost btn-sm">
            <ArrowLeft size={16} /> 대시보드
          </Link>
          <button onClick={handleLogout} className="btn btn-ghost btn-sm">
            <LogOut size={16} />
          </button>
        </div>
      </nav>

      <div className="admin-content">
        {/* 상태 카드 */}
        <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
          <div className="stat-card">
            <div className="stat-icon"><Activity size={20} /></div>
            <div className="stat-info">
              <div className="stat-label">모니터링 상태</div>
              <div className="stat-value" style={{ color: state?.monitoring ? '#22c55e' : '#ef4444', fontSize: '1rem' }}>
                {state?.monitoring ? '● 실행중' : '● 중지됨'}
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon"><ToggleRight size={20} /></div>
            <div className="stat-info">
              <div className="stat-label">자동 전송</div>
              <div className="stat-value" style={{ fontSize: '1rem' }}>
                <button onClick={toggleAutoTransfer} className="btn btn-ghost btn-sm" style={{ padding: '4px 8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {state?.autoTransferEnabled
                    ? <><ToggleRight size={20} color="#22c55e" /> ON</>
                    : <><ToggleLeft size={20} color="#94a3b8" /> OFF</>}
                </button>
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon"><Wallet size={20} /></div>
            <div className="stat-info">
              <div className="stat-label">마스터 지갑 BNB</div>
              <div className="stat-value" style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {masterWallet ? `${parseFloat(masterWallet.bnbBalance).toFixed(6)} BNB` : '-'}
                {masterWallet && parseFloat(masterWallet.bnbBalance) < 0.001 && (
                  <span style={{ color: '#ef4444', fontSize: '0.75rem' }}>⚠️ 부족</span>
                )}
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon"><RefreshCw size={14} /></div>
            <div className="stat-info">
              <div className="stat-label">마지막 갱신</div>
              <div className="stat-value" style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                {lastUpdated ? lastUpdated.toLocaleTimeString('ko-KR') : '-'}
                <button
                  onClick={() => { fetchBalances(); fetchAssignments(); }}
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '2px 6px' }}
                  disabled={balanceLoading}
                >
                  <RefreshCw size={13} className={balanceLoading ? 'spin' : ''} />
                </button>
                <label style={{ fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}>
                  <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} />
                  자동(10s)
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* 할당된 지갑 목록 */}
        <div className="section-card">
          <div className="section-header">
            <h3>할당된 지갑 목록</h3>
            <span className="badge">{generatedWallets.length}개</span>
          </div>
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>잔액 불러오는 중...</div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>인덱스</th>
                    <th>사이트코드</th>
                    <th>구매자명</th>
                    <th>지갑주소</th>
                    <th>BNB</th>
                    <th>USDT 잔액</th>
                  </tr>
                </thead>
                <tbody>
                  {generatedWallets.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                        할당된 지갑이 없습니다
                      </td>
                    </tr>
                  )}
                  {generatedWallets.map(w => {
                    const assign = getAssignment(w.address);
                    const hasUsdt = parseFloat(w.usdtBalance) > 0;
                    return (
                      <tr key={w.index} style={{ background: hasUsdt ? 'rgba(34,197,94,0.05)' : undefined }}>
                        <td>#{w.index}</td>
                        <td>{assign?.site_code || '-'}</td>
                        <td>{assign?.buyer_name || '-'}</td>
                        <td>
                          <span style={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>
                            {w.address.slice(0, 8)}...{w.address.slice(-6)}
                          </span>
                          <button
                            onClick={() => copyAddress(w.address)}
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '2px 4px', marginLeft: '4px' }}
                            title={w.address}
                          >
                            {copied === w.address ? '✓' : <Copy size={12} />}
                          </button>
                        </td>
                        <td style={{ color: parseFloat(w.bnbBalance) > 0 ? '#22c55e' : '#94a3b8', fontFamily: 'monospace', fontSize: '0.82rem' }}>
                          {parseFloat(w.bnbBalance).toFixed(6)}
                        </td>
                        <td style={{ fontWeight: hasUsdt ? 700 : 400, color: hasUsdt ? '#f59e0b' : '#94a3b8' }}>
                          {parseFloat(w.usdtBalance).toFixed(2)}
                          {hasUsdt && (
                            <span style={{ marginLeft: '6px', fontSize: '0.75rem', color: '#f59e0b' }}>⚡입금됨</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 마스터 지갑 상세 */}
        {masterWallet && (
          <div className="section-card" style={{ marginTop: '1rem' }}>
            <div className="section-header"><h3>마스터 지갑 (가스비 공급용)</h3></div>
            <div style={{ padding: '1rem', display: 'flex', gap: '2rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>주소:</span>
                <span style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>{masterWallet.address}</span>
                <button onClick={() => copyAddress(masterWallet.address)} className="btn btn-ghost btn-sm" style={{ padding: '2px 4px' }}>
                  {copied === masterWallet.address ? '✓' : <Copy size={12} />}
                </button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>BNB:</span>
                <span style={{ fontWeight: 700, color: parseFloat(masterWallet.bnbBalance) >= 0.001 ? '#22c55e' : '#ef4444' }}>
                  {parseFloat(masterWallet.bnbBalance).toFixed(6)} BNB
                </span>
                {parseFloat(masterWallet.bnbBalance) < 0.001 && (
                  <span style={{ color: '#ef4444', fontSize: '0.8rem' }}>⚠️ 충전 필요</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
