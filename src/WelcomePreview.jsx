import React, { useEffect, useState } from 'react';
import { Wifi, Phone, BookOpen, ChevronLeft, ChevronRight, Maximize2, Sparkles } from 'lucide-react';

const demoHomes = [
  { name: 'The Olive Gem Residence', location: 'Westlands, Nairobi', image: '/assets/images/marquis.webp' },
  { name: 'The Marquis', location: 'Nairobi, Kenya', image: '/assets/images/marquis.webp' },
  { name: 'House of Amelia Nyali', location: 'Nyali, Mombasa', image: '/assets/images/Coastal Living Room Retreat.webp' }
];

export default function WelcomePreview({ displayMode = false } = {}) {
  const [guest, setGuest] = useState('Alexandra');
  const [homeIndex, setHomeIndex] = useState(0);
  const [showGuide, setShowGuide] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const home = demoHomes[homeIndex];

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKey = event => {
      if (event.key === 'ArrowRight') setHomeIndex(index => (index + 1) % demoHomes.length);
      if (event.key === 'ArrowLeft') setHomeIndex(index => (index + demoHomes.length - 1) % demoHomes.length);
      if (event.key === 'Enter' || event.key === ' ') setShowGuide(value => !value);
      if (event.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const time = clock.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' });
  const date = clock.toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long' });

  return <main className={`tv-preview${displayMode ? ' tv-display' : ''}`} data-tv-mode={displayMode ? 'display' : 'preview'}>
    <div className="tv-preview-image" style={{ backgroundImage: `linear-gradient(90deg,rgba(9,27,22,.97) 0%,rgba(9,27,22,.88) 42%,rgba(9,27,22,.2) 100%),url("${home.image}")` }} />
    <header className="tv-topbar">
      <div className="tv-brand"><img src="/assets/hoa-logo.png" alt="House of Amelia" /><span>HOUSE <i>of</i> AMELIA<small>PREMIUM SERVICED RESIDENCES</small></span></div>
      <div className="tv-date"><span>{date}</span><strong>{time}</strong></div>
    </header>
    <section className="tv-content">
      <div className="tv-welcome-copy">
        <span className="tv-eyebrow"><Sparkles size={17}/> A WARM WELCOME</span>
        <h1>Welcome Home,<br/><em>{guest.trim() || 'Guest'}.</em></h1>
        <p className="tv-intro">We are delighted to have you with us. Settle in, make yourself comfortable, and let us take care of the details.</p>
        <div className="tv-property"><span>YOUR RESIDENCE</span><h2>{home.name}</h2><p>{home.location}</p></div>
        <p className="tv-message">May your stay be comfortable, memorable and everything you hoped for.</p>
      </div>
      <aside className="tv-info-panel">
        <div className="tv-info-item"><span className="tv-icon"><Wifi/></span><div><small>YOUR WI-FI</small><strong>House of Amelia Guest</strong><p>Password: <b>Available from your host</b></p></div></div>
        <div className="tv-info-item"><span className="tv-icon"><Phone/></span><div><small>GUEST ASSISTANCE</small><strong>We are here to help</strong><p>+254 112 415 949</p></div></div>
        <button className="tv-guide" onClick={() => setShowGuide(true)}><span className="tv-qr"><img alt="Demo house guide QR code" src="https://api.qrserver.com/v1/create-qr-code/?size=116x116&data=https%3A%2F%2Fwww.houseofamelia.co.ke%2F" /></span><span><small>YOUR STAY, MADE SIMPLE</small><strong>Explore the House Guide</strong><em>Scan the QR code to get started</em></span><BookOpen/></button>
      </aside>
    </section>
    <footer className="tv-footer"><span>HOUSE OF AMELIA <i>·</i> THOUGHTFULLY HOSTED</span><span>WE WISH YOU A WONDERFUL STAY</span></footer>

    {!displayMode && <div className="tv-preview-tools">
      <div><label htmlFor="tv-guest-name">Preview guest name</label><input id="tv-guest-name" value={guest} onChange={event => setGuest(event.target.value)} /></div>
      <div className="tv-home-switch"><button aria-label="Previous residence" onClick={() => setHomeIndex(index => (index + demoHomes.length - 1) % demoHomes.length)}><ChevronLeft/></button><span>Preview residence {homeIndex + 1} of {demoHomes.length}</span><button aria-label="Next residence" onClick={() => setHomeIndex(index => (index + 1) % demoHomes.length)}><ChevronRight/></button></div>
      <button className="tv-fullscreen" onClick={() => document.documentElement.requestFullscreen?.()}><Maximize2 size={16}/> Full screen</button>
    </div>}
    {showGuide && <div className="tv-guide-modal" role="dialog" aria-modal="true" onClick={() => setShowGuide(false)}><div onClick={event => event.stopPropagation()}><button onClick={() => setShowGuide(false)}>Close ×</button><BookOpen size={34}/><h2>Your House Guide</h2><p>This preview will later open the digital guest guide with check-in information, appliances, house rules and local recommendations.</p></div></div>}
  </main>;
}
