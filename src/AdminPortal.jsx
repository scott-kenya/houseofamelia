import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Building2, CheckCircle2, ImagePlus, LogOut, RefreshCw, Save, ShieldCheck, Upload, X } from 'lucide-react';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const SESSION_KEY = 'hoa-admin-session';
const BUCKET = 'residence-images';

const styles = `
.hoa-admin{min-height:100vh;background:#f4f3ee;color:#25352e;font-family:inherit;padding:36px 22px 64px}
.hoa-admin *{box-sizing:border-box}.hoa-admin-wrap{max-width:1120px;margin:0 auto}
.hoa-admin-top{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:48px}
.hoa-admin-brand{font-family:Georgia,serif;font-size:23px;letter-spacing:.08em;color:#173c36;text-decoration:none}.hoa-admin-brand small{display:block;font:600 9px/1.5 Arial,sans-serif;letter-spacing:.2em;color:#9b8051}
.hoa-admin-button{display:inline-flex;align-items:center;justify-content:center;gap:9px;border:1px solid #d7d8cf;background:transparent;color:#29453a;padding:11px 15px;text-decoration:none;font-size:12px;cursor:pointer}
.hoa-admin-button.primary{background:#173c36;border-color:#173c36;color:white}.hoa-admin-button:disabled{opacity:.55;cursor:not-allowed}
.hoa-admin-eyebrow{font-size:10px;font-weight:700;letter-spacing:.2em;color:#9b8051;text-transform:uppercase}
.hoa-admin h1{font:400 clamp(34px,5vw,52px)/1.1 Georgia,serif;margin:12px 0;color:#203a31}
.hoa-admin-sub{color:#6d776f;max-width:700px;font-size:14px;line-height:1.8}
.hoa-admin-panel{max-width:480px;margin:7vh auto 0;background:#fff;padding:38px;border:1px solid #e3e2da;box-shadow:0 18px 60px #1d30200b}
.hoa-admin-panel h1{font-size:38px}.hoa-admin-field{display:block;margin:19px 0 0;font-size:12px;font-weight:600;color:#45564b}
.hoa-admin-field input,.hoa-admin-field textarea{display:block;width:100%;margin-top:8px;border:1px solid #d9ddd5;background:#fff;padding:13px 14px;font:14px Arial,sans-serif;color:#25352e;outline-color:#9b8051}
.hoa-admin-field textarea{min-height:120px;resize:vertical;line-height:1.6}
.hoa-admin-error,.hoa-admin-notice{margin:16px 0;padding:12px 14px;background:#fff0ed;border:1px solid #f0c8bf;color:#8b3324;font-size:12px;line-height:1.6}
.hoa-admin-notice{background:#eef5ee;border-color:#d0dfd0;color:#315b3c}
.hoa-admin-note{margin-top:18px;color:#778078;font-size:11px;line-height:1.7}
.hoa-admin-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(245px,1fr));gap:18px;margin-top:30px}
.hoa-admin-card{background:#fff;border:1px solid #e3e2da;padding:24px;min-height:185px;display:flex;flex-direction:column}
.hoa-admin-card-icon{width:40px;height:40px;display:grid;place-items:center;background:#edf0e9;color:#315447;margin-bottom:20px}
.hoa-admin-card h2{font:400 23px/1.2 Georgia,serif;margin:0 0 7px;color:#233b31}
.hoa-admin-card p{font-size:12px;color:#788078;line-height:1.6;margin:0 0 15px}
.hoa-admin-card small{margin-top:auto;color:#9b8051;font-size:10px;letter-spacing:.08em;text-transform:uppercase}
.hoa-admin-status{display:flex;align-items:center;gap:8px;color:#38654b;font-size:12px;margin-top:18px}
.hoa-admin-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:26px}
.hoa-admin-editor{margin-top:26px;background:#fff;border:1px solid #e3e2da;padding:26px}
.hoa-admin-editor-head{display:flex;justify-content:space-between;align-items:flex-start;gap:15px;flex-wrap:wrap}
.hoa-admin-editor h2{font:400 28px Georgia,serif;margin:0;color:#233b31}
.hoa-admin-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 18px}
.hoa-admin-check{display:flex;align-items:center;gap:9px;margin-top:22px;font-size:12px;color:#45564b}
.hoa-admin-section{border-top:1px solid #e7e7df;margin-top:28px;padding-top:22px}
.hoa-admin-section h3{font:400 22px Georgia,serif;margin:0 0 8px}
.hoa-admin-upload{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-top:14px}
.hoa-admin-files{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:18px}
.hoa-admin-file{border:1px solid #e4e4dc;padding:8px;min-width:0}
.hoa-admin-file img{width:100%;height:110px;object-fit:cover;display:block;background:#f2f2ed}
.hoa-admin-file a{display:block;font-size:10px;color:#315447;overflow-wrap:anywhere;margin-top:7px}
.hoa-admin-footer{border-top:1px solid #deded5;margin-top:50px;padding-top:18px;color:#899087;font-size:11px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
@media(max-width:650px){.hoa-admin{padding:22px 15px 44px}.hoa-admin-top{margin-bottom:34px}.hoa-admin-panel{padding:25px 20px}.hoa-admin-brand{font-size:19px}.hoa-admin-form-grid{grid-template-columns:1fr}.hoa-admin-editor{padding:20px}}
`;

async function request(path, { method = 'GET', token, body, headers = {} } = {}) {
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    method,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token || SUPABASE_ANON_KEY}`,
      ...(body !== undefined && !(body instanceof FormData) && !(body instanceof Blob) ? { 'Content-Type': 'application/json' } : {}),
      ...headers
    },
    ...(body !== undefined ? { body: body instanceof FormData || body instanceof Blob ? body : JSON.stringify(body) } : {})
  });
  const text = await response.text();
  const payload = text ? (() => { try { return JSON.parse(text); } catch { return text; } })() : null;
  if (!response.ok) {
    const message = typeof payload === 'string' ? payload : payload?.msg || payload?.message || payload?.error_description || payload?.error || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return payload;
}

function getSavedSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
}

export default function AdminPortal() {
  const [session, setSession] = useState(getSavedSession);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [residences, setResidences] = useState([]);
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState(null);
  const [images, setImages] = useState([]);
  const [guestStays, setGuestStays] = useState([]);
  const [guestForm, setGuestForm] = useState({ guest_name:'', arrival_date:new Date().toISOString().slice(0,10), departure_date:new Date(Date.now()+86400000).toISOString().slice(0,10) });
  const [newGuestLink, setNewGuestLink] = useState('');
  const [houseGuide, setHouseGuide] = useState({ arrival_instructions:'Please coordinate your arrival time with your host before travelling to the residence.', check_in_time:'As confirmed by your host', check_out_time:'As confirmed by your host', appliances:'Your host can assist with operating the television, kitchen appliances, hot water and other facilities.', house_rules:'Please respect neighbours and keep noise to a considerate level. Smoking and parties are not permitted unless your host has expressly agreed.', housekeeping:'For housekeeping, linen changes or additional supplies, please contact guest assistance.', local_recommendations:'Ask your host for recommendations on nearby restaurants, shopping, transport and places of interest.', emergency_info:'For urgent assistance at the residence, contact the guest assistance number shown in this guide. For emergencies, contact the relevant local emergency services.', published:false });
  const [welcomeSettings, setWelcomeSettings] = useState({ wifi_network:'', wifi_password:'', guest_assistance_phone:'+254 112 415 949', house_guide_url:'', welcome_message:'We are delighted to have you with us. Settle in, make yourself comfortable, and let us take care of the details.', background_image_url:'', music_url:'' });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(Boolean(getSavedSession()));
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [recoverySession, setRecoverySession] = useState(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    if (params.get('type') !== 'recovery') return null;
    const access_token = params.get('access_token');
    const refresh_token = params.get('refresh_token');
    window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
    return access_token && refresh_token ? { access_token, refresh_token } : { invalid: true };
  });
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const signOut = useCallback(async () => {
    const current = session || getSavedSession();
    try {
      if (current?.access_token && SUPABASE_URL && SUPABASE_ANON_KEY) {
        await request('/auth/v1/logout', { method: 'POST', token: current.access_token });
      }
    } catch { /* Clear local session even if the network request fails. */ }
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null); setResidences([]); setSelected(null); setDraft(null);
    setPassword(''); setError(''); setNotice('');
  }, [session]);

  const loadDashboard = useCallback(async current => {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      setError('The admin portal is not configured. Check the VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY build settings.');
      setLoading(false); return;
    }
    try {
      const user = await request('/auth/v1/user', { token: current.access_token });
      const memberships = await request(
        `/rest/v1/residence_members?select=residence_id,role&user_id=eq.${encodeURIComponent(user.id)}&role=eq.owner`,
        { token: current.access_token }
      );
      if (!memberships.length) throw new Error('This account does not have owner access to any residence.');
      const ids = [...new Set(memberships.map(item => item.residence_id))];
      const rows = await request(
        `/rest/v1/residences?select=id,name,slug,location,description,is_active&id=in.(${ids.map(encodeURIComponent).join(',')})&order=name.asc`,
        { token: current.access_token }
      );
      setResidences(rows);
      setError(''); setNotice('Your owner access has been verified.');
    } catch (err) {
      if (/invalid.*token|jwt|session/i.test(err.message)) {
        sessionStorage.removeItem(SESSION_KEY); setSession(null);
      }
      setError(err.message || 'Unable to load your residences. Check your Supabase permissions.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (session?.access_token) loadDashboard(session);
    else setLoading(false);
  }, [session, loadDashboard]);

  const loadImages = useCallback(async residence => {
    if (!session?.access_token || !residence?.id) return;
    try {
      const rows = await request(
        `/rest/v1/residence_images?select=id,storage_path,alt_text,sort_order,is_published,created_at&residence_id=eq.${encodeURIComponent(residence.id)}&order=sort_order.asc,created_at.asc`,
        { token: session.access_token }
      );
      setImages((rows || []).map(item => ({
        ...item,
        name: item.storage_path.split('/').pop(),
        url: `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${item.storage_path.split('/').map(encodeURIComponent).join('/')}`
      })));
    } catch (err) {
      setImages([]);
      setError(`Property selected, but its gallery records could not be loaded: ${err.message}`);
    }
  }, [session]);


  const loadGuestStays = async residence => {
    if (!session?.access_token || !residence?.id) return;
    try {
      const rows = await request(`/rest/v1/guest_stays?select=id,guest_name,arrival_date,departure_date,is_active,created_at&residence_id=eq.${encodeURIComponent(residence.id)}&order=arrival_date.desc&limit=50`, { token:session.access_token });
      setGuestStays(rows || []);
    } catch(err) {
      setGuestStays([]);
      setError(`Could not load guest stays: ${err.message}`);
    }
  };

  const createGuestStay = async event => {
    event.preventDefault();
    if (!selected) return;
    setBusy(true); setError(''); setNotice(''); setNewGuestLink('');
    try {
      const guestName = guestForm.guest_name.trim();
      if (!guestName) throw new Error('Enter the guest name.');
      if (!guestForm.arrival_date || !guestForm.departure_date || guestForm.departure_date < guestForm.arrival_date) throw new Error('Check the arrival and departure dates.');
      const bytes = new Uint8Array(32);
      window.crypto.getRandomValues(bytes);
      const token = Array.from(bytes, byte => byte.toString(16).padStart(2,'0')).join('');
      const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
      const tokenHash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2,'0')).join('');
      await request('/rest/v1/guest_stays', {
        method:'POST', token:session.access_token,
        headers:{ Prefer:'return=minimal' },
        body:{ residence_id:selected.id, guest_name:guestName, arrival_date:guestForm.arrival_date, departure_date:guestForm.departure_date, access_token_hash:tokenHash, is_active:true }
      });
      const link = `${window.location.origin}/welcome/?token=${encodeURIComponent(token)}`;
      setNewGuestLink(link);
      setGuestForm(v=>({...v,guest_name:''}));
      await loadGuestStays(selected);
      setNotice('Guest stay created. Copy the private TV link now; the raw access token is not stored and cannot be retrieved later.');
    } catch(err) { setError(err.message || 'Could not create guest stay.'); }
    finally { setBusy(false); }
  };

  const setGuestStayActive = async stay => {
    setBusy(true); setError(''); setNotice('');
    try {
      await request(`/rest/v1/guest_stays?id=eq.${encodeURIComponent(stay.id)}`, {
        method:'PATCH', token:session.access_token,
        headers:{ Prefer:'return=minimal' }, body:{ is_active:!stay.is_active }
      });
      await loadGuestStays(selected);
      setNotice(stay.is_active ? 'Guest TV access disabled.' : 'Guest stay reactivated. The original TV link remains valid.');
    } catch(err) { setError(err.message || 'Could not update guest access.'); }
    finally { setBusy(false); }
  };

  const loadWelcomeSettings = async residence => {
    if (!session?.access_token || !residence?.id) return;
    try {
      const rows = await request(`/rest/v1/residence_welcome_settings?select=*&residence_id=eq.${encodeURIComponent(residence.id)}&limit=1`, { token: session.access_token });
      setWelcomeSettings(rows?.[0] || { wifi_network:'', wifi_password:'', guest_assistance_phone:'+254 112 415 949', house_guide_url:'', welcome_message:'We are delighted to have you with us. Settle in, make yourself comfortable, and let us take care of the details.', background_image_url:'', music_url:'' });
    } catch (err) {
      setWelcomeSettings({ wifi_network:'', wifi_password:'', guest_assistance_phone:'+254 112 415 949', house_guide_url:'', welcome_message:'We are delighted to have you with us. Settle in, make yourself comfortable, and let us take care of the details.', background_image_url:'', music_url:'' });
      setError(`Could not load guest welcome settings: ${err.message}`);
    }
  };

  const loadHouseGuide = async residence => {
    if (!session?.access_token || !residence?.id) return;
    try {
      const rows = await request(`/rest/v1/residence_house_guides?select=*&residence_id=eq.${encodeURIComponent(residence.id)}&limit=1`, { token:session.access_token });
      setHouseGuide(rows?.[0] || { arrival_instructions:'Please coordinate your arrival time with your host before travelling to the residence.', check_in_time:'As confirmed by your host', check_out_time:'As confirmed by your host', appliances:'Your host can assist with operating the television, kitchen appliances, hot water and other facilities.', house_rules:'Please respect neighbours and keep noise to a considerate level. Smoking and parties are not permitted unless your host has expressly agreed.', housekeeping:'For housekeeping, linen changes or additional supplies, please contact guest assistance.', local_recommendations:'Ask your host for recommendations on nearby restaurants, shopping, transport and places of interest.', emergency_info:'For urgent assistance at the residence, contact the guest assistance number shown in this guide. For emergencies, contact the relevant local emergency services.', published:false });
    } catch(err) { setHouseGuide({ arrival_instructions:'Please coordinate your arrival time with your host before travelling to the residence.', check_in_time:'As confirmed by your host', check_out_time:'As confirmed by your host', appliances:'Your host can assist with operating the television, kitchen appliances, hot water and other facilities.', house_rules:'Please respect neighbours and keep noise to a considerate level. Smoking and parties are not permitted unless your host has expressly agreed.', housekeeping:'For housekeeping, linen changes or additional supplies, please contact guest assistance.', local_recommendations:'Ask your host for recommendations on nearby restaurants, shopping, transport and places of interest.', emergency_info:'For urgent assistance at the residence, contact the guest assistance number shown in this guide. For emergencies, contact the relevant local emergency services.', published:false }); setError(`Could not load House Guide: ${err.message}`); }
  };

  const saveHouseGuide = async event => {
    event.preventDefault();
    if (!selected) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const guideUrl = window.location.origin + '/house-guide/' + selected.slug + '/';
      const rows = await request('/rest/v1/residence_house_guides?on_conflict=residence_id', {
        method:'POST', token:session.access_token,
        headers:{ Prefer:'resolution=merge-duplicates,return=representation' },
        body:{ residence_id:selected.id, ...houseGuide, updated_at:new Date().toISOString() }
      });
      if (!rows?.length) throw new Error('No House Guide changes were saved. Check owner permissions.');
      setHouseGuide(rows[0]);
      if (rows[0].published) {
        await request('/rest/v1/residence_welcome_settings?on_conflict=residence_id', {
          method:'POST', token:session.access_token,
          headers:{ Prefer:'resolution=merge-duplicates,return=minimal' },
          body:{ residence_id:selected.id, wifi_network:welcomeSettings.wifi_network || '', wifi_password:welcomeSettings.wifi_password || '', guest_assistance_phone:welcomeSettings.guest_assistance_phone || '', house_guide_url:guideUrl, welcome_message:welcomeSettings.welcome_message || '', background_image_url:welcomeSettings.background_image_url || '', music_url:welcomeSettings.music_url || '', updated_at:new Date().toISOString() }
        });
        setWelcomeSettings(v=>({...v,house_guide_url:guideUrl}));
        setNotice('House Guide published. The TV QR code now points to this guide.');
      } else {
        setNotice('House Guide saved as a draft. Publish it to activate the TV QR code.');
      }
    } catch(err) { setError(err.message || 'Could not save the House Guide.'); }
    finally { setBusy(false); }
  };

  const saveWelcomeSettings = async event => {
    event.preventDefault();
    if (!selected) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const body = {
        residence_id:selected.id,
        wifi_network:welcomeSettings.wifi_network || '',
        wifi_password:welcomeSettings.wifi_password || '',
        guest_assistance_phone:welcomeSettings.guest_assistance_phone || '',
        house_guide_url:welcomeSettings.house_guide_url || '',
        welcome_message:welcomeSettings.welcome_message || '',
        background_image_url:welcomeSettings.background_image_url || '',
        music_url:welcomeSettings.music_url || '',
        updated_at:new Date().toISOString()
      };

      // Update the existing residence settings row directly. This avoids relying
      // on PostgREST's upsert conflict target and gives us a reliable row count.
      let rows = await request(
        `/rest/v1/residence_welcome_settings?residence_id=eq.${encodeURIComponent(selected.id)}&select=*`,
        {
          method:'PATCH',
          token:session.access_token,
          headers:{ Prefer:'return=representation' },
          body
        }
      );

      // A residence may not have a settings row yet. Create it only when the
      // direct update found nothing.
      if (!rows?.length) {
        rows = await request('/rest/v1/residence_welcome_settings', {
          method:'POST',
          token:session.access_token,
          headers:{ Prefer:'return=representation' },
          body
        });
      }

      if (!rows?.length) throw new Error('No settings were saved. Check the residence owner permissions.');
      setWelcomeSettings(rows[0]);
      setNotice('Guest welcome settings saved securely. The TV will refresh automatically.');
    } catch(err) { setError(err.message || 'Could not save guest welcome settings.'); }
    finally { setBusy(false); }
  };

  const moveImage = async (image, direction) => {
    const index = images.findIndex(item => item.id === image.id);
    const targetIndex = index + direction;
    if (index < 0 || targetIndex < 0 || targetIndex >= images.length || busy) return;
    const current = images[index];
    const target = images[targetIndex];
    setBusy(true); setError(''); setNotice('');
    try {
      await Promise.all([
        request(`/rest/v1/residence_images?id=eq.${encodeURIComponent(current.id)}`, {
          method: 'PATCH', token: session.access_token,
          headers: { Prefer: 'return=minimal' }, body: { sort_order: target.sort_order }
        }),
        request(`/rest/v1/residence_images?id=eq.${encodeURIComponent(target.id)}`, {
          method: 'PATCH', token: session.access_token,
          headers: { Prefer: 'return=minimal' }, body: { sort_order: current.sort_order }
        })
      ]);
      await loadImages(selected);
      setNotice('Gallery order updated.');
    } catch (err) { setError(err.message || 'Could not reorder gallery images.'); }
    finally { setBusy(false); }
  };

  const setImagePublished = async image => {
    setBusy(true); setError(''); setNotice('');
    try {
      const rows = await request(`/rest/v1/residence_images?id=eq.${encodeURIComponent(image.id)}&select=id,is_published`, {
        method: 'PATCH', token: session.access_token,
        headers: { Prefer: 'return=representation' },
        body: { is_published: !image.is_published }
      });
      if (!rows?.length) throw new Error('The gallery record was not updated. Check the owner permissions.');
      setImages(current => current.map(item => item.id === image.id ? { ...item, is_published: rows[0].is_published } : item));
      setNotice(rows[0].is_published ? 'Image published for the public gallery.' : 'Image hidden from the public gallery.');
    } catch (err) { setError(err.message || 'Could not update image visibility.'); }
    finally { setBusy(false); }
  };

  const chooseResidence = residence => {
    setSelected(residence); setDraft({ ...residence }); setImages([]); setFile(null);
    setError(''); setNotice('');
    loadImages(residence);
    loadWelcomeSettings(residence);
    loadHouseGuide(residence);
    loadGuestStays(residence);
    setNewGuestLink('');
  };

  const handleLogin = async event => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('The admin portal needs its Supabase Project URL and publishable/anon key in the site build settings.');
      const data = await request('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email.trim(), password } });
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
      setSession(data); setPassword(''); setLoading(true);
    } catch (err) { setError(err.message || 'Sign-in failed. Check your email and password.'); }
    finally { setBusy(false); }
  };

  const handlePasswordReset = async event => {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      if (!recoverySession?.access_token) throw new Error('This password-reset link is invalid or incomplete. Request a fresh reset email.');
      if (newPassword.length < 8) throw new Error('Choose a password with at least 8 characters.');
      if (newPassword !== confirmPassword) throw new Error('The passwords do not match.');
      await request('/auth/v1/user', { method: 'PUT', token: recoverySession.access_token, body: { password: newPassword } });
      const data = { ...recoverySession, token_type: 'bearer' };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
      setSession(data); setRecoverySession(null);
      setNewPassword(''); setConfirmPassword('');
      setNotice('Your password has been updated. Your admin access is being checked.');
    } catch (err) {
      setError(err.message || 'Unable to update your password. The reset link may have expired.');
    } finally { setBusy(false); }
  };

  const saveResidence = async event => {
    event.preventDefault();
    if (!selected || !draft) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const updated = await request(
        `/rest/v1/residences?id=eq.${encodeURIComponent(selected.id)}&select=id,name,slug,location,description,is_active`,
        {
          method: 'PATCH', token: session.access_token,
          headers: { Prefer: 'return=representation' },
          body: {
            name: draft.name.trim(), slug: draft.slug.trim(),
            location: draft.location.trim(), description: draft.description || '',
            is_active: Boolean(draft.is_active)
          }
        }
      );
      if (!updated?.length) throw new Error('No residence was updated. Check that your owner UPDATE policy is active.');
      const row = updated[0];
      setSelected(row); setDraft({ ...row });
      setResidences(current => current.map(item => item.id === row.id ? row : item));
      setNotice('Residence details saved successfully.');
    } catch (err) { setError(err.message || 'Could not save residence changes.'); }
    finally { setBusy(false); }
  };

  const uploadImage = async event => {
    event.preventDefault();
    if (!selected || !file) return;
    setBusy(true); setError(''); setNotice('');
    try {
      if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
      if (file.size > 12 * 1024 * 1024) throw new Error('Please choose an image smaller than 12 MB.');
      const safeName = file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
      const objectName = `${Date.now()}-${safeName || 'residence-image'}`;
      const path = `${selected.id}/${objectName}`;
      await request(`/storage/v1/object/${BUCKET}/${path.split('/').map(encodeURIComponent).join('/')}`, {
        method: 'POST', token: session.access_token, body: file,
        headers: { 'Content-Type': file.type, 'x-upsert': 'false' }
      });
      const user = await request('/auth/v1/user', { token: session.access_token });
      await request('/rest/v1/residence_images', {
        method: 'POST', token: session.access_token,
        headers: { Prefer: 'return=minimal' },
        body: {
          residence_id: selected.id,
          storage_path: path,
          alt_text: file.name.replace(/\\.[^.]+$/, '').replace(/[-_]+/g, ' '),
          sort_order: images.length,
          is_published: false,
          created_by: user.id
        }
      });
      setFile(null);
      await loadImages(selected);
      setNotice('Image uploaded and added to the gallery as a draft. Publish it when you are ready for it to appear on the public website.');
    } catch (err) { setError(err.message || 'Image upload failed.'); }
    finally { setBusy(false); }
  };

  const refresh = () => {
    if (session?.access_token) { setLoading(true); setError(''); loadDashboard(session); }
  };

  return <div className="hoa-admin">
    <style>{styles}</style>
    <div className="hoa-admin-wrap">
      <header className="hoa-admin-top">
        <a className="hoa-admin-brand" href="/">HOUSE <i>of</i> AMELIA<small>ADMINISTRATION</small></a>
        {session && <button className="hoa-admin-button" onClick={signOut}><LogOut size={15}/> Sign out</button>}
        {!session && <a className="hoa-admin-button" href="/"><ArrowLeft size={15}/> Back to website</a>}
      </header>

      {!session && recoverySession ? <section className="hoa-admin-panel">
        <span className="hoa-admin-eyebrow">ACCOUNT SECURITY</span>
        <h1>Choose a new password.</h1>
        <p className="hoa-admin-sub">Enter a new password for your House of Amelia administrator account.</p>
        {recoverySession.invalid && <div className="hoa-admin-error" role="alert">This reset link is incomplete. Please request a fresh password-reset email.</div>}
        {!recoverySession.invalid && <form onSubmit={handlePasswordReset}>
          <label className="hoa-admin-field">New password
            <input type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="At least 8 characters"/>
          </label>
          <label className="hoa-admin-field">Confirm new password
            <input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Enter the password again"/>
          </label>
          {error && <div className="hoa-admin-error" role="alert">{error}</div>}
          <button className="hoa-admin-button primary" type="submit" disabled={busy} style={{width:'100%',marginTop:24}}>{busy ? 'Updating password…' : 'Update password'}</button>
        </form>}
        <p className="hoa-admin-note">For security, this reset link can only be used while it remains valid.</p>
      </section> : !session ? <section className="hoa-admin-panel">
        <span className="hoa-admin-eyebrow">PRIVATE MANAGEMENT AREA</span>
        <h1>Welcome back.</h1>
        <p className="hoa-admin-sub">Sign in with your House of Amelia administrator account to manage your residences.</p>
        <form onSubmit={handleLogin}>
          <label className="hoa-admin-field">Administrator email
            <input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/>
          </label>
          <label className="hoa-admin-field">Password
            <input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Your password"/>
          </label>
          {error && <div className="hoa-admin-error" role="alert">{error}</div>}
          <button className="hoa-admin-button primary" type="submit" disabled={busy} style={{width:'100%',marginTop:24}}>{busy ? 'Signing in…' : 'Sign in securely'}</button>
        </form>
        {error && <div className="hoa-admin-error" role="alert">{error}</div>}
        <p className="hoa-admin-note"><ShieldCheck size={13} style={{verticalAlign:'-2px'}}/> Access is checked against your Supabase residence owner permissions.</p>
      </section> : <main>
        <span className="hoa-admin-eyebrow">HOUSE OF AMELIA · CONTROL CENTRE</span>
        <h1>Your residences.</h1>
        <p className="hoa-admin-sub">Edit property details and manage the image files stored for each residence. Your account is checked against Supabase owner permissions.</p>
        <div className="hoa-admin-status"><CheckCircle2 size={17}/> {notice || 'Administrator session active'}</div>
        {error && <div className="hoa-admin-error" role="alert">{error}</div>}
        <div className="hoa-admin-toolbar">
          <strong style={{fontSize:13,fontWeight:600}}>Your properties <span style={{color:'#8b938b'}}>({residences.length})</span></strong>
          <button className="hoa-admin-button" onClick={refresh} disabled={loading}><RefreshCw size={14}/> Refresh</button>
        </div>
        {loading ? <p className="hoa-admin-sub">Loading your residence access…</p> : <div className="hoa-admin-grid">
          {residences.map(residence => <article className="hoa-admin-card" key={residence.id}>
            <div className="hoa-admin-card-icon"><Building2 size={20}/></div>
            <h2>{residence.name}</h2>
            <p>{residence.location || residence.slug || 'Residence record'}</p>
            <small>{residence.is_active ? 'Active residence' : 'Inactive residence'}</small>
            <button className="hoa-admin-button" style={{marginTop:18}} onClick={() => chooseResidence(residence)}>Manage residence</button>
          </article>)}
        </div>}
        {!loading && !error && residences.length === 0 && <p className="hoa-admin-sub">No residences are currently available to this account.</p>}

        {selected && draft && <section className="hoa-admin-editor">
          <div className="hoa-admin-editor-head">
            <div><span className="hoa-admin-eyebrow">PROPERTY EDITOR</span><h2>{selected.name}</h2></div>
            <button className="hoa-admin-button" onClick={() => { setSelected(null); setDraft(null); setImages([]); }}> <X size={14}/> Close editor</button>
          </div>
          <form onSubmit={saveResidence}>
            <div className="hoa-admin-form-grid">
              <label className="hoa-admin-field">Residence name
                <input required maxLength={120} value={draft.name || ''} onChange={e => setDraft(v => ({...v,name:e.target.value}))}/>
              </label>
              <label className="hoa-admin-field">URL slug
                <input required maxLength={120} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={draft.slug || ''} onChange={e => setDraft(v => ({...v,slug:e.target.value.toLowerCase()}))}/>
              </label>
              <label className="hoa-admin-field" style={{gridColumn:'1 / -1'}}>Location
                <input maxLength={180} value={draft.location || ''} onChange={e => setDraft(v => ({...v,location:e.target.value}))}/>
              </label>
              <label className="hoa-admin-field" style={{gridColumn:'1 / -1'}}>Description
                <textarea maxLength={5000} value={draft.description || ''} onChange={e => setDraft(v => ({...v,description:e.target.value}))}/>
              </label>
            </div>
            <label className="hoa-admin-check"><input type="checkbox" checked={Boolean(draft.is_active)} onChange={e => setDraft(v => ({...v,is_active:e.target.checked}))}/> Residence is active</label>
            <div style={{marginTop:22}}><button className="hoa-admin-button primary" type="submit" disabled={busy}><Save size={14}/> {busy ? 'Saving…' : 'Save residence details'}</button></div>
          </form>

          <div className="hoa-admin-section">
            <h3>Guest welcome screen</h3>
            <p className="hoa-admin-sub">Private Wi-Fi and guest information for this residence. These details are not displayed on public residence pages.</p>
            <form onSubmit={saveWelcomeSettings}>
              <div className="hoa-admin-form-grid">
                <label className="hoa-admin-field">Wi-Fi network name
                  <input maxLength={120} value={welcomeSettings.wifi_network || ''} onChange={e=>setWelcomeSettings(v=>({...v,wifi_network:e.target.value}))}/>
                </label>
                <label className="hoa-admin-field">Wi-Fi password
                  <input type="password" autoComplete="new-password" maxLength={180} value={welcomeSettings.wifi_password || ''} onChange={e=>setWelcomeSettings(v=>({...v,wifi_password:e.target.value}))}/>
                </label>
                <label className="hoa-admin-field">Guest assistance phone
                  <input maxLength={40} value={welcomeSettings.guest_assistance_phone || ''} onChange={e=>setWelcomeSettings(v=>({...v,guest_assistance_phone:e.target.value}))}/>
                </label>
                <label className="hoa-admin-field">House guide URL
                  <input type="url" maxLength={500} placeholder="https://..." value={welcomeSettings.house_guide_url || ''} onChange={e=>setWelcomeSettings(v=>({...v,house_guide_url:e.target.value}))}/>
                </label>
                <label className="hoa-admin-field" style={{gridColumn:'1 / -1'}}>Welcome message
                  <textarea maxLength={1000} value={welcomeSettings.welcome_message || ''} onChange={e=>setWelcomeSettings(v=>({...v,welcome_message:e.target.value}))}/>
                </label>
                <label className="hoa-admin-field" style={{gridColumn:'1 / -1'}}>Background image URL (optional)
                  <input type="url" maxLength={1000} placeholder="https://..." value={welcomeSettings.background_image_url || ''} onChange={e=>setWelcomeSettings(v=>({...v,background_image_url:e.target.value}))}/>
                </label>
                <label className="hoa-admin-field" style={{gridColumn:'1 / -1'}}>Welcome background music URL (optional)
                  <input type="url" maxLength={1000} placeholder="https://.../welcome-music.mp3" value={welcomeSettings.music_url || ''} onChange={e=>setWelcomeSettings(v=>({...v,music_url:e.target.value}))}/>
                </label>
                <p className="hoa-admin-sub" style={{gridColumn:'1 / -1'}}>Use a direct HTTPS link to an MP3 or supported audio file. The TV will attempt to start it; guests can also use the Play Music control if the TV browser blocks autoplay. Published residence photos rotate automatically every 8 seconds.</p>
              </div>
              <div style={{marginTop:20}}><button className="hoa-admin-button primary" type="submit" disabled={busy}><Save size={14}/> {busy ? 'Saving…' : 'Save guest welcome settings'}</button></div>
            </form>
          </div>

          <div className="hoa-admin-section">
            <h3>Digital House Guide</h3>
            <p className="hoa-admin-sub">Create the guest handbook for this residence. Save it as a draft while details are being completed, then publish it to activate the QR code on the TV welcome screen.</p>
            <form onSubmit={saveHouseGuide}>
              <div className="hoa-admin-form-grid">
                <label className="hoa-admin-field">Arrival instructions
                  <textarea maxLength={3000} value={houseGuide.arrival_instructions || ''} onChange={e=>setHouseGuide(v=>({...v,arrival_instructions:e.target.value}))}/>
                </label>
                <label className="hoa-admin-field">Check-in time
                  <input maxLength={120} value={houseGuide.check_in_time || ''} onChange={e=>setHouseGuide(v=>({...v,check_in_time:e.target.value}))}/>
                </label>
                <label className="hoa-admin-field">Check-out time
                  <input maxLength={120} value={houseGuide.check_out_time || ''} onChange={e=>setHouseGuide(v=>({...v,check_out_time:e.target.value}))}/>
                </label>
                <label className="hoa-admin-field">Using appliances & facilities
                  <textarea maxLength={3000} value={houseGuide.appliances || ''} onChange={e=>setHouseGuide(v=>({...v,appliances:e.target.value}))}/>
                </label>
                <label className="hoa-admin-field">House rules
                  <textarea maxLength={3000} value={houseGuide.house_rules || ''} onChange={e=>setHouseGuide(v=>({...v,house_rules:e.target.value}))}/>
                </label>
                <label className="hoa-admin-field">Housekeeping & support
                  <textarea maxLength={3000} value={houseGuide.housekeeping || ''} onChange={e=>setHouseGuide(v=>({...v,housekeeping:e.target.value}))}/>
                </label>
                <label className="hoa-admin-field">Local recommendations
                  <textarea maxLength={3000} value={houseGuide.local_recommendations || ''} onChange={e=>setHouseGuide(v=>({...v,local_recommendations:e.target.value}))}/>
                </label>
                <label className="hoa-admin-field">Safety & emergency information
                  <textarea maxLength={3000} value={houseGuide.emergency_info || ''} onChange={e=>setHouseGuide(v=>({...v,emergency_info:e.target.value}))}/>
                </label>
              </div>
              <label className="hoa-admin-check"><input type="checkbox" checked={Boolean(houseGuide.published)} onChange={e=>setHouseGuide(v=>({...v,published:e.target.checked}))}/> Publish this House Guide</label>
              <p className="hoa-admin-sub">Guide address: {window.location.origin}/house-guide/{selected.slug}/</p>
              <div style={{marginTop:18}}><button className="hoa-admin-button primary" type="submit" disabled={busy}><Save size={14}/> {busy ? 'Saving…' : 'Save House Guide'}</button></div>
            </form>
          </div>

          <div className="hoa-admin-section">
            <h3>Guest stays & TV access</h3>
            <p className="hoa-admin-sub">Create a dated guest stay and generate a private link for the residence TV. Share the link only with the relevant guest or install it on the TV for their stay.</p>
            <form onSubmit={createGuestStay}>
              <div className="hoa-admin-form-grid">
                <label className="hoa-admin-field">Guest name
                  <input required maxLength={120} value={guestForm.guest_name} onChange={e=>setGuestForm(v=>({...v,guest_name:e.target.value}))} placeholder="Guest name"/>
                </label>
                <label className="hoa-admin-field">Arrival date
                  <input type="date" required value={guestForm.arrival_date} onChange={e=>setGuestForm(v=>({...v,arrival_date:e.target.value}))}/>
                </label>
                <label className="hoa-admin-field">Departure date
                  <input type="date" required min={guestForm.arrival_date} value={guestForm.departure_date} onChange={e=>setGuestForm(v=>({...v,departure_date:e.target.value}))}/>
                </label>
              </div>
              <div style={{marginTop:18}}><button className="hoa-admin-button primary" type="submit" disabled={busy}><Save size={14}/> {busy ? 'Creating…' : 'Create guest stay & TV link'}</button></div>
            </form>
            {newGuestLink && <div className="hoa-admin-notice" style={{marginTop:18}}>
              <strong>Private TV link — copy it now</strong>
              <input readOnly value={newGuestLink} style={{display:'block',width:'100%',marginTop:9,padding:10,border:'1px solid #cbd8cb',background:'#fff',color:'#25352e'}} onFocus={e=>e.target.select()}/>
              <button type="button" className="hoa-admin-button" style={{marginTop:10}} onClick={()=>{navigator.clipboard?.writeText(newGuestLink);setNotice('TV link copied.');}}>Copy TV link</button>
              <a href={newGuestLink} target="_blank" rel="noreferrer" style={{marginLeft:14,color:'#315447',fontSize:12}}>Open TV screen</a>
              <p style={{fontSize:11,marginBottom:0}}>The link contains the guest access token. It is shown only at creation; if lost, disable this stay and create a new one.</p>
            </div>}
            <div style={{marginTop:22}}>
              {guestStays.length ? guestStays.map(stay=><div key={stay.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:14,flexWrap:'wrap',borderTop:'1px solid #e7e7df',padding:'13px 0'}}>
                <div><strong style={{fontSize:13}}>{stay.guest_name}</strong><div style={{fontSize:11,color:'#778078',marginTop:5}}>{stay.arrival_date} — {stay.departure_date}</div><small style={{color:stay.is_active?'#38654b':'#8b3324'}}>{stay.is_active?'Access enabled':'Access disabled'}</small></div>
                <button type="button" className="hoa-admin-button" disabled={busy} onClick={()=>setGuestStayActive(stay)}>{stay.is_active?'Disable TV access':'Reactivate access'}</button>
              </div>) : <p className="hoa-admin-note">No guest stays have been created for this residence yet.</p>}
            </div>
          </div>

          <div className="hoa-admin-section">
            <h3>Residence images</h3>
            <p className="hoa-admin-sub">Upload photographs and choose which ones appear in the public residence gallery. Draft images are not listed on the website. The Storage bucket is public, so anyone with a direct file URL may still view an image.</p>
            <form className="hoa-admin-upload" onSubmit={uploadImage}>
              <label className="hoa-admin-button"><ImagePlus size={15}/> Choose image
                <input type="file" accept="image/*" hidden onChange={e => setFile(e.target.files?.[0] || null)}/>
              </label>
              <span style={{fontSize:11,color:'#778078'}}>{file ? file.name : 'JPG, PNG, WebP or other image · max 12 MB'}</span>
              <button className="hoa-admin-button primary" type="submit" disabled={!file || busy}><Upload size={14}/> Upload</button>
            </form>
            <div className="hoa-admin-files">
              {images.map(item => <div className="hoa-admin-file" key={item.id}>
                <img src={item.url} alt={item.alt_text || item.name} loading="lazy"/>
                <a href={item.url} target="_blank" rel="noreferrer">{item.name}</a>
                <div className="hoa-admin-upload" style={{marginTop:8,gap:6}}>
                  <button type="button" className="hoa-admin-button" disabled={busy || images.findIndex(entry => entry.id === item.id) === 0} onClick={() => moveImage(item,-1)}>Move up</button>
                  <button type="button" className="hoa-admin-button" disabled={busy || images.findIndex(entry => entry.id === item.id) === images.length-1} onClick={() => moveImage(item,1)}>Move down</button>
                </div>
                <label className="hoa-admin-check" style={{marginTop:8}}>
                  <input type="checkbox" checked={Boolean(item.is_published)} disabled={busy} onChange={() => setImagePublished(item)}/>
                  Show on public website
                </label>
                <small style={{display:'block',marginTop:6,color:'#778078'}}>{item.is_published ? 'Published' : 'Draft — hidden from gallery'}</small>
              </div>)}
              {images.length === 0 && <p className="hoa-admin-note">No uploaded images were found in this residence folder.</p>}
            </div>
            <p className="hoa-admin-note">New uploads are saved as unpublished gallery records. Tick “Show on public website” to publish an image. Existing website photographs are not changed or deleted.</p>
          </div>
        </section>}
      </main>}

      <footer className="hoa-admin-footer"><span>© {new Date().getFullYear()} House of Amelia</span><span>Private administrator access</span></footer>
    </div>
  </div>;
}
