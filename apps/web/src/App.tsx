import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Copy,
  Eye,
  ExternalLink,
  KeyRound,
  LinkIcon,
  LockKeyhole,
  RefreshCcw,
  Search,
  Shield,
  Shuffle,
  Wallet,
} from 'lucide-react';
import {
  api,
  clearToken,
  getTokenUser,
  getToken,
  setToken,
  streamSessionEvents,
  SETTLEMENT_UPDATED_EVENT,
  type AuthUser,
  type DashboardEvent,
  type SettlementUpdatedEvent,
} from './api/client';
import {
  LANGUAGE_OPTIONS,
  formatLocalizedAmount,
  useI18n,
  type Language,
  type TranslationKey,
} from './i18n';

type Network = 'BSC' | 'TRON';
type Role = 'admin' | 'site';

type Site = {
  _id: string;
  code: string;
  name: string;
  username: string;
  subdomain?: string;
  tronWalletAddress?: string;
  evmSettlementWalletAddress?: string;
  defaultNetwork: Network;
  isActive: boolean;
  paymentLink: string;
};

type Session = {
  _id: string;
  xtraderSessionId: string;
  siteCode: string;
  orderRef: string;
  amount: number;
  fiatAmount?: number;
  fiatCurrency?: string;
  partnerShopperIdentifier: string;
  buyerName?: string;
  destinationWalletAddress: string;
  preferredNetwork: Network;
  status: string;
  transactionHash?: string;
  paymentUrl: string;
  createdAt?: string;
};

type Assignment = {
  _id: string;
  siteCode: string;
  orderRef: string;
  partnerShopperIdentifier: string;
  walletIndex: number;
  walletAddress: string;
  network: Network;
};

type SettlementRecord = {
  _id: string;
  siteCode: string;
  orderRef: string;
  walletAssignmentId: string;
  xtraderSessionId?: string;
  walletAddress: string;
  walletIndex: number;
  partnerSettlementWalletAddress?: string;
  incomingTxHash: string;
  incomingLogIndex: number;
  detectedBlockNumber: number;
  confirmations: number;
  tokenAmountRaw: string;
  tokenAmountFormatted: string;
  tokenSymbol: string;
  tokenDecimals: number;
  status: SettlementStatus;
  sweepTxHash?: string;
  forwardedAt?: string;
  retryCount: number;
  failureReason?: string;
  lastAttemptedAt?: string;
};

type SettlementStatus =
  | 'detected'
  | 'forwarding'
  | 'forwarded'
  | 'failed'
  | 'manual_required';

type WalletBalance = {
  walletIndex: number;
  walletAddress: string;
  network: Network;
  native: {
    symbol: string;
    formatted: string;
  };
  token: {
    symbol: string;
    formatted: string;
    contractAddress: string;
  };
};

type PrivateKeyExport = {
  walletIndex: number;
  walletAddress: string;
  network: Network;
  privateKey: string;
};

type Summary = {
  totalPartners: number;
  totalSessions: number;
  inProgressSessions: number;
  completedSessions: number;
  todayTotals: AmountTotals;
  monthTotals: AmountTotals;
};

type AmountTotals = {
  usdtAmount: number;
  fiatAmount: number;
};

type PublicSite = Pick<
  Site,
  'code' | 'name' | 'defaultNetwork' | 'isActive' | 'paymentLink'
>;

type PublicSession = {
  statusToken: string;
  xtraderSessionId: string;
  orderRef: string;
  amount: number;
  fiatAmount?: number;
  fiatCurrency?: string;
  preferredNetwork: Network;
  paymentUrl: string;
  status: string;
  transactionHash?: string;
  expiresAt: string;
  completedAt?: string;
};

type SessionFilters = {
  siteCode: string;
  status: string;
  dateFrom: string;
  dateTo: string;
};

type PaginatedResponse<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

type PaginationState = Omit<PaginatedResponse<unknown>, 'items'>;

type PaginationQuery = Pick<PaginationState, 'page' | 'limit'>;

type CreateSiteForm = {
  code: string;
  name: string;
  username: string;
  password: string;
  defaultNetwork: Network;
};

type CreateSessionForm = {
  siteCode: string;
  orderRef: string;
  amount: string;
  fiatAmount: string;
  partnerShopperIdentifier: string;
  buyerName: string;
  preferredNetwork: Network;
};

type CreateSessionField = Exclude<keyof CreateSessionForm, 'preferredNetwork'>;

type PublicPayForm = {
  amount: string;
  fiatAmount: string;
  buyerName: string;
  orderRef: string;
  shopperEmail: string;
  preferredNetwork: Network;
};

type WalletForm = {
  evmSettlementWalletAddress: string;
};

const DEFAULT_NETWORK: Network = 'BSC';
const NETWORK_OPTIONS: Network[] = ['BSC'];
const CREATE_SESSION_DRAFT_KEY = 'partner-wallet-portal:create-session-draft';
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGINATION: PaginationState = {
  page: 1,
  limit: 25,
  total: 0,
  totalPages: 1,
};
const STATUS_OPTIONS = [
  '',
  'pending',
  'matched',
  'in_progress',
  'confirmed',
  'completed',
  'expired',
  'cancelled',
  'failed',
];

const SESSION_STATUS_LABEL_KEYS: Record<string, TranslationKey> = {
  pending: 'status.pending',
  matched: 'status.matched',
  in_progress: 'status.inProgress',
  confirmed: 'status.confirmed',
  completed: 'status.completed',
  expired: 'status.expired',
  cancelled: 'status.cancelled',
  failed: 'status.failed',
};

const SETTLEMENT_STATUS_LABEL_KEYS: Record<SettlementStatus, TranslationKey> = {
  detected: 'status.detected',
  forwarding: 'status.forwarding',
  forwarded: 'status.forwarded',
  failed: 'status.failed',
  manual_required: 'status.manualRequired',
};

export function App() {
  const route = currentRoute();
  if (route.kind === 'pay') return <PublicPayPage siteCode={route.siteCode} />;
  if (route.kind === 'status') return <PublicStatusPage statusToken={route.statusToken} />;
  return <PortalApp />;
}

function PortalApp() {
  const [user, setUser] = useState<AuthUser | null>(() => getTokenUser());
  const isAuthenticated = Boolean(getToken() && user);

  function handleLogin(nextUser: AuthUser, accessToken: string) {
    setToken(accessToken);
    setUser(nextUser);
  }

  function handleLogout() {
    clearToken();
    setUser(null);
  }

  if (!isAuthenticated || !user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return <Dashboard user={user} onLogout={handleLogout} />;
}

function useLatestRef<T>(value: T) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref;
}

function Dashboard({ user, onLogout }: { user: AuthUser; onLogout: () => void }) {
  const { t } = useI18n();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [sites, setSites] = useState<Site[]>([]);
  const [ownSite, setOwnSite] = useState<Site | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [sessionPagination, setSessionPagination] =
    useState<PaginationState>(DEFAULT_PAGINATION);
  const [assignmentPagination, setAssignmentPagination] =
    useState<PaginationState>(DEFAULT_PAGINATION);
  const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
  const [filters, setFilters] = useState<SessionFilters>({
    siteCode: '',
    status: '',
    dateFrom: '',
    dateTo: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const filtersRef = useLatestRef(filters);
  const sessionPaginationRef = useLatestRef(sessionPagination);
  const assignmentPaginationRef = useLatestRef(assignmentPagination);

  const role = user.role as Role;

  useEffect(() => {
    void refresh();
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      void refreshWalletHubData(
        filtersRef.current,
        assignmentPaginationRef.current,
      );
    }, 10000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    let ignore = false;
    let timeoutId: number | undefined;
    let reconnectId: number | undefined;
    let abortController: AbortController | undefined;

    const scheduleRefresh = () => {
      if (timeoutId) window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        void refreshSessionData(filtersRef.current, sessionPaginationRef.current);
      }, 500);
    };

    const scheduleWalletHubRefresh = () => {
      if (timeoutId) window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        void refreshWalletHubData(
          filtersRef.current,
          assignmentPaginationRef.current,
        );
      }, 500);
    };

    const connect = async () => {
      const token = getToken();
      if (!token || ignore) return;
      abortController = new AbortController();
      try {
        await streamSessionEvents({
          signal: abortController.signal,
          onEvent: (event) => {
            if (shouldRefreshForEvent(event, role, filtersRef.current.siteCode)) {
              if (event.type === SETTLEMENT_UPDATED_EVENT) {
                applySettlementEvent(event);
                scheduleWalletHubRefresh();
              } else {
                scheduleRefresh();
              }
            }
          },
        });
      } catch (err) {
        if (ignore || abortController?.signal.aborted) return;
        if (err instanceof Error && err.message === 'Unauthorized') {
          onLogout();
          return;
        }
      }
      if (!ignore) {
        reconnectId = window.setTimeout(() => {
          void connect();
        }, 3000);
      }
    };

    void connect();
    return () => {
      ignore = true;
      abortController?.abort();
      if (timeoutId) window.clearTimeout(timeoutId);
      if (reconnectId) window.clearTimeout(reconnectId);
    };
  }, [onLogout, role]);

  async function refresh(
    nextFilters = filters,
    nextSessionPagination = sessionPagination,
    nextAssignmentPagination = assignmentPagination,
  ) {
    setError('');
    setLoading(true);
    try {
      const dashboardSummaryQuery = summaryQuery(nextFilters);
      const settlementListQuery = settlementQuery(nextFilters);
      const assignmentListQuery = assignmentQuery(
        nextFilters,
        nextAssignmentPagination,
      );
      const siteRequest =
        role === 'admin' ? api<Site[]>('/api/sites') : api<Site>('/api/site/me');
      const [
        nextSummary,
        nextSessions,
        nextAssignments,
        nextSettlements,
        siteData,
      ] = await Promise.all([
        api<Summary>(`/api/dashboard/summary${dashboardSummaryQuery}`),
        api<PaginatedResponse<Session>>(
          `/api/sessions${sessionQuery(nextFilters, nextSessionPagination)}`,
        ),
        api<PaginatedResponse<Assignment>>(
          `/api/wallet/assignments${assignmentListQuery}`,
        ),
        api<SettlementRecord[]>(`/api/settlements${settlementListQuery}`),
        siteRequest,
      ]);
      setSummary(nextSummary);
      setSessions(nextSessions.items);
      setAssignments(nextAssignments.items);
      setSessionPagination(paginationFromResponse(nextSessions));
      setAssignmentPagination(paginationFromResponse(nextAssignments));
      setSettlements(nextSettlements);
      if (role === 'admin') setSites(siteData as Site[]);
      else setOwnSite(siteData as Site);
    } catch (err) {
      const message = err instanceof Error ? err.message : t('error.failedToLoadData');
      if (message === 'Unauthorized') {
        onLogout();
        return;
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  async function refreshSessionData(
    nextFilters = filters,
    nextPagination = sessionPagination,
  ) {
    setError('');
    try {
      const dashboardSummaryQuery = summaryQuery(nextFilters);
      const [nextSummary, nextSessions, nextSettlements] = await Promise.all([
        api<Summary>(`/api/dashboard/summary${dashboardSummaryQuery}`),
        api<PaginatedResponse<Session>>(
          `/api/sessions${sessionQuery(nextFilters, nextPagination)}`,
        ),
        api<SettlementRecord[]>(`/api/settlements${settlementQuery(nextFilters)}`),
      ]);
      setSummary(nextSummary);
      setSessions(nextSessions.items);
      setSessionPagination(paginationFromResponse(nextSessions));
      setSettlements(nextSettlements);
    } catch (err) {
      const message = err instanceof Error ? err.message : t('error.failedToRefreshSessions');
      if (message === 'Unauthorized') {
        onLogout();
        return;
      }
      setError(message);
    }
  }

  async function refreshSessionsPage(
    nextFilters = filters,
    nextPagination = sessionPagination,
  ) {
    setError('');
    try {
      const nextSessions = await api<PaginatedResponse<Session>>(
        `/api/sessions${sessionQuery(nextFilters, nextPagination)}`,
      );
      setSessions(nextSessions.items);
      setSessionPagination(paginationFromResponse(nextSessions));
    } catch (err) {
      const message = err instanceof Error ? err.message : t('error.failedToRefreshSessions');
      if (message === 'Unauthorized') {
        onLogout();
        return;
      }
      setError(message);
    }
  }

  async function refreshWalletHubData(
    nextFilters = filters,
    nextPagination = assignmentPagination,
  ) {
    try {
      const [nextAssignments, nextSettlements] = await Promise.all([
        api<PaginatedResponse<Assignment>>(
          `/api/wallet/assignments${assignmentQuery(nextFilters, nextPagination)}`,
        ),
        api<SettlementRecord[]>(`/api/settlements${settlementQuery(nextFilters)}`),
      ]);
      setAssignments(nextAssignments.items);
      setAssignmentPagination(paginationFromResponse(nextAssignments));
      setSettlements(nextSettlements);
    } catch (err) {
      const message = err instanceof Error ? err.message : t('error.failedToRefreshWallets');
      if (message === 'Unauthorized') onLogout();
    }
  }

  async function refreshAssignments(
    nextFilters = filters,
    nextPagination = assignmentPagination,
  ) {
    setError('');
    try {
      const nextAssignments = await api<PaginatedResponse<Assignment>>(
        `/api/wallet/assignments${assignmentQuery(nextFilters, nextPagination)}`,
      );
      setAssignments(nextAssignments.items);
      setAssignmentPagination(paginationFromResponse(nextAssignments));
    } catch (err) {
      const message = err instanceof Error ? err.message : t('error.failedToRefreshWallets');
      if (message === 'Unauthorized') {
        onLogout();
        return;
      }
      setError(message);
    }
  }

  function applySettlementEvent(event: SettlementUpdatedEvent) {
    setSettlements((current) =>
      current.map((settlement) =>
        settlement._id === event.settlementId
          ? {
              ...settlement,
              status: event.status,
              sweepTxHash: event.sweepTxHash || settlement.sweepTxHash,
              failureReason: event.failureReason,
              forwardedAt: event.forwardedAt || settlement.forwardedAt,
              lastAttemptedAt: event.lastAttemptedAt || settlement.lastAttemptedAt,
            }
          : settlement,
      ),
    );
  }

  function updateFilters(nextFilters: SessionFilters) {
    const nextSessionPagination = resetPagination(sessionPaginationRef.current);
    const siteChanged = nextFilters.siteCode !== filtersRef.current.siteCode;
    const nextAssignmentPagination = siteChanged
      ? resetPagination(assignmentPaginationRef.current)
      : assignmentPaginationRef.current;
    setFilters(nextFilters);
    setSessionPagination(nextSessionPagination);
    if (siteChanged) setAssignmentPagination(nextAssignmentPagination);
    void refreshSessionData(nextFilters, nextSessionPagination);
    if (siteChanged) void refreshAssignments(nextFilters, nextAssignmentPagination);
  }

  function updateSessionPagination(nextPagination: PaginationQuery) {
    const pagination = mergePagination(sessionPaginationRef.current, nextPagination);
    setSessionPagination(pagination);
    void refreshSessionsPage(filtersRef.current, pagination);
  }

  function updateAssignmentPagination(nextPagination: PaginationQuery) {
    const pagination = mergePagination(assignmentPaginationRef.current, nextPagination);
    setAssignmentPagination(pagination);
    void refreshAssignments(filtersRef.current, pagination);
  }

  async function retrySettlement(id: string) {
    setError('');
    try {
      await api(`/api/settlements/${id}/retry`, { method: 'POST' });
      await refreshSessionData(filtersRef.current, sessionPaginationRef.current);
    } catch (err) {
      const message = err instanceof Error ? err.message : t('error.settlementRetryFailed');
      if (message === 'Unauthorized') {
        onLogout();
        return;
      }
      setError(message);
    }
  }

  const visibleSite = role === 'site' ? ownSite : null;

  return (
    <main className="shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">{t('title.xtraderPartnerOperations')}</p>
          <h1>
            {role === 'admin' ? t('page.operationsConsole') : t('page.partnerConsole')}
          </h1>
        </div>
        <div className="header-actions">
          <LanguageSwitcher />
          <button onClick={() => void refresh()} className="ghost" disabled={loading}>
            <RefreshCcw size={16} /> {t('action.refresh')}
          </button>
          <button onClick={onLogout} className="ghost">
            {t('action.logout')}
          </button>
        </div>
      </header>

      {error && <div className="alert">{error}</div>}

      <SummaryGrid summary={summary} role={role} />

      {role === 'site' && visibleSite && (
        <PartnerTools site={visibleSite} onUpdated={(site) => setOwnSite(site)} />
      )}

      {role === 'admin' && (
        <AdminSitePanel sites={sites} onCreated={() => void refresh()} />
      )}

      <CreateSessionPanel
        role={role}
        sites={sites}
        site={visibleSite}
        onCreated={() => void refresh()}
      />

      <SessionPanel
        role={role}
        sites={sites}
        filters={filters}
        sessions={sessions}
        pagination={sessionPagination}
        onFiltersChange={updateFilters}
        onPageChange={updateSessionPagination}
      />

      <WalletHub
        assignments={assignments}
        settlements={settlements}
        pagination={assignmentPagination}
        role={role}
        onPageChange={updateAssignmentPagination}
      />

      {role === 'admin' && (
        <SettlementPanel settlements={settlements} onRetry={retrySettlement} />
      )}
    </main>
  );
}

function LoginScreen({
  onLogin,
}: {
  onLogin: (user: AuthUser, accessToken: string) => void;
}) {
  const { t } = useI18n();
  const [mode, setMode] = useState<Role>('admin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const result = await api<{ accessToken: string; user: AuthUser }>(
        `/api/auth/${mode}/login`,
        {
          method: 'POST',
          body: JSON.stringify({ username, password }),
        },
      );
      onLogin(result.user, result.accessToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error.loginFailed'));
    }
  }

  return (
    <main className="login">
      <div className="login-language">
        <LanguageSwitcher />
      </div>
      <form onSubmit={submit} className="login-card">
        <KeyRound size={32} />
        <h1>{t('title.partnerWalletPortal')}</h1>
        <div className="toggle">
          <button
            type="button"
            className={mode === 'admin' ? 'active' : ''}
            onClick={() => setMode('admin')}
          >
            {t('auth.admin')}
          </button>
          <button
            type="button"
            className={mode === 'site' ? 'active' : ''}
            onClick={() => setMode('site')}
          >
            {t('auth.site')}
          </button>
        </div>
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder={t('auth.username')}
          autoComplete="username"
        />
        <input
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder={t('auth.password')}
          type="password"
          autoComplete="current-password"
        />
        {error && <div className="alert">{error}</div>}
        <button className="primary">
          {t('action.signIn')} <ArrowRight size={16} />
        </button>
      </form>
    </main>
  );
}

function PublicPayPage({ siteCode }: { siteCode: string }) {
  const { t } = useI18n();
  const [site, setSite] = useState<PublicSite | null>(null);
  const [form, setForm] = useState<PublicPayForm>({
    amount: '',
    fiatAmount: '',
    buyerName: '',
    orderRef: '',
    shopperEmail: '',
    preferredNetwork: DEFAULT_NETWORK,
  });
  const [created, setCreated] = useState<PublicSession | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    async function load() {
      setError('');
      setLoading(true);
      try {
        const nextSite = await api<PublicSite>(`/api/pay/${siteCode}/bootstrap`);
        setSite(nextSite);
        setForm((current) => ({
          ...current,
          preferredNetwork: activeNetwork(nextSite.defaultNetwork),
        }));
      } catch (err) {
        setError(err instanceof Error ? err.message : t('error.paymentLinkUnavailable'));
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [siteCode]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setCreating(true);
    try {
      const result = await api<{ reused: boolean; session: PublicSession }>(
        `/api/pay/${siteCode}/sessions`,
        {
          method: 'POST',
          body: JSON.stringify({
            amount: Number(form.amount),
            fiatAmount: form.fiatAmount ? Number(form.fiatAmount) : undefined,
            buyerName: form.buyerName,
            orderRef: form.orderRef || undefined,
            shopperEmail: form.shopperEmail || undefined,
            preferredNetwork: form.preferredNetwork,
          }),
        },
      );
      setCreated(result.session);
      window.location.assign(result.session.paymentUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error.sessionCreationFailed'));
    } finally {
      setCreating(false);
    }
  }

  function updateForm<K extends keyof PublicPayForm>(
    key: K,
    value: PublicPayForm[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  if (loading) return <PublicShell title={t('page.loadingPaymentLink')} />;
  if (error && !site) {
    return <PublicShell title={t('page.paymentLinkUnavailable')} error={error} />;
  }

  return (
    <main className="public-page">
      <div className="public-language">
        <LanguageSwitcher />
      </div>
      <section className="pay-panel">
        <p className="eyebrow">{t('title.publicPaymentLink')}</p>
        <h1>{site?.name || siteCode}</h1>
        <form onSubmit={submit} className="pay-form">
          <Field
            label={t('field.usdtAmount')}
            value={form.amount}
            onChange={(value) => updateForm('amount', value)}
            inputMode="decimal"
            required
          />
          <Field
            label={t('field.krwAmount')}
            value={form.fiatAmount}
            onChange={(value) => updateForm('fiatAmount', value)}
            inputMode="decimal"
          />
          <Field
            label={t('field.senderName')}
            value={form.buyerName}
            onChange={(value) => updateForm('buyerName', value)}
            required
          />
          <Field
            label={t('field.orderReference')}
            value={form.orderRef}
            onChange={(value) => updateForm('orderRef', value)}
          />
          <Field
            label={t('field.email')}
            value={form.shopperEmail}
            onChange={(value) => updateForm('shopperEmail', value)}
            type="email"
          />
          <label className="field">
            <span>{t('field.network')}</span>
            <select
              value={form.preferredNetwork}
              onChange={(event) =>
                updateForm('preferredNetwork', activeNetwork(event.target.value as Network))
              }
            >
              {NETWORK_OPTIONS.map((network) => (
                <option key={network} value={network}>{network}</option>
              ))}
            </select>
          </label>
          {error && <div className="alert">{error}</div>}
          <button className="primary" disabled={creating}>
            {creating ? t('status.creating') : t('action.continueToPayment')}{' '}
            <ArrowRight size={16} />
          </button>
          {created && (
            <a className="fallback-link" href={created.paymentUrl}>
              {t('action.openPaymentPage')} <ExternalLink size={14} />
            </a>
          )}
        </form>
      </section>
    </main>
  );
}

function PublicStatusPage({ statusToken }: { statusToken: string }) {
  const { t, language } = useI18n();
  const [session, setSession] = useState<PublicSession | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        setSession(await api<PublicSession>(`/api/pay/sessions/${statusToken}/status`));
      } catch (err) {
        setError(err instanceof Error ? err.message : t('error.sessionNotFound'));
      }
    }
    void load();
  }, [statusToken]);

  if (error) return <PublicShell title={t('page.paymentStatusUnavailable')} error={error} />;
  if (!session) return <PublicShell title={t('page.loadingPaymentStatus')} />;

  return (
    <main className="public-page">
      <div className="public-language">
        <LanguageSwitcher />
      </div>
      <section className="pay-panel status-panel">
        <CheckCircle2 size={34} />
        <h1>{sessionStatusLabel(session.status, t)}</h1>
        <dl className="status-list">
          <div>
            <dt>{t('field.order')}</dt>
            <dd>{session.orderRef}</dd>
          </div>
          <div>
            <dt>{t('field.amount')}</dt>
            <dd>{formatAmount(session.amount, language)} USDT</dd>
          </div>
          <div>
            <dt>{t('field.network')}</dt>
            <dd>{networkLabel(session.preferredNetwork, t)}</dd>
          </div>
          {session.transactionHash && (
            <div>
              <dt>{t('field.txHash')}</dt>
              <dd>{short(session.transactionHash)}</dd>
            </div>
          )}
        </dl>
      </section>
    </main>
  );
}

function PublicShell({ title, error }: { title: string; error?: string }) {
  return (
    <main className="public-page">
      <div className="public-language">
        <LanguageSwitcher />
      </div>
      <section className="pay-panel">
        <LockKeyhole size={32} />
        <h1>{title}</h1>
        {error && <div className="alert">{error}</div>}
      </section>
    </main>
  );
}

function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();
  return (
    <label className="language-switcher">
      <span>{t('language.label')}</span>
      <select
        value={language}
        onChange={(event) => setLanguage(event.target.value as Language)}
      >
        {LANGUAGE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function SummaryGrid({ summary, role }: { summary: Summary | null; role: Role }) {
  const { t, language } = useI18n();
  return (
    <section className="metrics-grid">
      <MetricCard
        icon={<Shield />}
        label={role === 'admin' ? t('metric.partners') : t('metric.mySite')}
        value={summary?.totalPartners || 0}
        language={language}
      />
      <MetricCard
        icon={<LinkIcon />}
        label={t('metric.sessions')}
        value={summary?.totalSessions || 0}
        language={language}
      />
      <MetricCard
        icon={<RefreshCcw />}
        label={t('metric.inProgress')}
        value={summary?.inProgressSessions || 0}
        language={language}
      />
      <MetricCard
        icon={<CheckCircle2 />}
        label={t('metric.completed')}
        value={summary?.completedSessions || 0}
        language={language}
      />
      <AmountCard label={t('metric.today')} totals={summary?.todayTotals} language={language} />
      <AmountCard
        label={t('metric.thisMonth')}
        totals={summary?.monthTotals}
        language={language}
      />
    </section>
  );
}

function CreateSessionPanel({
  role,
  sites,
  site,
  onCreated,
}: {
  role: Role;
  sites: Site[];
  site: Site | null;
  onCreated: () => void;
}) {
  const { t } = useI18n();
  const defaultSiteCode = role === 'site' ? site?.code || '' : sites[0]?.code || '';
  const [form, setForm] = useState<CreateSessionForm>(() =>
    readCreateSessionDraft(defaultSiteCode, site?.defaultNetwork || DEFAULT_NETWORK),
  );
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    localStorage.setItem(CREATE_SESSION_DRAFT_KEY, JSON.stringify(form));
  }, [form]);

  useEffect(() => {
    setForm((current) => ({
      ...current,
      siteCode: role === 'site' ? site?.code || '' : current.siteCode || sites[0]?.code || '',
      preferredNetwork:
        role === 'site'
          ? activeNetwork(site?.defaultNetwork)
          : activeNetwork(current.preferredNetwork),
    }));
  }, [role, site, sites]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const result = await api<{ reused: boolean; session: Session }>(
        '/api/external-payment/sessions',
        {
          method: 'POST',
          body: JSON.stringify({
            ...form,
            siteCode: role === 'site' ? site?.code : form.siteCode,
            amount: Number(form.amount),
            fiatAmount: form.fiatAmount ? Number(form.fiatAmount) : undefined,
            buyerName: form.buyerName || undefined,
          }),
        },
      );
      setMessage(
        result.reused
          ? t('success.existingSessionReused')
          : t('success.sessionCreated'),
      );
      setForm((current) => ({
        ...current,
        orderRef: '',
        partnerShopperIdentifier: '',
        buyerName: '',
      }));
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error.sessionCreationFailed'));
    }
  }

  function updateForm<K extends keyof CreateSessionForm>(
    key: K,
    value: CreateSessionForm[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function randomizeField(key: CreateSessionField) {
    setForm((current) => ({
      ...current,
      [key]: randomValueFor(key, current, sessionSiteCodes(role, sites, site)),
    }));
  }

  function randomizeAll() {
    setForm((current) => {
      const next = { ...current };
      const siteCodes = sessionSiteCodes(role, sites, site);
      ([
        'siteCode',
        'orderRef',
        'amount',
        'fiatAmount',
        'partnerShopperIdentifier',
        'buyerName',
      ] as const).forEach((key) => {
        next[key] = randomValueFor(key, next, siteCodes);
      });
      return next;
    });
  }

  return (
    <section className="panel">
      <div className="panel-title">
        <div>
          <h2>{t('panel.createSession')}</h2>
          <p>{t('panel.createSessionDescription')}</p>
        </div>
        <button type="button" className="mini-button" onClick={randomizeAll}>
          <Shuffle size={14} />
          {t('action.randomAll')}
        </button>
      </div>
      <form onSubmit={submit} className="create-session-form">
        {role === 'admin' ? (
          <label className="field">
            <span>{t('field.siteCode')}</span>
            <select
              value={form.siteCode}
              onChange={(event) => updateForm('siteCode', event.target.value)}
              required
            >
              <option value="">{t('select.selectSite')}</option>
              {sites.map((item) => (
                <option key={item.code} value={item.code}>{item.code}</option>
              ))}
            </select>
          </label>
        ) : (
          <Field
            label={t('field.siteCode')}
            value={site?.code || ''}
            onChange={() => undefined}
            required
          />
        )}
        <Field
          label={t('field.orderReference')}
          value={form.orderRef}
          onChange={(value) => updateForm('orderRef', value)}
          onRandom={() => randomizeField('orderRef')}
          required
        />
        <Field
          label={t('field.usdtAmount')}
          value={form.amount}
          onChange={(value) => updateForm('amount', value)}
          onRandom={() => randomizeField('amount')}
          inputMode="decimal"
          required
        />
        <Field
          label={t('field.krwAmount')}
          value={form.fiatAmount}
          onChange={(value) => updateForm('fiatAmount', value)}
          onRandom={() => randomizeField('fiatAmount')}
          inputMode="decimal"
        />
        <Field
          label={t('field.shopperIdentifier')}
          value={form.partnerShopperIdentifier}
          onChange={(value) => updateForm('partnerShopperIdentifier', value)}
          onRandom={() => randomizeField('partnerShopperIdentifier')}
          required
        />
        <Field
          label={t('field.senderName')}
          value={form.buyerName}
          onChange={(value) => updateForm('buyerName', value)}
          onRandom={() => randomizeField('buyerName')}
        />
        <label className="field">
          <span>{t('field.network')}</span>
          <select
            value={form.preferredNetwork}
            onChange={(event) =>
              updateForm('preferredNetwork', activeNetwork(event.target.value as Network))
            }
          >
            {NETWORK_OPTIONS.map((network) => (
              <option key={network} value={network}>{network}</option>
            ))}
          </select>
        </label>
        <button className="primary">{t('action.createSession')}</button>
      </form>
      {message && <div className="success">{message}</div>}
      {error && <div className="alert">{error}</div>}
    </section>
  );
}

function PartnerTools({
  site,
  onUpdated,
}: {
  site: Site;
  onUpdated: (site: Site) => void;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState<WalletForm>({
    evmSettlementWalletAddress: site.evmSettlementWalletAddress || '',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setForm({
      evmSettlementWalletAddress: site.evmSettlementWalletAddress || '',
    });
  }, [site]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const updated = await api<Site>('/api/site/me/wallets', {
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      onUpdated(updated);
      setMessage(t('success.walletAddressesSaved'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error.walletUpdateFailed'));
    }
  }

  function updateForm<K extends keyof WalletForm>(key: K, value: WalletForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <section className="split-grid">
      <div className="panel compact-panel">
        <div className="panel-title">
          <div>
            <h2>{t('panel.paymentLink')}</h2>
            <p>{site.code}</p>
          </div>
          <button className="icon-button" onClick={() => copy(site.paymentLink)} type="button">
            <Copy size={16} />
          </button>
        </div>
        <a href={site.paymentLink} className="link-line">
          {site.paymentLink}
        </a>
      </div>
      <form onSubmit={save} className="panel compact-panel">
        <div className="panel-title">
          <div>
            <h2>{t('panel.settlementWallets')}</h2>
            <p>{t('panel.settlementWalletsDescription')}</p>
          </div>
          <Wallet size={20} />
        </div>
        <Field
          label={t('field.evmBscWallet')}
          value={form.evmSettlementWalletAddress}
          onChange={(value) => updateForm('evmSettlementWalletAddress', value)}
        />
        {message && <div className="success">{message}</div>}
        {error && <div className="alert">{error}</div>}
        <button className="primary">{t('action.saveWallets')}</button>
      </form>
    </section>
  );
}

function AdminSitePanel({
  sites,
  onCreated,
}: {
  sites: Site[];
  onCreated: () => void;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState<CreateSiteForm>({
    code: '',
    name: '',
    username: '',
    password: '',
    defaultNetwork: DEFAULT_NETWORK,
  });
  const [error, setError] = useState('');

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await api<Site>('/api/sites', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({
        code: '',
        name: '',
        username: '',
        password: '',
        defaultNetwork: DEFAULT_NETWORK,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error.siteCreationFailed'));
    }
  }

  async function toggle(site: Site) {
    await api<Site>(`/api/sites/${site.code}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !site.isActive }),
    });
    onCreated();
  }

  function updateForm<K extends keyof CreateSiteForm>(
    key: K,
    value: CreateSiteForm[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <section className="panel">
      <div className="panel-title">
        <div>
          <h2>{t('panel.partnerSites')}</h2>
          <p>{t('panel.partnerSitesDescription')}</p>
        </div>
      </div>
      <div className="site-management-grid">
        <form onSubmit={create} className="site-form">
          <Field
            label={t('field.siteCode')}
            value={form.code}
            onChange={(value) => updateForm('code', value.toUpperCase())}
            required
          />
          <Field
            label={t('field.partnerName')}
            value={form.name}
            onChange={(value) => updateForm('name', value)}
            required
          />
          <Field
            label={t('field.loginId')}
            value={form.username}
            onChange={(value) => updateForm('username', value)}
            required
          />
          <Field
            label={t('field.initialPassword')}
            value={form.password}
            onChange={(value) => updateForm('password', value)}
            type="password"
            required
          />
          <label className="field">
            <span>{t('field.defaultNetwork')}</span>
            <select
              value={form.defaultNetwork}
              onChange={(event) =>
                updateForm('defaultNetwork', activeNetwork(event.target.value as Network))
              }
            >
              {NETWORK_OPTIONS.map((network) => (
                <option key={network} value={network}>{network}</option>
              ))}
            </select>
          </label>
          {error && <div className="alert">{error}</div>}
          <button className="primary">{t('action.createSite')}</button>
        </form>
        <div className="table-wrap">
          <table className="data-table sites-table">
            <thead>
              <tr>
                <th>{t('field.site')}</th>
                <th>{t('field.login')}</th>
                <th>{t('field.network')}</th>
                <th>{t('field.paymentLink')}</th>
                <th>{t('field.status')}</th>
              </tr>
            </thead>
            <tbody>
              {sites.map((site) => (
                <tr key={site._id}>
                  <td>
                    <div className="stacked-cell">
                      <strong>{site.name}</strong>
                      <code>{site.code}</code>
                    </div>
                  </td>
                  <td>{site.username}</td>
                  <td>{networkLabel(site.defaultNetwork, t)}</td>
                  <td>
                    <button
                      className="copy-line"
                      type="button"
                      onClick={() => copy(site.paymentLink)}
                    >
                      <Copy size={14} /> {site.paymentLink}
                    </button>
                  </td>
                  <td>
                    <button className="status-toggle" type="button" onClick={() => void toggle(site)}>
                      {site.isActive ? t('status.active') : t('status.inactive')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function SessionPanel({
  role,
  sites,
  filters,
  sessions,
  pagination,
  onFiltersChange,
  onPageChange,
}: {
  role: Role;
  sites: Site[];
  filters: SessionFilters;
  sessions: Session[];
  pagination: PaginationState;
  onFiltersChange: (filters: SessionFilters) => void;
  onPageChange: (pagination: PaginationQuery) => void;
}) {
  const { t, language } = useI18n();
  const nextFilters = (patch: Partial<SessionFilters>) =>
    onFiltersChange({ ...filters, ...patch });

  return (
    <section className="panel">
      <div className="panel-title">
        <div>
          <h2>{role === 'admin' ? t('panel.allSessions') : t('panel.mySessions')}</h2>
          <p>{t('panel.sessionsDescription')}</p>
        </div>
        <Search size={20} />
      </div>
      <div className="filters">
        {role === 'admin' && (
          <select
            value={filters.siteCode}
            onChange={(event) => nextFilters({ siteCode: event.target.value })}
          >
            <option value="">{t('select.allSites')}</option>
            {sites.map((site) => (
              <option key={site.code} value={site.code}>
                {site.code}
              </option>
            ))}
          </select>
        )}
        <select
          value={filters.status}
          onChange={(event) => nextFilters({ status: event.target.value })}
        >
          {STATUS_OPTIONS.map((status) => (
            <option key={status || 'all'} value={status}>
              {status ? sessionStatusLabel(status, t) : t('select.allStatuses')}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={filters.dateFrom}
          onChange={(event) => nextFilters({ dateFrom: event.target.value })}
        />
        <input
          type="date"
          value={filters.dateTo}
          onChange={(event) => nextFilters({ dateTo: event.target.value })}
        />
      </div>
      <div className="table-wrap responsive-table-wrap">
        <table className="data-table sessions-table responsive-table">
          <thead>
            <tr>
              <th>{t('field.order')}</th>
              <th>{t('field.site')}</th>
              <th>{t('field.buyer')}</th>
              <th>{t('field.destination')}</th>
              <th>{t('field.amount')}</th>
              <th>{t('field.status')}</th>
              <th>{t('field.txHash')}</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((session) => (
              <tr key={session._id}>
                <td data-label={t('field.order')} className="mobile-full-row mobile-divider">
                  <div className="stacked-cell">
                    <strong>{session.orderRef}</strong>
                    <code>{session.xtraderSessionId}</code>
                  </div>
                </td>
                <td data-label={t('field.site')}>
                  <span className="site-chip">{session.siteCode}</span>
                </td>
                <td data-label={t('field.buyer')} className="truncate">
                  {session.buyerName || session.partnerShopperIdentifier}
                </td>
                <td data-label={t('field.destination')}>
                  <code title={session.destinationWalletAddress} className="cell-code">
                    {short(session.destinationWalletAddress)}
                  </code>
                </td>
                <td data-label={t('field.amount')}>
                  <div className="amount-cell">
                    <strong>{formatAmount(session.amount, language)} USDT</strong>
                    {session.fiatAmount !== undefined && (
                      <span>
                        {formatAmount(session.fiatAmount, language)}{' '}
                        {session.fiatCurrency || 'KRW'}
                      </span>
                    )}
                  </div>
                </td>
                <td data-label={t('field.status')}>
                  <div className="status-cell">
                    <span className={`pill ${session.status}`}>
                      {sessionStatusLabel(session.status, t)}
                    </span>
                    <a href={session.paymentUrl} target="_blank" rel="noreferrer">
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </td>
                <td data-label={t('field.txHash')}>
                  <code title={session.transactionHash} className="cell-code">
                    {session.transactionHash ? short(session.transactionHash) : '-'}
                  </code>
                </td>
              </tr>
            ))}
            {sessions.length === 0 && (
              <EmptyRow columns={7} label={t('empty.sessions')} />
            )}
          </tbody>
        </table>
      </div>
      <PaginationControls pagination={pagination} onChange={onPageChange} />
    </section>
  );
}

function WalletHub({
  assignments,
  settlements,
  pagination,
  role,
  onPageChange,
}: {
  assignments: Assignment[];
  settlements: SettlementRecord[];
  pagination: PaginationState;
  role: Role;
  onPageChange: (pagination: PaginationQuery) => void;
}) {
  const { t } = useI18n();
  const settlementsByAssignment = useMemo(
    () => latestSettlementsByAssignment(settlements),
    [settlements],
  );

  return (
    <section className="panel">
      <div className="panel-title">
        <div>
          <h2>{role === 'admin' ? t('panel.walletHub') : t('panel.myWalletHub')}</h2>
          <p>{t('panel.walletHubDescription')}</p>
        </div>
        <Wallet size={20} />
      </div>
      <div className="table-wrap responsive-table-wrap">
        <table className="data-table assignments-table responsive-table">
          <thead>
            <tr>
              <th>{t('field.index')}</th>
              <th>{t('field.order')}</th>
              <th>{t('field.site')}</th>
              <th>{t('field.buyer')}</th>
              <th>{t('field.destination')}</th>
              <th>{t('field.network')}</th>
              <th>{t('field.forwarding')}</th>
              <th>{t('field.walletTools')}</th>
            </tr>
          </thead>
          <tbody>
            {assignments.map((assignment) => {
              const settlement = settlementsByAssignment.get(assignment._id);
              return (
                <tr key={assignment._id}>
                  <td data-label={t('field.index')}>
                    <code>#{assignment.walletIndex}</code>
                  </td>
                  <td
                    data-label={t('field.order')}
                    className="mobile-full-row mobile-divider truncate"
                  >
                    {assignment.orderRef}
                  </td>
                  <td data-label={t('field.site')}>
                    <span className="site-chip">{assignment.siteCode}</span>
                  </td>
                  <td data-label={t('field.buyer')} className="truncate">
                    {assignment.partnerShopperIdentifier}
                  </td>
                  <td data-label={t('field.destination')}>
                    <code title={assignment.walletAddress} className="cell-code">
                      {short(assignment.walletAddress)}
                    </code>
                  </td>
                  <td data-label={t('field.network')}>{networkLabel(assignment.network, t)}</td>
                  <td data-label={t('field.forwarding')}>
                    <SettlementBadge settlement={settlement} />
                  </td>
                  <td data-label={t('field.walletTools')} className="mobile-full-row">
                    <WalletTools assignment={assignment} />
                  </td>
                </tr>
              );
            })}
            {assignments.length === 0 && (
              <EmptyRow columns={8} label={t('empty.walletAssignments')} />
            )}
          </tbody>
        </table>
      </div>
      <PaginationControls pagination={pagination} onChange={onPageChange} />
    </section>
  );
}

function PaginationControls({
  pagination,
  onChange,
}: {
  pagination: PaginationState;
  onChange: (pagination: PaginationQuery) => void;
}) {
  const { t } = useI18n();
  const start = pagination.total === 0
    ? 0
    : (pagination.page - 1) * pagination.limit + 1;
  const end = Math.min(pagination.page * pagination.limit, pagination.total);
  const canGoBack = pagination.page > 1;
  const canGoForward = pagination.page < pagination.totalPages;

  function changeLimit(limit: number) {
    onChange({ page: 1, limit });
  }

  return (
    <div className="pagination-bar">
      <span>
        {t('pagination.range', { start, end, total: pagination.total })}
      </span>
      <label>
        {t('field.rows')}
        <select
          value={pagination.limit}
          onChange={(event) => changeLimit(Number(event.target.value))}
        >
          {PAGE_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </label>
      <span>
        {t('pagination.page', {
          page: pagination.page,
          totalPages: pagination.totalPages,
        })}
      </span>
      <div className="pagination-actions">
        <button
          type="button"
          className="icon-button"
          disabled={!canGoBack}
          onClick={() => onChange({ page: pagination.page - 1, limit: pagination.limit })}
          aria-label={t('aria.previousPage')}
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          className="icon-button"
          disabled={!canGoForward}
          onClick={() => onChange({ page: pagination.page + 1, limit: pagination.limit })}
          aria-label={t('aria.nextPage')}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

function WalletTools({ assignment }: { assignment: Assignment }) {
  const { t } = useI18n();
  const [balance, setBalance] = useState<WalletBalance | null>(null);
  const [privateKey, setPrivateKey] = useState('');
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [loadingKey, setLoadingKey] = useState(false);
  const [showKeyForm, setShowKeyForm] = useState(false);
  const [password, setPassword] = useState('');
  const [walletAddressConfirmation, setWalletAddressConfirmation] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  async function loadBalance() {
    setLoadingBalance(true);
    setError('');
    try {
      const result = await api<WalletBalance>(
        `/api/wallet/assignments/${assignment._id}/balance`,
      );
      setBalance(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error.balanceLookupFailed'));
    } finally {
      setLoadingBalance(false);
    }
  }

  async function revealPrivateKey(event: React.FormEvent) {
    event.preventDefault();
    setLoadingKey(true);
    setError('');
    try {
      const result = await api<PrivateKeyExport>(
        `/api/wallet/assignments/${assignment._id}/private-key`,
        {
          method: 'POST',
          body: JSON.stringify({
            confirmation: 'EXPORT_PRIVATE_KEY',
            password,
            walletAddress: walletAddressConfirmation,
          }),
        },
      );
      setPrivateKey(result.privateKey);
      setCopied(false);
      setPassword('');
      setWalletAddressConfirmation('');
      setShowKeyForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error.privateKeyExportFailed'));
    } finally {
      setLoadingKey(false);
    }
  }

  async function copyPrivateKey() {
    if (!privateKey) return;
    await navigator.clipboard.writeText(privateKey);
    setCopied(true);
  }

  return (
    <div className="wallet-tools">
      <div className="tool-actions">
        <button
          type="button"
          className="mini-button"
          onClick={loadBalance}
          disabled={loadingBalance}
        >
          <Coins size={13} />
          {loadingBalance ? t('action.loading') : t('action.balance')}
        </button>
        <button
          type="button"
          className="mini-button danger"
          onClick={() => setShowKeyForm((current) => !current)}
          disabled={loadingKey}
        >
          <Eye size={13} />
          {t('action.revealKey')}
        </button>
      </div>
      {showKeyForm && (
        <form className="key-form" onSubmit={revealPrivateKey}>
          <input
            value={walletAddressConfirmation}
            onChange={(event) => setWalletAddressConfirmation(event.target.value)}
            placeholder={t('field.walletAddressConfirm')}
            autoComplete="off"
            required
          />
          <input
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={t('placeholder.currentPassword')}
            type="password"
            autoComplete="current-password"
            required
          />
          <button className="mini-button danger" disabled={loadingKey}>
            {loadingKey ? t('action.revealing') : t('action.exportPrivateKey')}
          </button>
        </form>
      )}
      {balance && (
        <div className="wallet-detail">
          <span>{trimDisplayAmount(balance.token.formatted)} {balance.token.symbol}</span>
          <span>{trimDisplayAmount(balance.native.formatted)} {balance.native.symbol}</span>
        </div>
      )}
      {privateKey && (
        <div className="secret-row">
          <code title={privateKey}>{short(privateKey)}</code>
          <button
            type="button"
            className="icon-button"
            onClick={copyPrivateKey}
            aria-label={t('action.copyPrivateKey')}
          >
            <Copy size={13} />
          </button>
          {copied && <span>{t('status.copied')}</span>}
        </div>
      )}
      {error && <div className="tool-error">{error}</div>}
    </div>
  );
}

function SettlementPanel({
  settlements,
  onRetry,
}: {
  settlements: SettlementRecord[];
  onRetry: (id: string) => void;
}) {
  const { t } = useI18n();
  return (
    <section className="panel">
      <div className="panel-title">
        <div>
          <h2>{t('panel.settlementManagement')}</h2>
          <p>{t('panel.settlementManagementDescription')}</p>
        </div>
        <Shield size={20} />
      </div>
      <div className="table-wrap">
        <table className="data-table settlements-table">
          <thead>
            <tr>
              <th>{t('field.order')}</th>
              <th>{t('field.site')}</th>
              <th>{t('field.amount')}</th>
              <th>{t('field.status')}</th>
              <th>{t('field.incomingTx')}</th>
              <th>{t('field.forwardTx')}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {settlements.map((record) => (
              <tr key={record._id}>
                <td>
                  <div className="stacked-cell">
                    <strong>{record.orderRef}</strong>
                    <code>{short(record.walletAddress)}</code>
                  </div>
                </td>
                <td><span className="site-chip">{record.siteCode}</span></td>
                <td>
                  <div className="amount-cell">
                    <strong>{trimDisplayAmount(record.tokenAmountFormatted)} {record.tokenSymbol}</strong>
                    <span>{record.confirmations} confirmations</span>
                  </div>
                </td>
                <td>
                  <div className="status-cell">
                    <span className={`pill ${record.status}`}>
                      {settlementStatusLabel(record.status, t)}
                    </span>
                    {record.failureReason && <small>{record.failureReason}</small>}
                  </div>
                </td>
                <td>
                  <code title={record.incomingTxHash} className="cell-code">
                    {short(record.incomingTxHash)}
                  </code>
                </td>
                <td>
                  <code title={record.sweepTxHash} className="cell-code">
                    {record.sweepTxHash ? short(record.sweepTxHash) : '-'}
                  </code>
                </td>
                <td>
                  {canRetrySettlement(record.status) ? (
                    <button
                      type="button"
                      className="mini-button"
                      onClick={() => onRetry(record._id)}
                    >
                      {t('action.retry')}
                    </button>
                  ) : (
                    <span className="muted">-</span>
                  )}
                </td>
              </tr>
            ))}
            {settlements.length === 0 && (
              <EmptyRow columns={7} label={t('empty.settlements')} />
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  required,
  inputMode,
  type = 'text',
  onRandom,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  type?: React.HTMLInputTypeAttribute;
  onRandom?: () => void;
}) {
  const { t } = useI18n();
  return (
    <label className="field">
      <span className="field-heading">
        <span>{label}</span>
        {onRandom && (
          <button
            type="button"
            className="field-random"
            onClick={onRandom}
            aria-label={t('field.randomize', { label })}
          >
            <Shuffle size={13} />
            {t('action.random')}
          </button>
        )}
      </span>
      <input
        value={value}
        required={required}
        placeholder={placeholder}
        inputMode={inputMode}
        type={type}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function MetricCard({
  icon,
  label,
  value,
  language,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  language: Language;
}) {
  return (
    <div className="metric">
      {icon}
      <span>{label}</span>
      <strong>{formatAmount(value, language)}</strong>
    </div>
  );
}

function AmountCard({
  label,
  totals,
  language,
}: {
  label: string;
  totals?: AmountTotals;
  language: Language;
}) {
  return (
    <div className="metric amount-metric">
      <span>{label}</span>
      <strong>{formatAmount(totals?.usdtAmount || 0, language)} USDT</strong>
      <small>{formatAmount(totals?.fiatAmount || 0, language)} KRW</small>
    </div>
  );
}

function EmptyRow({ columns, label }: { columns: number; label: string }) {
  return (
    <tr>
      <td colSpan={columns}>
        <div className="empty-state">{label}</div>
      </td>
    </tr>
  );
}

function currentRoute() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  if (parts[0] === 'pay' && parts[1] === 'status' && parts[2]) {
    return { kind: 'status' as const, statusToken: parts[2] };
  }
  if (parts[0] === 'pay' && parts[1]) {
    return { kind: 'pay' as const, siteCode: parts[1] };
  }
  return { kind: 'portal' as const };
}

function readCreateSessionDraft(
  siteCode: string,
  preferredNetwork: Network,
): CreateSessionForm {
  const fallback = defaultCreateSessionForm(siteCode, activeNetwork(preferredNetwork));
  try {
    const raw = localStorage.getItem(CREATE_SESSION_DRAFT_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<CreateSessionForm>;
    return {
      ...fallback,
      ...parsed,
      siteCode: parsed.siteCode || fallback.siteCode,
      preferredNetwork: activeNetwork(parsed.preferredNetwork || fallback.preferredNetwork),
    };
  } catch {
    return fallback;
  }
}

function defaultCreateSessionForm(
  siteCode: string,
  preferredNetwork: Network,
): CreateSessionForm {
  return {
    siteCode,
    orderRef: '',
    amount: '1',
    fiatAmount: '',
    partnerShopperIdentifier: '',
    buyerName: '',
    preferredNetwork,
  };
}

function activeNetwork(network?: Network) {
  return NETWORK_OPTIONS.includes(network as Network) ? (network as Network) : DEFAULT_NETWORK;
}

function networkLabel(network: Network, t: (key: TranslationKey) => string) {
  return NETWORK_OPTIONS.includes(network) ? network : t('status.hiddenNetwork');
}

function sessionSiteCodes(role: Role, sites: Site[], site: Site | null) {
  if (role === 'site') return site?.code ? [site.code] : [];
  return sites.map((item) => item.code).filter(Boolean);
}

function randomValueFor(
  key: CreateSessionField,
  form: CreateSessionForm,
  siteCodes: string[],
) {
  switch (key) {
    case 'siteCode':
      return pick(siteCodes) || form.siteCode || 'DEMO_MALL';
    case 'orderRef':
      return `ORDER-${Date.now()}-${randomInt(100, 999)}`;
    case 'amount':
      return trimDecimal(randomInt(1, 25) + randomInt(0, 99) / 100);
    case 'fiatAmount': {
      const amount = Number(form.amount) || randomInt(1, 25);
      return String(Math.round(amount * randomInt(1310, 1390)));
    }
    case 'partnerShopperIdentifier':
      return `shopper-${randomToken(4)}-${String(Date.now()).slice(-6)}`;
    case 'buyerName':
      return `Buyer ${randomToken(4).toUpperCase()}`;
  }
}

function pick(values: string[]) {
  if (values.length === 0) return '';
  return values[randomInt(0, values.length - 1)];
}

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomToken(length: number) {
  return Math.random().toString(36).slice(2, 2 + length);
}

function trimDecimal(value: number) {
  return value.toFixed(2).replace(/\.?0+$/, '');
}

function sessionQuery(filters: SessionFilters, pagination: PaginationQuery) {
  return buildQuery({ ...filters, ...paginationQuery(pagination) });
}

function assignmentQuery(filters: SessionFilters, pagination: PaginationQuery) {
  return buildQuery({ siteCode: filters.siteCode, ...paginationQuery(pagination) });
}

function settlementQuery(filters: SessionFilters) {
  return buildQuery({ siteCode: filters.siteCode, limit: 100 });
}

function summaryQuery(filters: SessionFilters) {
  return buildQuery({ siteCode: filters.siteCode });
}

function buildQuery(values: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value));
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

function paginationQuery(pagination: PaginationQuery) {
  return {
    page: pagination.page,
    limit: pagination.limit,
  };
}

function latestSettlementsByAssignment(settlements: SettlementRecord[]) {
  const byAssignment = new Map<string, SettlementRecord>();
  settlements.forEach((settlement) => {
    if (!byAssignment.has(settlement.walletAssignmentId)) {
      byAssignment.set(settlement.walletAssignmentId, settlement);
    }
  });
  return byAssignment;
}

function paginationFromResponse<T>(
  response: PaginatedResponse<T>,
): PaginationState {
  return {
    page: response.page,
    limit: response.limit,
    total: response.total,
    totalPages: response.totalPages,
  };
}

function resetPagination(pagination: PaginationState): PaginationState {
  return { ...pagination, page: 1 };
}

function mergePagination(
  current: PaginationState,
  next: PaginationQuery,
): PaginationState {
  return {
    ...current,
    ...next,
  };
}

function SettlementBadge({ settlement }: { settlement?: SettlementRecord }) {
  const { t } = useI18n();
  if (!settlement) return <span className="muted">{t('status.noIncomingUsdt')}</span>;
  return (
    <div className="amount-cell">
      <span className={`pill ${settlement.status}`}>
        {settlementStatusLabel(settlement.status, t)}
      </span>
      <span>{trimDisplayAmount(settlement.tokenAmountFormatted)} {settlement.tokenSymbol}</span>
    </div>
  );
}

function canRetrySettlement(status: SettlementStatus) {
  return status === 'failed' || status === 'manual_required';
}

function sessionStatusLabel(
  status: string,
  t: (key: TranslationKey) => string,
) {
  const key = SESSION_STATUS_LABEL_KEYS[status];
  return key ? t(key) : status;
}

function settlementStatusLabel(
  status: SettlementStatus,
  t: (key: TranslationKey) => string,
) {
  return t(SETTLEMENT_STATUS_LABEL_KEYS[status]);
}

function shouldRefreshForEvent(
  event: DashboardEvent,
  role: Role,
  siteCodeFilter: string,
) {
  if (role === 'site') return true;
  return !siteCodeFilter || event.siteCode === siteCodeFilter;
}

function short(value: string) {
  if (!value) return '-';
  return `${value.slice(0, 8)}...${value.slice(-6)}`;
}

function formatAmount(value: number, language: Language) {
  return formatLocalizedAmount(value, language);
}

function trimDisplayAmount(value: string) {
  const [integer, decimal = ''] = value.split('.');
  const trimmedDecimal = decimal.replace(/0+$/, '').slice(0, 6);
  return trimmedDecimal ? `${integer}.${trimmedDecimal}` : integer;
}

function copy(value: string) {
  void navigator.clipboard.writeText(value);
}
