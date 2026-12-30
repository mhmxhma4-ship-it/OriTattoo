"use client";

import { FormEvent, useEffect, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase";

const fallbackWorks = [
  { title: "The Guardian", style: "BLACK & GREY", image_url: "https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?auto=format&fit=crop&w=900&q=85" },
  { title: "Sacred Geometry", style: "GEOMETRIC", image_url: "https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=900&q=85" },
  { title: "Fine Lines", style: "FINE LINE", image_url: "https://images.unsplash.com/photo-1565058379802-bbe93b2f703a?auto=format&fit=crop&w=900&q=85" },
  { title: "Dark Portrait", style: "REALISM", image_url: "https://www.theblackhattattoo.com/storage/media/68cbf456-76b7-4584-96c5-f3d6f8dc6257/Rodrigo---guest-artist---portrait-tattoo---black-and-grey--realism---the-black-hat-tattoo-Dublin--2025.jpeg" },
];
const services = ["Custom tattoo", "Black & grey realism", "Fine line", "Cover-up consultation", "Touch-up"];

function cleanPortfolioText(value: string) {
  return value.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").replace(/^[\s?]+|[\s?]+$/g, "").trim();
}

function localDate() {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export default function Home() {
  const [works, setWorks] = useState(fallbackWorks);
  const [date, setDate] = useState(localDate());
  const [time, setTime] = useState("");
  const [times, setTimes] = useState<string[]>([]);
  const [service, setService] = useState(services[0]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [idea, setIdea] = useState("");
  const [reference, setReference] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [availabilityMessage, setAvailabilityMessage] = useState("Loading available times…");
  const [menuOpen, setMenuOpen] = useState(false);
  const [language, setLanguage] = useState<"el" | "en">("el");
  const tr = (greek: string, english: string) => language === "el" ? greek : english;

  // Force a fresh homepage visit to start at the hero, including browser back/forward restoration.
  useEffect(() => {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    const forceHeroTop = () => {
      if (window.location.hash) window.history.replaceState(null, "", window.location.pathname + window.location.search);
      const root = document.documentElement;
      const previousBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, 0);
      requestAnimationFrame(() => window.scrollTo(0, 0));
      window.setTimeout(() => {
        window.scrollTo(0, 0);
        root.style.scrollBehavior = previousBehavior;
      }, 120);
    };
    forceHeroTop();
    const frame = requestAnimationFrame(() => requestAnimationFrame(forceHeroTop));
    window.addEventListener("pageshow", forceHeroTop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pageshow", forceHeroTop);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/availability?date=" + encodeURIComponent(date))
      .then(async (r) => {
        const payload = await r.json();
        if (!r.ok) throw new Error(payload.error || "Availability is not ready.");
        return payload as { available: boolean; times: string[] };
      })
      .then((payload) => {
        if (!active) return;
        setTimes(payload.times);
        setTime(payload.times[0] ?? "");
        setAvailabilityMessage(payload.available ? (payload.times.length ? "" : "No free times for this date.") : "The studio is closed on this date.");
      })
      .catch(() => {
        if (!active) return;
        setTimes([]);
        setTime("");
        setAvailabilityMessage("Online booking is being configured. Please contact the studio directly.");
      });
    return () => { active = false; };
  }, [date]);

  useEffect(() => {
    try {
      const supabase = createBrowserSupabase();
      supabase.from("portfolio_items").select("id,title,style,image_url")
        .eq("is_published", true).order("display_order").then(({ data }) => {
          if (data?.length) setWorks(data.map((item) => ({ title: item.title, style: item.style, image_url: item.image_url })));
        });
    } catch { /* The public portfolio keeps its preview images until Supabase is configured. */ }
  }, []);

  async function submitBooking(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!time) { setError("Zgjidh nje orar te lire."); return; }
    setLoading(true);
    try {
      let referenceImagePath: string | null = null;
      if (reference) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(reference.type) || reference.size > 5 * 1024 * 1024) {
          throw new Error("Foto duhet te jete JPG, PNG ose WEBP dhe maksimumi 5 MB.");
        }
        const supabase = createBrowserSupabase();
        const ext = reference.name.split(".").pop()?.toLowerCase() || "jpg";
        referenceImagePath = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: uploadError } = await supabase.storage.from("booking-references").upload(referenceImagePath, reference, { contentType: reference.type, upsert: false });
        if (uploadError) throw uploadError;
      }

      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, service, date, time, idea, referenceImagePath, website: "" }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Rezervimi nuk u dergua.");
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ndodhi nje gabim. Provo perseri.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#home"><span className="brand-emblem" aria-label="ORI TATTOO crowned monogram"><svg className="brand-crown-svg" viewBox="0 0 100 48" aria-hidden="true"><path d="M12 35 5 12l22 14L50 4l23 22 22-14-7 23H12Z" /><path d="M15 40h70M22 44h56" /><circle cx="5" cy="10" r="3"/><circle cx="50" cy="4" r="3"/><circle cx="95" cy="10" r="3"/></svg><span className="brand-ori">ORI</span><span className="brand-tattoo">TATTOO</span></span><span className="brand-name"><span className="brand-name-main">ORI <i>TATTOO</i></span><small>EST. 2026 <b></b> TATTOO STUDIO</small></span></a>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">MENU</button>
        <nav className={menuOpen ? "nav nav-open" : "nav"}>
          <button type="button" className="language-toggle" onClick={() => setLanguage(language === "el" ? "en" : "el")} aria-label="Change language">{language === "el" ? "EL" : "EN"}</button>
          <a href="#work" onClick={() => setMenuOpen(false)}>{tr("ΕΡΓΑ","THE WORK")}</a><a href="#studio" onClick={() => setMenuOpen(false)}>{tr("ΤΟ STUDIO","THE STUDIO")}</a><a href="#booking" onClick={() => setMenuOpen(false)}>{tr("ΡΑΝΤΕΒΟΥ","BOOKING")}</a>
          <a className="nav-cta" href="#booking" onClick={() => setMenuOpen(false)}>BOOK A SESSION <span></span></a>
        </nav>
      </header>

      <section className="hero" id="home">
        <div className="hero-image" /><div className="hero-shade" />
        <div className="hero-content">
          <p className="eyebrow"><span /> INDEPENDENT TATTOO ARTISTRY</p>
          <h1>ART THAT<br/><i>STAYS</i> FOREVER.</h1>
          <p className="hero-copy">{tr("Μοναδικά custom tattoo. Σχεδιασμένα με προσοχή και δημιουργημένα για να σας συνοδεύουν για πάντα.","Distinctive custom tattoos. Thoughtfully designed, carefully crafted, made yours for life.")}</p>
          <div className="hero-actions"><a className="button button-gold" href="#booking">BOOK YOUR SESSION <span></span></a><a className="text-link" href="#work">EXPLORE THE WORK <span></span></a></div>
        </div>
        <div className="hero-index"><span>01</span><span className="index-line" /><span>04</span></div>
        <div className="hero-note">{tr("ΠΡΟΣΩΠΙΚΗ ΤΕΧΝΗ. ΜΟΝΙΜΟ ΝΟΗΜΑ.","PERSONAL ART. PERMANENT MEANING.")}</div>
      </section>

      <section className="intro section-wrap" id="studio">
        <div className="section-kicker">{tr("01 / Η ΦΙΛΟΣΟΦΙΑ","01 / THE PHILOSOPHY")}</div>
        <div><h2>{tr("Περισσότερο από μελάνι.","More than ink.")}<br/><em>{tr("Ένα κομμάτι σου.","A piece of you.")}</em></h2><p className="intro-copy">{tr("Κάθε tattoo ξεκινά με μια συζήτηση. Παίρνουμε την ιδέα σας και τη μετατρέπουμε σε ένα έργο τέχνης φτιαγμένο για εσάς.","Every tattoo begins with a conversation. We take your idea, shape it with intention, and turn it into artwork made to live with you.")}</p><a className="under-link" href="#booking">{tr("ΞΕΚΙΝΗΣΤΕ ΤΗΝ ΙΣΤΟΡΙΑ ΣΑΣ","START YOUR STORY")} <span></span></a></div>
        <div className="intro-seal"><span>ORI</span><small>ART · CRAFT · IDENTITY</small></div>
      </section>

      <section className="work-section" id="work">
        <div className="section-heading"><div><div className="section-kicker">{tr("02 / ΕΠΙΛΕΓΜΕΝΑ ΕΡΓΑ","02 / SELECTED WORK")}</div><h2>{tr("ΤΟ ","THE ")}<em>PORTFOLIO</em></h2></div><p>{tr("Μια συλλογή έργων, το καθένα με τη δική του ιστορία.","A selection of pieces, each with its own story.")}<br/>{tr("Η δική σας ιδέα μπορεί να είναι η επόμενη.","Your idea could be the next one.")}</p></div>
        <div className="work-grid">{works.map((work, i) => <article className="work-card" key={work.title}><div className="work-image"><img src={work.image_url} alt={cleanPortfolioText(work.title)} onError={(e) => { const img = e.currentTarget; img.onerror = null; img.src = fallbackWorks[0].image_url; }}/><span className="work-number">0{i + 1}</span></div><div className="work-meta"><div><h3>{cleanPortfolioText(work.title)}</h3><span>{cleanPortfolioText(work.style)}</span></div><span className="work-arrow"></span></div></article>)}</div>
</section>

      <section className="booking-section" id="booking">
        <div className="booking-copy"><div className="section-kicker">{tr("03 / ΚΑΝΤΕ ΤΟ ΠΡΟΣΩΠΙΚΟ","03 / MAKE IT PERSONAL")}</div><h2>{tr("Η ΙΔΕΑ ΣΑΣ.","YOUR IDEA.")}<br/><em>{tr("ΤΟ ΡΑΝΤΕΒΟΥ ΣΑΣ.","YOUR SESSION.")}</em></h2><p>{tr("Πείτε μας τι έχετε στο μυαλό σας. Επιλέξτε ημερομηνία και ώρα και στείλτε αίτημα κράτησης. Το studio θα επιβεβαιώσει το ραντεβού σας.","Tell us what you have in mind. Choose a preferred date and time, and send a booking request. The studio will confirm your appointment.")}</p><div className="booking-aside"><div><b>{tr("ΚΑΘΕ ΕΡΓΟ ΞΕΚΙΝΑ ΜΕ ΜΙΑ ΣΥΖΗΤΗΣΗ","EVERY PIECE STARTS WITH A CONVERSATION")}</b><small>{tr("Custom σχέδια · Προσωπική συμβουλευτική · Προσεγμένη τέχνη","Custom concepts · Personal consultation · Careful craft")}</small></div></div></div>
        <form className="booking-form" onSubmit={submitBooking}>
          {sent ? <div className="success-state"><div className="section-kicker">{tr("ΤΟ ΑΙΤΗΜΑ ΕΛΗΦΘΗ","REQUEST RECEIVED")}</div><h3>{language === "el" ? `ΕΥΧΑΡΙΣΤΟΥΜΕ, ${name.toUpperCase()}.` : `THANK YOU, ${name.toUpperCase()}.`}</h3><p>{tr("Το αίτημά σας αποθηκεύτηκε. Το studio θα επικοινωνήσει μαζί σας για επιβεβαίωση.","Your request has been saved. The studio will contact you to confirm the appointment.")}</p><button type="button" className="button button-outline" onClick={() => { setSent(false); setName(""); setEmail(""); setPhone(""); setIdea(""); setReference(null); }}>{tr("ΝΕΟ ΑΙΤΗΜΑ","NEW REQUEST")}</button></div> : <>
            <div className="form-top"><span>{tr("ΑΙΤΗΜΑ ΡΑΝΤΕΒΟΥ","BOOKING REQUEST")}</span><span>01 — 04</span></div>
            <label className="field-label" htmlFor="service">{tr("ΕΠΙΛΕΞΤΕ ΥΠΗΡΕΣΙΑ","SELECT A SERVICE")}</label>
            <select id="service" value={service} onChange={e => setService(e.target.value)}>{services.map(s => <option key={s}>{s}</option>)}</select>
            <label className="field-label" htmlFor="date">{tr("ΕΠΙΛΕΞΤΕ ΗΜΕΡΟΜΗΝΙΑ","CHOOSE A DATE")}</label>
            <input id="date" type="date" min={localDate()} value={date} onChange={e => setDate(e.target.value)} required />
            <label className="field-label">{tr("ΔΙΑΘΕΣΙΜΕΣ ΩΡΕΣ","AVAILABLE TIMES")}</label>
            {availabilityMessage && <p className="availability-message">{availabilityMessage}</p>}
            <div className="time-grid">{times.map(t=><button type="button" key={t} className={time===t?"time selected-time":"time"} onClick={()=>setTime(t)}>{t}</button>)}</div>
            <div className="form-row"><div><label className="field-label" htmlFor="client-name">{tr("ΟΝΟΜΑ","YOUR NAME")}</label><input id="client-name" required maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="Full name"/></div><div><label className="field-label" htmlFor="client-email">EMAIL</label><input id="client-email" required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@email.com"/></div></div>
            <label className="field-label" htmlFor="phone">PHONE (OPTIONAL)</label><input id="phone" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+30..." />
            <label className="field-label" htmlFor="idea">{tr("ΠΕΡΙΓΡΑΨΤΕ ΤΗΝ ΙΔΕΑ ΣΑΣ","TELL US ABOUT YOUR IDEA")}</label><textarea id="idea" required maxLength={3000} value={idea} onChange={e=>setIdea(e.target.value)} placeholder="Placement, size, style, references..."/>
            <label className="field-label" htmlFor="reference">{tr("ΦΩΤΟΓΡΑΦΙΑ ΑΝΑΦΟΡΑΣ (ΠΡΟΑΙΡΕΤΙΚΗ · ΕΩΣ 5 MB)","REFERENCE PHOTO (OPTIONAL · MAX 5 MB)")}</label><input id="reference" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setReference(e.target.files?.[0] ?? null)} />
            <input className="honeypot" tabIndex={-1} autoComplete="off" name="website" aria-hidden="true" />
            {error && <p className="form-error">{error}</p>}
            <button className="button button-gold submit-button" type="submit" disabled={loading || !time}>{loading ? "SENDING…" : "SEND BOOKING REQUEST"} <span></span></button>
            <p className="form-disclaimer">{tr("Η ώρα που επιλέξατε δεν έχει επιβεβαιωθεί μέχρι την έγκριση από το studio.","Your preferred slot is not confirmed until the studio approves your request.")}</p>
          </>}
        </form>
      </section>

      <footer className="footer"><a className="brand" href="#home"><span className="brand-emblem" aria-label="ORI TATTOO crowned monogram"><svg className="brand-crown-svg" viewBox="0 0 100 48" aria-hidden="true"><path d="M12 35 5 12l22 14L50 4l23 22 22-14-7 23H12Z" /><path d="M15 40h70M22 44h56" /><circle cx="5" cy="10" r="3"/><circle cx="50" cy="4" r="3"/><circle cx="95" cy="10" r="3"/></svg><span className="brand-ori">ORI</span><span className="brand-tattoo">TATTOO</span></span><span className="brand-name"><span className="brand-name-main">ORI <i>TATTOO</i></span><small>EST. 2026 <b></b> TATTOO STUDIO</small></span></a><p>{tr("ΤΕΧΝΗ ΠΟΥ ΜΕΝΕΙ ΓΙΑ ΠΑΝΤΑ.","ART THAT STAYS FOREVER.")}</p><div className="footer-links"><a href="#work">{tr("PORTFOLIO ","PORTFOLIO ")}</a><a href="#booking">{tr("ΡΑΝΤΕΒΟΥ ","BOOKING ")}</a><a href="/admin">{tr("ΔΙΑΧΕΙΡΙΣΗ ","ADMIN ")}</a></div><a className="footer-instagram" href="https://www.instagram.com/_oritattoo_/" target="_blank" rel="noopener noreferrer" aria-label="Visit ORI TATTOO on Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.5"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.5"/><circle cx="17.5" cy="6.8" r="1" fill="currentColor"/></svg><span>INSTAGRAM</span><small>@_ORITATTOO_</small></a><small>© 2026 ORI TATTOO STUDIO. ALL RIGHTS RESERVED.</small></footer>
    </main>
  );
}
