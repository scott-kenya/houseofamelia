import React, { useEffect, useState } from 'react';
import { BookOpen, Wifi, Phone, MapPin, Clock3, Home, ShieldCheck, Sparkles } from 'lucide-react';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

const sections = [
  ['arrival_instructions', 'Arrival & access', 'How to arrive and access your residence', MapPin],
  ['appliances', 'Using your residence', 'A few helpful notes about the facilities', Home],
  ['house_rules', 'House rules', 'A comfortable stay for everyone', ShieldCheck],
  ['housekeeping', 'Housekeeping & support', 'Help during your stay', Sparkles],
  ['local_recommendations', 'Around the neighbourhood', 'Explore the area', MapPin],
  ['emergency_info', 'Safety & emergency information', 'Important contacts and guidance', Phone]
];

export default function HouseGuide() {
  const slug = window.location.pathname.replace(/^\/house-guide\/?/, '').replace(/\/$/, '');
  const [guide, setGuide] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    if (!slug || !SUPABASE_URL || !SUPABASE_ANON_KEY) { setError('This House Guide link is not configured.'); return; }
    fetch(SUPABASE_URL + '/rest/v1/rpc/get_public_house_guide', {
      method:'POST',
      headers:{ apikey:SUPABASE_ANON_KEY, Authorization:'Bearer ' + SUPABASE_ANON_KEY, 'Content-Type':'application/json' },
      body:JSON.stringify({ p_slug:slug })
    }).then(async response => {
      if (!response.ok) throw new Error('We could not load this House Guide.');
      const data = await response.json();
      if (!data) throw new Error('This House Guide is not published yet.');
      if (alive) setGuide(data);
    }).catch(err => { if (alive) setError(err.message || 'Unable to load the House Guide.'); });
    return () => { alive = false; };
  }, [slug]);
  return <main className="house-guide-page">
    <header className="house-guide-header"><a href="/" className="house-guide-brand">HOUSE <span>of</span> AMELIA<small>PREMIUM SERVICED RESIDENCES</small></a><span>THE HOUSE GUIDE</span></header>
    {guide ? <div className="house-guide-wrap">
      <p className="house-guide-eyebrow"><BookOpen size={14}/> YOUR STAY, MADE SIMPLE</p>
      <h1>Welcome to <em>{guide.residence_name}</em></h1><p className="house-guide-location"><MapPin size={15}/> {guide.residence_location}</p>
      {guide.description && <p className="house-guide-intro">{guide.description}</p>}
      <div className="house-guide-highlight">
        <div><Clock3/><small>CHECK-IN</small><strong>{guide.check_in_time}</strong></div>
        <div><Clock3/><small>CHECK-OUT</small><strong>{guide.check_out_time}</strong></div>
        <div><Wifi/><small>WI-FI NETWORK</small><strong>{guide.wifi_network || 'Please contact your host'}</strong><span>{guide.wifi_password ? 'Password: ' + guide.wifi_password : ''}</span></div>
      </div>
      <section className="house-guide-arrival"><h2>Before you settle in</h2><p>{guide.arrival_instructions}</p></section>
      <div className="house-guide-sections">{sections.map(([key,title,sub,Icon]) => <article key={key}><div className="house-guide-section-icon"><Icon size={19}/></div><div><small>{sub}</small><h2>{title}</h2><p>{guide[key]}</p></div></article>)}</div>
      <footer className="house-guide-footer"><span>HOUSE OF AMELIA · THOUGHTFULLY HOSTED</span>{guide.guest_assistance_phone && <a href={'tel:' + guide.guest_assistance_phone.replace(/[^+\d]/g,'')}><Phone size={15}/> Guest assistance: {guide.guest_assistance_phone}</a>}</footer>
    </div> : <div className="house-guide-message"><BookOpen size={34}/><h1>House Guide</h1><p>{error || 'Loading your House Guide…'}</p><a href="/">House of Amelia</a></div>}
  </main>;
}
