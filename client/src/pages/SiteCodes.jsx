import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Plus, Trash2, Edit } from 'lucide-react';
import { useLanguage, LanguageToggle } from '../components/AdminLayout';

export default function SiteCodes() {
  const { t } = useLanguage();
  const [siteCodes, setSiteCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({ code: '', name: '', username: '', password: '', subdomain: '', walletAddress: '' });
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
        walletAddress: formData.walletAddress
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.data.success) {
        alert('Site code created successfully');
        setFormData({ code: '', name: '', username: '', password: '', subdomain: '', walletAddress: '' });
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
        walletAddress: formData.walletAddress
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.data.success) {
        alert('Site code updated successfully');
        setFormData({ code: '', name: '', username: '', password: '', walletAddress: '' });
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
      walletAddress: siteCode.wallet_address || ''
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
          <h3>{editMode ? '?�이??코드 ?�정' : t.admin.siteCodes.create}</h3>
          <form onSubmit={editMode ? handleUpdate : handleCreate} className="inline-form">
            {/* Row 1: Code, Name, Submit Button */}
            <div className="form-row">
              {!editMode && (
                <input
                  type="text"
                  placeholder={t.admin.siteCodes.codePlaceholder}
                  value={formData.code}
                  onChange={(e) = /> setFormData({ ...formData, code: e.target.value })}
                  required
                />
              )}
              {editMode && (
                <input
                  type="text"
                  placeholder={t.admin.siteCodes.codePlaceholder}
                  value={formData.code}
                  disabled
                  style={{ backgroundColor: '#f5f5f5' }}
                />
              )}
              <input
                type="text"
                placeholder={t.admin.siteCodes.namePlaceholder}
                value={formData.name}
                onChange={(e) = /> setFormData({ ...formData, name: e.target.value })}
                required
              />
              <button type="submit" className="submit-button">{editMode ? '?�정' : t.admin.siteCodes.createBtn}</button>
            </div>

            {/* Row 2: Username, Password, Cancel Button */}
            <div className="form-row">
              <input
                type="text"
                placeholder="?�용???�이??"
                value={formData.username}
                onChange={(e) = /> setFormData({ ...formData, username: e.target.value })}
                required
              />
              <input
                type="password"
                placeholder={editMode ? '??비�?번호 (비워?�면 변�??�함)' : '비�?번호'}
                value={formData.password}
                onChange={(e) = /> setFormData({ ...formData, password: e.target.value })}
                required={!editMode}
              />
              <button type="button" onClick={() => {
                setShowForm(false);
                setEditMode(false);
                setEditId(null);
                setFormData({ code: '', name: '', username: '', password: '', subdomain: '', walletAddress: '' });
              }} className="cancel-btn">
                {t.admin.siteCodes.cancel}
              </button>
            </div>

            {/* Row 3: Subdomain */}
            {!editMode && (
              <div className="form-row subdomain-row">
                <input
                  type="text"
                  placeholder="서브도메인(자동 생성시 코드 소문자)"
                  value={formData.subdomain}
                  onChange={(e) = /> setFormData({ ...formData, subdomain: e.target.value })}
                />
              </div>
            )}

            {/* Row 4: Wallet Address */}
            <div className="form-row">
              <input
                type="text"
                placeholder="지갑 주소 (TRON USDT)"
                value={formData.walletAddress}
                onChange={(e) = /> setFormData({ ...formData, walletAddress: e.target.value })}
              />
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
              <th>지갑 주소</th>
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
                <td><code className="mono">{siteCode.wallet_address || '-'}</code></td>
                <td>
                  <span className={`status-badge ${siteCode.status}`}>
                    {siteCode.status}
                  </span>
                </td>
                <td>{new Date(siteCode.created_at).toLocaleString()}</td>
                <td className="actions">
                  <button
                    onClick={() => handleEdit(siteCode)}
                    className="toggle-btn"
                    style={{ backgroundColor: '#3b82f6', color: 'white' }}
                  >
                    ?정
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
