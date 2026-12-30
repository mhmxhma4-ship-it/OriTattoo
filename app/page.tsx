"use client";

import { useMemo, useState } from "react";

const works = [
  { title: "The Guardian", type: "BLACK & GREY", image: "https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?auto=format&fit=crop&w=900&q=85" },
  { title: "Sacred Geometry", type: "GEOMETRIC", image: "https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=900&q=85" },
  { title: "Fine Lines", type: "FINE LINE", image: "https://images.unsplash.com/photo-1565058379802-bbe93b2f703a?auto=format&fit=crop&w=900&q=85" },
  { title: "Dark Portrait", type: "REALISM", image: "https://images.unsplash.com/photo-1590246814883-57c511e6f4cc?auto=format&fit=crop&w=900&q=85" },
];

const times = ["10:00", "11:30", "13:00", "14:30", "16:00", "17:30"];

export default function Home() {
  const [selectedDate, setSelectedDate] = useState(12);
  const [selectedTime, setSelectedTime] = useState("14:30");
  const [service, setService] = useState("Custom tattoo");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [details, setDetails] = useState("");
  const [sent, setSent] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const days = useMemo(() => Array.from({ length: 31 }, (_, i) => i + 1), []);

  function submitBooking(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSent(true);
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#home"><span className="brand-mark">O</span><span>ORI<span className="gold">TATTOO</span><small>STUDIO · EST. 2026</small></span></a>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">☰</button>
        <nav className={menuOpen ? "nav nav-open" : "nav"}>
          <a href="#work" onClick={() => setMenuOpen(false)}>THE WORK</a><a href="#studio" onClick={() => setMenuOpen(false)}>THE STUDIO</a><a href="#booking" onClick={() => setMenuOpen(false)}>BOOKING</a>
          <a className="nav-cta" href="#booking" onClick={() => setMenuOpen(false)}>BOOK A SESSION <span>↗</span></a>
        </nav>
      </header>

      <section className="hero" id="home">
        <div className="hero-image" />
        <div className="hero-shade" />
        <div className="hero-content">
          <p className="eyebrow"><span /> INDEPENDENT TATTOO ARTISTRY</p>
          <h1>ART THAT<br/><i>STAYS</i> FOREVER.</h1>
          <p className="hero-copy">Distinctive custom tattoos. Thoughtfully designed, carefully crafted, made yours for life.</p>
          <div className="hero-actions"><a className="button button-gold" href="#booking">BOOK YOUR SESSION <span>↗</span></a><a className="text-link" href="#work">EXPLORE THE WORK <span>↓</span></a></div>
        </div>
        <div className="hero-index"><span>01</span><span className="index-line" /><span>04</span></div>
        <div className="hero-note">PERSONAL ART. PERMANENT MEANING.</div>
      </section>

      <section className="intro section-wrap" id="studio">
        <div className="section-kicker">01 / THE PHILOSOPHY</div>
        <div><h2>More than ink.<br/><em>A piece of you.</em></h2><p className="intro-copy">Every tattoo begins with a conversation. We take your idea, shape it with intention, and turn it into artwork made to live with you.</p><a className="under-link" href="#booking">START YOUR STORY <span>↗</span></a></div>
        <div className="intro-seal"><span>ORI</span><small>ART · CRAFT · IDENTITY</small></div>
      </section>

      <section className="work-section" id="work">
        <div className="section-heading"><div><div className="section-kicker">02 / SELECTED WORK</div><h2>THE <em>PORTFOLIO</em></h2></div><p>A selection of pieces, each with its own story.<br/>Your idea could be the next one.</p></div>
        <div className="work-grid">{works.map((work, i) => <article className="work-card" key={work.title}><div className="work-image"><img src={work.image} alt={work.title}/><span className="work-number">0{i + 1}</span></div><div className="work-meta"><div><h3>{work.title}</h3><span>{work.type}</span></div><span className="work-arrow">↗</span></div></article>)}</div>
        <p className="portfolio-note">PORTFOLIO IMAGES ARE PLACEHOLDERS — REPLACE WITH THE ARTIST'S OWN WORK BEFORE LAUNCH.</p>
      </section>

      <section className="booking-section" id="booking">
        <div className="booking-copy"><div className="section-kicker">03 / MAKE IT PERSONAL</div><h2>YOUR IDEA.<br/><em>YOUR SESSION.</em></h2><p>Tell us what you have in mind. Choose a preferred date and time, and send a booking request. We will confirm availability with you.</p><div className="booking-aside"><span>✳</span><div><b>EVERY PIECE STARTS WITH A CONVERSATION</b><small>Custom concepts · Personal consultation · Careful craft</small></div></div></div>
        <form className="booking-form" onSubmit={submitBooking}>
          {sent ? <div className="success-state"><div className="success-icon">✓</div><div className="section-kicker">REQUEST PREPARED</div><h3>THANK YOU, {name.toUpperCase()}.</h3><p>This is a front-end preview. Connect Supabase and email/WhatsApp notifications to deliver and save real booking requests.</p><button type="button" className="button button-outline" onClick={() => setSent(false)}>EDIT REQUEST</button></div> : <>
            <div className="form-top"><span>BOOKING REQUEST</span><span>01 — 04</span></div>
            <label className="field-label">SELECT A SERVICE</label><select value={service} onChange={e => setService(e.target.value)}><option>Custom tattoo</option><option>Black & grey realism</option><option>Fine line</option><option>Cover-up consultation</option><option>Touch-up</option></select>
            <label className="field-label">CHOOSE A DATE <span>JANUARY 2027 · DEMO CALENDAR</span></label>
            <div className="calendar"><div className="calendar-week">{["M","T","W","T","F","S","S"].map((d,i)=><span key={i}>{d}</span>)}</div><div className="calendar-days">{Array.from({length:35},(_,i)=>{const d=i-3;return d>0&&d<=31?<button type="button" key={i} className={selectedDate===d?"day selected":"day"} onClick={()=>setSelectedDate(d)}>{d}</button>:<span key={i}/>})}</div></div>
            <label className="field-label">PREFERRED TIME</label><div className="time-grid">{times.map(t=><button type="button" key={t} className={selectedTime===t?"time selected-time":"time"} onClick={()=>setSelectedTime(t)}>{t}</button>)}</div>
            <div className="form-row"><div><label className="field-label" htmlFor="client-name">YOUR NAME</label><input id="client-name" required value={name} onChange={e=>setName(e.target.value)} placeholder="Full name"/></div><div><label className="field-label" htmlFor="client-email">EMAIL</label><input id="client-email" required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@email.com"/></div></div>
            <label className="field-label" htmlFor="idea">TELL US ABOUT YOUR IDEA</label><textarea id="idea" required value={details} onChange={e=>setDetails(e.target.value)} placeholder="Placement, size, style, references..."/>
            <button className="button button-gold submit-button" type="submit">SEND BOOKING REQUEST <span>↗</span></button>
            <p className="form-disclaimer">Your preferred slot is not confirmed until the studio approves your request.</p>
          </>}
        </form>
      </section>

      <footer className="footer"><a className="brand" href="#home"><span className="brand-mark">O</span><span>ORI<span className="gold">TATTOO</span><small>STUDIO · EST. 2026</small></span></a><p>ART THAT STAYS FOREVER.</p><div className="footer-links"><a href="#work">INSTAGRAM ↗</a><a href="#booking">BOOKING ↗</a><a href="/admin">ADMIN ↗</a></div><small>© 2026 ORI TATTOO STUDIO. ALL RIGHTS RESERVED.</small></footer>
    </main>
  );
}
