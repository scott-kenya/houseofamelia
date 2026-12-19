import React, { useEffect, useRef, useState } from 'react';
import AdminPortal from './AdminPortal.jsx';
import WelcomePreview from './WelcomePreview.jsx';
import HouseGuide from './HouseGuide.jsx';
import {
  ArrowRight, ArrowUpRight, Building2, CalendarDays, Check, CheckCircle2,
  ChevronDown, Clock3, Globe2, Headphones, MapPin, Menu, MessageCircle,
  Plane, ShieldCheck, Sparkles, Users, Wifi, X, BriefcaseBusiness, House,
  Waves, Mail, Phone
} from 'lucide-react';

const WHATSAPP = '254112415949';
const ENQUIRY_ENDPOINT = import.meta.env.VITE_ENQUIRY_ENDPOINT || '';

const GA4_MEASUREMENT_ID = 'G-24LLME0GBN';

function openWhatsApp(message = 'Hello House of Amelia, I would like to enquire about a stay.') {
  if (typeof window === 'undefined') return;
  if (typeof window.gtag === 'function') window.gtag('event', 'whatsapp_click', { lead_source: 'direct_whatsapp_cta' });
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
}

// Reserve space for large photography before images arrive to reduce layout shift.
const IMAGE_WIDTH = 1600;
const IMAGE_HEIGHT = 1067;


function loadGoogleAnalytics() {
  if (typeof window === 'undefined' || window.__hoaGaLoaded) return;
  window.__hoaGaLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GA4_MEASUREMENT_ID, {
    send_page_view: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA4_MEASUREMENT_ID;
  script.id = 'hoa-google-analytics';
  document.head.appendChild(script);
}

function AnalyticsConsent() {
  const [choice, setChoice] = useState('loading');
  useEffect(() => {
    let saved = null;
    try { saved = window.localStorage.getItem('hoa-analytics-consent'); } catch {}
    if (saved === 'accepted') {
      setChoice('accepted');
      loadGoogleAnalytics();
    } else if (saved === 'rejected') {
      setChoice('rejected');
    } else {
      setChoice('undecided');
    }
  }, []);

  const choose = value => {
    try { window.localStorage.setItem('hoa-analytics-consent', value); } catch {}
    setChoice(value);
    if (value === 'accepted') loadGoogleAnalytics();
  };

  if (choice === 'loading') return null;
  return <>
    {choice === 'undecided' && <aside className="analytics-consent" aria-label="Analytics cookie preferences">
      <div className="analytics-consent-copy">
        <strong>Your privacy matters.</strong>
        <p>We use optional analytics to understand how visitors find our residences and improve the enquiry experience. You can continue to WhatsApp without accepting analytics.</p>
        <a href="/privacy-policy/">Read our privacy information</a>
      </div>
      <div className="analytics-consent-actions">
        <button type="button" className="analytics-reject" onClick={() => choose('rejected')}>Reject optional</button>
        <button type="button" className="analytics-accept" onClick={() => choose('accepted')}>Accept analytics</button>
      </div>
    </aside>}
    {choice !== 'undecided' && <button type="button" className="analytics-preferences" onClick={() => setChoice('undecided')}>Privacy choices</button>}
  </>;
}

const residences = [
  {
    id: 'gemland-2br',
    name: 'The Olive Gem Westlands',
    location: 'Westlands, Nairobi',
    type: '2-bedroom apartment',
    audience: 'Executive & corporate stays',
    image: '/assets/images/living.webp',
    description: 'A considered, fully furnished base for professionals, relocating guests and longer assignments in Nairobi.',
    features: ['Swimming pool', 'Wi-Fi', 'Smart TV', 'Washer and dryer', 'Smoke & carbon monoxide detectors', 'Housekeeping', 'Utilities'],
    stay: 'Nightly and monthly stays',
    tag: 'Nairobi collection'
  },
  {
    id: 'marquis-3br',
    name: 'The Marquis by House of Amelia',
    location: 'Nairobi, Kenya',
    type: '3-bedroom executive residence',
    audience: 'Executives, families & corporate stays',
    image: '/assets/images/marquis.webp',
    description: 'A private residence for guests seeking the ease and comfort of a furnished home for a short visit or extended stay.',
    features: ['Swimming pool', 'Dedicated office / workspace', 'Wi-Fi', 'Smart TV', 'Washer and dryer', 'Smoke & carbon monoxide detectors', 'Housekeeping', 'Utilities', 'Corporate invoicing'],
    stay: 'Nightly and monthly stays',
    tag: 'Executive residence'
  },
  {
    id: 'nyali-house',
    name: 'House of Amelia Nyali',
    location: 'Nyali, Mombasa',
    type: 'Coastal serviced residence',
    audience: 'International, leisure & extended stays',
    image: '/assets/images/Coastal Living Room Retreat.webp',
    description: 'A relaxed coastal residence in Nyali, just a 2-minute walk from the beach, with air conditioning for comfortable family holidays, business visits and extended stays.',
    features: ['Swimming pool', '2-minute walk to the beach', 'Air conditioning', 'Wi-Fi', 'Smart TV', 'Smoke & carbon monoxide detectors', 'Housekeeping', 'Utilities', 'Airport transfers on request'],
    stay: 'Nightly and monthly stays',
    tag: '2-minute walk to the beach'
  }
];


const SUPABASE_PUBLIC_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_PUBLIC_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const PUBLIC_RESIDENCE_IDS = [
  '8b97a8b4-59ff-42c8-ad3a-bab94c34909a',
  '971e4f14-75ed-4b6a-a0b3-939eec21687a',
  '67639544-d4b5-4fb6-8edd-db33f5680108'
];
async function fetchPublicResidenceRows(query) {
  if (!SUPABASE_PUBLIC_URL || !SUPABASE_PUBLIC_KEY) return [];
  const response = await fetch(`${SUPABASE_PUBLIC_URL}/rest/v1/residences?${query}`, {
    headers: { apikey: SUPABASE_PUBLIC_KEY, Authorization: `Bearer ${SUPABASE_PUBLIC_KEY}` }
  });
  if (!response.ok) throw new Error(`Public residence data request failed (${response.status})`);
  const rows = await response.json();
  return Array.isArray(rows) ? rows : [];
}

function EnquiryModal({ open, onClose, selected, corporateMode = false }) {
  const [property, setProperty] = useState(selected || 'gemland-2br');
  const [enquiryType, setEnquiryType] = useState(corporateMode ? 'corporate' : 'individual');
  const isCorporate = enquiryType === 'corporate';
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [duration, setDuration] = useState('6–12 months');
  const [purpose, setPurpose] = useState('Relocation / expatriate stay');
  const [arrival, setArrival] = useState('');
  const [guests, setGuests] = useState('1');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [rooms, setRooms] = useState('1');
  const [billing, setBilling] = useState('To be discussed');
  const [notes, setNotes] = useState('');
  useEffect(() => { if (selected) setProperty(selected); }, [selected]);
  useEffect(() => {
    if (open) {
      setEnquiryType(corporateMode ? 'corporate' : 'individual');
      setPurpose(corporateMode ? 'Corporate assignment' : 'Relocation / expatriate stay');
      setPrivacyConsent(false);
    }
  }, [corporateMode, open]);
  const dialogRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement;
    const dialog = dialogRef.current;
    const getFocusable = () => [...(dialog?.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') || [])];
    getFocusable()[0]?.focus();
    const handleKeyDown = event => {
      if (event.key === 'Escape') { onClose(); return; }
      if (event.key !== 'Tab') return;
      const items = getFocusable();
      if (!items.length) { event.preventDefault(); dialog?.focus(); return; }
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [open, onClose]);
  if (!open) return null;
  const chosen = residences.find(r => r.id === property);
  const now = new Date();
  const localToday = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const submit = e => {
    e.preventDefault();
    const campaign = new URLSearchParams(window.location.search);
    const attribution = {
      source: campaign.get('utm_source') || document.referrer || 'Direct / unknown',
      utmSource: campaign.get('utm_source') || '',
      medium: campaign.get('utm_medium') || '',
      campaign: campaign.get('utm_campaign') || '',
      content: campaign.get('utm_content') || '',
      term: campaign.get('utm_term') || ''
    };
    const lead = {
      schemaVersion: 1,
      submittedAt: new Date().toISOString(),
      audience: enquiryType,
      residenceId: property,
      residenceName: chosen?.name || property,
      destination: chosen?.location || 'Nairobi, Kenya',
      arrivalDate: arrival || 'Flexible',
      departureDate: checkOut || 'Flexible',
      stayDuration: duration,
      guests: Number(guests),
      roomsRequired: isCorporate ? Number(rooms) : 1,
      purpose,
      contact: { name, email, phone: phone || '', company: company || '' },
      billingPreference: isCorporate ? billing : '',
      requirements: notes || '',
      landingPage: window.location.href.split('?')[0],
      referrer: document.referrer || '',
      attribution,
      privacyConsent
    };
    const msg = [
      isCorporate ? 'Hello House of Amelia, I would like to request a corporate accommodation quotation.' : 'Hello House of Amelia, I would like to enquire about accommodation.',
      `Residence: ${lead.residenceName}`,
      `Destination: ${lead.destination}`,
      `Preferred arrival: ${lead.arrivalDate}`,
      `Preferred departure: ${lead.departureDate}`,
      `Purpose of stay: ${purpose}`,
      `Length of stay: ${duration}`,
      `Guests / occupants: ${guests}`,
      `Name: ${name}`,
      `Email: ${email}`,
      `Company / organisation: ${company || 'Individual booking'}`,
      ...(isCorporate ? [`Contact phone: ${phone || 'Not provided'}`, `Rooms required: ${rooms}`, `Corporate billing: ${billing}`] : []),
      `Requirements: ${notes || 'Not specified'}`,
      `Landing page: ${lead.landingPage}`,
      `Lead source: ${attribution.source}`,
      ...(attribution.medium ? [`Campaign medium: ${attribution.medium}`] : []),
      ...(attribution.campaign ? [`Campaign: ${attribution.campaign}`] : []),
      ...(attribution.content ? [`Campaign content: ${attribution.content}`] : []),
      ...(attribution.term ? [`Campaign term: ${attribution.term}`] : [])
    ];
    if (typeof window.gtag === 'function') {
      window.gtag('event', isCorporate ? 'corporate_quote_request' : 'accommodation_enquiry', {
        residence: property,
        destination: lead.destination,
        stay_duration: duration,
        purpose,
        rooms_required: isCorporate ? rooms : '1',
        lead_source: attribution.source,
        campaign_source: attribution.utmSource || undefined,
        campaign_medium: attribution.medium || undefined,
        campaign_name: attribution.campaign || undefined,
        campaign_content: attribution.content || undefined,
        campaign_term: attribution.term || undefined
      });
    }
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg.join('\n'))}`, '_blank', 'noopener,noreferrer');
    if (ENQUIRY_ENDPOINT) {
      fetch(ENQUIRY_ENDPOINT, {
        method: 'POST',
        mode: 'cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lead)
      }).then(response => {
        if (!response.ok) throw new Error('Enquiry endpoint returned an error');
      }).catch(error => {
        console.error('House of Amelia lead-capture delivery failed. WhatsApp remains available.', error);
      });
    }
    onClose();
  };
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}>
    <div ref={dialogRef} className="enquiry-modal" role="dialog" aria-modal="true" aria-labelledby="enquiry-title" tabIndex={-1}>
      <button className="modal-close" onClick={onClose} aria-label="Close enquiry"><X/></button>
      <span className="eyebrow">{isCorporate ? 'CORPORATE ACCOMMODATION' : 'HOUSE OF AMELIA · ENQUIRY'}</span>
      <h2 id="enquiry-title">{isCorporate ? 'Arrange accommodation for your team.' : 'Tell us about your stay.'}</h2>
      <p className="muted">{isCorporate ? 'Share your organisation’s requirements and we will prepare a tailored corporate quotation.' : 'Whether you are visiting Nairobi or the coast, share a few details and we will help with availability and a tailored rate.'}</p>
      <form onSubmit={submit}>
        <div className="enquiry-audience" role="group" aria-label="Enquiry type">
          <button type="button" className={isCorporate ? '' : 'active'} aria-pressed={!isCorporate} onClick={() => setEnquiryType('individual')}>Individual stay</button>
          <button type="button" className={isCorporate ? 'active' : ''} aria-pressed={isCorporate} onClick={() => setEnquiryType('corporate')}>Corporate stay</button>
        </div>
        <label>{isCorporate ? "Preferred residence / location" : "Preferred residence"}<select value={property} onChange={e=>setProperty(e.target.value)}>{residences.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
        <label>{isCorporate ? "Purpose of assignment" : "Purpose of stay"}<select value={purpose} onChange={e=>setPurpose(e.target.value)}><option>Corporate assignment</option><option>Relocation / expatriate stay</option><option>Remote work / digital nomad</option><option>Family / personal stay</option><option>Leisure / holiday</option><option>Other</option></select></label>
        <div className="form-grid enquiry-dates-grid">
          <label>Arrival date<input type="date" min={localToday} value={arrival} onChange={e=>{setArrival(e.target.value); if (checkOut && e.target.value >= checkOut) setCheckOut('')}}/></label><label>Departure date<input type="date" min={arrival || localToday} value={checkOut} onChange={e=>setCheckOut(e.target.value)}/></label>
          <label>Expected stay<select value={duration} onChange={e=>setDuration(e.target.value)}><option>1–3 nights</option><option>4–7 nights</option><option>1–4 weeks</option><option>1–3 months</option><option>3–6 months</option><option>6–12 months</option><option>12 months or more</option><option>Flexible / not sure</option></select></label>
        </div>
        <div className="form-grid">
          <label>{isCorporate ? "Employees / occupants" : "Number of guests"}<select value={guests} onChange={e=>setGuests(e.target.value)}>{[1,2,3,4,5,6,7,8].map(n=><option key={n}>{n}</option>)}</select></label>
          <label>Your name<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Full name"/></label>
        </div>
        <div className="form-grid">
          <label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com"/></label>
          <label>{isCorporate ? "Company / organisation" : "Company (optional)"}<input value={company} onChange={e=>setCompany(e.target.value)} placeholder="Organisation" required={isCorporate}/></label>
        </div>
        {isCorporate && <div className="form-grid">
          <label>Contact phone<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+254…"/></label>
          <label>Number of rooms<select value={rooms} onChange={e=>setRooms(e.target.value)}>{[1,2,3,4,5,6,7,8,9,10].map(n=><option key={n}>{n}</option>)}</select></label>
          <label>Corporate billing<select value={billing} onChange={e=>setBilling(e.target.value)}><option>To be discussed</option><option>Company invoice required</option><option>Direct payment by employer</option><option>Guest pays; company reimburses</option></select></label>
        </div>}
        <label>{isCorporate ? "Assignment details / special requirements" : "Anything we should know?"}<textarea rows="3" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Dates, room mix, invoicing, airport transfer, housekeeping needs…"/></label>
        <label className="enquiry-consent"><input type="checkbox" required checked={privacyConsent} onChange={e => setPrivacyConsent(e.target.checked)}/><span>I agree that House of Amelia may use these details to respond to my enquiry. <a href="/privacy-policy/" target="_blank" rel="noreferrer">Privacy information</a>.</span></label>
        <div className="enquiry-actions"><button className="button button-dark button-wide" type="submit">{isCorporate ? "Request corporate quotation" : "Continue with enquiry"} <ArrowUpRight size={17}/></button><button className="enquiry-whatsapp" type="button" onClick={()=>openWhatsApp(isCorporate ? "Hello House of Amelia, I would like to discuss a corporate accommodation requirement." : "Hello House of Amelia, I would like to enquire about a stay.")}><MessageCircle size={15}/> WhatsApp instead</button></div>
        <p className="form-note">No payment is taken and no booking is confirmed by this form. We will continue in WhatsApp to confirm availability and rates.{ENQUIRY_ENDPOINT ? ' Your enquiry details will also be sent to our enquiry system.' : ''}</p>
      </form>
    </div>
  </div>;
}

function Header({onEnquire}) {
  const [scrolled,setScrolled]=useState(false),[menu,setMenu]=useState(false);
  useEffect(()=>{const fn=()=>setScrolled(window.scrollY>24);window.addEventListener('scroll',fn);fn();return()=>window.removeEventListener('scroll',fn)},[]);
  useEffect(()=>{if(!menu)return;const closeOnEscape=e=>e.key==='Escape'&&setMenu(false);window.addEventListener('keydown',closeOnEscape);return()=>window.removeEventListener('keydown',closeOnEscape)},[menu]);
  const links=[['Residences','/#residences'],['Corporate & International','/corporate-accommodation-nairobi/'],['Long stays','/long-term-serviced-apartments-nairobi/'],['Locations','/#locations'],['About','/#about']];
  return <header className={`site-header ${scrolled?'scrolled':''}`}>
    <a className="brand" href="/" aria-label="House of Amelia home"><img className="brand-logo" src="/assets/hoa-logo.png" alt="House of Amelia logo" width="43" height="43" decoding="async"/><span>HOUSE <i>of</i> AMELIA</span><small>PREMIUM SERVICED RESIDENCES</small></a>
    <nav aria-label="Primary navigation" id="primary-navigation" className={menu?'nav-open':''}>{links.map(([t,h])=><a key={h} href={h} onClick={()=>setMenu(false)}>{t}</a>)}<button className="mobile-enquire" onClick={()=>{setMenu(false);onEnquire()}}>Enquire now <ArrowUpRight size={15}/></button><button className="mobile-whatsapp" onClick={()=>{setMenu(false);openWhatsApp()}}><MessageCircle size={15}/> WhatsApp us</button></nav>
    <button className="header-cta" onClick={onEnquire}>Enquire now <ArrowUpRight size={15}/></button>
    <button type="button" className="menu-toggle" aria-label={menu?'Close navigation':'Open navigation'} aria-expanded={menu} aria-controls="primary-navigation" onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
  </header>
}


const seoPages = {
  '/serviced-apartments-nairobi/': {
    title: 'Serviced Apartments in Nairobi | House of Amelia',
    description: 'Premium furnished serviced apartments in Nairobi for executives, expatriates and corporate travellers. Enquire about monthly and six-month-plus stays.',
    eyebrow: 'NAIROBI RESIDENCE COLLECTION', heading: <>Serviced apartments in <em>Nairobi.</em></>,
    intro: 'Find a furnished home in Nairobi for a business trip, relocation, family visit or longer assignment. House of Amelia offers professionally supported residences with flexible nightly and monthly arrangements.',
    sections: [
      ['A furnished base for work and everyday life', 'Our Nairobi residences are designed for guests who want more room and independence than a conventional hotel stay. Enjoy a private living space, Wi-Fi, Smart TV, swimming pool access and practical support during your stay.'],
      ['Choose the right Nairobi residence', 'The Olive Gem Residence is a two-bedroom apartment suited to professionals and extended stays. The Marquis by House of Amelia is a private three-bedroom executive residence with a dedicated office and workspace.'],
      ['Flexible stays, clear arrangements', 'Whether you need a few nights or several months, enquire for current availability and a rate based on your dates and length of stay. Housekeeping, utilities and corporate invoicing can be discussed as part of your accommodation arrangement.']
    ],
    faqs: [['Do you offer monthly serviced apartments in Nairobi?', 'Yes. We consider monthly and longer-term stays, including arrangements of several months or a year and beyond. Contact us for a tailored quotation.'], ['Which areas are your Nairobi apartments in?', 'Our current Nairobi collection includes The Olive Gem Residence in Westlands and The Marquis by House of Amelia in the Kileleshwa/Riverside area.'], ['Can companies book accommodation for staff?', 'Yes. We welcome enquiries from organisations arranging accommodation for employees, consultants, project teams and visiting executives.']]
  },
  '/executive-serviced-apartments-nairobi/': {
    title: 'Executive Serviced Apartments in Nairobi | House of Amelia',
    description: 'Furnished executive apartments in Nairobi for expatriates, consultants and senior professionals. Ask about monthly and six-month-plus accommodation.',
    eyebrow: 'EXECUTIVE LIVING IN NAIROBI', heading: <>A more considered stay for <em>executives.</em></>,
    intro: 'When work brings you to Nairobi, your accommodation should support the way you live and work. House of Amelia offers furnished executive residences for short visits, relocations and extended professional assignments.',
    sections: [
      ['Space to work, rest and settle in', 'The Marquis by House of Amelia offers a dedicated office/workspace alongside the comfort of a private three-bedroom residence. The Olive Gem Residence in Westlands provides a two-bedroom furnished option for professionals seeking a practical Nairobi base.'],
      ['Professional support for extended visits', 'Wi-Fi, Smart TV, housekeeping and utilities help make everyday living straightforward. Washer and dryer facilities are available at both Nairobi residences. Corporate invoicing can be arranged for eligible bookings.'],
      ['A flexible alternative to a hotel', 'Choose nightly or monthly accommodation, with longer arrangements considered around your assignment. Share your dates, preferred residence and requirements so the team can prepare a suitable quotation.']
    ],
    faqs: [['Is there a workspace in every apartment?', 'The Marquis has a dedicated office/workspace. Please enquire about the layout and working arrangements at The Olive Gem before booking.'], ['Do you accommodate expatriates relocating to Nairobi?', 'Yes. Our furnished residences can provide a temporary home while individuals and families settle into Nairobi.'], ['Can I request a monthly executive rate?', 'Yes. Monthly and longer-stay quotations are available on enquiry and depend on the residence, dates and length of stay.']]
  },
  '/furnished-apartments-kileleshwa/': {
    title: 'Furnished Apartments in Kileleshwa, Nairobi | House of Amelia',
    description: 'Explore furnished executive apartments in Kileleshwa, Nairobi, including The Olive Gem and The Marquis. Enquire about monthly and six-month-plus stays.',
    eyebrow: 'KILELESHWA · NAIROBI', heading: <>Furnished apartments in <em>Kileleshwa.</em></>,
    intro: 'Looking for a furnished apartment in Kileleshwa for a work assignment, relocation or extended visit? House of Amelia offers two distinct Nairobi residences with flexible nightly and monthly stay options.',
    sections: [
      ['The Olive Gem Residence', 'A two-bedroom furnished apartment for professionals, relocating guests and longer assignments. Amenities include swimming pool access, Wi-Fi, Smart TV, washer and dryer, housekeeping and utilities.'],
      ['The Marquis by House of Amelia', 'A private three-bedroom executive residence for guests who value additional space. A dedicated office/workspace makes it a strong option for guests who need room to work as well as relax.'],
      ['Enquire about dates and monthly rates', 'Rates vary by property, season, availability and duration. Contact House of Amelia with your intended arrival date, number of guests and expected length of stay for a tailored quotation.']
    ],
    faqs: [['Are the Kileleshwa apartments fully furnished?', 'Yes. Both Nairobi residences are presented as furnished accommodation with living spaces and practical amenities for everyday stays.'], ['Do the apartments have laundry facilities?', 'Washer and dryer facilities are available at both The Olive Gem Residence and The Marquis.'], ['Can I stay for six months?', 'Longer stays are welcome for enquiry. Share your intended dates and duration to discuss availability and terms.']]
  },
  '/corporate-accommodation-nairobi/': {
    title: 'Corporate Accommodation in Nairobi | House of Amelia',
    description: 'Furnished corporate accommodation in Nairobi for employee relocations, consultants, project teams and visiting executives. Ask about monthly and six-month-plus placements and tailored corporate quotations.',
    eyebrow: 'CORPORATE · INTERNATIONAL · RELOCATION', heading: <>A professional home for <em>business in Kenya.</em></>,
    intro: 'House of Amelia provides professionally managed furnished residences for companies, international organisations, consultants, executives and professionals relocating or working in Kenya. We make it easier to arrange accommodation that feels like a home while supporting the practical needs of business travel and longer assignments.',
    corporate: true,
    sections: [
      ['For companies and HR teams', 'Arrange accommodation for relocating employees, visiting executives, consultants, project staff and international team members. Share your dates, location preference, number of occupants and expected duration, and we can recommend the most suitable residence.'],
      ['For international organisations', 'Our residences provide a practical base for visiting personnel, consultants and professionals working on assignments in Kenya. We welcome enquiries from organisations that need comfortable, furnished accommodation without committing to a conventional hotel stay.'],
      ['For relocation and international assignments', 'A new role or assignment often takes time to settle. A furnished House of Amelia residence gives guests space to live, work and establish a routine while they arrange longer-term housing, family needs and life in Kenya.'],
      ['Flexible corporate arrangements', 'We consider short, medium and extended stays, including monthly and longer placements. Corporate rates are available on request, and eligible bookings can be discussed around company invoicing and billing requirements.'],
      ['A straightforward professional process', 'Tell us what you need. We confirm availability, discuss the residence and duration, prepare a tailored quotation, and coordinate the next steps for your arrival. There is no payment or booking commitment through the enquiry form.']
    ],
    faqs: [
      ['Which residences can companies enquire about?', 'Our Nairobi collection currently includes The Olive Gem Residence, a two-bedroom furnished apartment, and The Marquis by House of Amelia, a three-bedroom executive residence with a dedicated office or workspace.'],
      ['Can a company pay for an employee or consultant?', 'Corporate booking and invoicing arrangements can be discussed for eligible reservations. Include your organisation and billing requirements in the enquiry so we can advise on the available arrangement.'],
      ['Can you accommodate visiting teams?', 'Yes. Organisations can enquire about accommodation for employees, consultants, project teams and visiting executives. Where multiple rooms or residences are required, include the number of occupants and rooms in your enquiry.'],
      ['Do you offer corporate rates?', 'Corporate rates are available on request and depend on the residence, dates, occupancy and length of stay. We will prepare a quotation based on your requirements.'],
      ['Can you help with relocation accommodation?', 'Yes. Our furnished residences can provide a temporary home while professionals and families settle into Nairobi and make longer-term arrangements.'],
      ['Are you an approved accommodation supplier?', 'Please contact us to discuss your organisation’s requirements and any supplier onboarding process. An enquiry does not mean House of Amelia is already an approved supplier.']
    ]
  },
  '/long-term-serviced-apartments-nairobi/': {
    title: 'Long-Term Serviced Apartments in Nairobi | House of Amelia',
    description: 'Furnished long-term apartments in Nairobi for relocations and work assignments of six months or longer. Ask about monthly rates, availability and tailored extended-stay arrangements.',
    eyebrow: 'MONTHLY & EXTENDED STAYS', heading: <>Stay longer. Feel <em>at home.</em></>,
    intro: 'For a new role, a relocation or a project that lasts beyond a few weeks, a furnished serviced apartment can offer the privacy and everyday comfort of home. House of Amelia considers monthly stays and longer arrangements in Nairobi.',
    sections: [
      ['A home for the length of your assignment', 'Our Nairobi residences are suited to guests who need a furnished base for one month, several months or longer. Availability and terms depend on the chosen residence and dates.'],
      ['Everyday essentials included in the experience', 'Both Nairobi residences have Wi-Fi, Smart TV, swimming pool access, washer and dryer, smoke and carbon monoxide detectors, housekeeping and utilities as part of the accommodation arrangement. Confirm the precise inclusions and terms in your quotation.'],
      ['Monthly rates tailored to your stay', 'Long-stay pricing depends on the property, dates, occupancy and duration. Tell us how long you expect to stay and whether you need corporate invoicing so we can prepare the right proposal.']
    ],
    faqs: [['What is the minimum long-stay period?', 'We consider stays from one month and can discuss longer arrangements. Confirm the available dates and terms with our team.'], ['Can I book for 12 months or more?', 'Longer-term enquiries are welcome and are assessed based on the residence, availability and agreed terms.'], ['Are utilities and housekeeping included?', 'Utilities and housekeeping are offered services. The exact inclusions and frequency should be confirmed in your individual quotation.']]
  },
  '/serviced-apartments-nyali/': {
    title: 'Serviced Apartments in Nyali, Mombasa | House of Amelia',
    description: 'Discover a furnished coastal residence in Nyali, Mombasa, just two minutes from the beach. Enquire about monthly and extended stays, availability and tailored rates.',
    eyebrow: 'HOUSE OF AMELIA · NYALI', heading: <>A coastal stay in <em>Nyali.</em></>,
    intro: 'Discover a furnished coastal residence in Nyali, Mombasa, just a two-minute walk from the beach. House of Amelia Nyali is suited to family holidays, business visits and guests looking for a longer stay by the coast.',
    sections: [
      ['Two minutes from the beach', 'Enjoy the convenience of being just a two-minute walk from the beach, with swimming pool access and air conditioning at the residence.'],
      ['Comfort for short and extended stays', 'The residence includes Wi-Fi, Smart TV, smoke and carbon monoxide detectors, housekeeping and utilities. Airport transfers can be arranged on request. Confirm the details and inclusions for your dates when enquiring.'],
      ['Your Mombasa stay, arranged around you', 'Whether you are visiting for a few nights or considering a monthly stay, contact us with your dates, number of guests and requirements for current availability and a tailored rate.']
    ],
    faqs: [['How far is House of Amelia Nyali from the beach?', 'The residence is just a two-minute walk from the beach.'], ['Does the Nyali residence have a swimming pool?', 'Yes, swimming pool access is available.'], ['Can I book a monthly stay in Nyali?', 'Yes. Monthly and longer-stay enquiries are welcome, subject to availability and agreed terms.']]
  }
};

function SeoLandingPage({ page, onEnquire }) {
  useEffect(() => {
    document.title = page.title;
    const setMeta = (name, content, property = false) => {
      const selector = property ? `meta[property="${name}"]` : `meta[name="${name}"]`;
      let node = document.head.querySelector(selector);
      if (!node) { node = document.createElement('meta'); node.setAttribute(property ? 'property' : 'name', name); document.head.appendChild(node); }
      node.setAttribute('content', content);
    };
    setMeta('description', page.description);
    setMeta('og:title', page.title, true);
    setMeta('og:description', page.description, true);
    const canonical = document.head.querySelector('link[rel="canonical"]');
    if (canonical) canonical.href = `https://www.houseofamelia.co.ke${window.location.pathname}`;
    const pageUrl = `https://www.houseofamelia.co.ke${window.location.pathname}`;
    const schema = [
      { '@context':'https://schema.org', '@type':page.corporate ? 'WebPage' : 'CollectionPage', name:page.title, description:page.description, url:pageUrl, isPartOf:{'@type':'WebSite',name:'House of Amelia',url:'https://www.houseofamelia.co.ke/'} },
      { '@context':'https://schema.org', '@type':'BreadcrumbList', itemListElement:[
        {'@type':'ListItem',position:1,name:'Home',item:'https://www.houseofamelia.co.ke/'},
        {'@type':'ListItem',position:2,name:page.corporate ? 'Corporate accommodation' : (window.location.pathname.includes('nyali') ? 'Nyali, Mombasa' : 'Nairobi'),item:'https://www.houseofamelia.co.ke' + (page.corporate ? '/corporate-accommodation-nairobi/' : (window.location.pathname.includes('nyali') ? '/serviced-apartments-nyali/' : '/serviced-apartments-nairobi/'))},
        {'@type':'ListItem',position:3,name:page.title,item:pageUrl}
      ]},
      { '@context':'https://schema.org', '@type':'FAQPage', mainEntity:page.faqs.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}})) }
    ];
    let script = document.getElementById('seo-page-schema');
    if (!script) { script = document.createElement('script'); script.id = 'seo-page-schema'; script.type = 'application/ld+json'; document.head.appendChild(script); }
    script.textContent = JSON.stringify(schema);
    return () => { document.title = 'House of Amelia | Luxury Serviced Apartments in Nairobi & Nyali, Mombasa'; };
  }, [page]);
  return <div id="top"><Header onEnquire={() => onEnquire(undefined, Boolean(page.corporate))}/><main className={`seo-page ${page.corporate ? "corporate-landing" : ""}`}>
    <section className="seo-hero"><div className="seo-hero-inner"><span className="eyebrow">{page.eyebrow}</span><h1>{page.heading}</h1><p>{page.intro}</p><div className="hero-actions"><button className="button button-gold" onClick={() => onEnquire(undefined, Boolean(page.corporate))}>{page.corporate ? 'Request a corporate quotation' : 'Enquire about a stay'} <ArrowUpRight size={17}/></button><a className="text-link light" href="/">Explore House of Amelia <ArrowRight size={15}/></a></div></div></section>
    <section className={`seo-content section-pad ${page.corporate ? 'corporate-sales-content' : ''}`}>
      <div className="seo-content-intro">
        <span className="eyebrow">{page.corporate ? 'A PROFESSIONAL ACCOMMODATION PARTNER' : 'EXECUTIVE LIVING. EXCEPTIONAL STAYS.'}</span>
        <h2>{page.corporate ? <>Accommodation that works for <em>your organisation.</em></> : <>Find the right space<br/><em>for your next chapter.</em></>}</h2>
        <p>{page.corporate ? 'Whether you are placing one executive or coordinating accommodation for a wider team, we make the process straightforward: understand the requirement, recommend the right residence, confirm availability and prepare a tailored quotation.' : ''}</p>
      </div>
      {page.corporate && <div className="corporate-benefit-grid">
        <article><Building2/><h3>Built for business</h3><p>Furnished residences with space to work, live and host a longer assignment comfortably.</p></article>
        <article><CalendarDays/><h3>Flexible terms</h3><p>Short, medium and extended stays, with monthly and longer arrangements considered.</p></article>
        <article><BriefcaseBusiness/><h3>Corporate billing</h3><p>Eligible company bookings can discuss invoicing and billing requirements during the quotation process.</p></article>
        <article><Headphones/><h3>Responsive support</h3><p>A direct enquiry process and local hospitality support from planning through arrival.</p></article>
      </div>}
      <div className={page.corporate ? 'corporate-sales-sections' : ''}>
        {page.sections.map(([heading, body]) => <article className="seo-copy-block" key={heading}><h2>{heading}</h2><p>{body}</p></article>)}
      </div>
    </section>
    {page.corporate && <section className="corporate-enquiry section-pad">
      <div className="corporate-enquiry-heading"><span className="eyebrow">REQUEST A CORPORATE QUOTATION</span><h2>Accommodation that is<br/><em>easy to arrange.</em></h2><p>Give us the essentials and we will recommend suitable accommodation, confirm availability and prepare a quotation for your traveller, employee or team.</p><button className="button button-dark" onClick={() => onEnquire(undefined,true)}>Request corporate quotation <ArrowUpRight size={17}/></button></div>
      <div className="corporate-enquiry-details">
        <article><Building2/><h3>Who we work with</h3><p>Companies, HR teams, NGOs, international organisations, relocation professionals and project managers.</p></article>
        <article><Users/><h3>Who the stays are for</h3><p>Employees on assignment, consultants, visiting executives, project personnel and relocating staff.</p></article>
        <article><CalendarDays/><h3>What to include</h3><p>Organisation, preferred location, number of occupants, arrival date, expected duration and any invoicing requirements.</p></article>
        <div className="corporate-process"><span><b>01</b>Tell us the requirement</span><span><b>02</b>Receive suitable options</span><span><b>03</b>Confirm the arrangement</span></div>
      </div>
    </section>}
    <section className="seo-properties section-pad"><span className="eyebrow">THE HOUSE OF AMELIA COLLECTION</span><h2>Explore our <em>residences.</em></h2><div className="seo-property-grid">
      {residences.map(r => <article key={r.id}><img src={r.image} alt={r.name} loading="lazy" decoding="async"/><div><span className="location"><MapPin size={13}/>{r.location}</span><h3>{r.name}</h3><p>{r.description}</p><p className="seo-nightly-rate"><strong>Monthly & extended-stay rates</strong><span>Tailored quotation on request</span></p><button className="text-link" onClick={() => onEnquire(r.id)}>Enquire about this residence <ArrowRight size={14}/></button></div></article>)}
    </div></section>
    <section className="seo-related section-pad"><span className="eyebrow">EXPLORE MORE</span><h2>More ways to <em>stay with us.</em></h2><div><a href="/serviced-apartments-nairobi/">Serviced apartments in Nairobi <ArrowUpRight size={14}/></a><a href="/executive-serviced-apartments-nairobi/">Executive serviced apartments <ArrowUpRight size={14}/></a><a href="/furnished-apartments-kileleshwa/">Furnished apartments in Kileleshwa <ArrowUpRight size={14}/></a><a href="/corporate-accommodation-nairobi/">Corporate accommodation <ArrowUpRight size={14}/></a><a href="/long-term-serviced-apartments-nairobi/">Long-term stays in Nairobi <ArrowUpRight size={14}/></a><a href="/serviced-apartments-nyali/">Serviced apartments in Nyali <ArrowUpRight size={14}/></a></div></section>
    <section className="seo-faq section-pad"><span className="eyebrow">GOOD TO KNOW</span><h2>Frequently asked <em>questions.</em></h2>{page.faqs.map(([q,a]) => <details key={q}><summary>{q}<ChevronDown size={17}/></summary><p>{a}</p></details>)}</section>
    <section className="seo-cta"><span className="eyebrow">{page.corporate ? 'CORPORATE ACCOMMODATION' : 'LET’S PLAN YOUR STAY'}</span><h2>{page.corporate ? <>Ready to arrange <em>accommodation?</em></> : <>Tell us what you <em>need.</em></>}</h2><p>{page.corporate ? 'Send your organisation’s requirements and let us prepare a tailored quotation for the right residence and stay duration.' : 'Share your dates and requirements. We’ll help you explore availability and a suitable rate.'}</p><button className="button button-gold" onClick={() => onEnquire(undefined, Boolean(page.corporate))}>{page.corporate ? 'Request corporate quotation' : 'Make an enquiry'} <ArrowUpRight size={17}/></button></section>
  </main><footer className="footer"><div className="footer-bottom"><a href="/">House of Amelia</a><span>NAIROBI · MOMBASA · KENYA</span></div></footer></div>;
}


const residencePages = {
  '/residences/gemland-executive-residence/': {
    id:'gemland-2br', title:'The Olive Gem Residence', seoTitle:'The Olive Gem Residence | Furnished Residence in Westlands, Nairobi | House of Amelia', seoDescription:'A furnished two-bedroom residence in Westlands, Nairobi for professionals, corporate stays and relocation. Ask about monthly and six-month-plus arrangements.', subtitle:'A furnished two-bedroom residence in Westlands, Nairobi.', location:'Westlands, Nairobi',
    facts:[['Bedrooms','2'],['Residence type','Furnished residence'],['Location','Westlands, Nairobi'],['Stay options','Short, monthly & extended stays']],
    intro:'A fully furnished two-bedroom apartment for professionals, relocating guests, couples and families seeking a comfortable Nairobi base for a short visit or an extended assignment.',
    images:[['/assets/images/living.webp','Living area'],['/assets/images/bedroom2.webp','Bedroom'],['/assets/images/kitchen.webp','Kitchen'],['/assets/images/pool.webp','Swimming pool'],['/assets/images/dinning.webp','Dining area']],
    images:[['/assets/images/Sittingroom.webp','Living area'],['/assets/images/MasterBedroom.webp','Bedroom'],['/assets/images/Diningroom.webp','Kitchen'],['/assets/images/HOA_Pool.webp','Swimming pool'],['/assets/images/Office space.webp','Dining area']],
    features:['Two-bedroom furnished apartment','Swimming pool access','Wi-Fi and Smart TV','Washer and dryer','Smoke and carbon monoxide detectors','Housekeeping and utilities'],
    note:'Monthly and corporate rates are available on request. Confirm exact inclusions and availability for your dates.'
  },
  '/residences/the-marquis/': {
    id:'marquis-3br', title:'The Marquis by House of Amelia', seoTitle:'The Marquis | Executive Residence in Nairobi | House of Amelia', seoDescription:'A three-bedroom furnished executive residence in Nairobi with a dedicated workspace, suited to corporate assignments and extended stays. Enquire for tailored rates.', subtitle:'A three-bedroom executive residence with a dedicated workspace.', location:'Nairobi, Kenya',
    facts:[['Bedrooms','3'],['Residence type','Executive residence'],['Location','Nairobi, Kenya'],['Workspace','Dedicated office / workspace']],
    intro:'A spacious three-bedroom executive residence designed for guests who value privacy, room to settle in and a dedicated office or workspace for working while in Nairobi.',
    images:[['/assets/images/marquis.webp','Living area'],['/assets/images/Pool.webp','Swimming pool'],['/assets/images/Golf.webp','Rooftop garden'],['/assets/images/Playground.webp','Children’s playground'],['/assets/images/Games%20Lounge.webp','Building games lounge'],['/assets/images/Gym.webp','Building fitness centre'],['/assets/images/movietheatre.webp','Building cinema']],
    features:['Three-bedroom executive residence','Dedicated office / workspace','Swimming pool access','Wi-Fi and Smart TV','Washer and dryer','Housekeeping, utilities and corporate invoicing'],
    note:'Monthly and corporate rates are available on request. Confirm exact inclusions and availability for your dates.'
  },
  '/residences/house-of-amelia-nyali/': {
    id:'nyali-house', title:'House of Amelia Nyali', seoTitle:'House of Amelia Nyali | Furnished Residence in Mombasa', seoDescription:'A furnished coastal residence in Nyali, Mombasa, a two-minute walk from the beach. Enquire about monthly and extended stays and tailored rates.', subtitle:'A furnished coastal residence, just a two-minute walk from the beach.', location:'Nyali, Mombasa',
    facts:[['Destination','Nyali, Mombasa'],['Setting','Coastal residence'],['Beach','2-minute walk'],['Stay options','Short, monthly & extended stays']],
    intro:'A furnished coastal residence for family holidays, business visits and longer stays in Mombasa. Enjoy the convenience of being just a two-minute walk from the beach.',
    images: [
  ['/assets/images/Coastal Living Room Retreat.webp', 'Balcony'],
  ['/assets/images/Tropical Accents.webp', 'Bedroom'],
  ['/assets/images/Living Roome.webp', 'Kitchen'],
  ['/assets/images/Warm Shelves.webp', 'Swimming pool'],
  ['/assets/images/journal-nyali.jpg', 'Nyali coastline']
],
    features:['Just a two-minute walk to the beach','Swimming pool access','Air conditioning','Wi-Fi and Smart TV','Smoke and carbon monoxide detectors','Housekeeping, utilities and airport transfers on request'],
    note:'Monthly and longer-stay rates are available on request. Confirm exact inclusions and availability for your dates.'
  }
};

function ResidenceDetailPage({page: initialPage,onEnquire}) {
  const [page, setPage] = useState(initialPage);
  const [galleryImages, setGalleryImages] = useState(initialPage.images);

  useEffect(() => {
    let cancelled = false;
    fetchPublicResidenceRows(`select=id,name,slug,location,description,is_active&id=eq.${initialPage.id}&limit=1`)
      .then(rows => {
        if (cancelled || !rows.length) return;
        const row = rows[0];
        setPage(current => ({
          ...current,
          title: row.name || current.title,
          location: row.location || current.location,
          intro: row.description || current.intro,
          seoTitle: row.name ? `${row.name} | Furnished Residence | House of Amelia` : current.seoTitle,
          seoDescription: row.description || current.seoDescription,
          subtitle: row.description || current.subtitle,
          isActive: row.is_active !== false,
          slug: row.slug || ''
        }));
      })
      .catch(error => console.warn('House of Amelia residence details:', error));
    return () => { cancelled = true; };
  }, [initialPage.id]);

  useEffect(() => {
    let cancelled = false;
    const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
    const residenceIds = {
      'gemland-2br': '8b97a8b4-59ff-42c8-ad3a-bab94c34909a',
      'nyali-house': '971e4f14-75ed-4b6a-a0b3-939eec21687a',
      'marquis-3br': '67639544-d4b5-4fb6-8edd-db33f5680108'
    };
    const residenceId = residenceIds[page.id];
    setGalleryImages(page.images);
    if (!supabaseUrl || !anonKey || !residenceId) return () => { cancelled = true; };

    fetch(`${supabaseUrl}/rest/v1/residence_images?select=storage_path,alt_text,sort_order,created_at&residence_id=eq.${residenceId}&is_published=eq.true&order=sort_order.asc,created_at.asc`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` }
    })
      .then(response => {
        if (!response.ok) throw new Error('Published residence gallery could not be loaded');
        return response.json();
      })
      .then(rows => {
        if (cancelled || !Array.isArray(rows)) return;
        const publishedImages = rows
          .filter(row => row && typeof row.storage_path === 'string' && row.storage_path.trim())
          .map(row => [
            `${supabaseUrl}/storage/v1/object/public/residence-images/${row.storage_path.split('/').map(encodeURIComponent).join('/')}`,
            (row.alt_text || '').trim() || 'Residence photograph'
          ]);
        setGalleryImages([...page.images, ...publishedImages]);
      })
      .catch(error => console.warn('House of Amelia published gallery:', error));
    return () => { cancelled = true; };
  }, [page]);

  useEffect(()=>{
    const base='https://www.houseofamelia.co.ke';
    const url=base+window.location.pathname;
    const title=page.seoTitle || (page.title+' | Furnished Extended-Stay Residence | House of Amelia');
    const desc=page.seoDescription || ('Explore '+page.title+' in '+page.location+'. '+page.intro+' Monthly and extended-stay quotations available on request.');
    document.title=title;
    const setMeta=(selector,attribute,value)=>{
      let node=document.head.querySelector(selector);
      if(!node){node=document.createElement('meta');const parts=selector.match(/\[(name|property)=["']([^"']+)["']\]/);if(parts)node.setAttribute(parts[1],parts[2]);document.head.appendChild(node);}
      node.setAttribute('content',value);
    };
    setMeta('meta[name="description"]','name',desc);
    setMeta('meta[property="og:type"]','property','website');
    setMeta('meta[property="og:title"]','property',title);
    setMeta('meta[property="og:description"]','property',desc);
    setMeta('meta[property="og:url"]','property',url);
    setMeta('meta[property="og:image"]','property',base+galleryImages[0][0]);
    setMeta('meta[name="twitter:card"]','name','summary_large_image');
    setMeta('meta[name="twitter:title"]','name',title);
    setMeta('meta[name="twitter:description"]','name',desc);
    const canonical=document.head.querySelector('link[rel="canonical"]');
    if(canonical)canonical.href=url;
    const locality=page.location.includes('Mombasa')?'Mombasa':'Nairobi';
    const schema=[
      {'@context':'https://schema.org','@type':'LodgingBusiness','name':page.title,'description':desc,'url':url,'image':galleryImages.map(item=>item[0].startsWith('http') ? item[0] : base+item[0]),'telephone':'+254112415949','address':{'@type':'PostalAddress','addressLocality':locality,'addressCountry':'KE'},'amenityFeature':page.features.map(name=>({'@type':'LocationFeatureSpecification','name':name,'value':true}))},
      {'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'Home','item':base+'/'},{'@type':'ListItem','position':2,'name':'Residences','item':base+'/#residences'},{'@type':'ListItem','position':3,'name':page.title,'item':url}]}
    ];
    let script=document.getElementById('residence-page-schema');
    if(!script){script=document.createElement('script');script.id='residence-page-schema';script.type='application/ld+json';document.head.appendChild(script);}
    script.textContent=JSON.stringify(schema);
    return ()=>{const node=document.getElementById('residence-page-schema');if(node)node.remove();};
  },[page,galleryImages]);
  return <div id="top"><Header onEnquire={()=>onEnquire(page.id)}/><main className="residence-detail">
    <section className="detail-hero"><div><span className="eyebrow">HOUSE OF AMELIA RESIDENCE COLLECTION</span><span className="location"><MapPin size={14}/>{page.location}</span><h1>{page.title}</h1><p>{page.subtitle}</p><div className="detail-price"><span>Monthly & extended-stay rates</span><strong>Quotation on request</strong><small>Tailored to your dates, occupancy and length of stay</small></div><button className="button button-gold" onClick={()=>onEnquire(page.id)}>Enquire about this residence <ArrowUpRight size={16}/></button></div><img src={galleryImages[0][0]} alt={`${page.title} – ${galleryImages[0][1]}`} width={IMAGE_WIDTH} height={IMAGE_HEIGHT} sizes="(max-width: 900px) 100vw, 55vw" fetchPriority="high" loading="eager" decoding="async"/></section>
    <section className="detail-facts section-pad" aria-label="Residence at a glance">{page.facts.map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</section>
    <section className="detail-gallery section-pad"><div className="section-heading"><div><span className="eyebrow">A CLOSER LOOK</span><h2>Explore the <em>residence.</em></h2></div><p>We are committed to ensuring your stay is comfortable and meets all of your needs.</p></div>{page.galleryNote&&<p className="gallery-verification-note"><strong>Photography note</strong>{page.galleryNote}</p>}<div className="detail-gallery-grid">{galleryImages.filter(item=>Array.isArray(item)&&typeof item[0]==="string"&&item[0].trim()).map(([src,label])=><figure key={src}><img src={src} alt={`${page.title} – ${label||"Residence photograph"}`} width={IMAGE_WIDTH} height={IMAGE_HEIGHT} sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 33vw" loading="lazy" decoding="async"/><figcaption>{label}</figcaption></figure>)}</div></section>
    <section className="detail-information section-pad"><div><span className="eyebrow">THE DETAILS</span><h2>Comfort for the way<br/><em>you stay.</em></h2><p>{page.intro}</p><ul>{page.features.map(f=><li key={f}><Check size={15}/>{f}</li>)}</ul><p className="detail-note">{page.note}</p></div><aside><span className="eyebrow">PLAN YOUR STAY</span><h3>{page.title}</h3><p>Share your dates, number of guests and expected length of stay. We will confirm availability and provide a tailored quotation.</p><div className="detail-aside-rate">Monthly and extended-stay rates <strong>on request</strong></div><p className="detail-booking-note"><strong>Booking confirmation</strong>Availability, final rates, inclusions and facility access are confirmed directly with House of Amelia before a booking is accepted.</p><button className="button button-dark button-wide" onClick={()=>onEnquire(page.id)}>Check availability <ArrowUpRight size={16}/></button><a href="/#residences" className="text-link">Explore all residences <ArrowRight size={15}/></a></aside></section>
    <section className="detail-more"><span className="eyebrow">MORE FROM HOUSE OF AMELIA</span><h2>Explore our other <em>residences.</em></h2><div><a href="/residences/gemland-executive-residence/">The Olive Gem Residence <ArrowUpRight size={15}/></a><a href="/residences/the-marquis/">The Marquis <ArrowUpRight size={15}/></a><a href="/residences/house-of-amelia-nyali/">House of Amelia Nyali <ArrowUpRight size={15}/></a></div></section>
  </main><footer className="footer"><div className="footer-bottom"><a href="/">House of Amelia</a><span>NAIROBI · MOMBASA · KENYA</span></div></footer></div>;
}

export default function App() {
  const [modal,setModal]=useState(false),[selected,setSelected]=useState(null),[corporateMode,setCorporateMode]=useState(false);
  const [homeResidences,setHomeResidences]=useState(residences);
  const [dynamicResidencePage,setDynamicResidencePage]=useState(null);
  useEffect(() => {
    let cancelled = false;
    fetchPublicResidenceRows(`select=id,name,slug,location,description,is_active&id=in.(${PUBLIC_RESIDENCE_IDS.join(',')})`)
      .then(rows => {
        if (cancelled || !rows.length) return;
        setHomeResidences(residences
          .map(item => {
            const row = rows.find(entry => entry.id === ({
              'gemland-2br': '8b97a8b4-59ff-42c8-ad3a-bab94c34909a',
              'nyali-house': '971e4f14-75ed-4b6a-a0b3-939eec21687a',
              'marquis-3br': '67639544-d4b5-4fb6-8edd-db33f5680108'
            })[item.id]);
            return row ? { ...item, name: row.name || item.name, slug: row.slug || '', location: row.location || item.location, description: row.description || item.description, isActive: row.is_active !== false } : item;
          })
          .filter(item => item.isActive !== false));
      })
      .catch(error => console.warn('House of Amelia residence collection:', error));
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
    if (!path.startsWith('residences/')) { setDynamicResidencePage(null); return; }
    if (residencePages[window.location.pathname]) { setDynamicResidencePage(null); return; }
    const slug = path.slice('residences/'.length);
    let cancelled = false;
    fetchPublicResidenceRows(`select=id,name,slug,location,description,is_active&slug=eq.${encodeURIComponent(slug)}&is_active=eq.true&limit=1`)
      .then(rows => {
        if (cancelled || !rows.length) return;
        const row = rows[0];
        const page = Object.values(residencePages).find(item => item.id === ({
          '8b97a8b4-59ff-42c8-ad3a-bab94c34909a': 'gemland-2br',
          '971e4f14-75ed-4b6a-a0b3-939eec21687a': 'nyali-house',
          '67639544-d4b5-4fb6-8edd-db33f5680108': 'marquis-3br'
        })[row.id]);
        if (page) setDynamicResidencePage({ ...page, title: row.name || page.title, location: row.location || page.location, intro: row.description || page.intro, subtitle: row.description || page.subtitle, slug: row.slug || '' });
      })
      .catch(error => console.warn('House of Amelia residence route:', error));
    return () => { cancelled = true; };
  }, []);
  const enquire=(id,corporate=false)=>{setSelected(id||'gemland-2br');setCorporateMode(corporate);setModal(true)};
  const isPasswordRecovery = typeof window !== 'undefined' && new URLSearchParams((window.location?.hash || '').replace(/^#/, '')).get('type') === 'recovery';
  const welcomePath = window.location.pathname.replace(/\/+$/, '');
  if (welcomePath.startsWith('/house-guide/')) return <HouseGuide />;
  if (welcomePath === '/welcome-preview' || welcomePath.startsWith('/welcome-preview/')) return <WelcomePreview />;
  if (welcomePath === '/welcome' || welcomePath.startsWith('/welcome/')) return <WelcomePreview displayMode />;
  if (welcomePath === '/tv/olivegem' || welcomePath.startsWith('/tv/olivegem/')) return <WelcomePreview displayMode tvMode residenceSlug="olivegem" />;
  if (welcomePath === '/tv/nyali' || welcomePath.startsWith('/tv/nyali/')) return <WelcomePreview displayMode tvMode residenceSlug="nyali" />;
  if (window.location.pathname.replace(/\/+$/, '') === '/admin' || isPasswordRecovery) return <AdminPortal />;
  const page = seoPages[window.location.pathname];
  const residencePage = residencePages[window.location.pathname] || dynamicResidencePage;
  if (residencePage) return <><ResidenceDetailPage page={residencePage} onEnquire={enquire}/><EnquiryModal open={modal} onClose={()=>setModal(false)} selected={selected} corporateMode={corporateMode}/><AnalyticsConsent/></>;
  if (page) return <><SeoLandingPage page={page} onEnquire={enquire}/><EnquiryModal open={modal} onClose={()=>setModal(false)} selected={selected} corporateMode={corporateMode}/><AnalyticsConsent/></>;
  return <div id="top">
    <Header onEnquire={()=>enquire()}/>
    <main>
      <section className="hero">
        <img className="hero-image" src="/assets/images/marquis.webp" alt="Elegant furnished residence interior" width={IMAGE_WIDTH} height={IMAGE_HEIGHT} sizes="100vw" fetchPriority="high" loading="eager" decoding="async"/>
        <div className="hero-shade"/>
        <div className="hero-content">
          <span className="hero-kicker"><span/> PREMIUM SERVICED RESIDENCES IN KENYA</span>
          <h1>Executive living.<br/><em>Thoughtfully serviced.</em></h1>
          <p>Professionally managed furnished residences for executives, corporate travellers, expatriates and international professionals in Nairobi and Mombasa.</p>
          <div className="hero-actions"><button className="button button-gold" onClick={()=>enquire()}>Find your residence <ArrowUpRight size={17}/></button><button className="hero-whatsapp" type="button" onClick={()=>openWhatsApp()}>WhatsApp us <MessageCircle size={16}/></button><a className="text-link light" href="#residences">Explore our residences <span>↓</span></a></div>
        </div>
        <div className="hero-bottom"><span>NAIROBI&nbsp; · &nbsp;MOMBASA</span><span>CORPORATE · EXECUTIVE · LONG STAY</span></div>
      </section>

      <section className="intro section-pad" id="about">
        <div className="intro-label"><span className="eyebrow">THE HOUSE OF AMELIA DIFFERENCE</span><span className="intro-line"/></div>
        <div className="intro-copy"><h2>More than a place to stay.<br/><em>A professional home in Kenya.</em></h2><p>Whether you are arriving for an executive assignment, relocating to Kenya, supporting an international team or extending a business stay, House of Amelia provides the privacy of a residence with the consistency and support of professional hospitality.</p><a className="text-link" href="#experience">Discover the experience <ArrowUpRight size={16}/></a></div>
      </section>

      <section className="residences section-pad" id="residences">
        <div className="section-heading"><div><span className="eyebrow">THE RESIDENCE COLLECTION</span><h2>Find your place<br/><em>in Kenya.</em></h2></div><p>A growing collection of premium residences in carefully selected Nairobi and coastal locations, designed for business, relocation, international travel and extended living.</p></div>
        <div className="residence-grid">{homeResidences.map((r,i)=><article className={`residence-card ${i===0?'featured':''}`} key={r.id}>
          <div className="residence-photo"><img src={r.image} alt={`Furnished residence interior for ${r.name}`} width={IMAGE_WIDTH} height={IMAGE_HEIGHT} sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 33vw" loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} decoding="async"/><span className="photo-tag">HOUSE OF AMELIA · {r.tag}</span></div>
          <div className="residence-info"><div className="location"><MapPin size={14}/>{r.location}</div><h3>{r.name}</h3><div className="residence-type">{r.type}</div><p>{r.description}</p><div className="feature-list">{r.features.map(f=><span key={f}><Check size={13}/>{f}</span>)}</div><div className="rate-row"><div><small>MONTHLY & EXTENDED-STAY RATES</small><strong>Quotation on request</strong><span className="monthly-note">Tailored rates for 1–12 months and longer</span></div></div><div className="residence-card-actions"><a className="text-link card-link" href={`/residences/${r.slug || (r.id === 'gemland-2br' ? 'gemland-executive-residence' : r.id === 'marquis-3br' ? 'the-marquis' : 'house-of-amelia-nyali')}/`}>View residence <ArrowRight size={15}/></a><button className="text-link card-link" onClick={()=>enquire(r.id)}>Enquire now <ArrowUpRight size={15}/></button></div></div>
        </article>)}</div>
        <p className="rate-disclaimer">Every quotation is tailored to the residence, dates, occupancy and length of stay. Corporate and extended-stay arrangements are available on request.</p>
      </section>

      <section className="corporate" id="corporate">
        <div className="corporate-image"><img src="/assets/images/cityview.webp" alt="Private apartment balcony overlooking the city at dusk" width={IMAGE_WIDTH} height={IMAGE_HEIGHT} sizes="(max-width: 900px) 100vw, 50vw" loading="lazy" decoding="async" onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = "/assets/images/corporate-accommodation.svg"; }}/><div className="image-caption">YOUR OWN SPACE. OUR THOUGHTFUL SUPPORT.</div></div>
        <div className="corporate-copy"><span className="eyebrow">FOR CORPORATE, INTERNATIONAL & RELOCATION</span><h2>A better base for<br/><em>business and living.</em></h2><p>Accommodation should be the easiest part of an assignment or relocation. We provide furnished residences for companies, international organisations, international professionals, consultants and visiting executives, with tailored arrangements for short, medium and extended stays.</p>
          <div className="corporate-points"><div><Building2/><span><b>Corporate accommodation</b><small>Professional accommodation for teams, consultants and visiting executives.</small></span></div><div><Globe2/><span><b>Relocation & expatriate stays</b><small>A discreet, comfortable base for relocation and international assignments.</small></span></div><div><CalendarDays/><span><b>Flexible durations</b><small>Short, medium and extended-stay arrangements.</small></span></div></div>
          <div className="corporate-actions"><button className="button button-dark" onClick={()=>enquire(undefined,true)}>Discuss corporate & international accommodation <ArrowUpRight size={17}/></button><button className="corporate-whatsapp" type="button" onClick={()=>openWhatsApp('Hello House of Amelia, I would like to discuss corporate accommodation for my team.')}>WhatsApp corporate enquiries <MessageCircle size={16}/></button></div>
        </div>
      </section>

      <section className="locations section-pad" id="locations">
        <div className="section-heading"><div><span className="eyebrow">OUR LOCATIONS</span><h2>Live well in<br/><em>Kenya.</em></h2></div><p>Choose a professionally managed residence in Nairobi for business, relocation and extended assignments, or settle into our coastal residence in Nyali, Mombasa.</p></div>
        <div className="location-grid">
          <a href="/serviced-apartments-nairobi/"><span className="eyebrow">NAIROBI</span><h3>Business & executive living</h3><p>Furnished residences for corporate travellers, executives, expatriates, consultants and international professionals.</p><span className="text-link">Explore Nairobi residences <ArrowRight size={15}/></span></a>
          <a href="/serviced-apartments-nyali/"><span className="eyebrow">MOMBASA · NYALI</span><h3>Coastal serviced living</h3><p>A comfortable coastal base for international travel, family stays, business visits and longer arrangements.</p><span className="text-link">Explore Nyali residence <ArrowRight size={15}/></span></a>
        </div>
      </section>

      <section className="experience section-pad" id="experience">
        <div className="section-heading"><div><span className="eyebrow">THE HOUSE OF AMELIA STANDARD</span><h2>Comfort, with<br/><em>care built in.</em></h2></div><p>Settle into a residence prepared for professional life, with practical amenities, dependable support and a responsive local hospitality team.</p></div>
        <div className="service-grid">
          <div><Wifi/><h3>Connected living</h3><p>Wi-Fi to help you stay productive, connected and comfortable.</p></div>
          <div><Sparkles/><h3>Housekeeping</h3><p>Housekeeping support to help keep your home feeling fresh.</p></div>
          <div><CheckCircle2/><h3>Utilities</h3><p>Utilities included as part of the agreed accommodation arrangement.</p></div>
          <div><Plane/><h3>Airport transfers</h3><p>Airport transfer arrangements available on request.</p></div>
          <div><BriefcaseBusiness/><h3>Corporate invoicing</h3><p>Corporate invoicing for eligible organisational bookings.</p></div>
          <div><Clock3/><h3>Flexible stay durations</h3><p>Nightly, monthly and longer-term arrangements to suit your plans.</p></div>
        </div>
      </section>

      <section className="longstay">
        <div className="longstay-inner"><span className="eyebrow">STAY A LITTLE LONGER</span><h2>Stay for six months.<br/><em>Feel at home for longer.</em></h2><p>For corporate placements, international assignments, relocation and international work, discover a furnished residence with the space, privacy and practical support to make life in Kenya feel settled. Ask us for a monthly or six-month-plus quotation.</p><button className="button button-gold" onClick={()=>enquire()}>Request a monthly rate <ArrowUpRight size={17}/></button></div>
        <div className="longstay-note"><Clock3/><span>Flexible stay arrangements<br/>tailored to your requirements</span></div>
      </section>

      <section className="process section-pad">
        <span className="eyebrow">A SIMPLE WAY TO ARRIVE</span><h2>From first enquiry<br/><em>to feeling at home.</em></h2>
        <div className="steps"><div><b>01</b><h3>Tell us what you need</h3><p>Share your destination, dates, length of stay and any special requirements.</p></div><div><b>02</b><h3>Receive your options</h3><p>We confirm availability and provide the appropriate nightly or monthly rate.</p></div><div><b>03</b><h3>Settle in</h3><p>Once arrangements are confirmed, we help coordinate your arrival.</p></div></div>
      </section>

      <section className="closing">
        <img src="/assets/images/balcony1.webp" alt="A welcoming residence setting" width={IMAGE_WIDTH} height={IMAGE_HEIGHT} sizes="100vw" loading="lazy" decoding="async"/><div className="closing-overlay"/>
        <div><span className="eyebrow">HOUSE OF AMELIA</span><h2>A better way to<br/><em>live in Kenya.</em></h2><p>Tell us where work or life is taking you. We’ll help you find a residence that fits.</p><button className="button button-gold" onClick={()=>enquire()}>Make an enquiry <ArrowUpRight size={17}/></button></div>
      </section>
    </main>
    <footer className="footer">
      <div className="footer-main"><div className="footer-brand"><a className="brand brand-footer" href="#top"><img className="brand-logo" src="/assets/hoa-logo.png" alt="House of Amelia logo" width="43" height="43" decoding="async"/><span>HOUSE <i>of</i> AMELIA</span><small>PREMIUM SERVICED RESIDENCES</small></a><p>Premium furnished residences for executives, corporate travellers, expatriates and international professionals in Nairobi and Mombasa.</p></div>
        <div><h4>Explore</h4><a href="#residences">Our residences</a><a href="/serviced-apartments-nairobi/">Serviced apartments Nairobi</a><a href="/executive-serviced-apartments-nairobi/">Executive apartments</a><a href="/corporate-accommodation-nairobi/">Corporate accommodation</a><a href="/long-term-serviced-apartments-nairobi/">Long stays</a></div>
        <div><h4>Destinations</h4><a href="/serviced-apartments-nairobi/">Nairobi</a><a href="/furnished-apartments-kileleshwa/">Kileleshwa</a><a href="/serviced-apartments-nyali/">Nyali, Mombasa</a></div>
        <div><h4>Get in touch</h4><a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer"><MessageCircle size={15}/> WhatsApp us</a><a href="tel:+254112415949"><Phone size={15}/> +254 112 415 949</a><button onClick={()=>enquire()}>Send an enquiry <ArrowUpRight size={15}/></button></div>
      </div><div className="footer-bottom"><span>© {new Date().getFullYear()} House of Amelia. All rights reserved.</span><span>NAIROBI · MOMBASA · KENYA</span></div>
    </footer>
    <a className="whatsapp-float" href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hello House of Amelia, I would like to enquire about a stay.')}`} target="_blank" rel="noreferrer" aria-label="Chat with House of Amelia on WhatsApp"><MessageCircle/></a>
    <EnquiryModal open={modal} onClose={()=>setModal(false)} selected={selected} corporateMode={corporateMode}/>
    <AnalyticsConsent/>
  </div>;
}
