import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Plus, Trash2, Edit } from 'lucide-react';

import { useLanguage, LanguageToggle } from '../components/AdminLayout';

const toKST = (dateStr) => {
  if (!dateStr) return 'N/A';
  const utc = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T') + 'Z';
  return new Date(utc).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
};

export default function SiteCodes() {
  const { t } = useLanguage();
  const [siteCodes, setSiteCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({ code: '', name: '', username: '', password: '', subdomain: '', walletAddress: '', evmWalletAddress: '' });
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'XTraders 사이트 코드 관리';
  }, []);

  useEffect(() => {
    fetchSiteCodes();
  }, []);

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
      if (error.response?.status === 401) {
        navigate('/admin/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.post('/api/admin/site-codes', {
        code: formData.code,
        name: formData.name,
        username: formData.username,
        password: formData.password,
        subdomain: formData.subdomain,
        walletAddress: formData.walletAddress,
        evmWalletAddress: formData.evmWalletAddress
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.data.success) {
        alert('Site code created successfully');
        setFormData({ code: '', name: '', username: '', password: '', subdomain: '', walletAddress: '', evmWalletAddress: '' });
        setShowForm(false);
        fetchSiteCodes();
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to create site code');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.put(`/api/admin/site-codes/${editId}`, {
        name: formData.name,
        username: formData.username,
        password: formData.password,
        walletAddress: formData.walletAddress,
        evmWalletAddress: formData.evmWalletAddress
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.data.success) {
        alert('Site code updated successfully');
        setFormData({ code: '', name: '', username: '', password: '', walletAddress: '', evmWalletAddress: '' });
        setShowForm(false);
        setEditMode(false);
        setEditId(null);
        fetchSiteCodes();
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to update site code');
    }
  };

  const handleEdit = (siteCode) => {
    setFormData({
      code: siteCode.code,
      name: siteCode.name,
      username: siteCode.username,
      password: '',
      walletAddress: siteCode.wallet_address || '',
      evmWalletAddress: siteCode.evm_wallet_address || ''
    });
    setEditId(siteCode.id);
    setEditMode(true);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm(t.admin.siteCodes.deleteConfirm)) {
      return;
    }

    try {
      const token = localStorage.getItem('adminToken');
      await axios.delete(`/api/admin/site-codes/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      fetchSiteCodes();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to delete site code');
    }
  };

  const handleToggleStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';

    try {
      const token = localStorage.getItem('adminToken');
      await axios.put(`/api/admin/site-codes/${id}`, 
        { status: newStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      fetchSiteCodes();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to update site code');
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
          <h1>{t.admin.siteCodes.title}</h1>
          <LanguageToggle />
        </div>
        <button onClick={() => setShowForm(!showForm)} className="add-btn">
          <Plus size={20} />
          {t.admin.siteCodes.add}
        </button>
      </div>

      {showForm && (
        <div className="form-card">
          <h3>{editMode ? '사이트 코드 수정' : t.admin.siteCodes.create}</h3>
          <form onSubmit={editMode ? handleUpdate : handleCreate} className="site-code-form">
            <div className="site-code-form-grid">
              <div className="form-field">
                <label>코드</label>
                {!editMode ? (
                  <input
                    type="text"
                    placeholder={t.admin.siteCodes.codePlaceholder}
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    required
                  />
                ) : (
                  <input
                    type="text"
                    value={formData.code}
                    disabled
                    className="input-disabled"
                  />
                )}
              </div>
              <div className="form-field">
                <label>이름</label>
                <input
                  type="text"
                  placeholder={t.admin.siteCodes.namePlaceholder}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label>아이디</label>
                <input
                  type="text"
                  placeholder="사용자 아이디"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label>비밀번호</label>
                <input
                  type="password"
                  placeholder={editMode ? '비밀번호 (비워두면 유지)' : '비밀번호'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required={!editMode}
                />
              </div>
              {!editMode && (
                <div className="form-field form-field-full">
                  <label>서브도메인 <span className="label-hint">(비우면 코드 소문자로 자동 생성)</span></label>
                  <input
                    type="text"
                    placeholder="예: mysite"
                    value={formData.subdomain}
                    onChange={(e) => setFormData({ ...formData, subdomain: e.target.value })}
                  />
                </div>
              )}
              <div className="form-field form-field-full">
                <label>트론 지갑 <span className="label-hint">(TRC20 USDT - 비우면 기본 지갑 사용)</span></label>
                <input
                  type="text"
                  placeholder="T..."
                  value={formData.walletAddress}
                  onChange={(e) => setFormData({ ...formData, walletAddress: e.target.value })}
                />
              </div>
              <div className="form-field form-field-full">
                <label>메타마스크 지갑 <span className="label-hint">(BSC BEP20 - 비우면 BSC 건너똑)</span></label>
                <input
                  type="text"
                  placeholder="0x..."
                  value={formData.evmWalletAddress}
                  onChange={(e) => setFormData({ ...formData, evmWalletAddress: e.target.value })}
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="submit-button">
                {editMode ? '수정 저장' : t.admin.siteCodes.createBtn}
              </button>
              <button type="button" onClick={() => {
                setShowForm(false);
                setEditMode(false);
                setEditId(null);
                setFormData({ code: '', name: '', username: '', password: '', subdomain: '', walletAddress: '', evmWalletAddress: '' });
              }} className="cancel-btn">
                {t.admin.siteCodes.cancel}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t.admin.siteCodes.code}</th>
              <th>{t.admin.siteCodes.name}</th>
              <th>서브도메인</th>
              <th>트론 지갑</th>
              <th>메타마스크 지갑</th>
              <th>{t.admin.siteCodes.status}</th>
              <th>{t.admin.siteCodes.createdAt}</th>
              <th>{t.admin.siteCodes.actions}</th>
            </tr>
          </thead>
          <tbody>
            {siteCodes.map((siteCode) => (
              <tr key={siteCode.id}>
                <td><code>{siteCode.code}</code></td>
                <td>{siteCode.name}</td>
                <td><code>{siteCode.subdomain || '-'}</code></td>
                <td><code className="mono">{siteCode.wallet_address ? siteCode.wallet_address.slice(0,8)+'...' : '-'}</code></td>
                <td><code className="mono">{siteCode.evm_wallet_address ? siteCode.evm_wallet_address.slice(0,8)+'...' : '-'}</code></td>
                <td>
                  <span className={`status-badge ${siteCode.status}`}>
                    {siteCode.status}
                  </span>
                </td>
                <td>{toKST(siteCode.created_at)}</td>
                <td className="actions">
                  <button
                    onClick={() => handleEdit(siteCode)}
                    className="edit-btn"
                  >
                    <Edit size={14} /> 수정
                  </button>
                  <button
                    onClick={() => handleToggleStatus(siteCode.id, siteCode.status)}
                    className="toggle-btn"
                  >
                    {siteCode.status === 'active' ? t.admin.siteCodes.deactivate : t.admin.siteCodes.activate}
                  </button>
                  <button
                    onClick={() => handleDelete(siteCode.id)}
                    className="delete-btn"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {siteCodes.length === 0 && (
          <div className="empty-state">
            <p>{t.admin.siteCodes.empty}</p>
          </div>
        )}
      </div>
    </div>
  );
}
