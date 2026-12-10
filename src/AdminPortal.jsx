import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Building2, CheckCircle2, LogOut, RefreshCw, ShieldCheck } from 'lucide-react';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const SESSION_KEY = 'hoa-admin-session';

const styles = `
.hoa-admin{min-height:100vh;background:#f4f3ee;color:#25352e;font-family:inherit;padding:36px 22px 64px}
.hoa-admin *{box-sizing:border-box}.hoa-admin-wrap{max-width:1120px;margin:0 auto}
.hoa-admin-top{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:54px}
.hoa-admin-brand{font-family:Georgia,serif;font-size:23px;letter-spacing:.08em;color:#173c36}.hoa-admin-brand small{display:block;font:600 9px/1.5 Arial,sans-serif;letter-spacing:.2em;color:#9b8051}
.hoa-admin-link,.hoa-admin-button{display:inline-flex;align-items:center;justify-content:center;gap:9px;border:1px solid #d7d8cf;background:transparent;color:#29453a;padding:11px 15px;text-decoration:none;font-size:12px;cursor:pointer}
.hoa-admin-button.primary{background:#173c36;border-color:#173c36;color:white}.hoa-admin-button:disabled{opacity:.55;cursor:not-allowed}
.hoa-admin-eyebrow{font-size:10px;font-weight:700;letter-spacing:.2em;color:#9b8051;text-transform:uppercase}
.hoa-admin h1{font:400 clamp(34px,5vw,52px)/1.1 Georgia,serif;margin:12px 0;color:#203a31}
.hoa-admin-sub{color:#6d776f;max-width:650px;font-size:14px;line-height:1.8}
.hoa-admin-panel{max-width:480px;margin:7vh auto 0;background:#fff;padding:38px;border:1px solid #e3e2da;box-shadow:0 18px 60px #1d30200b}
.hoa-admin-panel h1{font-size:38px}.hoa-admin-field{display:block;margin:19px 0 0;font-size:12px;font-weight:600;color:#45564b}
.hoa-admin-field input{display:block;width:100%;margin-top:8px;border:1px solid #d9ddd5;background:#fff;padding:13px 14px;font:14px inherit;color:#25352e;outline-color:#9b8051}
.hoa-admin-error{margin:16px 0;padding:12px 14px;background:#fff0ed;border:1px solid #f0c8bf;color:#8b3324;font-size:12px;line-height:1.6}
.hoa-admin-note{margin-top:18px;color:#778078;font-size:11px;line-height:1.7}
.hoa-admin-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(245px,1fr));gap:18px;margin-top:34px}
.hoa-admin-card{background:#fff;border:1px solid #e3e2da;padding:24px;min-height:190px;display:flex;flex-direction:column}
.hoa-admin-card-icon{width:40px;height:40px;display:grid;place-items:center;background:#edf0e9;color:#315447;margin-bottom:20px}
.hoa-admin-card h2{font:400 23px/1.2 Georgia,serif;margin:0 0 7px;color:#233b31}
.hoa-admin-card p{font-size:12px;color:#788078;line-height:1.6;margin:0 0 15px}
.hoa-admin-card small{margin-top:auto;color:#9b8051;font-size:10px;letter-spacing:.08em;text-transform:uppercase}
.hoa-admin-status{display:flex;align-items:center;gap:8px;color:#38654b;font-size:12px;margin-top:20px}
.hoa-admin-footer{border-top:1px solid #deded5;margin-top:50px;padding-top:18px;color:#899087;font-size:11px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
@media(max-width:600px){.hoa-admin{padding:22px 15px 44px}.hoa-admin-top{margin-bottom:34px}.hoa-admin-panel{padding:25px 20px}.hoa-admin-brand{font-size:19px}}
`;

async function supabaseRequest(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    method,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token || SUPABASE_ANON_KEY}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(method === 'GET' ? { Accept: 'application/json' } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.msg || payload.message || payload.error_description || payload.error || `Request failed (${response.status})`);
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
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(Boolean(getSavedSession()));
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const signOut = useCallback(async () => {
    const current = session || getSavedSession();
    try {
      if (current?.access_token && SUPABASE_URL && SUPABASE_ANON_KEY) {
        await supabaseRequest('/auth/v1/logout', { method: 'POST', token: current.access_token });
      }
    } catch { /* Clear the local session even if the network request fails. */ }
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
    setResidences([]);
    setPassword('');
    setError('');
    setNotice('');
  }, [session]);

  const loadDashboard = useCallback(async current => {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      setError('The admin portal is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the site build environment.');
      setLoading(false);
      return;
    }
    try {
      const user = await supabaseRequest('/auth/v1/user', { token: current.access_token });
      const memberships = await supabaseRequest(
        `/rest/v1/residence_members?select=residence_id,role&user_id=eq.${encodeURIComponent(user.id)}&role=eq.owner`,
        { token: current.access_token }
      );
      if (!memberships.length) throw new Error('This account does not have owner access to any residence. Please contact the site administrator.');
      const ids = [...new Set(memberships.map(item => item.residence_id))];
      const residenceRows = await supabaseRequest(
        `/rest/v1/residences?select=id,name,slug&id=in.(${ids.map(encodeURIComponent).join(',')})&order=name.asc`,
        { token: current.access_token }
      );
      setResidences(residenceRows);
      setError('');
      setNotice('Your owner access has been verified.');
    } catch (err) {
      if (/invalid.*token|jwt|session/i.test(err.message)) {
        sessionStorage.removeItem(SESSION_KEY);
        setSession(null);
      }
      setError(err.message || 'Unable to load your residences. Check your Supabase permissions and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session?.access_token) loadDashboard(session);
    else setLoading(false);
  }, [session, loadDashboard]);

  const handleLogin = async event => {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('The admin portal is not configured yet. The website build needs its Supabase Project URL and anon/publishable key.');
      const data = await supabaseRequest('/auth/v1/token?grant_type=password', {
        method: 'POST',
        body: { email: email.trim(), password }
      });
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
      setSession(data);
      setPassword('');
      setLoading(true);
    } catch (err) {
      setError(err.message || 'Sign-in failed. Check your email and password.');
    } finally { setBusy(false); }
  };

  const refresh = () => { if (session?.access_token) { setLoading(true); setError(''); loadDashboard(session); } };

  return <div className="hoa-admin">
    <style>{styles}</style>
    <div className="hoa-admin-wrap">
      <header className="hoa-admin-top">
        <a className="hoa-admin-brand" href="/">HOUSE <i>of</i> AMELIA<small>ADMINISTRATION</small></a>
        {session && <button className="hoa-admin-button" onClick={signOut}><LogOut size={15}/> Sign out</button>}
        {!session && <a className="hoa-admin-link" href="/"><ArrowLeft size={15}/> Back to website</a>}
      </header>

      {!session ? <section className="hoa-admin-panel">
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
        <p className="hoa-admin-note"><ShieldCheck size={13} style={{verticalAlign:'-2px'}}/> Access is checked against your Supabase residence owner permissions. This page does not create or change accounts.</p>
      </section> : <main>
        <span className="hoa-admin-eyebrow">HOUSE OF AMELIA · CONTROL CENTRE</span>
        <h1>Your residences.</h1>
        <p className="hoa-admin-sub">Manage your property collection from one secure place. Your signed-in account is checked against the owner permissions in Supabase.</p>
        <div className="hoa-admin-status"><CheckCircle2 size={17}/> {notice || 'Administrator session active'}</div>
        {error && <div className="hoa-admin-error" role="alert">{error}</div>}
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,marginTop:26}}>
          <strong style={{fontSize:13,fontWeight:600}}>Your properties <span style={{color:'#8b938b'}}>({residences.length})</span></strong>
          <button className="hoa-admin-button" onClick={refresh} disabled={loading}><RefreshCw size={14}/> Refresh</button>
        </div>
        {loading ? <p className="hoa-admin-sub">Loading your residence access…</p> : <div className="hoa-admin-grid">
          {residences.map(residence => <article className="hoa-admin-card" key={residence.id}>
            <div className="hoa-admin-card-icon"><Building2 size={20}/></div>
            <h2>{residence.name}</h2>
            <p>{residence.slug || 'Residence record'}</p>
            <small>Owner access verified</small>
          </article>)}
        </div>}
        {!loading && !error && residences.length === 0 && <p className="hoa-admin-sub">No residences are currently available to this account.</p>}
        <p className="hoa-admin-note">This is the first release of the admin portal. Property editing, image uploads and publishing controls will be added after the existing residence fields and storage policies are confirmed.</p>
      </main>}

      <footer className="hoa-admin-footer"><span>© {new Date().getFullYear()} House of Amelia</span><span>Private administrator access</span></footer>
    </div>
  </div>;
}
