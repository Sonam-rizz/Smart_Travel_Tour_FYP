import { useCallback, useEffect, useMemo, useState } from 'react';

type AgencyStatus = 'pending' | 'approved' | 'rejected';
type Agency = {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  agencyApprovalStatus?: AgencyStatus;
  companyDocument?: { name?: string };
  createdAt: string;
};
type View = 'dashboard' | 'approvals';
type Notice = { kind: 'error' | 'success'; text: string };

const token = () => sessionStorage.getItem('smartTravelToken') || localStorage.getItem('smartTravelToken') || '';

async function readJson<T>(response: Response): Promise<T> {
  const body = await response.text();
  if (!body.trim()) throw new Error(`The server returned an empty response (HTTP ${response.status}). It may be restarting; retrying shortly.`);
  try { return JSON.parse(body) as T; }
  catch { throw new Error('The server returned an unreadable response.'); }
}

export default function AdminDashboard({ name, onLogout }: { name: string; onLogout: () => void }) {
  const [view, setView] = useState<View>('dashboard');
  const [status, setStatus] = useState<'all' | AgencyStatus>('pending');
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [reviewConfirmed, setReviewConfirmed] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/agencies', { headers: { Authorization: `Bearer ${token()}` } });
      const result = await readJson<{ agencies?: Agency[]; message?: string }>(response);
      if (!response.ok) throw new Error(result.message || 'Could not load agency applications.');
      const loadedAgencies = result.agencies || [];
      setAgencies(loadedAgencies);
      setSelectedId((current) => loadedAgencies.some((agency) => agency._id === current) ? current : loadedAgencies[0]?._id || '');
      setNotice((current) => current?.kind === 'error' ? null : current);
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not connect to the admin service.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(() => void refresh(), 15_000);
    return () => window.clearInterval(interval);
  }, [refresh]);

  const filtered = useMemo(() => agencies.filter((agency) =>
    (status === 'all' || agency.agencyApprovalStatus === status) &&
    `${agency.fullName} ${agency.email} ${agency.phone}`.toLowerCase().includes(query.toLowerCase()),
  ), [agencies, query, status]);
  const selected = filtered.find((agency) => agency._id === selectedId) || filtered[0];
  const pendingCount = agencies.filter((agency) => agency.agencyApprovalStatus === 'pending').length;
  const approvedCount = agencies.filter((agency) => agency.agencyApprovalStatus === 'approved').length;

  function showApprovals(nextStatus: 'all' | AgencyStatus) {
    setStatus(nextStatus);
    setView('approvals');
    setReviewConfirmed(false);
  }

  async function review(nextStatus: 'approved' | 'rejected') {
    if (!selected) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/agencies/${selected._id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = await readJson<{ message?: string }>(response);
      await refresh();
      if (!response.ok) throw new Error(result.message || 'The review could not be saved.');
      setReviewConfirmed(false);
      setNotice({ kind: 'success', text: result.message || `${selected.fullName} ${nextStatus}.` });
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'The review could not be saved.' });
    } finally {
      setBusy(false);
    }
  }

  async function openDocument() {
    if (!selected) return;
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/agencies/${selected._id}/document`, { headers: { Authorization: `Bearer ${token()}` } });
      const result = await readJson<{ name?: string; contentType?: string; data?: string; message?: string }>(response);
      if (!response.ok || !result.data) throw new Error(result.message || 'Company document could not be opened.');
      const link = document.createElement('a');
      link.href = `data:${result.contentType};base64,${result.data}`;
      link.target = '_blank';
      link.rel = 'noreferrer';
      link.download = result.name || 'company-document';
      link.click();
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Company document could not be opened.' });
    }
  }

  return <main className="admin-shell">
    <aside className="admin-sidebar">
      <div className="admin-brand"><span className="admin-brand-mark">▲</span><span><strong>Smart Travel</strong><small>Nepal Admin</small></span></div>
      <nav aria-label="Admin navigation">
        <button className={view === 'dashboard' ? 'active' : ''} onClick={() => setView('dashboard')}><span>▦</span>Dashboard</button>
        <button className={view === 'approvals' ? 'active' : ''} onClick={() => showApprovals('pending')}><span>♢</span>Agency Approvals{pendingCount > 0 && <b>{pendingCount}</b>}</button>
      </nav>
      <div className="admin-profile"><span className="admin-avatar">{name.slice(0, 2).toUpperCase()}</span><span><strong>{name}</strong><small>Platform Administrator</small></span><button onClick={onLogout} aria-label="Log out">↗</button></div>
    </aside>

    <section className="admin-content">
      {notice && <div className={`admin-notice ${notice.kind}`} role="status">{notice.text}</div>}
      {view === 'dashboard' ? <>
        <header className="admin-heading"><div><p className="admin-kicker">SMART TRAVEL NEPAL</p><h1>Platform Control Center</h1><p>Review travel agency applications and manage platform access.</p></div><span className="system-pill"><i/>Admin services online</span></header>
        <div className="admin-stat-grid">
          <article className="admin-stat"><span>Agencies waiting review</span><strong>{loading ? '—' : pendingCount}</strong><small className="amber-text">Needs attention</small></article>
          <article className="admin-stat"><span>Approved agencies</span><strong>{loading ? '—' : approvedCount}</strong><small>Agency accounts with access</small></article>
          <article className="admin-stat"><span>All applications</span><strong>{loading ? '—' : agencies.length}</strong><small>Agency accounts</small></article>
          <article className="admin-stat"><span>Account access</span><strong className="small-stat">Approval controlled</strong><small>Pending agencies are blocked</small></article>
        </div>
        <div className="admin-section-title"><div><h2>Needs your attention</h2><p>Agency accounts stay locked until you approve them.</p></div><button className="admin-link-button" onClick={() => showApprovals('pending')}>View applications →</button></div>
        <div className="admin-attention-grid">
          <article><span className="attention-icon">♢</span><small className="count-chip">{pendingCount} pending</small><h3>Review new agencies</h3><p>Check the contact details and company document submitted during signup.</p><button onClick={() => showApprovals('pending')}>Open approvals →</button></article>
          <article><span className="attention-icon">✓</span><h3>Approve platform access</h3><p>Approved agencies can sign in and access agency tools.</p><button onClick={() => showApprovals('approved')}>View approved →</button></article>
          <article><span className="attention-icon">i</span><h3>Keep decisions traceable</h3><p>Review status is attached to each agency account.</p><button onClick={() => showApprovals('all')}>View all applications →</button></article>
        </div>
        <div className="admin-section-title"><div><h2>Recent agency applications</h2><p>Newest registrations appear first.</p></div><button className="admin-link-button" onClick={() => void refresh()}>Refresh</button></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>AGENCY CONTACT</th><th>EMAIL</th><th>PHONE</th><th>SUBMITTED</th><th>STATUS</th></tr></thead><tbody>
          {loading && <tr><td colSpan={5}>Loading applications…</td></tr>}
          {!loading && agencies.slice(0, 5).map((agency) => <tr key={agency._id}><td>{agency.fullName}</td><td>{agency.email}</td><td>{agency.phone}</td><td>{new Date(agency.createdAt).toLocaleDateString()}</td><td><span className={`status-chip ${agency.agencyApprovalStatus || 'pending'}`}>{agency.agencyApprovalStatus || 'pending review'}</span></td></tr>)}
          {!loading && agencies.length === 0 && <tr><td colSpan={5}>No agency applications yet.</td></tr>}
        </tbody></table></div>
      </> : <>
        <header className="admin-heading approval-heading"><div><p className="admin-kicker">APPLICATION REVIEW</p><h1>Travel Agency Approvals</h1><p>Review agency signup information and approve or reject access.</p></div><span className="count-chip large-chip">♧ {pendingCount} Pending Review</span></header>
        <div className="approval-toolbar"><div className="approval-tabs">{(['pending', 'approved', 'rejected', 'all'] as const).map((item) => <button key={item} className={status === item ? 'selected' : ''} onClick={() => { setStatus(item); setReviewConfirmed(false); }}>{item === 'all' ? 'All' : item[0].toUpperCase() + item.slice(1)}</button>)}</div><input aria-label="Search applications" placeholder="Search name, email or phone…" value={query} onChange={(event) => setQuery(event.target.value)}/></div>
        <div className="approval-layout">
          <div className="agency-list" aria-label="Agency applications">
            {loading ? <p className="empty-state">Loading applications…</p> : filtered.length === 0 ? <p className="empty-state">No applications match this view.</p> : filtered.map((agency) => <button key={agency._id} className={`agency-list-card ${selected?._id === agency._id ? 'selected' : ''}`} onClick={() => { setSelectedId(agency._id); setReviewConfirmed(false); }}><div><strong>{agency.fullName}</strong><span className={`status-chip ${agency.agencyApprovalStatus || 'pending'}`}>{agency.agencyApprovalStatus || 'pending review'}</span></div><small>{agency.email}</small><footer><span>Travel agency</span><time>{new Date(agency.createdAt).toLocaleDateString()}</time></footer></button>)}
          </div>
          {selected ? <article className="agency-detail">
            <div className="detail-top"><div><span className="application-id">AGENCY APPLICATION</span><h2>{selected.fullName}</h2><p>{selected.email}</p></div><span className={`status-chip ${selected.agencyApprovalStatus || 'pending'}`}>{selected.agencyApprovalStatus || 'pending review'}</span></div>
            <div className="detail-info-grid"><div><small>CONTACT PHONE</small><strong>{selected.phone || 'Not provided'}</strong></div><div><small>SUBMITTED</small><strong>{new Date(selected.createdAt).toLocaleString()}</strong></div></div>
            <button className="document-button" onClick={() => void openDocument()}>View company document · {selected.companyDocument?.name || 'Open attachment'}</button>
            <div className="review-checklist"><h3>Admin review checklist</h3><p><span>✓</span> Applicant completed email verification</p><p><span>✓</span> Contact details and company document received</p><label><input type="checkbox" checked={reviewConfirmed} onChange={(event) => setReviewConfirmed(event.target.checked)}/> I have reviewed the agency registration information</label></div>
            <div className="review-actions"><button className="reject-button" disabled={busy || selected.agencyApprovalStatus !== 'pending'} onClick={() => void review('rejected')}>Reject application</button><button className="approve-button" disabled={busy || selected.agencyApprovalStatus !== 'pending' || !reviewConfirmed} onClick={() => void review('approved')}>{busy ? 'Saving…' : '✓ Approve agency'}</button></div>
          </article> : <article className="agency-detail empty-detail">{loading ? 'Loading applications…' : 'Select an application to review.'}</article>}
        </div>
      </>}
    </section>
  </main>;
}
