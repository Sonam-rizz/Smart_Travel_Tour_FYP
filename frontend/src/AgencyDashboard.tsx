import { useState } from 'react';

type AgencyDashboardProps = { name: string; onLogout: () => void };

export default function AgencyDashboard({ name, onLogout }: AgencyDashboardProps) {
  const [section, setSection] = useState('Dashboard');
  const firstName = name.split(' ')[0] || 'Agency';
  const sections = ['Dashboard', 'Trip Requests', 'Packages & Routes', 'Bookings & eSewa', 'Verification & Docs'];
  return <main className="agency-shell">
    <aside className="agency-sidebar">
      <div className="agency-brand"><span>▲</span><div><strong>Smart Travel</strong><small>Agency Portal</small></div></div>
      <nav aria-label="Agency navigation">{sections.map((item, index) => <button key={item} className={section === item ? 'active' : ''} onClick={() => setSection(item)}><span>{['▦', '▤', '▣', '▧', '◇'][index]}</span>{item}{item === 'Trip Requests' && <b>3</b>}</button>)}</nav>
      <div className="agency-account"><span className="agency-avatar">{firstName.slice(0, 2).toUpperCase()}</span><div><strong>{name}</strong><small>Travel Agency</small></div><button onClick={onLogout} aria-label="Log out">↗</button></div>
    </aside>
    <section className="agency-content">
      <header className="agency-heading"><div><p className="agency-kicker">AGENCY PORTAL</p><h1>{section === 'Dashboard' ? 'Agency Control Center' : section}</h1><p>Respond to custom travel trip requests, send structured proposals, and track eSewa bookings.</p></div><span className="agency-verified">✓ NTB &amp; eSewa Verified</span></header>
      <div className="agency-stats">
        <article><span>Open Trip Requests</span><strong>3</strong><small>Awaiting quote</small></article>
        <article><span>Active Listings</span><strong>10</strong><small>6 tours · 4 routes</small></article>
        <article><span>Confirmed Bookings</span><strong>28</strong><small>+6 this week</small></article>
        <article><span>Net eSewa Payouts</span><strong>NPR 709,800</strong><small>Settled this month</small></article>
      </div>
      <div className="agency-workspace">
        <article className="agency-panel request-panel"><header><div><h2>Custom Trip Requests</h2><p>Select a request to send a quote</p></div><span>Live queue</span></header>
          <button className="request-row selected"><span>REQ-304 · Tour Package</span><b>Needs Proposal</b><strong>Langtang Valley 6D Custom Trek</strong><small>Aarav Shrestha · 2 Travelers · 20–25 Dec 2026</small></button>
          <button className="request-row"><span>REQ-303 · Transportation</span><b>Needs Proposal</b><strong>Kathmandu–Pokhara–Jomsom 4WD</strong><small>Maya Gurung · 5 Travelers · 22–26 Dec 2026</small></button>
          <button className="request-row"><span>REQ-302 · Tour Package</span><b>Needs Proposal</b><strong>Annapurna Base Camp 7D Group</strong><small>Suman Rai · 4 Travelers · 28 Dec 2026 – 3 Jan</small></button>
        </article>
        <article className="agency-panel proposal-panel"><div className="proposal-title"><div><small>REQ-304 · Tour Package</small><h2>Langtang Valley 6D Custom Trek</h2><p>Aarav Shrestha · 2 Travelers · 20–25 Dec 2026</p></div><b>Needs Proposal</b></div>
          <div className="traveler-requirements"><small>TRAVELER REQUIREMENTS</small><p>Private 4WD transfer from Kathmandu to Syabrubesi, licensed English-speaking guide, and twin-room teahouse stays.</p></div>
          <div className="proposal-fields"><label>Quoted Total (NPR)<input defaultValue="94,000"/></label><label>Assigned Guide / Vehicle<input defaultValue="Guide Pemba Sherpa · Scorpio 4WD"/></label></div>
          <label className="itinerary-field">Itinerary &amp; Inclusion Notes<textarea defaultValue="Includes Langtang National Park permits, TIMS card, private 4WD pickup/drop, and daily breakfast & dinner." rows={2}/></label>
          <footer><small>9% platform fee applies upon eSewa confirmation</small><button type="button" onClick={() => window.alert('Proposal sent to the traveler.')}>➤ Send Proposal</button></footer>
        </article>
      </div>
      <div className="agency-tables">
        <article className="agency-panel"><header><h2>Your Active Listings</h2><span>Packages &amp; Transport</span></header><table><thead><tr><th>SERVICE</th><th>TYPE</th><th>PRICE</th></tr></thead><tbody><tr><td>Langtang Valley 6D Package</td><td>Tour Package</td><td>NPR 48,500</td></tr><tr><td>Annapurna Poon Hill 4D</td><td>Tour Package</td><td>NPR 32,500</td></tr><tr><td>Kathmandu–Syabrubesi 4WD</td><td>Transportation</td><td>NPR 18,000</td></tr></tbody></table></article>
        <article className="agency-panel"><header><h2>Recent eSewa Bookings</h2><span>Verified payouts</span></header><table><thead><tr><th>TRAVELER</th><th>AMOUNT</th><th>ESEWA</th></tr></thead><tbody><tr><td>Nabin Thapa · Poon Hill 4D</td><td>NPR 65,000</td><td><b className="payment-chip paid">Verified</b></td></tr><tr><td>Elena Karki · Mustang 7D</td><td>NPR 184,000</td><td><b className="payment-chip paid">Verified</b></td></tr><tr><td>Maya Gurung · 4WD Transfer</td><td>NPR 18,000</td><td><b className="payment-chip pending">Pending</b></td></tr></tbody></table></article>
      </div>
    </section>
  </main>;
}
