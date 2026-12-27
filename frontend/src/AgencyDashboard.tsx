import { summary } from '../mobile/src/tripRequests';
import { watchRequests, type Inbox } from '../mobile/src/tripRequests';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';

type ListingType = 'Tour package' | 'Transportation';
type Listing = {
  _id: string;
  title: string;
  type: ListingType;
  description: string;
  price: number;
  image?: string;
  route?: string;
  duration?: string;
  availableSeats?: number;
  tags?: string[];
  includedServices?: string[];
  itinerary?: string;
  tripType?: string;
  vehicleType?: string;
  boardingPoint?: string;
  dropOffDestination?: string;
  vehiclePlateDriver?: string;
  active: boolean;
};
type Draft = Omit<Listing, '_id' | 'active'>;
type Notice = { kind: 'error' | 'success'; text: string };

const services = ['Licensed guide', 'Permits', 'Stay & meals', 'Private transport'];
const blankDraft = (): Draft => ({ title: '', type: 'Tour package', description: '', price: 1, image: '', route: '', duration: '', availableSeats: 10, tags: [], includedServices: [], itinerary: '', tripType: 'One-Way Bus (Point-to-Point Drop-off)', vehicleType: 'Tourist Bus (A/C)', boardingPoint: '', dropOffDestination: '', vehiclePlateDriver: '' });
const toDraft = (listing: Listing): Draft => ({ title: listing.title, type: listing.type, description: listing.description, price: listing.price, image: listing.image || '', route: listing.route || '', duration: listing.duration || '', availableSeats: listing.availableSeats ?? 0, tags: listing.tags || [], includedServices: listing.includedServices || [], itinerary: listing.itinerary || '', tripType: listing.tripType || '', vehicleType: listing.vehicleType || '', boardingPoint: listing.boardingPoint || '', dropOffDestination: listing.dropOffDestination || '', vehiclePlateDriver: listing.vehiclePlateDriver || '' });
const token = () => sessionStorage.getItem('smartTravelToken') || localStorage.getItem('smartTravelToken') || '';
const money = (value: number) => value.toLocaleString('en-IN');

export default function AgencyDashboard({ name, onLogout }: { name: string; onLogout: () => void }) {
  const [tab, setTab] = useState('Dashboard');
  const [inbox, setInbox] = useState<Inbox>();
  useEffect(() => watchRequests('/api', token, setInbox), [tab]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [filter, setFilter] = useState<'All' | ListingType>('All');
  const [selectedId, setSelectedId] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Listing | null>(null);
  const [screen, setScreen] = useState<'list' | 'new'>('list');
  const [draft, setDraft] = useState<Draft>(blankDraft);
  const selected = listings.find((listing) => listing._id === selectedId) || listings[0];
  const activeListings = useMemo(() => listings.filter((listing) => listing.active), [listings]);
  const visibleListings = useMemo(() => listings.filter((listing) => filter === 'All' || listing.type === filter), [filter, listings]);
  const setField = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/listings/mine', { headers: { Authorization: `Bearer ${token()}` } });
      const result = await response.json() as { listings?: Listing[]; message?: string };
      if (!response.ok) throw new Error(result.message || 'Could not load your listings.');
      const next = result.listings || [];
      setListings(next);
      setSelectedId((current) => current || next[0]?._id || '');
    } catch (error) { setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not load your listings.' }); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { if (selected) setDraft(toDraft(selected)); }, [selected?._id]);

  async function readImage(file?: File) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 1.5 * 1024 * 1024) {
      setNotice({ kind: 'error', text: 'Choose a JPG, PNG, or WebP image under 1.5 MB.' });
      return;
    }
    try {
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read image.'));
        reader.onerror = () => reject(new Error('Could not read image.'));
        reader.readAsDataURL(file);
      });
      setField('image', data); setNotice(null);
    } catch { setNotice({ kind: 'error', text: 'Could not read that image. Please choose another file.' }); }
  }

  async function saveNew(event: FormEvent) {
    event.preventDefault(); setBusy(true); setNotice(null);
    try {
      const response = await fetch('/api/listings', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` }, body: JSON.stringify(draft) });
      const result = await response.json() as { listing?: Listing; message?: string };
      if (!response.ok || !result.listing) throw new Error(result.message || 'Could not publish this listing.');
      setListings((current) => [result.listing!, ...current]); setSelectedId(result.listing._id); setScreen('list');
      setNotice({ kind: 'success', text: 'Published to the traveler app.' });
    } catch (error) { setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not publish this listing.' }); }
    finally { setBusy(false); }
  }

  async function saveChanges(event: FormEvent) {
    event.preventDefault(); if (!selected) return; setBusy(true); setNotice(null);
    try {
      const response = await fetch(`/api/listings/${selected._id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` }, body: JSON.stringify(draft) });
      const result = await response.json() as { listing?: Listing; message?: string };
      if (!response.ok || !result.listing) throw new Error(result.message || 'Could not save listing changes.');
      setListings((current) => current.map((item) => item._id === selected._id ? result.listing! : item));
      setNotice({ kind: 'success', text: 'Listing details saved.' });
    } catch (error) { setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not save listing changes.' }); }
    finally { setBusy(false); }
  }

  async function toggleListing(listing: Listing) {
    setBusy(true); setNotice(null);
    try {
      const response = await fetch(`/api/listings/${listing._id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` }, body: JSON.stringify({ active: !listing.active }) });
      const result = await response.json() as { listing?: Listing; message?: string };
      if (!response.ok || !result.listing) throw new Error(result.message || 'Could not update this listing.');
      setListings((current) => current.map((item) => item._id === listing._id ? result.listing! : item));
      setNotice({ kind: 'success', text: result.listing.active ? 'Listing is live in the traveler app.' : 'Listing paused in the traveler app.' });
    } catch (error) { setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not update this listing.' }); }
    finally { setBusy(false); }
  }

  async function deleteListing(listing: Listing) {
    setBusy(true); setNotice(null);
    try {
      const response = await fetch(`/api/listings/${listing._id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token()}` } });
      const result = await response.json() as { deletedId?: string; message?: string };
      if (!response.ok || !result.deletedId) throw new Error(result.message || 'Could not delete this listing.');
      const remaining = listings.filter((item) => item._id !== listing._id);
      setListings(remaining); setSelectedId(remaining[0]?._id || '');
      setPendingDelete(null);
      setNotice({ kind: 'success', text: 'Listing deleted.' });
    } catch (error) { setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not delete this listing.' }); }
    finally { setBusy(false); }
  }

  const nav = ['Dashboard', 'Trip Requests', 'Packages & Routes', 'Bookings & eSewa', 'Trips & Feedback', 'Agency Profile'];
  return <main className="agency-portal agency-reference-layout">
    <aside className="agency-sidebar"><div className="agency-portal-brand"><b>⌂</b><span><strong>Smart Travel</strong><small>Agency Portal</small></span></div><nav aria-label="Agency sections">{nav.map((item) => <button className={tab === item ? 'selected' : ''} key={item} onClick={() => { setTab(item); setScreen('list'); setNotice(null); }}>{item === 'Dashboard' ? '▦' : item === 'Trip Requests' ? '▤' : item === 'Packages & Routes' ? '▣' : item === 'Bookings & eSewa' ? '▱' : item === 'Trips & Feedback' ? '♧' : '♢'}<span>{item}</span>{item === 'Trip Requests' && <b>0</b>}</button>)}</nav><footer><span>{name.slice(0, 2).toUpperCase()}</span><div><strong>{name}</strong><small>Travel Agency</small></div><button onClick={onLogout}>Log out</button></footer></aside>
    <section className="agency-main">
      {tab === 'Packages & Routes' ? <>
        {screen === 'new' ? <>
          <button className="agency-back-link" onClick={() => { setScreen('list'); setNotice(null); }}>← Back to Packages & Routes</button>
          <header className="agency-heading package-page-heading"><div><h1>{draft.type === 'Transportation' ? 'Publish Transportation Route' : 'Publish New Package or Trip'}</h1><p>{draft.type === 'Transportation' ? 'List a one-way bus drop-off or round-trip 4WD/Hiace route with boarding points, schedule and per-seat NPR pricing.' : 'List a verified tour package directly to the Smart Travel Nepal traveler app.'}</p></div></header>
          {notice && <div className={`agency-notice ${notice.kind}`} role="status">{notice.text}</div>}
          <div className={`agency-publish-layout${draft.type === 'Transportation' ? ' transportation' : ''}`}><form className="agency-publish-form" onSubmit={saveNew}><ListingEditor draft={draft} setField={setField} onImage={readImage} /><footer><button type="button" className="agency-outline-button" onClick={() => setScreen('list')}>Cancel</button><button className="agency-primary" disabled={busy}>{busy ? 'Publishing…' : draft.type === 'Transportation' ? 'Publish Route to App' : 'Publish to Traveler App'}</button></footer></form><div className="agency-preview-column"><div className="agency-preview-heading"><h2>Traveler App Preview</h2><span>Live Mobile Card</span></div><ListingPreview draft={draft} agencyName={name} /></div></div>
        </> : <>
          <header className="agency-heading package-page-heading"><div><h1>Packages &amp; Transport Routes</h1><p>Create, price, and manage your tour packages and transportation routes visible to travelers on the mobile app.</p></div><button className="agency-primary" onClick={() => { setDraft(blankDraft()); setScreen('new'); setNotice(null); }}>+ Add Listing</button></header>
          {notice && <div className={`agency-notice ${notice.kind}`} role="status">{notice.text}</div>}
          <div className="agency-package-stats"><article><small>Total Published</small><strong>{activeListings.length}</strong><span>Live in app</span></article><article><small>Tour Packages</small><strong>{activeListings.filter((item) => item.type === 'Tour package').length}</strong><span>Published</span></article><article><small>Transport Routes</small><strong>{activeListings.filter((item) => item.type === 'Transportation').length}</strong><span>Published</span></article><article><small>Available Seats</small><strong>{activeListings.reduce((total, item) => total + (item.availableSeats || 0), 0)}</strong><span>Across listings</span></article></div>
          <div className="agency-list-filters" role="tablist" aria-label="Filter listings">{(['All', 'Tour package', 'Transportation'] as const).map((item) => <button role="tab" aria-selected={filter === item} className={filter === item ? 'selected' : ''} key={item} onClick={() => setFilter(item)}>{item === 'All' ? `All (${listings.length})` : item === 'Tour package' ? `Tour Packages (${listings.filter((listing) => listing.type === item).length})` : `Transport Routes (${listings.filter((listing) => listing.type === item).length})`}</button>)}</div>
          <div className="agency-manage-layout"><div className="agency-list-table-wrap">{loading ? <p className="agency-empty">Loading listings…</p> : visibleListings.length ? <table className="agency-list-table"><thead><tr><th>Title &amp; Route</th><th>Type</th><th>Price</th><th>Status</th></tr></thead><tbody>{visibleListings.map((listing) => <tr key={listing._id} className={selected?._id === listing._id ? 'selected' : ''} onClick={() => { setSelectedId(listing._id); setDraft(toDraft(listing)); }}><td><strong>{listing.title}</strong><small>{listing.route || listing.description || 'Route details not added'}{listing.duration ? ` · ${listing.duration}` : ''}</small></td><td><span className="agency-type-pill">{listing.type}</span></td><td>NPR {money(listing.price)}</td><td><span className={`agency-status ${listing.active ? 'verified' : 'pending'}`}>{listing.active ? 'Active' : 'Paused'}</span></td></tr>)}</tbody></table> : <div className="agency-empty-state"><strong>No listings in this category</strong><span>Add a package or route and it will appear here and in the traveler app.</span><button className="agency-primary" onClick={() => { setDraft(blankDraft()); setScreen('new'); }}>+ Add Listing</button></div>}</div>
            {selected && <form className="agency-edit-panel" onSubmit={saveChanges}><header><div><small>{selected._id.slice(-7).toUpperCase()} · {selected.type}</small><h2>Edit Listing Details</h2></div><span className={`agency-status ${selected.active ? 'verified' : 'pending'}`}>{selected.active ? 'Active' : 'Paused'}</span></header><ListingEditor draft={draft} setField={setField} onImage={readImage} compact /><footer><button type="button" className="agency-outline-button" disabled={busy} onClick={() => void toggleListing(selected)}>{selected.active ? 'Pause Listing' : 'Publish Listing'}</button><button type="button" className="agency-delete-button" disabled={busy} onClick={() => setPendingDelete(selected)}>▤ Delete</button><button className="agency-primary" disabled={busy}>{busy ? 'Saving…' : 'Save Changes'}</button></footer></form>}
          </div>
        </>}
      </> : <>
        <header className="agency-heading"><div><div className="agency-eyebrow">AGENCY WORKSPACE</div><h1>{tab === 'Dashboard' ? 'Agency Control Center' : tab}</h1><p>Manage your listings and share them with travelers.</p></div><b className="agency-verified">✓ Verified agency</b></header>
        {notice && <div className={`agency-notice ${notice.kind}`} role="status">{notice.text}</div>}
        {tab === 'Dashboard' ? <><div className="agency-stat-grid"><article><small>Open trip requests</small><strong>{inbox?.requests.length ?? '…'}</strong><button className="agency-text-button" onClick={() => setTab('Trip Requests')}>View requests</button></article><article><small>Active listings</small><strong>{activeListings.length}</strong><span>Published services</span></article><article><small>Confirmed bookings</small><strong>0</strong><span>No bookings yet</span></article><article><small>Net eSewa payouts</small><strong>NPR 0</strong><span>No payouts yet</span></article></div><article className="agency-panel"><div className="agency-panel-heading"><div><h2>Your active listings</h2><p>Services currently shown to travelers</p></div><button className="agency-text-button" onClick={() => setTab('Packages & Routes')}>Manage listings →</button></div>{activeListings.map((item) => <div className="agency-row" key={item._id}><span>{item.title}<small>{item.type}</small></span><b>NPR {money(item.price)}</b></div>)}{!activeListings.length && <p className="agency-empty">Add a package or transport route to show it to travelers.</p>}</article></> : tab === 'Trip Requests' ? <section className="agency-inbox">
          <h2>Trip Requests</h2>
          {(!inbox || inbox.message || !inbox.requests.length) && <p className="agency-empty">{inbox?.message || (inbox ? 'No requests yet' : 'Loading…')}</p>}
          {inbox?.requests.map(item => <article className="agency-panel" key={item._id}>
            <div className="agency-panel-heading"><div><h2>{item.title}</h2>
              <p>{item.traveler?.fullName || 'Traveler'} · {item.service ? summary(item) : item.date}</p></div><strong>NPR {money(item.budget)}</strong></div>
            <ol>{item.stops.map((stop,i) => <li key={i}><strong>{stop.title}</strong> {stop.note}</li>)}</ol>
            {!!item.preferences.length && <p>{item.preferences.join(' · ')}</p>}
          </article>)}
        </section> : <article className="agency-panel"><h2>{tab}</h2><p className="agency-empty">This section is ready for your agency workspace.</p></article>}
      </>}
    </section>
    {pendingDelete && <div className="agency-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setPendingDelete(null); }}><section className="agency-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-dialog-title" aria-describedby="delete-dialog-description"><div className="agency-confirm-icon">!</div><h2 id="delete-dialog-title">Delete this listing?</h2><p id="delete-dialog-description"><strong>{pendingDelete.title}</strong> will be removed from your agency listings and the traveler app. This can’t be undone.</p><footer><button className="agency-outline-button" type="button" disabled={busy} onClick={() => setPendingDelete(null)}>Cancel</button><button className="agency-confirm-delete" type="button" disabled={busy} onClick={() => void deleteListing(pendingDelete)}>{busy ? 'Deleting…' : 'Delete listing'}</button></footer></section></div>}
  </main>;
}

function ListingEditor({ draft, setField, onImage, compact = false }: { draft: Draft; setField: <K extends keyof Draft>(key: K, value: Draft[K]) => void; onImage: (file?: File) => void; compact?: boolean }) {
  const transportAmenities = ['A/C & cabin heater', 'Luggage bay & roof rack', 'Reclining 1×2 tourist seat', 'Highway route permit'];
  const includedOptions = draft.type === 'Transportation' ? transportAmenities : services;
  function toggleService(service: string) {
    const selected = draft.includedServices || [];
    setField('includedServices', selected.includes(service) ? selected.filter((item) => item !== service) : [...selected, service]);
  }
  return <>
    {!compact && <><label className="agency-field-label">Listing Category</label><div className="agency-category-cards"><button type="button" className={draft.type === 'Tour package' ? 'selected' : ''} onClick={() => setField('type', 'Tour package')}><strong>Tour Package</strong><small>9% platform fee</small><span>♟</span></button><button type="button" className={draft.type === 'Transportation' ? 'selected' : ''} onClick={() => setField('type', 'Transportation')}><strong>Transportation Route</strong><small>6% platform fee</small><span>▱</span></button></div></>}
    {draft.type === 'Tour package' ? <>
      <label className="agency-field-label">{compact ? 'Listing Title' : 'Package or Trip Title'}<input value={draft.title} onChange={(event) => setField('title', event.target.value)} placeholder="e.g. Annapurna Base Camp 7D Trek" minLength={3} maxLength={120} required /></label>
      <div className="agency-editor-row"><label className="agency-field-label">Route (Origin – Destination)<input value={draft.route} onChange={(event) => setField('route', event.target.value)} placeholder="Pokhara – ABC – Nayapul" maxLength={160} /></label><label className="agency-field-label">Duration<input value={draft.duration} onChange={(event) => setField('duration', event.target.value)} placeholder="7 Days" maxLength={80} /></label></div>
      <div className="agency-editor-row"><label className="agency-field-label">Price per Traveler (NPR)<input type="number" min="1" step="1" value={draft.price || ''} onChange={(event) => setField('price', Number(event.target.value))} required /></label><label className="agency-field-label">Available Seats<input type="number" min="0" step="1" value={draft.availableSeats ?? 0} onChange={(event) => setField('availableSeats', Number(event.target.value))} /></label></div>
      <label className="agency-field-label">Tags (for Traveler Search)<input value={(draft.tags || []).join(', ')} onChange={(event) => setField('tags', event.target.value.split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 12))} placeholder="Trekking, Mountain Views, Cultural" /></label>
    </> : <>
      <div className="agency-editor-row"><label className="agency-field-label">Trip Type<select value={draft.tripType || 'One-Way Bus (Point-to-Point Drop-off)'} onChange={(event) => setField('tripType', event.target.value)}><option>One-Way Bus (Point-to-Point Drop-off)</option><option>Round-Trip Bus</option><option>One-Way 4WD / Hiace</option><option>Round-Trip 4WD / Hiace</option></select></label><label className="agency-field-label">Vehicle Type<select value={draft.vehicleType || 'Tourist Bus (A/C)'} onChange={(event) => setField('vehicleType', event.target.value)}><option>Tourist Bus (A/C)</option><option>Hiace (A/C)</option><option>4WD Jeep</option><option>Private Car</option><option>Microbus</option></select></label></div>
      <label className="agency-field-label">Route Title<input value={draft.title} onChange={(event) => setField('title', event.target.value)} placeholder="Kathmandu → Pokhara Tourist Bus" minLength={3} maxLength={120} required /></label>
      <div className="agency-editor-row"><label className="agency-field-label">Boarding Point<input value={draft.boardingPoint} onChange={(event) => { const boardingPoint = event.target.value; setField('boardingPoint', boardingPoint); setField('route', `${boardingPoint}${draft.dropOffDestination ? ` → ${draft.dropOffDestination}` : ''}`); }} placeholder="Sorhakhutte / Gongabu Bus Park" maxLength={160} /></label><label className="agency-field-label">Drop-Off Destination<input value={draft.dropOffDestination} onChange={(event) => { const dropOffDestination = event.target.value; setField('dropOffDestination', dropOffDestination); setField('route', `${draft.boardingPoint || ''}${draft.boardingPoint ? ' → ' : ''}${dropOffDestination}`); }} placeholder="Pokhara Tourist Bus Park" maxLength={160} /></label></div>
      <div className="agency-editor-row"><label className="agency-field-label">Departure Schedule<input value={draft.duration} onChange={(event) => setField('duration', event.target.value)} placeholder="Daily 07:00 NPT" maxLength={80} /></label><label className="agency-field-label">Vehicle Plate &amp; Driver<input value={draft.vehiclePlateDriver} onChange={(event) => setField('vehiclePlateDriver', event.target.value)} placeholder="BA 2 Kha 4820 · Hari Thapa" maxLength={160} /></label></div>
      <div className="agency-editor-row agency-price-seat-row"><label className="agency-field-label">Price per Seat (NPR)<input type="number" min="1" step="1" value={draft.price || ''} onChange={(event) => setField('price', Number(event.target.value))} required /></label><label className="agency-field-label">Available Seats<input type="number" min="0" step="1" value={draft.availableSeats ?? 0} onChange={(event) => setField('availableSeats', Number(event.target.value))} /></label></div>
    </>}
    {!compact && <>{draft.type === 'Tour package' && <><label className="agency-field-label">Cover Photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event: ChangeEvent<HTMLInputElement>) => onImage(event.target.files?.[0])} /></label>
      {draft.image && <img className="agency-editor-photo" src={draft.image} alt="Listing cover preview" />}</>}
      <label className="agency-field-label">{draft.type === 'Transportation' ? 'Vehicle & Route Amenities' : 'Included Services'}</label><div className="agency-service-options">{includedOptions.map((service) => <label key={service}><input type="checkbox" checked={(draft.includedServices || []).includes(service)} onChange={() => toggleService(service)} /><span>{service}</span></label>)}</div>
      {draft.type === 'Tour package' && <><label className="agency-field-label">Itinerary / Route Highlights<textarea value={draft.itinerary} onChange={(event) => setField('itinerary', event.target.value)} placeholder={'Day 1: Departure and transfer\nDay 2: Guided activities'} maxLength={3000} /></label>
        <label className="agency-field-label">Additional Details<textarea value={draft.description} onChange={(event) => setField('description', event.target.value)} placeholder="Tell travelers about your offering, inclusions, and what to expect." maxLength={2000} /></label></>}</>}
  </>;
}

function ListingPreview({ draft, agencyName }: { draft: Draft; agencyName: string }) {
  const isTransport = draft.type === 'Transportation';
  return <article className={`agency-traveler-preview${isTransport ? ' transportation-preview' : ''}`}>{!isTransport && (draft.image ? <img src={draft.image} alt="Package cover" /> : <div className="agency-preview-placeholder">◈<small>Cover photo preview</small></div>)}<div className="agency-preview-body">{isTransport ? <><div className="agency-transport-preview-top"><span>{draft.tripType?.split(' (')[0] || 'One-Way Bus'}</span><small>{draft.duration || 'Daily departure time'}</small></div><h3>{draft.title || 'Your route title'}</h3><p>{draft.boardingPoint ? `Board: ${draft.boardingPoint} → ${draft.dropOffDestination || 'Drop-off destination'}` : 'Boarding point → Drop-off destination'}</p><p>{draft.vehicleType || 'Vehicle type'} · {draft.availableSeats ?? 0} seats left</p></> : <><div className="agency-preview-meta"><span>{draft.type}</span><b>New</b></div><small>◉ {agencyName}<span>{draft.duration || 'Duration'}</span></small><h3>{draft.title || 'Your package title'}</h3><p>{draft.route || 'Route will appear here'}{draft.vehicleType ? ` · ${draft.vehicleType}` : ''}{draft.availableSeats ? ` · ${draft.availableSeats} seats available` : ''}</p>{draft.includedServices?.length ? <p className="agency-preview-includes">Includes: {draft.includedServices.join(', ')}</p> : null}</>}<footer><div><small>{isTransport ? 'One-way seat' : 'Per traveler'}</small><strong>NPR {money(Number(draft.price) || 0)}</strong></div><button type="button">{isTransport ? 'Reserve Seat' : 'View & Book'}</button></footer></div></article>;
}
