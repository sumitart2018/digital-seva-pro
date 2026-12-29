import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Monitor,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { INITIAL_CENTRES, INITIAL_ENQUIRIES, SERVICE_CATEGORIES } from "./data/seedData.js";

const STORAGE_KEYS = {
  centres: "dsp:centres:v1",
  enquiries: "dsp:enquiries:v1",
  announcement: "dsp:announcement:v1",
  sellerSession: "dsp:seller-id:v1",
  adminSession: "dsp:admin-auth:v1",
};

const ADMIN_PIN = import.meta.env.VITE_ADMIN_PIN || "admin123";

function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore storage limits */
  }
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function formatInr(num) {
  return `₹${Number(num || 0).toLocaleString("en-IN")}`;
}

export default function App() {
  const [centres, setCentres] = useState(() => readStorage(STORAGE_KEYS.centres, INITIAL_CENTRES));
  const [enquiries, setEnquiries] = useState(() => readStorage(STORAGE_KEYS.enquiries, INITIAL_ENQUIRIES));
  const [announcement, setAnnouncement] = useState(() => readStorage(STORAGE_KEYS.announcement, ""));
  const [sellerId, setSellerId] = useState(() => readStorage(STORAGE_KEYS.sellerSession, ""));
  const [isAdmin, setIsAdmin] = useState(() => Boolean(readStorage(STORAGE_KEYS.adminSession, false)));
  const [route, setRoute] = useState(() => window.location.pathname || "/");

  useEffect(() => { writeStorage(STORAGE_KEYS.centres, centres); }, [centres]);
  useEffect(() => { writeStorage(STORAGE_KEYS.enquiries, enquiries); }, [enquiries]);
  useEffect(() => { writeStorage(STORAGE_KEYS.announcement, announcement); }, [announcement]);
  useEffect(() => { writeStorage(STORAGE_KEYS.sellerSession, sellerId); }, [sellerId]);
  useEffect(() => { writeStorage(STORAGE_KEYS.adminSession, isAdmin); }, [isAdmin]);

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname || "/");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = (path) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
    setRoute(path);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const normalizedRoute = route.replace(/\/+$/, "") || "/";
  const activeCentre = useMemo(() => {
    if (["/", "/seller", "/admin"].includes(normalizedRoute)) return null;
    const slug = normalizedRoute.slice(1).toLowerCase();
    return centres.find((c) => c.slug.toLowerCase() === slug) || null;
  }, [normalizedRoute, centres]);

  const sellerCentre = useMemo(
    () => centres.find((c) => c.id === sellerId) || null,
    [centres, sellerId]
  );

  const handleEnquiry = (centre, service, customerName, phone, note) => {
    const next = {
      id: `enq-${Date.now()}`,
      centreId: centre.id,
      customerName: customerName || "Website Visitor",
      phone: phone || "",
      serviceName: service.name,
      note: note || "",
      createdAt: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
    };
    setEnquiries((prev) => [next, ...prev]);

    const total = Number(service.govtFee || 0) + Number(service.serviceCharge || 0);
    const docsText = (service.docs || []).join(", ");
    const msg = `Namaste ${centre.name}! Mujhe *${service.name}* (${formatInr(total)}) ke liye enquiry karni hai.\nDocuments: ${docsText || "Details chahiye"}${note ? `\nNote: ${note}` : ""}`;
    const waDigits = String(centre.whatsapp || "").replace(/\D/g, "");
    if (waDigits.length >= 10) {
      window.open(`https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header className="dsp-nav">
        <div className="dsp-container dsp-nav-inner">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="dsp-brand"
            style={{ border: 0, background: "transparent", cursor: "pointer", padding: 0 }}
          >
            <span className="dsp-brand-badge"><Monitor size={19} /></span>
            <span>Digital Seva Pro</span>
          </button>

          <nav className="dsp-nav-actions" aria-label="Main navigation">
            <button type="button" className="dsp-btn" onClick={() => navigate("/")}>Live Centres</button>
            <button type="button" className="dsp-btn dsp-btn-primary" onClick={() => navigate("/seller")}>
              {sellerCentre ? "Operator Dashboard" : "Centre Login / Signup"}
            </button>
            <button type="button" className="dsp-btn" onClick={() => navigate("/admin")}>
              <ShieldCheck size={15} /> Admin
            </button>
          </nav>
        </div>
      </header>

      {announcement && (
        <div style={{ background: "#eef2ff", color: "#3730a3", padding: "9px 16px", textAlign: "center", fontSize: 13, fontWeight: 700, borderBottom: "1px solid #c7d2fe" }}>
          📢 {announcement}
        </div>
      )}

      <main style={{ flex: 1 }}>
        {normalizedRoute === "/seller" ? (
          <SellerView
            centres={centres}
            setCentres={setCentres}
            sellerCentre={sellerCentre}
            sellerId={sellerId}
            setSellerId={setSellerId}
            enquiries={enquiries.filter((e) => e.centreId === sellerId)}
            onOpenStore={(slug) => navigate(`/${slug}`)}
          />
        ) : normalizedRoute === "/admin" ? (
          <AdminView
            isAdmin={isAdmin}
            setIsAdmin={setIsAdmin}
            centres={centres}
            setCentres={setCentres}
            enquiries={enquiries}
            announcement={announcement}
            setAnnouncement={setAnnouncement}
            onOpenStore={(slug) => navigate(`/${slug}`)}
          />
        ) : activeCentre ? (
          <StorefrontView
            centre={activeCentre}
            onBack={() => navigate("/")}
            onEnquiry={handleEnquiry}
          />
        ) : (
          <DirectoryHome
            centres={centres.filter((c) => c.status === "approved")}
            onOpenStore={(slug) => navigate(`/${slug}`)}
            onOpenSeller={() => navigate("/seller")}
          />
        )}
      </main>

      <footer className="dsp-footer">
        <div className="dsp-container">
          <strong>Digital Seva Pro</strong> — Cyber Café, CSC &amp; Jan Seva Kendra Website Platform ·{" "}
          <a href="https://apnaministore.in" target="_blank" rel="noopener noreferrer" style={{ color: "#4f46e5", fontWeight: 700 }}>
            E-commerce Store? Visit Apna Mini Store <ExternalLink size={12} style={{ verticalAlign: "middle" }} />
          </a>
        </div>
      </footer>
    </div>
  );
}

function DirectoryHome({ centres, onOpenStore, onOpenSeller }) {
  const [query, setQuery] = useState("");
  const visible = centres.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [c.name, c.city, c.tagline, ...(c.services || []).map((s) => s.name)]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  return (
    <>
      <section className="dsp-hero">
        <div className="dsp-container">
          <span className="dsp-pill"><Sparkles size={13} /> CSC &amp; Cyber Café Platform</span>
          <h1>Apne Digital Seva Centre Ki <span>Online Website</span> Banayein</h1>
          <p>
            PAN Card, Aadhaar, Ayushman, Ration Card aur sabhi online services ki list, government + service fees, aur document checklist WhatsApp par ek click mein share karein.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" className="dsp-btn dsp-btn-primary" onClick={onOpenSeller}>
              <Plus size={16} /> Apna Centre Shuru Karein
            </button>
            <a href="#live-centres" className="dsp-btn">Live Centres Dekhein</a>
          </div>
        </div>
      </section>

      <section id="live-centres" className="dsp-container" style={{ paddingTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Live Digital Seva Centres</h2>
            <p style={{ margin: "4px 0 0", color: "var(--dsp-muted)", fontSize: 13 }}>
              Apne shahar ka trusted CSC / Cyber Café chunein aur direct enquiry karein.
            </p>
          </div>
          <div style={{ position: "relative", width: "min(100%, 320px)" }}>
            <Search size={16} style={{ position: "absolute", left: 12, top: 12, color: "var(--dsp-muted)" }} />
            <input
              className="dsp-input"
              style={{ paddingLeft: 36 }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Centre, shahar ya service khojein..."
            />
          </div>
        </div>

        <div className="dsp-grid">
          {visible.map((c) => (
            <article key={c.id} className="dsp-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800 }}>{c.name}</h3>
                  <div style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--dsp-muted)", fontSize: 12, marginTop: 4 }}>
                    <MapPin size={13} /> {c.city}
                  </div>
                </div>
                <span className="dsp-badge dsp-badge-ok"><CheckCircle2 size={12} /> Verified</span>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: "var(--dsp-muted)", lineHeight: 1.5 }}>{c.tagline}</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {(c.services || []).slice(0, 3).map((s) => (
                  <span key={s.id} style={{ fontSize: 11, fontWeight: 600, padding: "4px 8px", borderRadius: 8, background: "#f1f5f9", color: "#334155" }}>
                    {s.name} · {formatInr(Number(s.govtFee || 0) + Number(s.serviceCharge || 0))}
                  </span>
                ))}
              </div>
              <div style={{ marginTop: "auto", paddingTop: 8 }}>
                <button type="button" className="dsp-btn dsp-btn-primary" style={{ width: "100%" }} onClick={() => onOpenStore(c.slug)}>
                  Services &amp; Charges Dekhein
                </button>
              </div>
            </article>
          ))}
        </div>
        {visible.length === 0 && (
          <div className="dsp-card" style={{ textAlign: "center", padding: 36, color: "var(--dsp-muted)" }}>
            Koi matching Digital Seva Centre nahi mila.
          </div>
        )}
      </section>
    </>
  );
}

function StorefrontView({ centre, onBack, onEnquiry }) {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedService, setSelectedService] = useState(null);
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custNote, setCustNote] = useState("");

  if (centre.status !== "approved") {
    return (
      <div className="dsp-container" style={{ padding: "48px 18px", textAlign: "center" }}>
        <div className="dsp-card" style={{ maxWidth: 460, margin: "0 auto", padding: 28 }}>
          <h2 style={{ margin: 0 }}>Centre Abhi Review Mein Hai</h2>
          <p style={{ color: "var(--dsp-muted)", fontSize: 13.5 }}>
            Admin approval ke baad yeh Digital Seva website live ho jayegi.
          </p>
          <button type="button" className="dsp-btn dsp-btn-primary" onClick={onBack}>Wapas Home Par Jaayein</button>
        </div>
      </div>
    );
  }

  const services = (centre.services || []).filter((s) => {
    const catOk = category === "All" || s.category === category;
    const q = search.trim().toLowerCase();
    const qOk = !q || [s.name, s.category, ...(s.docs || [])].join(" ").toLowerCase().includes(q);
    return catOk && qOk;
  });

  return (
    <div className="dsp-container" style={{ paddingTop: 22 }}>
      <button type="button" className="dsp-btn" style={{ marginBottom: 14 }} onClick={onBack}>
        <ArrowLeft size={15} /> Sabhi Centres
      </button>

      <section className="dsp-card" style={{ background: "linear-gradient(135deg, #1e1b4b, #1d4ed8)", color: "#fff", padding: 24, marginBottom: 20, border: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap" }}>
          <div>
            <span className="dsp-badge" style={{ background: "rgba(255,255,255,0.16)", color: "#fff", marginBottom: 8 }}>
              <CheckCircle2 size={12} /> Verified CSC / Cyber Café
            </span>
            <h1 style={{ margin: 0, fontSize: "clamp(22px, 3vw, 32px)", fontWeight: 850 }}>{centre.name}</h1>
            <p style={{ margin: "6px 0 10px", color: "rgba(255,255,255,0.84)", fontSize: 14 }}>{centre.tagline}</p>
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 12.5, color: "rgba(255,255,255,0.85)" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><MapPin size={14} /> {centre.city}</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Clock size={14} /> {centre.timing}</span>
            </div>
          </div>
          {centre.whatsapp && (
            <a
              href={`https://wa.me/${String(centre.whatsapp).replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="dsp-btn dsp-btn-whatsapp"
            >
              <MessageCircle size={16} /> Direct WhatsApp
            </a>
          )}
        </div>
      </section>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {["All", ...SERVICE_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`dsp-btn ${category === cat ? "dsp-btn-primary" : ""}`}
              style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}
            >
              {cat}
            </button>
          ))}
        </div>
        <input
          className="dsp-input"
          style={{ width: "min(100%, 260px)" }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Service ya document khojein..."
        />
      </div>

      <div className="dsp-grid">
        {services.map((s) => {
          const total = Number(s.govtFee || 0) + Number(s.serviceCharge || 0);
          return (
            <article key={s.id} className="dsp-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "var(--dsp-primary)" }}>{s.category}</span>
                  <h3 style={{ margin: "3px 0 0", fontSize: 16, fontWeight: 800 }}>{s.name}</h3>
                </div>
                <strong style={{ fontSize: 18, fontWeight: 850, color: "var(--dsp-primary)" }}>{formatInr(total)}</strong>
              </div>

              <div style={{ display: "flex", gap: 10, fontSize: 11.5, color: "var(--dsp-muted)", background: "#f8fafc", padding: "7px 10px", borderRadius: 9 }}>
                <span>Govt Fee: <strong>{formatInr(s.govtFee)}</strong></span>
                <span>·</span>
                <span>Service Fee: <strong>{formatInr(s.serviceCharge)}</strong></span>
                <span>·</span>
                <span>⏱ {s.duration}</span>
              </div>

              <div>
                <div style={{ fontSize: 11.5, fontWeight: 750, marginBottom: 6, display: "flex", alignItems: "center", gap: 5 }}>
                  <FileText size={13} color="var(--dsp-primary)" /> Zaroori Documents:
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: "var(--dsp-muted)", lineHeight: 1.6 }}>
                  {(s.docs || []).map((d) => <li key={d}>{d}</li>)}
                </ul>
              </div>

              <div style={{ marginTop: "auto", paddingTop: 8 }}>
                <button type="button" className="dsp-btn dsp-btn-whatsapp" style={{ width: "100%" }} onClick={() => setSelectedService(s)}>
                  <MessageCircle size={15} /> WhatsApp Enquiry Karein
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {selectedService && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.58)", zIndex: 50, display: "grid", placeItems: "center", padding: 16 }}>
          <div className="dsp-card" style={{ width: "min(100%, 420px)", padding: 22 }}>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Enquiry: {selectedService.name}</h3>
            <p style={{ margin: 0, fontSize: 12.5, color: "var(--dsp-muted)" }}>
              Apni details bhar kar WhatsApp par seedhi enquiry bhejein.
            </p>
            <div>
              <label className="dsp-label">Aapka Naam</label>
              <input className="dsp-input" value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="Jaise: Rahul Kumar" />
            </div>
            <div>
              <label className="dsp-label">Mobile Number</label>
              <input className="dsp-input" value={custPhone} onChange={(e) => setCustPhone(e.target.value)} placeholder="10 digit number" />
            </div>
            <div>
              <label className="dsp-label">Koi Note (Optional)</label>
              <textarea className="dsp-textarea" value={custNote} onChange={(e) => setCustNote(e.target.value)} placeholder="Kaunse documents taiyar hain..." />
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button type="button" className="dsp-btn" onClick={() => setSelectedService(null)}>Cancel</button>
              <button
                type="button"
                className="dsp-btn dsp-btn-whatsapp"
                onClick={() => {
                  onEnquiry(centre, selectedService, custName, custPhone, custNote);
                  setSelectedService(null);
                  setCustName("");
                  setCustPhone("");
                  setCustNote("");
                }}
              >
                <MessageCircle size={15} /> Send on WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SellerView({ centres, setCentres, sellerCentre, sellerId, setSellerId, enquiries, onOpenStore }) {
  const [tab, setTab] = useState("services");
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("demo@digitalsevapro.in");
  const [shopName, setShopName] = useState("");
  const [city, setCity] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [error, setError] = useState("");

  const [srvForm, setSrvForm] = useState({ name: "", category: SERVICE_CATEGORIES[0], govtFee: "0", serviceCharge: "50", duration: "Same Day", docs: "Aadhaar Card, Mobile Number" });

  if (!sellerCentre) {
    const handleAuth = (e) => {
      e.preventDefault();
      setError("");
      if (mode === "login") {
        const found = centres.find((c) => c.email.toLowerCase() === email.trim().toLowerCase());
        if (!found) { setError("Is email ka centre nahi mila. Naya Centre banayein."); return; }
        setSellerId(found.id);
      } else {
        if (!shopName.trim() || !city.trim() || !email.trim()) { setError("Shop name, city aur email zaroori hai."); return; }
        const id = `centre-${Date.now()}`;
        const slug = slugify(shopName) || id;
        const created = {
          id,
          slug,
          name: shopName.trim(),
          ownerName: shopName.trim(),
          city: city.trim(),
          whatsapp: whatsapp.trim() || "919999999999",
          timing: "9:30 AM – 8:00 PM",
          tagline: "Sabhi Sarkari aur Online Digital Services Ek Jagah",
          status: "approved",
          email: email.trim().toLowerCase(),
          services: [],
        };
        setCentres((prev) => [created, ...prev]);
        setSellerId(id);
      }
    };

    return (
      <div className="dsp-container" style={{ padding: "40px 18px" }}>
        <form onSubmit={handleAuth} className="dsp-card" style={{ maxWidth: 440, margin: "0 auto", padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="dsp-brand-badge"><Building2 size={18} /></span>
            <div>
              <h1 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>CSC / Cyber Café Dashboard</h1>
              <div style={{ fontSize: 12, color: "var(--dsp-muted)" }}>Apna Digital Seva Centre manage karein</div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" className={`dsp-btn ${mode === "login" ? "dsp-btn-primary" : ""}`} style={{ flex: 1 }} onClick={() => setMode("login")}>Login</button>
            <button type="button" className={`dsp-btn ${mode === "signup" ? "dsp-btn-primary" : ""}`} style={{ flex: 1 }} onClick={() => setMode("signup")}>Naya Centre Banayein</button>
          </div>

          {mode === "signup" && (
            <>
              <div><label className="dsp-label">Centre / Shop Name</label><input className="dsp-input" value={shopName} onChange={(e) => setShopName(e.target.value)} placeholder="Jaise: Maa Gayatri CSC" /></div>
              <div><label className="dsp-label">City / State</label><input className="dsp-input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Jaise: Bhopal, MP" /></div>
              <div><label className="dsp-label">WhatsApp Number</label><input className="dsp-input" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="9198XXXXXXXX" /></div>
            </>
          )}
          <div>
            <label className="dsp-label">Operator Email</label>
            <input className="dsp-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="demo@digitalsevapro.in" />
          </div>
          {error && <div style={{ color: "var(--dsp-danger)", fontSize: 12.5, fontWeight: 700 }}>{error}</div>}
          <button type="submit" className="dsp-btn dsp-btn-primary">{mode === "login" ? "Dashboard Kholein" : "Centre Banayein"}</button>
          <div style={{ fontSize: 11.5, color: "var(--dsp-muted)", textAlign: "center" }}>
            Demo login email: <strong>demo@digitalsevapro.in</strong>
          </div>
        </form>
      </div>
    );
  }

  const addService = (e) => {
    e.preventDefault();
    if (!srvForm.name.trim()) return;
    const nextService = {
      id: `srv-${Date.now()}`,
      name: srvForm.name.trim(),
      category: srvForm.category,
      govtFee: Number(srvForm.govtFee || 0),
      serviceCharge: Number(srvForm.serviceCharge || 0),
      duration: srvForm.duration.trim() || "Same Day",
      docs: srvForm.docs.split(",").map((d) => d.trim()).filter(Boolean),
    };
    setCentres((prev) => prev.map((c) => c.id === sellerId ? { ...c, services: [nextService, ...(c.services || [])] } : c));
    setSrvForm({ name: "", category: SERVICE_CATEGORIES[0], govtFee: "0", serviceCharge: "50", duration: "Same Day", docs: "Aadhaar Card, Mobile Number" });
  };

  const deleteService = (srvId) => {
    setCentres((prev) => prev.map((c) => c.id === sellerId ? { ...c, services: (c.services || []).filter((s) => s.id !== srvId) } : c));
  };

  const updateProfile = (patch) => {
    setCentres((prev) => prev.map((c) => c.id === sellerId ? { ...c, ...patch } : c));
  };

  return (
    <div className="dsp-container" style={{ paddingTop: 24 }}>
      <div className="dsp-card" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{sellerCentre.name}</h1>
          <div style={{ fontSize: 12.5, color: "var(--dsp-muted)", marginTop: 3 }}>
            {sellerCentre.city} · Status: <strong>{sellerCentre.status.toUpperCase()}</strong>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="dsp-btn" onClick={() => onOpenStore(sellerCentre.slug)}>
            <ExternalLink size={14} /> Website Dekhein
          </button>
          <button type="button" className="dsp-btn" onClick={() => setSellerId("")}>
            <LogOut size={14} /> Logout
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
        <button type="button" className={`dsp-btn ${tab === "services" ? "dsp-btn-primary" : ""}`} onClick={() => setTab("services")}>Services ({sellerCentre.services?.length || 0})</button>
        <button type="button" className={`dsp-btn ${tab === "enquiries" ? "dsp-btn-primary" : ""}`} onClick={() => setTab("enquiries")}>Enquiries ({enquiries.length})</button>
        <button type="button" className={`dsp-btn ${tab === "profile" ? "dsp-btn-primary" : ""}`} onClick={() => setTab("profile")}>Centre Profile</button>
      </div>

      {tab === "services" && (
        <div style={{ display: "grid", gap: 18 }}>
          <form onSubmit={addService} className="dsp-card">
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>+ Nayi Service Jodein</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
              <div><label className="dsp-label">Service Name</label><input className="dsp-input" value={srvForm.name} onChange={(e) => setSrvForm((p) => ({ ...p, name: e.target.value }))} placeholder="Jaise: Income Certificate" required /></div>
              <div><label className="dsp-label">Category</label><select className="dsp-select" value={srvForm.category} onChange={(e) => setSrvForm((p) => ({ ...p, category: e.target.value }))}>{SERVICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
              <div><label className="dsp-label">Govt Fee (₹)</label><input className="dsp-input" type="number" min="0" value={srvForm.govtFee} onChange={(e) => setSrvForm((p) => ({ ...p, govtFee: e.target.value }))} /></div>
              <div><label className="dsp-label">Service Charge (₹)</label><input className="dsp-input" type="number" min="0" value={srvForm.serviceCharge} onChange={(e) => setSrvForm((p) => ({ ...p, serviceCharge: e.target.value }))} /></div>
              <div><label className="dsp-label">Processing Time</label><input className="dsp-input" value={srvForm.duration} onChange={(e) => setSrvForm((p) => ({ ...p, duration: e.target.value }))} placeholder="Same Day / 7 Din" /></div>
            </div>
            <div><label className="dsp-label">Zaroori Documents (Comma se alag karein)</label><input className="dsp-input" value={srvForm.docs} onChange={(e) => setSrvForm((p) => ({ ...p, docs: e.target.value }))} /></div>
            <div><button type="submit" className="dsp-btn dsp-btn-primary">Service Save Karein</button></div>
          </form>

          <div className="dsp-grid">
            {(sellerCentre.services || []).map((s) => (
              <div key={s.id} className="dsp-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "var(--dsp-primary)" }}>{s.category}</span>
                    <h3 style={{ margin: "2px 0 0", fontSize: 15.5, fontWeight: 800 }}>{s.name}</h3>
                  </div>
                  <button type="button" className="dsp-btn" style={{ minHeight: 32, padding: "0 10px", color: "var(--dsp-danger)" }} onClick={() => deleteService(s.id)} aria-label={`Delete ${s.name}`}>
                    <Trash2 size={14} />
                  </button>
                </div>
                <div style={{ fontSize: 12.5, color: "var(--dsp-muted)" }}>
                  Total: <strong>{formatInr(Number(s.govtFee || 0) + Number(s.serviceCharge || 0))}</strong> (Govt ₹{s.govtFee} + Charge ₹{s.serviceCharge}) · {s.duration}
                </div>
                <div style={{ fontSize: 12, color: "var(--dsp-muted)" }}>Docs: {(s.docs || []).join(", ")}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "enquiries" && (
        <div className="dsp-grid">
          {enquiries.map((e) => (
            <div key={e.id} className="dsp-card">
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong>{e.customerName}</strong>
                <span style={{ fontSize: 11.5, color: "var(--dsp-muted)" }}>{e.createdAt}</span>
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "var(--dsp-primary)" }}>{e.serviceName}</div>
              {e.phone && <div style={{ fontSize: 12.5 }}>📞 {e.phone}</div>}
              {e.note && <div style={{ fontSize: 12.5, color: "var(--dsp-muted)" }}>{e.note}</div>}
            </div>
          ))}
          {enquiries.length === 0 && <div className="dsp-card" style={{ color: "var(--dsp-muted)" }}>Abhi koi enquiry nahi aayi hai.</div>}
        </div>
      )}

      {tab === "profile" && (
        <div className="dsp-card" style={{ maxWidth: 560 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Centre Settings</h2>
          <div><label className="dsp-label">Centre Name</label><input className="dsp-input" value={sellerCentre.name} onChange={(e) => updateProfile({ name: e.target.value })} /></div>
          <div><label className="dsp-label">City</label><input className="dsp-input" value={sellerCentre.city} onChange={(e) => updateProfile({ city: e.target.value })} /></div>
          <div><label className="dsp-label">WhatsApp Number</label><input className="dsp-input" value={sellerCentre.whatsapp} onChange={(e) => updateProfile({ whatsapp: e.target.value })} /></div>
          <div><label className="dsp-label">Opening Timing</label><input className="dsp-input" value={sellerCentre.timing} onChange={(e) => updateProfile({ timing: e.target.value })} /></div>
          <div><label className="dsp-label">Tagline</label><input className="dsp-input" value={sellerCentre.tagline} onChange={(e) => updateProfile({ tagline: e.target.value })} /></div>
        </div>
      )}
    </div>
  );
}

function AdminView({ isAdmin, setIsAdmin, centres, setCentres, enquiries, announcement, setAnnouncement, onOpenStore }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [draftAnnouncement, setDraftAnnouncement] = useState(announcement);

  if (!isAdmin) {
    const submitPin = (e) => {
      e.preventDefault();
      if (pin === ADMIN_PIN) {
        setIsAdmin(true);
        setErr("");
      } else {
        setErr("Galat Admin PIN. (Default PIN: admin123)");
      }
    };
    return (
      <div className="dsp-container" style={{ padding: "48px 18px" }}>
        <form onSubmit={submitPin} className="dsp-card" style={{ maxWidth: 380, margin: "0 auto", padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="dsp-brand-badge"><Lock size={17} /></span>
            <div>
              <h1 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Digital Seva Pro Admin</h1>
              <div style={{ fontSize: 12, color: "var(--dsp-muted)" }}>Separate Platform Control Panel</div>
            </div>
          </div>
          <div>
            <label className="dsp-label">Admin PIN</label>
            <input className="dsp-input" type="password" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="Enter Admin PIN" />
          </div>
          {err && <div style={{ color: "var(--dsp-danger)", fontSize: 12, fontWeight: 700 }}>{err}</div>}
          <button type="submit" className="dsp-btn dsp-btn-primary">Unlock Admin Panel</button>
          <div style={{ fontSize: 11.5, color: "var(--dsp-muted)", textAlign: "center" }}>
            Default PIN: <strong>admin123</strong> (VITE_ADMIN_PIN se badal sakte hain)
          </div>
        </form>
      </div>
    );
  }

  const totalServices = centres.reduce((sum, c) => sum + (c.services?.length || 0), 0);
  const setStatus = (id, status) => setCentres((prev) => prev.map((c) => c.id === id ? { ...c, status } : c));
  const removeCentre = (id) => setCentres((prev) => prev.filter((c) => c.id !== id));

  return (
    <div className="dsp-container" style={{ paddingTop: 24 }}>
      <div className="dsp-card" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Digital Seva Pro — Super Admin</h1>
          <div style={{ fontSize: 12.5, color: "var(--dsp-muted)" }}>Alag Admin Panel · Apna Mini Store se bilkul independent</div>
        </div>
        <button type="button" className="dsp-btn" onClick={() => setIsAdmin(false)}>
          <LogOut size={14} /> Lock Admin
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 18 }}>
        <div className="dsp-card"><span style={{ fontSize: 12, color: "var(--dsp-muted)" }}>Total Centres</span><strong style={{ fontSize: 26 }}>{centres.length}</strong></div>
        <div className="dsp-card"><span style={{ fontSize: 12, color: "var(--dsp-muted)" }}>Approved Live</span><strong style={{ fontSize: 26, color: "var(--dsp-success)" }}>{centres.filter((c) => c.status === "approved").length}</strong></div>
        <div className="dsp-card"><span style={{ fontSize: 12, color: "var(--dsp-muted)" }}>Total Services</span><strong style={{ fontSize: 26 }}>{totalServices}</strong></div>
        <div className="dsp-card"><span style={{ fontSize: 12, color: "var(--dsp-muted)" }}>Total Enquiries</span><strong style={{ fontSize: 26, color: "var(--dsp-primary)" }}>{enquiries.length}</strong></div>
      </div>

      <div className="dsp-card" style={{ marginBottom: 18 }}>
        <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 800 }}>Platform Announcement Banner</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input className="dsp-input" style={{ flex: "1 1 260px" }} value={draftAnnouncement} onChange={(e) => setDraftAnnouncement(e.target.value)} placeholder="Sabhi visitors ko dikhne wala message..." />
          <button type="button" className="dsp-btn dsp-btn-primary" onClick={() => setAnnouncement(draftAnnouncement.trim())}>Save Banner</button>
        </div>
      </div>

      <div className="dsp-grid">
        {centres.map((c) => (
          <div key={c.id} className="dsp-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800 }}>{c.name}</h3>
                <div style={{ fontSize: 12, color: "var(--dsp-muted)" }}>{c.city} · {c.email}</div>
              </div>
              <span className={`dsp-badge ${c.status === "approved" ? "dsp-badge-ok" : "dsp-badge-bad"}`}>
                {c.status}
              </span>
            </div>
            <div style={{ fontSize: 12.5, color: "var(--dsp-muted)" }}>
              <Users size={13} style={{ verticalAlign: "middle" }} /> Services: {c.services?.length || 0}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: "auto" }}>
              <button type="button" className="dsp-btn" style={{ minHeight: 34, fontSize: 12 }} onClick={() => onOpenStore(c.slug)}>View</button>
              {c.status !== "approved" ? (
                <button type="button" className="dsp-btn dsp-btn-primary" style={{ minHeight: 34, fontSize: 12 }} onClick={() => setStatus(c.id, "approved")}>Approve</button>
              ) : (
                <button type="button" className="dsp-btn" style={{ minHeight: 34, fontSize: 12, color: "var(--dsp-warn)" }} onClick={() => setStatus(c.id, "suspended")}>Suspend</button>
              )}
              <button type="button" className="dsp-btn" style={{ minHeight: 34, fontSize: 12, color: "var(--dsp-danger)" }} onClick={() => removeCentre(c.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
