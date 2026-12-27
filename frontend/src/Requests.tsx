import { useEffect, useRef, useState } from 'react';
import { blankRequest, disclosure, quickDraft, saveQuick, services, summary, watchRequests, type Inbox, type TripRequest } from '../mobile/src/tripRequests';

const token = () => sessionStorage.getItem('smartTravelToken') || localStorage.getItem('smartTravelToken') || '';

export default function Requests({edit}: {edit: (item:TripRequest) => void}) {
  const [form, set] = useState(blankRequest);
  const [inbox, receive] = useState<Inbox>();
  const [busy, sending] = useState(false);
  const [message, notify] = useState('');
  const [revision, reload] = useState(0);
  useEffect(() => watchRequests('/api', token, receive, '/mine'), [revision]);

  async function submit() {
    if (busy) return;
    sending(true);
    notify('');
    try {
      await saveQuick('/api', token, form);
      set(blankRequest);
      reload(n => n + 1);
      notify(form.id ? 'Request updated.' : 'Request sent to approved agencies.');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Unable to send request.');
    } finally {
      sending(false);
    }
  }

  const status = !inbox ? 'Loading requests…' : inbox.message || (!inbox.requests.length ? 'No requests yet.' : '');
  const action = busy ? 'Sending…' : form.id ? 'Save Changes' : 'Send Request to Agencies';
  const feed = useRef<HTMLDivElement>(null);
  return <>
    <header className="req-heading">
      <small>SMART TRAVEL NEPAL</small>
      <h1>Custom Trip Requests</h1>
      Send your itinerary to verified agencies and review proposals.
    </header>
    <div className="trip-feed req-feed" ref={feed}>
      <form onSubmit={e => {e.preventDefault(); void submit();}}>
        <h2>{form.id ? 'Edit Request' : 'New Custom Request'}</h2>
        <label>Destination or Route
          <input required maxLength={150} placeholder="e.g., Rara Lake 5D Jeep Tour" value={form.title} onChange={e=>set({...form,title:e.target.value})}/>
        </label>
        <div className="plan-pair">
          <label>Travelers<input required type="number" min={1} max={15} value={form.travelers} onChange={e=>set({...form,travelers:e.target.value})}/></label>
          <label>Budget (NPR)<input required inputMode="numeric" value={form.budget} onChange={e=>set({...form,budget:e.target.value})}/></label>
        </div>
        <label>Service Type
          <select required value={form.service} onChange={e=>set({...form,service:e.target.value})}>
            <option value="">Choose service type</option>
            {services.map(s=><option key={s}>{s}</option>)}
          </select>
        </label>
        <small>{disclosure}</small>
        <button disabled={busy}>{action}</button>
        {form.id && <button type="button" onClick={()=>set(blankRequest)}>Cancel</button>}
        {message && <strong role="status">{message}</strong>}
      </form>
      {status && <p>{status}</p>}
      {inbox?.requests.map(item=><article key={item._id}>
        <div className="trip-row"><code>REQ-{item._id.slice(-6).toUpperCase()}</code><span>{item.proposals?.length ? 'Quote Ready' : 'Awaiting Quote'}</span></div>
        <h2>{item.title}</h2>
        {summary(item)}
        {item.proposals?.map((p,i)=><div className="traveler-quote" key={i}>
          <strong>From {p.agency}</strong>
          <h2>Agency Quote · NPR {p.total.toLocaleString('en-IN')}</h2>
          <div>Guide / Vehicle · {p.assignment}</div>
          <div>{p.inclusions}</div>
        </div>)}
        {!!item.proposals?.length && <small>Saving changes clears existing quotes.</small>}
        <footer className="trip-row"><div>Target Budget<h2>NPR {item.budget.toLocaleString('en-IN')}</h2></div>
          <button disabled={busy} onClick={()=>{
            if (!item.service) return edit(item);
            notify('');
            set(quickDraft(item));
            feed.current?.scrollTo(0,0);
          }}>Edit Plan</button>
        </footer>
      </article>)}
    </div>
  </>;
}
