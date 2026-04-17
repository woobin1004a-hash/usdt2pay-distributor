import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Shield, User, KeyRound } from 'lucide-react';
import { useLanguage, LanguageToggle } from '../components/AdminLayout';

export default function AdminLogin() {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'XTraders ?´ëë¯?ë¡ê·¸??;
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Try admin login first
      let response = await axios.post('/api/admin/login', formData);

      if (response.data.success) {
        localStorage.setItem('adminToken', response.data.data.token);
        localStorage.setItem('adminUsername', response.data.data.username);
        localStorage.setItem('userRole', response.data.data.role);

        // Route based on role
        if (response.data.data.role === 'site') {
          localStorage.setItem('siteCode', response.data.data.siteCode);
          localStorage.setItem('siteName', response.data.data.siteName);
          navigate('/site/dashboard');
        } else {
          navigate('/admin/dashboard');
        }
      } else {
        setError(response.data.message || 'Login failed');
      }
    } catch (err) {
      // If admin login fails, try site login
      try {
        const siteResponse = await axios.post('/api/admin/site-login', formData);

        if (siteResponse.data.success) {
          localStorage.setItem('adminToken', siteResponse.data.data.token);
          localStorage.setItem('adminUsername', siteResponse.data.data.username);
          localStorage.setItem('userRole', siteResponse.data.data.role);
          localStorage.setItem('siteCode', siteResponse.data.data.siteCode);
          localStorage.setItem('siteName', siteResponse.data.data.siteName);
          navigate('/site/dashboard');
        } else {
          setError(siteResponse.data.message || 'Login failed');
        }
      } catch (siteErr) {
        setError(siteErr.response?.data?.message || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-container">
      <LanguageToggle />
      <div className="login-box">
        <div className="login-header">
          <div className="login-icon-wrapper">
            <Shield size={40} />
          </div>
          <h1>{t.admin.login.title}</h1>
          <p className="login-subtitle">XTraders Payment Admin</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="login-form-group">
            <label htmlFor="username">
              <User size={16} />
              {t.admin.login.username}
            </label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="ê´ë¦¬ì ?ì´?ë? ?ë ¥?ì¸??
              required
              autoFocus
              className="login-input"
            />
          </div>

          <div className="login-form-group">
            <label htmlFor="password">
              <KeyRound size={16} />
              {t.admin.login.password}
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="ë¹ë?ë²í¸ë¥??ë ¥?ì¸??
              required
              className="login-input"
            />
          </div>

          {error && (
            <div className="login-error-message">
              <span className="error-icon">!</span>
              {error}
            </div>
          )}

          <button type="submit" className="login-submit-button" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner"></span>
                {t.admin.login.loggingIn}
              </>
            ) : (
              <>
                <Shield size={18} />
                {t.admin.login.submit}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
