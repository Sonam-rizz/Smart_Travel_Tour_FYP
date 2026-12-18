import { useCallback, useEffect, useMemo, useState } from 'react';

type AgencyStatus = 'pending' | 'approved' | 'rejected';
type Agency = { _id: string; fullName: string; email: string; phone: string; agencyApprovalStatus?: AgencyStatus; createdAt: string };
type View = 'dashboard' | 'approvals';

function token() { return sessionStorage.getItem('smartTravelToken') || localStorage.getItem('smartTravelToken') || ''; }

export default function AdminDashboard({ name, onLogout }: { name: string; onLogout: () => void }) {
  const [view, setView] = useState<View>('dashboard');
  const [status, setStatus] = useState<'all' | AgencyStatus>('pending');
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [reviewConfirmed, setReviewConfirmed] = useState(false);

  const loadAgencies = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await fetch('/api/admin/agencies?status=all', { headers: { Authorization: `Bearer ${token()}` } });
      const result = await response.json() as { agencies?: Agency[]; message?: string };
      if (!response.ok) throw new Error(result.message || 'Could not load agency applications.');
      setAgencies(result.agencies || []);
      setSelectedId((current) => result.agencies?.some((agency) => agency._id === current) ? current : result.agencies?.[0]?._id || '');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not connect to the admin service.');
    } finally { if (!silent) setLoading(false); }
  }, []);

  useEffect(() => {
    void loadAgencies();
    const refresh = window.setInterval(() => { void loadAgencies(true); }, 30_000);
    return () => window.clearInterval(refresh);
  }, [loadAgencies]);

  const filtered = useMemo(() => agencies.filter((agency) => (status === 'all' || agency.agencyApprovalStatus === status) && `${agency.fullName} ${agency.email} ${agency.phone}`.toLowerCase().includes(query.toLowerCase())), [agencies, query, status]);
  const selected = filtered.find((agency) => agency._id === selectedId) || filtered[0];
  const pendingCount = agencies.filter((agency) => agency.agencyApprovalStatus === 'pending').length;

  async function review(nextStatus: 'approved' | 'rejected') {
    if (!selected) return;
    setBusy(true); setNotice('');
    try {
      const response = await fetch(`/api/admin/agencies/${selected._id}/review`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message || 'The review could not be saved.');
      await loadAgencies();
      setNotice(result.message || `${selected.fullName} ${nextStatus}.`);
    } catch (error) {
      await loadAgencies(true);
      setNotice(error instanceof Error ? error.message : 'The review could not be saved.');
    }
    finally { setBusy(false); }
  }

  return <main className="admin-shell">
    <aside className="admin-sidebar">
      <div className="admin-brand"><span className="admin-brand-mark">▲</span><span><strong>Smart Travel</strong><small>Nepal Admin</small></span></div>
      <nav aria-label="Admin navigation">
        <button className={view === 'dashboard' ? 'active' : ''} onClick={() => setView('dashboard')}><span>▦</span>Dashboard</button>
        <button className={view === 'approvals' ? 'active' : ''} onClick={() => { setView('approvals'); setStatus('pending'); }}><span>♢</span>Agency Approvals{pendingCount > 0 && <b>{pendingCount}</b>}</button>
        <button disabled title="Coming soon"><span>▤</span>Bookings &amp; eSewa</button>
        <button disabled title="Coming soon"><span>▣</span>Services</button>
        <button disabled title="Coming soon"><span>♙</span>Users</button>
        <button disabled title="Coming soon"><span>⌁</span>Revenue &amp; Commission</button>
        <button disabled title="Coming soon"><span>▧</span>Trips &amp; Feedback</button>
      </nav>
      <div className="admin-profile"><span className="admin-avatar">{name.slice(0, 2).toUpperCase()}</span><span><strong>{name}</strong><small>Platform Administrator</small></span><button onClick={onLogout} aria-label="Log out">↗</button></div>
    </aside>

    <section className="admin-content">
      {view === 'dashboard' ? <>
        <header className="admin-heading"><div><p className="admin-kicker">SMART TRAVEL NEPAL</p><h1>Platform Control Center</h1><p>Review travel agency applications and manage platform access.</p></div><span className="system-pill"><i/>Admin services online</span></header>
        <div className="admin-stat-grid">
          <article className="admin-stat"><span>Agencies waiting review</span><strong>{loading ? '—' : pendingCount}</strong><small className="amber-text">Needs attention</small></article>
          <article className="admin-stat"><span>Approved agencies</span><strong>{loading ? '—' : agencies.filter((agency) => agency.agencyApprovalStatus === 'approved').length}</strong><small>In current results</small></article>
          <article className="admin-stat"><span>All applications</span><strong>{loading ? '—' : agencies.length}</strong><small>Agency accounts</small></article>
          <article className="admin-stat"><span>Account access</span><strong className="small-stat">Approval controlled</strong><small>Pending agencies are blocked</small></article>
        </div>
        <div className="admin-section-title"><div><h2>Needs your attention</h2><p>Agency accounts stay locked until you approve them.</p></div><button className="admin-link-button" onClick={() => { setView('approvals'); setStatus('pending'); }}>View applications →</button></div>
        <div className="admin-attention-grid">
          <article><span className="attention-icon">♢</span><small className="count-chip">{pendingCount} pending</small><h3>Review new agencies</h3><p>Check the contact and registration details submitted during signup.</p><button onClick={() => { setView('approvals'); setStatus('pending'); }}>Open approvals →</button></article>
          <article><span className="attention-icon">✓</span><h3>Approve platform access</h3><p>Approved agencies can sign in and access agency tools.</p><button onClick={() => { setView('approvals'); setStatus('approved'); }}>View approved →</button></article>
          <article><span className="attention-icon">i</span><h3>Keep decisions traceable</h3><p>Review status is attached to each agency account.</p><button onClick={() => { setView('approvals'); setStatus('all'); }}>View all applications →</button></article>
        </div>
        <div className="admin-section-title"><div><h2>Recent agency applications</h2><p>Newest registrations appear first.</p></div></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>AGENCY CONTACT</th><th>EMAIL</th><th>PHONE</th><th>SUBMITTED</th><th>STATUS</th></tr></thead><tbody>{loading ? <tr><td colSpan={5}>Loading applications…</td></tr> : agencies.slice(0, 5).map((agency) => <tr key={agency._id}><td>{agency.fullName}</td><td>{agency.email}</td><td>{agency.phone}</td><td>{new Date(agency.createdAt).toLocaleDateString()}</td><td><span className={`status-chip ${agency.agencyApprovalStatus || 'pending'}`}>{agency.agencyApprovalStatus || 'pending review'}</span></td></tr>)}{!loading && agencies.length === 0 && <tr><td colSpan={5}>No applications found for this filter.</td></tr>}</tbody></table></div>
      </> : <>
        <header className="admin-heading approval-heading"><div><p className="admin-kicker">APPLICATION REVIEW</p><h1>Travel Agency Approvals</h1><p>Review agency signup information and approve or reject access.</p></div><span className="count-chip large-chip">♧ {pendingCount} Pending Review</span></header>
        {notice && <div className="admin-notice" role="status">{notice}</div>}
        <div className="approval-toolbar"><div className="approval-tabs">{(['pending', 'approved', 'rejected', 'all'] as const).map((item) => <button key={item} className={status === item ? 'selected' : ''} onClick={() => setStatus(item)}>{item === 'all' ? 'All' : item[0].toUpperCase() + item.slice(1)}</button>)}</div><input aria-label="Search applications" placeholder="Search name, email or phone…" value={query} onChange={(event) => setQuery(event.target.value)}/></div>
        <div className="approval-layout">
          <div className="agency-list" aria-label="Agency applications">{loading ? <p className="empty-state">Loading applications…</p> : filtered.length === 0 ? <p className="empty-state">No applications match this view.</p> : filtered.map((agency) => <button key={agency._id} className={`agency-list-card ${selected?._id === agency._id ? 'selected' : ''}`} onClick={() => { setSelectedId(agency._id); setReviewConfirmed(false); }}><div><strong>{agency.fullName}</strong><span className={`status-chip ${agency.agencyApprovalStatus || 'pending'}`}>{agency.agencyApprovalStatus || 'pending review'}</span></div><small>{agency.email}</small><footer><span>Travel agency</span><time>{new Date(agency.createdAt).toLocaleDateString()}</time></footer></button>)}</div>
          {selected ? <article className="agency-detail"><div className="detail-top"><div><span className="application-id">AGENCY APPLICATION</span><h2>{selected.fullName}</h2><p>{selected.email}</p></div><span className={`status-chip ${selected.agencyApprovalStatus || 'pending'}`}>{selected.agencyApprovalStatus || 'pending review'}</span></div><div className="detail-description">Signup information received from the travel agency account holder. Additional business documents can be added to the signup flow in a later step.</div><div className="detail-info-grid"><div><small>CONTACT PERSON</small><strong>{selected.fullName}</strong></div><div><small>EMAIL ADDRESS</small><strong>{selected.email}</strong></div><div><small>PHONE NUMBER</small><strong>{selected.phone || 'Not provided'}</strong></div><div><small>APPLICATION DATE</small><strong>{new Date(selected.createdAt).toLocaleString()}</strong></div></div><div className="review-checklist"><h3>Admin review checklist</h3><p><span>✓</span> Applicant completed email verification</p><p><span>✓</span> Contact details received</p><label><input type="checkbox" checked={reviewConfirmed} onChange={(event) => setReviewConfirmed(event.target.checked)}/> I have reviewed the agency registration information</label></div><label className="admin-note-label">Admin verification note <textarea placeholder="Add internal remarks or a reason for rejection…" rows={3}/></label><div className="review-actions"><button className="reject-button" disabled={busy || selected.agencyApprovalStatus !== 'pending'} onClick={() => void review('rejected')}>Reject application</button><button className="approve-button" disabled={busy || selected.agencyApprovalStatus !== 'pending' || !reviewConfirmed} onClick={() => void review('approved')}>{busy ? 'Saving…' : '✓ Approve agency'}</button></div></article> : <article className="agency-detail empty-detail">Select an application to review.</article>}
        </div>
      </>}
    </section>
  </main>;
}
