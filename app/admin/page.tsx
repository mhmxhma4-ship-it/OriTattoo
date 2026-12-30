"use client";

import { FormEvent, useEffect, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase";

type Booking = {
  id: string; customer_name: string; email: string; phone: string | null;
  service: string; appointment_date: string; appointment_time: string;
  idea: string; reference_image_path: string | null; reference_image_url?: string | null; status: string; admin_notes: string | null;
};
type PortfolioItem = { id: string; title: string; style: string; image_url: string; storage_path: string | null; is_published: boolean };
const tabs = ["Overview", "Bookings", "Clients", "Calendar", "Portfolio", "Settings"];

export default function AdminPage() {
  const [tab, setTab] = useState("Overview");
  const [supabaseReady, setSupabaseReady] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [settings, setSettings] = useState({ studio_name: "ORI TATTOO", instagram_url: "", contact_phone: "", booking_notice: "Your booking is pending until the studio confirms it." });
  const [blockedDate, setBlockedDate] = useState("");
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoTitle, setPhotoTitle] = useState("");
  const [photoStyle, setPhotoStyle] = useState("CUSTOM");

  async function loadData() {
    const supabase = createBrowserSupabase();
    const [b, p, s, d] = await Promise.all([
      supabase.from("bookings").select("*").order("appointment_date", { ascending: true }).order("appointment_time", { ascending: true }),
      supabase.from("portfolio_items").select("*").order("display_order", { ascending: true }),
      supabase.from("studio_settings").select("*").eq("id", 1).single(),
      supabase.from("blocked_dates").select("date").order("date"),
    ]);
    if (b.error) throw b.error;
    if (p.error) throw p.error;
    const bookingRows = (b.data ?? []) as Booking[];
    const withReferenceUrls = await Promise.all(bookingRows.map(async (booking) => {
      if (!booking.reference_image_path) return booking;
      const { data } = await supabase.storage.from("booking-references").createSignedUrl(booking.reference_image_path, 3600);
      return { ...booking, reference_image_url: data?.signedUrl ?? null };
    }));
    setBookings(withReferenceUrls);
    setPortfolio((p.data ?? []) as PortfolioItem[]);
    if (s.data) setSettings({ studio_name: s.data.studio_name, instagram_url: s.data.instagram_url ?? "", contact_phone: s.data.contact_phone ?? "", booking_notice: s.data.booking_notice ?? "" });
    setBlockedDates((d.data ?? []).map((x) => x.date));
  }

  async function verifyAdmin() {
    const supabase = createBrowserSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSignedIn(false); setChecking(false); return; }
    const { data, error } = await supabase.from("studio_admins").select("user_id").eq("user_id", user.id).maybeSingle();
    if (error || !data) {
      await supabase.auth.signOut();
      setMessage("Kjo llogari nuk ka leje administratori.");
      setSignedIn(false);
      setChecking(false);
      return;
    }
    setSignedIn(true);
    try { await loadData(); } catch (err) { setMessage(err instanceof Error ? err.message : "Nuk u ngarkuan te dhenat."); }
    setChecking(false);
  }

  useEffect(() => {
    try {
      createBrowserSupabase();
      setSupabaseReady(true);
      void verifyAdmin().catch(() => {
        setMessage("Shto Supabase URL dhe publishable key ne Railway.");
        setSupabaseReady(false);
        setChecking(false);
      });
    } catch {
      setMessage("Shto Supabase URL dhe publishable key ne Railway.");
      setSupabaseReady(false);
      setChecking(false);
    }
  }, []);

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const supabase = createBrowserSupabase();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await verifyAdmin();
    } catch (err) { setMessage(err instanceof Error ? err.message : "Hyrja deshtoi."); }
    finally { setBusy(false); }
  }

  async function updateStatus(id: string, status: string) {
    setBusy(true); setMessage("");
    const { error } = await createBrowserSupabase().from("bookings").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) setMessage(error.message); else await loadData();
    setBusy(false);
  }

  async function addPortfolio(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!photo || !photoTitle.trim()) { setMessage("Zgjidh foton dhe vendos titullin."); return; }
    setBusy(true); setMessage("");
    try {
      if (!["image/jpeg", "image/png", "image/webp"].includes(photo.type) || photo.size > 10 * 1024 * 1024) throw new Error("Foto duhet te jete JPG, PNG ose WEBP dhe maksimumi 10 MB.");
      const supabase = createBrowserSupabase();
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}-${photo.name.replace(/[^a-zA-Z0-9._-]/g, "")}`;
      const { error: uploadError } = await supabase.storage.from("portfolio").upload(path, photo, { contentType: photo.type });
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from("portfolio").getPublicUrl(path);
      const { error } = await supabase.from("portfolio_items").insert({ title: photoTitle.trim(), style: photoStyle, image_url: urlData.publicUrl, storage_path: path, is_published: true });
      if (error) throw error;
      setPhoto(null); setPhotoTitle(""); await loadData(); setMessage("Foto u shtua ne portfolio.");
    } catch (err) { setMessage(err instanceof Error ? err.message : "Ngarkimi deshtoi."); }
    finally { setBusy(false); }
  }

  async function deletePortfolio(item: PortfolioItem) {
    if (!confirm("Ta fshijme kete foto nga portfolio?")) return;
    setBusy(true);
    const supabase = createBrowserSupabase();
    const { error } = await supabase.from("portfolio_items").delete().eq("id", item.id);
    if (!error && item.storage_path) await supabase.storage.from("portfolio").remove([item.storage_path]);
    if (error) setMessage(error.message); else await loadData();
    setBusy(false);
  }

  async function saveSettings(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true);
    const { error } = await createBrowserSupabase().from("studio_settings").update(settings).eq("id", 1);
    setMessage(error ? error.message : "Cilesimet u ruajten.");
    setBusy(false);
  }

  async function addBlockedDate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!blockedDate) return; setBusy(true);
    const { error } = await createBrowserSupabase().from("blocked_dates").insert({ date: blockedDate, reason: "Closed by studio" });
    setMessage(error ? error.message : "Data u bllokua.");
    if (!error) { setBlockedDate(""); await loadData(); }
    setBusy(false);
  }

  async function removeBlockedDate(date: string) {
    setBusy(true);
    const { error } = await createBrowserSupabase().from("blocked_dates").delete().eq("date", date);
    setMessage(error ? error.message : "Bllokimi u hoq.");
    if (!error) await loadData();
    setBusy(false);
  }

  async function logout() {
    await createBrowserSupabase().auth.signOut();
    setSignedIn(false);
  }

  if (checking) return <main className="admin-login"><p>Loading studio workspace…</p></main>;
  if (!supabaseReady || !signedIn) return (
    <main className="admin-login">
      <form className="login-card" onSubmit={login}>
        <a className="brand" href="/"><span className="brand-mark">O</span><span>ORI<span className="gold">TATTOO</span><small>STUDIO ADMIN</small></span></a>
        <div className="section-kicker">PRIVATE WORKSPACE</div><h1>Owner sign in</h1>
        <label className="field-label" htmlFor="admin-email">EMAIL</label><input id="admin-email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Owner email"/>
        <label className="field-label" htmlFor="admin-password">PASSWORD</label><input id="admin-password" type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password"/>
        {message && <p className="form-error">{message}</p>}
        <button className="button button-gold submit-button" disabled={busy || !supabaseReady}>{busy ? "PLEASE WAIT…" : "SIGN IN"}</button>
        <a className="back-site" href="/">← Back to website</a>
      </form>
    </main>
  );

  const pending = bookings.filter((b) => b.status === "pending");
  const upcoming = bookings.filter((b) => b.status === "confirmed" && b.appointment_date >= new Date().toISOString().slice(0, 10));
  return (
    <main className="admin-shell">
      <aside className="admin-side"><a className="brand" href="/"><span className="brand-mark">O</span><span>ORI<span className="gold">TATTOO</span><small>STUDIO ADMIN</small></span></a><div className="admin-label">WORKSPACE</div>
        {tabs.map(t=><button key={t} onClick={()=>setTab(t)} className={tab===t?"admin-tab active":"admin-tab"}>{t==="Overview"?"◫":t==="Bookings"?"▤":t==="Calendar"?"▦":t==="Portfolio"?"▧":"⚙"}　{t}</button>)}
        <button className="back-site" onClick={logout}>Sign out ↗</button><a className="back-site" href="/">← Back to website</a>
      </aside>
      <section className="admin-main">
        <div className="admin-top"><span>STUDIO MANAGEMENT / {tab.toUpperCase()}</span><span className="admin-user">OWNER ●</span></div>
        <div className="admin-title"><div><div className="section-kicker">YOUR STUDIO AT A GLANCE</div><h1>{tab}</h1></div><span className="demo-tag">LIVE DATA</span></div>
        {message && <p className="admin-message">{message}</p>}
        {tab === "Overview" && <>
          <div className="stats-grid"><div className="stat-card"><small>NEW REQUESTS</small><b>{pending.length}</b><span>Awaiting review</span></div><div className="stat-card"><small>UPCOMING SESSIONS</small><b>{upcoming.length}</b><span>Confirmed appointments</span></div><div className="stat-card"><small>PORTFOLIO PHOTOS</small><b>{portfolio.length}</b><span>Published and draft items</span></div></div>
          <div className="admin-panel"><div className="panel-heading"><div><div className="section-kicker">LATEST ACTIVITY</div><h2>Recent booking requests</h2></div><button className="admin-inline" onClick={()=>setTab("Bookings")}>VIEW ALL ↗</button></div>
            {bookings.slice(0,6).map(b=><div className="booking-row" key={b.id}><div><b>{b.customer_name}</b><small>{b.service} · {b.email}</small></div><span>{b.appointment_date} · {String(b.appointment_time).slice(0,5)}</span><em className={b.status==="confirmed"?"confirmed":b.status==="pending"?"pending":"cancelled"}>{b.status.toUpperCase()}</em></div>)}
            {!bookings.length && <p className="admin-empty">No booking requests yet.</p>}
          </div>
        </>}
        {tab === "Bookings" && <div className="admin-panel"><div className="panel-heading"><h2>All booking requests</h2><button className="admin-inline" onClick={()=>void loadData()}>REFRESH ↻</button></div>
          {bookings.map(b=><article className="booking-detail" key={b.id}><div className="booking-detail-head"><div><b>{b.customer_name}</b><small>{b.email}{b.phone ? " · "+b.phone : ""}</small></div><span className={"status-pill "+b.status}>{b.status.toUpperCase()}</span></div><p>{b.service} · {b.appointment_date} at {String(b.appointment_time).slice(0,5)}</p><p>{b.idea}</p>{b.reference_image_url && <a className="admin-inline" href={b.reference_image_url} target="_blank" rel="noreferrer">OPEN REFERENCE PHOTO ↗</a>}<div className="admin-actions"><button onClick={()=>void updateStatus(b.id,"confirmed")} disabled={busy}>Confirm</button><button onClick={()=>void updateStatus(b.id,"completed")} disabled={busy}>Complete</button><button onClick={()=>void updateStatus(b.id,"cancelled")} disabled={busy}>Cancel</button><button onClick={()=>void updateStatus(b.id,"pending")} disabled={busy}>Set pending</button></div></article>)}
          {!bookings.length && <p className="admin-empty">No bookings yet.</p>}
        </div>}
        {tab === "Clients" && <div className="admin-panel"><div className="panel-heading"><h2>Client directory</h2><span>{new Set(bookings.map((b) => b.email)).size} CLIENTS</span></div>
          {[...new Map(bookings.map((b) => [b.email, b] as const)).values()].map(client=><div className="booking-row" key={client.email}><div><b>{client.customer_name}</b><small>{client.email}{client.phone ? " · "+client.phone : ""}</small></div><span>{bookings.filter((b)=>b.email===client.email).length} booking(s)</span><button className="admin-inline" onClick={()=>setTab("Bookings")}>VIEW BOOKINGS</button></div>)}
          {!bookings.length && <p className="admin-empty">Clients will appear after the first booking request.</p>}
        </div>}
        {tab === "Calendar" && <div className="admin-panel"><h2>Upcoming calendar</h2>
          {bookings.filter((b)=>b.status==="confirmed" && b.appointment_date >= new Date().toISOString().slice(0,10)).map(b=><div className="booking-row" key={b.id}><div><b>{b.appointment_date} · {String(b.appointment_time).slice(0,5)}</b><small>{b.customer_name} · {b.service}</small></div><span>{b.email}</span><em className="confirmed">CONFIRMED</em></div>)}
          <h2 className="calendar-subheading">Blocked dates</h2><p className="admin-empty">Block dates when the studio is closed. Booked times are automatically removed from the public booking form.</p><form className="inline-form" onSubmit={addBlockedDate}><input type="date" required value={blockedDate} onChange={e=>setBlockedDate(e.target.value)}/><button className="button button-gold" disabled={busy}>BLOCK DATE</button></form>{blockedDates.map(d=><div className="booking-row" key={d}><b>{d}</b><span>Studio closed</span><button className="admin-inline" onClick={()=>void removeBlockedDate(d)}>REMOVE</button></div>)}</div>}
        {tab === "Portfolio" && <div className="admin-panel"><h2>Manage portfolio</h2><form className="portfolio-upload" onSubmit={addPortfolio}><input required value={photoTitle} onChange={e=>setPhotoTitle(e.target.value)} placeholder="Photo title"/><select value={photoStyle} onChange={e=>setPhotoStyle(e.target.value)}><option>CUSTOM</option><option>BLACK & GREY</option><option>REALISM</option><option>FINE LINE</option><option>GEOMETRIC</option><option>TRADITIONAL</option></select><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setPhoto(e.target.files?.[0] ?? null)} required/><button className="button button-gold" disabled={busy}>UPLOAD PHOTO</button></form><div className="admin-portfolio-grid">{portfolio.map(item=><div className="admin-portfolio-card" key={item.id}><img src={item.image_url} alt={item.title}/><b>{item.title}</b><small>{item.style}</small><button className="admin-inline" onClick={()=>void deletePortfolio(item)}>DELETE</button></div>)}</div>{!portfolio.length && <p className="admin-empty">Portfolio is empty. Upload the artist's first photo.</p>}</div>}
        {tab === "Settings" && <div className="admin-panel"><h2>Studio settings</h2><form className="settings-form" onSubmit={saveSettings}><label className="field-label">STUDIO NAME</label><input value={settings.studio_name} onChange={e=>setSettings({...settings,studio_name:e.target.value})}/><label className="field-label">INSTAGRAM URL</label><input type="url" value={settings.instagram_url} onChange={e=>setSettings({...settings,instagram_url:e.target.value})} placeholder="https://instagram.com/..."/><label className="field-label">CONTACT PHONE</label><input value={settings.contact_phone} onChange={e=>setSettings({...settings,contact_phone:e.target.value})}/><label className="field-label">BOOKING NOTICE</label><textarea value={settings.booking_notice} onChange={e=>setSettings({...settings,booking_notice:e.target.value})}/><button className="button button-gold" disabled={busy}>SAVE SETTINGS</button></form></div>}
      </section>
    </main>
  );
}
