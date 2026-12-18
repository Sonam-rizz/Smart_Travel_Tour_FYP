import { useCallback, useEffect, useState } from 'react';

type Agency = { _id: string; fullName: string; email: string; phone: string; agencyApprovalStatus?: 'pending' | 'approved' | 'rejected'; companyDocument?: { name?: string }; createdAt: string };
const sessionToken = () => sessionStorage.getItem('smartTravelToken') || localStorage.getItem('smartTravelToken') || '';

export default function AdminDashboard({ name, onLogout }: { name: string; onLogout: () => void }) {
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/agencies', { headers: { Authorization: `Bearer ${sessionToken()}` } });
      const result = await response.json() as { agencies?: Agency[]; message?: string };
      if (!response.ok) throw new Error(result.message || 'Could not load agency applications.');
      setAgencies(result.agencies || []);
      setSelectedId((current) => result.agencies?.some((agency) => agency._id === current) ? current : result.agencies?.find((agency) => agency.agencyApprovalStatus === 'pending')?._id || result.agencies?.[0]?._id || '');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not load applications.'); }
  }, []);
  useEffect(() => { void refresh(); const id = window.setInterval(() => void refresh(), 15_000); return () => window.clearInterval(id); }, [refresh]);
  const selected = agencies.find((agency) => agency._id === selectedId);
  const pending = agencies.filter((agency) => agency.agencyApprovalStatus === 'pending');
  async function review(status: 'approved' | 'rejected') {
    if (!selected) return;
    setBusy(true); setNotice('');
    try {
      const response = await fetch(`/api/admin/agencies/${selected._id}/review`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionToken()}` }, body: JSON.stringify({ status }) });
      const result = await response.json() as { message?: string };
      await refresh();
      if (!response.ok) throw new Error(result.message || 'The review could not be saved.');
      setNotice(result.message || `Agency ${status}.`);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'The review could not be saved.'); }
    finally { setBusy(false); }
  }
  async function openDocument() {
    if (!selected) return;
    try {
      const response = await fetch(`/api/admin/agencies/${selected._id}/document`, { headers: { Authorization: `Bearer ${sessionToken()}` } });
      const result = await response.json() as { name?: string; contentType?: string; data?: string; message?: string };
      if (!response.ok || !result.data) throw new Error(result.message || 'Company document could not be opened.');
      const link = document.createElement('a'); link.href = `data:${result.contentType};base64,${result.data}`; link.target = '_blank'; link.rel = 'noreferrer'; link.download = result.name || 'company-document'; link.click();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Company document could not be opened.'); }
  }
  return <main className="admin-shell"><aside className="admin-sidebar"><div className="admin-brand"><span className="admin-brand-mark">▲</span><span><strong>Smart Travel</strong><small>Nepal Admin</small></span></div><nav aria-label="Admin navigation"><button className="active"><span>▦</span>Agency Approvals{pending.length > 0 && <b>{pending.length}</b>}</button></nav><div className="admin-profile"><span className="admin-avatar">{name.slice(0, 2).toUpperCase()}</span><span><strong>{name}</strong><small>Platform Administrator</small></span><button onClick={onLogout} aria-label="Log out">↗</button></div></aside>
    <section className="admin-content"><header className="admin-heading"><div><p className="admin-kicker">SMART TRAVEL NEPAL</p><h1>Travel Agency Approvals</h1><p>Review agency signups and verify company documents before approving access.</p></div><span className="count-chip">{pending.length} pending review</span></header>
      {notice && <div className="admin-notice" role="status">{notice}</div>}
      <div className="approval-layout"><div className="agency-list">{agencies.length === 0 ? <p className="empty-state">No agency applications yet.</p> : agencies.map((agency) => <button key={agency._id} className={`agency-list-card ${selected?._id === agency._id ? 'selected' : ''}`} onClick={() => setSelectedId(agency._id)}><div><strong>{agency.fullName}</strong><span className={`status-chip ${agency.agencyApprovalStatus || 'pending'}`}>{agency.agencyApprovalStatus || 'pending'}</span></div><small>{agency.email}</small><footer><span>Travel agency</span><time>{new Date(agency.createdAt).toLocaleDateString()}</time></footer></button>)}</div>
        {selected ? <article className="agency-detail"><div className="detail-top"><div><span className="application-id">AGENCY APPLICATION</span><h2>{selected.fullName}</h2><p>{selected.email}</p></div><span className={`status-chip ${selected.agencyApprovalStatus || 'pending'}`}>{selected.agencyApprovalStatus || 'pending'}</span></div><div className="detail-info-grid"><div><small>CONTACT PHONE</small><strong>{selected.phone}</strong></div><div><small>SUBMITTED</small><strong>{new Date(selected.createdAt).toLocaleString()}</strong></div></div><button className="document-button" onClick={() => void openDocument()}>View company document · {selected.companyDocument?.name || 'Open attachment'}</button><div className="review-actions"><button className="reject-button" disabled={busy || selected.agencyApprovalStatus !== 'pending'} onClick={() => void review('rejected')}>Reject</button><button className="approve-button" disabled={busy || selected.agencyApprovalStatus !== 'pending'} onClick={() => void review('approved')}>{busy ? 'Saving…' : 'Approve agency'}</button></div></article> : <article className="agency-detail empty-detail">Select an agency application.</article>}</div>
    </section></main>;
}
