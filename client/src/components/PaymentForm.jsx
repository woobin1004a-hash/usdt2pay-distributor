import { useState, useEffect } from 'react';

import { CreditCard, Wallet, ArrowRight, X } from 'lucide-react';

import axios from 'axios';

const API_BASE_URL = window.location.origin;
const SITE_PARAM = new URLSearchParams(window.location.search).get('site');
const SITE_QUERY = SITE_PARAM ? `?site=${SITE_PARAM}` : '';



export default function PaymentForm({ onSessionCreated, language = 'ko', translations }) {

  const [formData, setFormData] = useState({

    orderRef: '',

    amount: '',

    fiatAmount: '',

    destinationWalletAddress: '',

    shopperIdentifier: '',

    preferredNetwork: 'TRON'

  });

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState('');

  const [exchangeRate, setExchangeRate] = useState(null);

  const [displayFiatAmount, setDisplayFiatAmount] = useState('');

  const [siteInfo, setSiteInfo] = useState(null);



  const t = translations[language];



  useEffect(() => {

    const fetchExchangeRate = async () => {

      try {

        const response = await axios.get(`${API_BASE_URL}/api/exchange-rate`);

        if (response.data.success) {

          setExchangeRate(response.data.rate);

        }

      } catch (err) {

        console.error('Failed to fetch exchange rate:', err);

        setExchangeRate(1400);

      }

    };



    const fetchSiteInfo = async () => {

      try {

        const response = await axios.get(`${API_BASE_URL}/api/site-info${SITE_QUERY}`);

        if (response.data.success) {

          setSiteInfo(response.data.data);

        }

      } catch (err) {

        console.error('Failed to fetch site info:', err);

      }

    };



    fetchExchangeRate();

    fetchSiteInfo();

  }, []);



  const handleChange = (e) => {

    const { name, value } = e.target;



    if (name === 'amount' && exchangeRate) {

      const usdtAmount = parseFloat(value);

      if (!isNaN(usdtAmount) && usdtAmount > 0) {

        const krwAmount = Math.floor(usdtAmount * exchangeRate);

        setFormData(prev => ({

          ...prev,

          amount: value,

          fiatAmount: krwAmount.toString()

        }));

        setDisplayFiatAmount(krwAmount.toLocaleString());

      } else {

        setFormData(prev => ({

          ...prev,

          amount: value,

          fiatAmount: ''

        }));

        setDisplayFiatAmount('');

      }

    } else if (name === 'fiatAmount' && exchangeRate) {

      const cleanValue = value.replace(/,/g, '');

      const krwAmount = parseFloat(cleanValue);

      if (!isNaN(krwAmount) && krwAmount > 0) {

        const usdtAmount = (krwAmount / exchangeRate).toFixed(2);

        setFormData(prev => ({

          ...prev,

          fiatAmount: cleanValue,

          amount: usdtAmount

        }));

        setDisplayFiatAmount(krwAmount.toLocaleString());

      } else {

        setFormData(prev => ({

          ...prev,

          fiatAmount: cleanValue,

          amount: ''

        }));

        setDisplayFiatAmount('');

      }

    } else {

      setFormData(prev => ({

        ...prev,

        [name]: value

      }));

    }

  };



  const handleQuickAmount = (amount) => {

    if (!exchangeRate) return;



    const currentAmount = formData.fiatAmount ? parseFloat(formData.fiatAmount) : 0;

    const newAmount = currentAmount + amount;

    const usdtAmount = (newAmount / exchangeRate).toFixed(2);



    setFormData(prev => ({

      ...prev,

      fiatAmount: newAmount.toString(),

      amount: usdtAmount

    }));

    setDisplayFiatAmount(newAmount.toLocaleString());

  };



  const handleClear = (field) => {

    setFormData(prev => ({

      ...prev,

      [field]: '',

      [field === 'amount' ? 'fiatAmount' : 'amount']: ''

    }));

    if (field === 'fiatAmount') {

      setDisplayFiatAmount('');

    }

  };



  const handleSubmit = async (e) => {

    e.preventDefault();

    setLoading(true);

    setError('');



    try {

      const requestUrl = `${API_BASE_URL}/api/external-payment/sessions${SITE_QUERY}`;

      console.log('최종 요청 URL:', requestUrl);



      const requestData = {

        orderRef: formData.orderRef,

        amount: parseFloat(formData.amount),

        fiatAmount: formData.fiatAmount ? parseFloat(formData.fiatAmount) : undefined,

        destinationWalletAddress: formData.destinationWalletAddress || undefined,

        shopperIdentifier: formData.shopperIdentifier || undefined,

        preferredNetwork: formData.preferredNetwork,

        ...(SITE_PARAM ? { siteCode: SITE_PARAM } : {})

      };



      const response = await axios.post(requestUrl, requestData);



      if (response.data.success) {

        onSessionCreated(response.data.data);

      } else {

        setError(response.data.message || t.errors.createFailed);

      }

    } catch (err) {

      setError(err.response?.data?.message || err.message || t.errors.serverError);

    } finally {

      setLoading(false);

    }

  };



  return (

    <div className="payment-form-container">

      <div className="form-header">

        <h2>{t.form.title}</h2>

      </div>

      {siteInfo && (

        <div className="site-name-display">

          <span className="site-name-label">사이트:</span>

          <span className="site-name-value">{siteInfo.name}</span>

        </div>

      )}



      <form onSubmit={handleSubmit} className="payment-form">

        {exchangeRate && (

          <div className="exchange-rate-display">

            <div className="rate-info">

              <span className="exchange-name">Upbit</span>

              <span className="rate-label">USDT/KRW:</span>

            </div>

            <div className="rate-right">

              <span className="rate-value">{exchangeRate.toLocaleString()} KRW</span>

              <div className="live-indicator">

                <span className="live-dot"></span>

                <span className="live-text">Live</span>

              </div>

            </div>

          </div>

        )}



        <div className="form-row">

          <div className="form-group">

            <label htmlFor="amount">{t.form.amount}</label>

            <div className="input-wrapper">

              <input

                type="number"

                id="amount"

                name="amount"

                value={formData.amount}

                onChange={handleChange}

                placeholder="0"

                step="0.01"

                min="0"

                required

              />

              {formData.amount && (

                <button type="button" className="clear-btn" onClick={() => handleClear('amount')}>

                  <X size={16} />

                </button>

              )}

            </div>

          </div>



          <div className="form-group">

            <label htmlFor="fiatAmount">{t.form.fiatAmount}</label>

            <div className="input-wrapper">

              <input

                type="text"

                id="fiatAmount"

                name="fiatAmount"

                value={displayFiatAmount}

                onChange={handleChange}

                placeholder="0"

              />

              {formData.fiatAmount && (

                <button type="button" className="clear-btn" onClick={() => handleClear('fiatAmount')}>

                  <X size={16} />

                </button>

              )}

            </div>

          </div>

        </div>



        <div className="quick-amount-buttons">

          <button type="button" onClick={() => handleQuickAmount(10000)}>+1만</button>

          <button type="button" onClick={() => handleQuickAmount(50000)}>+5만</button>

          <button type="button" onClick={() => handleQuickAmount(100000)}>+10만</button>

          <button type="button" onClick={() => handleQuickAmount(500000)}>+50만</button>

          <button type="button" onClick={() => handleQuickAmount(1000000)}>+100만</button>

        </div>





        <div className="form-group">

          <label htmlFor="destinationWalletAddress">

            <Wallet size={16} style={{ display: 'inline', marginRight: '4px' }} />

            {t.form.wallet}

          </label>

          <input

            type="text"

            id="destinationWalletAddress"

            name="destinationWalletAddress"

            value={formData.destinationWalletAddress}

            onChange={handleChange}

            placeholder={t.form.walletPlaceholder}

          />

          <small>{t.form.leaveEmpty}</small>

        </div>



        <div className="form-group">

          <label htmlFor="shopperIdentifier">{t.form.shopperId} *</label>

          <input

            type="text"

            id="shopperIdentifier"

            name="shopperIdentifier"

            value={formData.shopperIdentifier}

            onChange={handleChange}

            required

          />

        </div>



        {error && (

          <div className="error-message">

            {error}

          </div>

        )}



        <button type="submit" className="submit-button" disabled={loading}>

          {loading ? (

            <span>{t.form.creating}</span>

          ) : (

            <>

              <span>{t.form.submit}</span>

              <ArrowRight size={20} />

            </>

          )}

        </button>

      </form>

    </div>

  );

}

