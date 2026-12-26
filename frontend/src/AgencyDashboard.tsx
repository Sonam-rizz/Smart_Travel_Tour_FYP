import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';

type Listing = { _id: string; title: string; type: 'Tour package' | 'Transportation'; description: string; price: number; image?: string; active: boolean };
type Notice = { kind: 'error' | 'success'; text: string };
const token = () => sessionStorage.getItem('smartTravelToken') || localStorage.getItem('smartTravelToken') || '';
const money = (value: number) => value.toLocaleString('en-IN');

export default function AgencyDashboard({ name, onLogout }: { name: string; onLogout: () => void }) {
  const [tab, setTab] = useState('Dashboard');
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<Listing['type']>('Tour package');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [imageName, setImageName] = useState('');
  const activeListings = useMemo(() => listings.filter((listing) => listing.active), [listings]);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/listings/mine', { headers: { Authorization: `Bearer ${token()}` } });
      const result = await response.json() as { listings?: Listing[]; message?: string };
      if (!response.ok) throw new Error(result.message || 'Could not load your listings.');
      setListings(result.listings || []);
    } catch (error) { setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not load your listings.' }); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  async function addListing(event: FormEvent) {
    event.preventDefault(); setBusy(true); setNotice(null);
    try {
      const response = await fetch('/api/listings', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` }, body: JSON.stringify({ title, type, price, description, image }) });
      const result = await response.json() as { listing?: Listing; message?: string };
      if (!response.ok || !result.listing) throw new Error(result.message || 'Could not save this listing.');
      setListings((current) => [result.listing!, ...current]); setTitle(''); setPrice(''); setDescription(''); setImage(''); setImageName(''); setShowAdd(false);
      setNotice({ kind: 'success', text: 'Listing saved and published to the user dashboard.' });
    } catch (error) { setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not save this listing.' }); }
    finally { setBusy(false); }
  }

  async function selectImage(file?: File) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 1.5 * 1024 * 1024) {
      setNotice({ kind: 'error', text: 'Choose a JPG, PNG, or WebP image under 1.5 MB.' });
      return;
    }
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read image.'));
      reader.onerror = () => reject(new Error('Could not read image.'));
      reader.readAsDataURL(file);
    });
    setImage(data); setImageName(file.name); setNotice(null);
  }

  async function toggleListing(listing: Listing) {
    setBusy(true); setNotice(null);
    try {
      const response = await fetch(`/api/listings/${listing._id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` }, body: JSON.stringify({ active: !listing.active }) });
      const result = await response.json() as { listing?: Listing; message?: string };
      if (!response.ok || !result.listing) throw new Error(result.message || 'Could not update this listing.');
      setListings((current) => current.map((item) => item._id === listing._id ? result.listing! : item));
      setNotice({ kind: 'success', text: result.listing.active ? 'Listing is visible on the user dashboard.' : 'Listing is hidden from the user dashboard.' });
    } catch (error) { setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not update this listing.' }); }
    finally { setBusy(false); }
  }

  const nav = ['Dashboard', 'Trip Requests', 'Packages & Routes', 'Bookings & eSewa', 'Verification & Docs'];
  return <main className="agency-portal">
    <aside className="agency-sidebar"><div className="agency-portal-brand"><b>▲</b><span><strong>Smart Travel</strong><small>Agency Portal</small></span></div><nav aria-label="Agency sections">{nav.map((item) => <button className={tab === item ? 'selected' : ''} key={item} onClick={() => { setTab(item); setNotice(null); }}>{item}{item === 'Trip Requests' && <b>0</b>}</button>)}</nav><footer><span>{name.slice(0, 2).toUpperCase()}</span><div><strong>{name}</strong><small>Travel Agency</small></div><button onClick={onLogout}>Log out</button></footer></aside>
    <section className="agency-main"><header className="agency-heading"><div><div className="agency-eyebrow">AGENCY WORKSPACE</div><h1>{tab === 'Dashboard' ? 'Agency Control Center' : tab}</h1><p>Manage your listings and share them with travelers.</p></div><b className="agency-verified">✓ Verified agency</b></header>
      {notice && <div className={`agency-notice ${notice.kind}`} role="status">{notice.text}</div>}
      {tab === 'Dashboard' && <><div className="agency-stat-grid"><article><small>Open trip requests</small><strong>0</strong><span>No requests yet</span></article><article><small>Active listings</small><strong>{activeListings.length}</strong><span>Published services</span></article><article><small>Confirmed bookings</small><strong>0</strong><span>No bookings yet</span></article><article><small>Net eSewa payouts</small><strong>NPR 0</strong><span>No payouts yet</span></article></div><div className="agency-content-grid agency-lower-grid"><article className="agency-panel"><div className="agency-panel-heading"><div><h2>Your active listings</h2><p>Services currently shown to travelers</p></div><button className="agency-text-button" onClick={() => setTab('Packages & Routes')}>Manage listings →</button></div>{loading ? <p className="agency-empty">Loading listings…</p> : activeListings.length ? activeListings.map((item) => <div className="agency-row" key={item._id}><span>{item.title}<small>{item.type}</small></span><b>NPR {money(item.price)}</b></div>) : <p className="agency-empty">No listings yet. Add a package or route to show it to travelers.</p>}</article><article className="agency-panel"><div className="agency-panel-heading"><div><h2>Recent bookings</h2><p>Bookings appear here after travelers book a listing.</p></div><button className="agency-text-button" onClick={() => setTab('Bookings & eSewa')}>View bookings →</button></div><p className="agency-empty">No bookings yet.</p></article></div></>}
      {tab === 'Trip Requests' && <article className="agency-panel agency-full-panel"><div className="agency-panel-heading"><div><h2>Trip requests</h2><p>Traveler requests will appear here when submitted.</p></div><span>0 open</span></div><p className="agency-empty">There are no trip requests yet.</p></article>}
      {tab === 'Packages & Routes' && <article className="agency-panel agency-full-panel"><div className="agency-panel-heading"><div><h2>Packages and routes</h2><p>Only listings you add and keep active are shown on the user dashboard.</p></div><button className="agency-primary" onClick={() => setShowAdd(!showAdd)}>{showAdd ? 'Cancel' : '+ Add listing'}</button></div>{showAdd && <form className="agency-add-form agency-add-form-wide" onSubmit={addListing}><label>Service name<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Everest View Trek 5D" minLength={3} maxLength={120} required /></label><label>Type<select value={type} onChange={(e) => setType(e.target.value as Listing['type'])}><option>Tour package</option><option>Transportation</option></select></label><label>Price (NPR)<input type="number" min="1" step="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="45000" required /></label><label className="agency-description-field">Description<textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} placeholder="Describe the service, itinerary, or inclusions." /></label><label>Package photo (JPG, PNG, or WebP, up to 1.5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void selectImage(event.target.files?.[0])} /></label>{image && <img src={image} alt={`Preview of ${imageName}`} className="agency-listing-image-preview" />}<button className="agency-primary" disabled={busy}>{busy ? 'Saving…' : 'Save and publish'}</button></form>}{loading ? <p className="agency-empty">Loading listings…</p> : listings.length === 0 ? <div className="agency-empty-state"><strong>No packages or routes yet</strong><span>Add your first service. It will appear in the user dashboard as soon as it is saved.</span></div> : <div className="agency-table-wrap"><table className="agency-table"><thead><tr><th>Service</th><th>Type</th><th>Price</th><th>Status</th><th></th></tr></thead><tbody>{listings.map((listing) => <tr key={listing._id}><td>{listing.title}{listing.description && <small className="agency-table-description">{listing.description}</small>}</td><td>{listing.type}</td><td>NPR {money(listing.price)}</td><td><span className={`agency-status ${listing.active ? 'verified' : 'pending'}`}>{listing.active ? 'Published' : 'Hidden'}</span></td><td><button className="agency-text-button" disabled={busy} onClick={() => void toggleListing(listing)}>{listing.active ? 'Hide' : 'Publish'}</button></td></tr>)}</tbody></table></div>}</article>}
      {tab === 'Bookings & eSewa' && <article className="agency-panel agency-full-panel"><div className="agency-panel-heading"><div><h2>Bookings and eSewa</h2><p>Booking and payment records will appear here when travelers book your services.</p></div></div><p className="agency-empty">No bookings or payments yet.</p></article>}
      {tab === 'Verification & Docs' && <article className="agency-panel agency-full-panel"><div className="agency-panel-heading"><div><h2>Agency verification</h2><p>Your account verification status</p></div><span className="agency-status verified">Verified</span></div><div className="agency-verification"><div className="agency-check">✓</div><div><strong>{name}</strong><p>Your agency account is approved and can publish services.</p></div></div></article>}
    </section>
  </main>;
}
