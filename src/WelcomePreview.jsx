import React, { useEffect, useRef, useState } from 'react';
import { Wifi, Phone, BookOpen, ChevronLeft, ChevronRight, Maximize2, Sparkles, Volume2, VolumeX } from 'lucide-react';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

const demoHomes = [
  { name: 'The Olive Gem Residence', location: 'Westlands, Nairobi', image: '/assets/images/marquis.webp' },
  { name: 'The Marquis', location: 'Nairobi, Kenya', image: '/assets/images/marquis.webp' },
  { name: 'House of Amelia Nyali', location: 'Nyali, Mombasa', image: '/assets/images/Coastal Living Room Retreat.webp' }
];

export default function WelcomePreview({ displayMode = false, tvMode = false, residenceSlug = '' } = {}) {
  const [guest, setGuest] = useState('Alexandra');
  const [homeIndex, setHomeIndex] = useState(0);
  const [showGuide, setShowGuide] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const [guestData, setGuestData] = useState(null);
  const [guestLoading, setGuestLoading] = useState(displayMode);
  const [guestError, setGuestError] = useState('');
  const [tvPairing, setTvPairing] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const audioRef = useRef(null);
  const home = demoHomes[homeIndex];
  const tvHomes = {
    olivegem: { residenceId: '8b97a8b4-59ff-42c8-ad3a-bab94c34909a', name: 'The Olive Gem Residence', location: 'Westlands, Nairobi', image: '/assets/images/living.webp' },
    nyali: { residenceId: '971e4f14-75ed-4b6a-a0b3-939eec21687a', name: 'House of Amelia Nyali', location: 'Nyali, Mombasa', image: '/assets/images/Coastal Living Room Retreat.webp' }
  };
  const tvHome = tvHomes[residenceSlug] || tvHomes.olivegem;
  const displayHome = tvMode
    ? { ...tvHome, ...(guestData ? { name: guestData.residence_name || tvHome.name, location: guestData.residence_location || tvHome.location, image: guestData.background_image_url || tvHome.image } : {}) }
    : displayMode && guestData
      ? { name: guestData.residence_name || 'House of Amelia', location: guestData.residence_location || '', image: guestData.background_image_url || home.image }
      : home;
  const slideshowImages = displayMode && guestData?.image_paths?.length
    ? guestData.image_paths.map(path => `${SUPABASE_URL}/storage/v1/object/public/residence-images/${String(path).split('/').map(encodeURIComponent).join('/')}`)
    : [displayHome.image];
  const musicUrl = displayMode && guestData ? guestData?.music_url : '';
  const guestName = displayMode ? (guestData?.guest_name || '') : (guest.trim() || 'Guest');
  const welcomeMessage = displayMode ? (guestData?.welcome_message || 'We are delighted to have you with us. Settle in, make yourself comfortable, and let us take care of the details.') : 'We are delighted to have you with us. Settle in, make yourself comfortable, and let us take care of the details.';
  const renderWelcomeMessage = message => {
    const text = String(message || '');
    const websitePattern = /(?:https?:\\/\\/)?(?:www\\.)?houseofamelia\\.co\\.ke\\/?/gi;
    const parts = [];
    let lastIndex = 0;
    let match;
    while ((match = websitePattern.exec(text)) !== null) {
      if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
      parts.push(
        <a
          key={match.index}
          className="tv-website-highlight"
          href="https://www.houseofamelia.co.ke/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Visit House of Amelia website"
        >
          www.houseofamelia.co.ke
        </a>
      );
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < text.length) parts.push(text.slice(lastIndex));
    return parts.length ? parts : text;
  };
  const guideUrl = displayMode ? (guestData?.house_guide_url || 'https://www.houseofamelia.co.ke/') : 'https://www.houseofamelia.co.ke/';
  const validGuideUrl = (() => { try { const url = new URL(guideUrl || ''); return url.protocol === 'https:' ? url.href : ''; } catch { return ''; } })();
  const qrUrl = validGuideUrl ? 'https://api.qrserver.com/v1/create-qr-code/?size=116x116&data=' + encodeURIComponent(validGuideUrl) : '';

  useEffect(() => {
    if (!displayMode) return;

    let cancelled = false;
    let refreshTimer = null;
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');

    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      setGuestError('The welcome screen is not configured.');
      setGuestLoading(false);
      return;
    }

    if (!tvMode && (!token || token.length < 32)) {
      setGuestError('This guest welcome link is missing or invalid.');
      setGuestLoading(false);
      return;
    }

    const endpoint = tvMode
      ? '/rest/v1/rpc/get_tv_welcome_secure'
      : '/rest/v1/rpc/get_guest_welcome';

    const getStoredTvDeviceToken = () => {
      try { return window.localStorage.getItem('hoa_tv_device_token_' + tvHome.residenceId) || ''; }
      catch { return ''; }
    };

    const claimTvPairing = async (pairingToken) => {
      const deviceToken = window.crypto?.randomUUID?.() || ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
      const response = await fetch(SUPABASE_URL + '/rest/v1/rpc/claim_tv_pairing', {
        method:'POST',
        headers:{ apikey:SUPABASE_ANON_KEY, Authorization:'Bearer ' + SUPABASE_ANON_KEY, 'Content-Type':'application/json' },
        body:JSON.stringify({ p_residence_id: tvHome.residenceId, p_pairing_token: pairingToken, p_device_token: deviceToken }),
        cache:'no-store'
      });
      const payload = await response.json().catch(()=>null);
      if (!response.ok || payload !== true) throw new Error('This TV pairing link is invalid or has expired.');
      try { window.localStorage.setItem('hoa_tv_device_token_' + tvHome.residenceId, deviceToken); } catch {}
      window.history.replaceState({}, document.title, window.location.pathname);
      return deviceToken;
    };

    const loadWelcomeData = async (initialLoad = false) => {
      if (cancelled) return;
      if (initialLoad) setGuestLoading(true);

      const body = tvMode
        ? { p_residence_id: tvHome.residenceId, p_device_token: getStoredTvDeviceToken() }
        : { p_access_token: token };

      try {
        const response = await fetch(SUPABASE_URL + endpoint, {
          method:'POST',
          headers:{
            apikey:SUPABASE_ANON_KEY,
            Authorization:'Bearer ' + SUPABASE_ANON_KEY,
            'Content-Type':'application/json',
            'Cache-Control':'no-cache'
          },
          body:JSON.stringify(body),
          cache:'no-store'
        });

        const payload = await response.json().catch(()=>null);
        if (!response.ok) throw new Error(payload?.message || payload?.details || 'Unable to load this welcome screen.');
        if (!payload || typeof payload !== 'object') throw new Error('This welcome screen could not be loaded.');
        if (tvMode && payload.authorized === false) {
          if (!cancelled) { setGuestData(null); setGuestError('This TV needs to be paired with House of Amelia.'); }
          return;
        }

        if (!cancelled) {
          setGuestData(payload);
          setGuestError('');
        }
      } catch (err) {
        // Keep the last known welcome data on transient TV/network failures.
        // Only show the blocking error if the first load has failed.
        if (!cancelled && initialLoad) {
          setGuestError(err.message || 'This welcome screen could not be loaded.');
        }
      } finally {
        if (!cancelled && initialLoad) setGuestLoading(false);
      }
    };

    const pairingToken = tvMode ? params.get('pair') : null;
    const prepareTv = async () => {
      if (!tvMode) { await loadWelcomeData(true); return; }
      try {
        setTvPairing(Boolean(pairingToken));
        if (pairingToken) await claimTvPairing(pairingToken);
        await loadWelcomeData(true);
      } catch (err) {
        if (!cancelled) { setGuestError(err.message || 'This TV could not be paired.'); setGuestLoading(false); }
      } finally {
        if (!cancelled) setTvPairing(false);
      }
    };
    prepareTv();

    // The TV stays on this page for long periods. Refreshing the live
    // welcome record every minute means admin changes and checkout dates
    // take effect automatically without a browser reload.
    if (tvMode) {
      refreshTimer = window.setInterval(() => loadWelcomeData(false), 60000);
    }

    return () => {
      cancelled = true;
      if (refreshTimer) window.clearInterval(refreshTimer);
    };
  }, [displayMode, tvMode, residenceSlug, tvHome.residenceId]);
  useEffect(() => { setSlideIndex(0); }, [displayHome.name, guestData?.image_paths]);

  useEffect(() => {
    if (slideshowImages.length < 2) return;
    const timer = window.setInterval(() => setSlideIndex(index => (index + 1) % slideshowImages.length), 8000);
    return () => window.clearInterval(timer);
  }, [slideshowImages.length, displayMode]);

  useEffect(() => {
    if (!musicUrl || !audioRef.current) return;
    audioRef.current.play().then(() => setMusicPlaying(true)).catch(() => setMusicPlaying(false));
  }, [musicUrl]);

  const toggleMusic = async () => {
    if (!audioRef.current) return;
    if (musicPlaying) { audioRef.current.pause(); setMusicPlaying(false); return; }
    try { await audioRef.current.play(); setMusicPlaying(true); }
    catch { setMusicPlaying(false); }
  };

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
  const formatStayDate = value => value ? new Date(value + 'T12:00:00').toLocaleDateString('en-KE', { day: 'numeric', month: 'short' }) : '';
  const arrivalDate = displayMode ? formatStayDate(guestData?.arrival_date) : '';
  const departureDate = displayMode ? formatStayDate(guestData?.departure_date) : '';
  const assistancePhone = displayMode && guestData ? (guestData?.guest_assistance_phone || '') : '';

  return <main className={`tv-preview${displayMode ? ' tv-display' : ''}${tvMode ? ' tv-residence-display' : ''}`} data-tv-mode={tvMode ? 'residence' : displayMode ? 'display' : 'preview'}>
    <div className="tv-preview-image">{slideshowImages.map((src,index) => <div key={`${src}-${index}`} className="tv-preview-slide" style={{ backgroundImage:`url("${src}")`, opacity:index === slideIndex ? 1 : 0 }} />)}<div className="tv-preview-shade" /></div>
    <header className="tv-topbar">
      <div className="tv-brand"><img src="/assets/hoa-logo.png" alt="House of Amelia" /><span>HOUSE <i>of</i> AMELIA<small>PREMIUM SERVICED RESIDENCES</small></span></div>
      <div className="tv-date"><span>{date}</span><strong>{time}</strong></div>
    </header>
    <section className="tv-content">
      <div className="tv-welcome-copy">
        <span className="tv-eyebrow"><Sparkles size={17}/> A WARM WELCOME</span>
        <h1>{guestName ? <>Welcome Home,<br/><em>{guestName}.</em></> : <>Welcome Home.<br/><em>We are delighted to host you.</em></>}</h1>
        <p className="tv-intro">{renderWelcomeMessage(welcomeMessage || (displayMode ? 'We are delighted to welcome you.' : 'We are delighted to have you with us. Settle in, make yourself comfortable, and let us take care of the details.'))}</p>
        <div className="tv-property"><span>YOUR RESIDENCE</span><h2>{displayHome.name}</h2><p>{displayHome.location}</p>{arrivalDate && departureDate && <div className="tv-stay-dates"><span>YOUR STAY</span><strong>{arrivalDate} — {departureDate}</strong></div>}</div>
        <p className="tv-message">May your stay be comfortable, memorable and everything you hoped for.</p>
      </div>
      <aside className="tv-info-panel">
        <div className="tv-info-item"><span className="tv-icon"><Wifi/></span><div><small>YOUR WI-FI</small><strong>{displayMode && guestData ? (guestData?.wifi_network || 'Please contact your host') : 'House of Amelia Guest'}</strong><p>Password: <b>{displayMode && guestData ? (guestData?.wifi_password || 'Please contact your host') : 'Available from your host'}</b></p></div></div>
        <div className="tv-info-item"><span className="tv-icon"><Phone/></span><div><small>GUEST ASSISTANCE</small><strong>We are here to help</strong><p>{displayMode && guestData ? (guestData?.guest_assistance_phone || 'Please contact your host') : '+254 112 415 949'}</p></div></div>
        <button className="tv-assistance" disabled={!assistancePhone} onClick={() => assistancePhone && (window.location.href = 'tel:' + assistancePhone.replace(/[^+\d]/g, ''))}><Phone size={16}/><span>{assistancePhone ? 'Call Guest Assistance' : 'Guest Assistance'}</span></button>
        <button className="tv-guide" onClick={() => validGuideUrl ? window.open(validGuideUrl, '_blank', 'noopener,noreferrer') : setShowGuide(true)}><span className="tv-qr">{qrUrl ? <img alt="QR code for the House Guide" src={qrUrl} /> : <BookOpen />}</span><span><small>YOUR STAY, MADE SIMPLE</small><strong>Explore the House Guide</strong><em>{validGuideUrl ? 'Scan the QR code or select to open' : 'Your host can share the House Guide'}</em></span><BookOpen/></button>
      </aside>
    </section>
    <footer className="tv-footer"><span>HOUSE OF AMELIA <i>·</i> THOUGHTFULLY HOSTED</span><span>WE WISH YOU A WONDERFUL STAY</span>{displayMode && musicUrl && <button className="tv-music-toggle" onClick={toggleMusic} aria-label={musicPlaying ? 'Mute welcome music' : 'Play welcome music'}>{musicPlaying ? <Volume2 size={17}/> : <VolumeX size={17}/>} {musicPlaying ? 'Music on' : 'Play music'}</button>}</footer>
    {displayMode && musicUrl && <audio ref={audioRef} src={musicUrl} loop preload="none" onPause={()=>setMusicPlaying(false)} onPlay={()=>setMusicPlaying(true)} />}

    {displayMode && guestLoading && <div className="tv-guide-modal"><div><h2>{tvPairing ? 'Pairing your TV…' : 'Preparing your welcome screen…'}</h2><p>{tvPairing ? 'Connecting this TV securely to House of Amelia.' : 'Please wait while we securely load your stay details.'}</p></div></div>}
    {displayMode && guestError && <div className="tv-guide-modal"><div><h2>{tvMode && guestError.includes('paired') ? 'TV setup required' : 'Welcome screen unavailable'}</h2><p>{guestError}</p>{tvMode && guestError.includes('paired') ? <p>Open the one-time House of Amelia pairing link on this TV, then return to this screen.</p> : <p>Please contact your House of Amelia host for assistance.</p>}</div></div>}
    {!displayMode && <div className="tv-preview-tools">
      <div><label htmlFor="tv-guest-name">Preview guest name</label><input id="tv-guest-name" value={guest} onChange={event => setGuest(event.target.value)} /></div>
      <div className="tv-home-switch"><button aria-label="Previous residence" onClick={() => setHomeIndex(index => (index + demoHomes.length - 1) % demoHomes.length)}><ChevronLeft/></button><span>Preview residence {homeIndex + 1} of {demoHomes.length}</span><button aria-label="Next residence" onClick={() => setHomeIndex(index => (index + 1) % demoHomes.length)}><ChevronRight/></button></div>
      <button className="tv-fullscreen" onClick={() => document.documentElement.requestFullscreen?.()}><Maximize2 size={16}/> Full screen</button>
    </div>}
    {showGuide && <div className="tv-guide-modal" role="dialog" aria-modal="true" onClick={() => setShowGuide(false)}><div onClick={event => event.stopPropagation()}><button onClick={() => setShowGuide(false)}>Close ×</button><BookOpen size={34}/><h2>Your House Guide</h2><p>This preview will later open the digital guest guide with check-in information, appliances, house rules and local recommendations.</p></div></div>}
  </main>;
}
