import { useState, useEffect } from "react";

// ── Port of CorporateScoringApp logic ──────────────────────────────────────
const TAUX_MENSUEL_TTC = 0.0178875;
const DUREE_MAX_MOIS = 60;

function calculerMensualite(capital, dureeMois) {
  const t = TAUX_MENSUEL_TTC;
  return (capital * t) / (1 - Math.pow(1 + t, -dureeMois));
}

function calculerCapitalMax(mensualiteMax, dureeMois) {
  const t = TAUX_MENSUEL_TTC;
  return (mensualiteMax * (1 - Math.pow(1 + t, -dureeMois))) / t;
}

function evaluerCredit(donnees, montantSollicite, dureeSouhaiteeMois) {
  const cafMensuelle = donnees.caf_mensuelle;
  const mensualiteMaxAdmissible = cafMensuelle * 0.33;
  const mensualiteSimulee = calculerMensualite(montantSollicite, dureeSouhaiteeMois);

  const ratioService = mensualiteSimulee / cafMensuelle;
  const ratioEBE = donnees.ebe / donnees.ca;
  const ratioRN = donnees.rn / donnees.ca;

  if (mensualiteSimulee <= mensualiteMaxAdmissible && dureeSouhaiteeMois <= DUREE_MAX_MOIS) {
    return {
      statut: "APPROUVÉ",
      montantAccorde: montantSollicite,
      duree: dureeSouhaiteeMois,
      mensualite: mensualiteSimulee,
      mensualiteMax: mensualiteMaxAdmissible,
      ratioService,
      ratioEBE,
      ratioRN,
      cafMensuelle,
    };
  } else {
    const montantMaxPossible = calculerCapitalMax(mensualiteMaxAdmissible, DUREE_MAX_MOIS);
    const montantPropose = montantMaxPossible > montantSollicite ? montantSollicite : montantMaxPossible;
    const dureeAjustee = DUREE_MAX_MOIS;
    const mensualiteProposee = calculerMensualite(montantPropose, dureeAjustee);

    return {
      statut: "CONTRE-PROPOSITION",
      montantMaxPossible: montantPropose,
      dureeOptimale: dureeAjustee,
      mensualiteProposee,
      mensualiteMax: mensualiteMaxAdmissible,
      mensualiteSimulee,
      ratioService,
      ratioEBE,
      ratioRN,
      cafMensuelle,
    };
  }
}

// ── Formatters ─────────────────────────────────────────────────────────────
const fmt = (n) =>
  new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(Math.round(n));

const fmtPct = (n) => (n * 100).toFixed(1) + " %";

// ── Gauge component ────────────────────────────────────────────────────────
function Gauge({ value, max, label, color }) {
  const pct = Math.min(value / max, 1);
  const r = 52;
  const circ = 2 * Math.PI * r;
  const stroke = circ * pct;
  const [anim, setAnim] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setAnim(pct), 120);
    return () => clearTimeout(t);
  }, [pct]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <svg width={120} height={70} viewBox="0 0 120 70">
        <path
          d={`M 10 65 A 50 50 0 0 1 110 65`}
          fill="none"
          stroke="#1e2a3a"
          strokeWidth={10}
          strokeLinecap="round"
        />
        <path
          d={`M 10 65 A 50 50 0 0 1 110 65`}
          fill="none"
          stroke={color}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={`${157 * anim} 157`}
          style={{ transition: "stroke-dasharray 0.9s cubic-bezier(.4,0,.2,1)" }}
        />
        <text x={60} y={58} textAnchor="middle" fill="#f0ead6" fontSize={13} fontFamily="'DM Mono', monospace" fontWeight="700">
          {fmtPct(value / max > 1 ? 1 : value / max)}
        </text>
      </svg>
      <span style={{ fontSize: 11, color: "#8899aa", letterSpacing: 1, textTransform: "uppercase" }}>{label}</span>
    </div>
  );
}

// ── Progress bar ───────────────────────────────────────────────────────────
function Bar({ label, value, max, unit = "FCFA", good = true }) {
  const pct = Math.min((value / max) * 100, 100);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setWidth(pct), 80);
    return () => clearTimeout(t);
  }, [pct]);

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
        <span style={{ fontSize: 12, color: "#8899aa", letterSpacing: 0.5 }}>{label}</span>
        <span style={{ fontSize: 12, color: "#f0ead6", fontFamily: "'DM Mono', monospace" }}>
          {fmt(value)} {unit}
        </span>
      </div>
      <div style={{ height: 6, background: "#1e2a3a", borderRadius: 3, overflow: "hidden" }}>
        <div
          style={{
            height: "100%",
            width: `${width}%`,
            background: good ? "linear-gradient(90deg, #c8a96e, #e8c98e)" : "linear-gradient(90deg, #c0392b, #e74c3c)",
            borderRadius: 3,
            transition: "width 0.9s cubic-bezier(.4,0,.2,1)",
          }}
        />
      </div>
    </div>
  );
}

// ── Input field ────────────────────────────────────────────────────────────
function Field({ label, hint, value, onChange, min = 0 }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <label style={{ display: "block", fontSize: 11, color: "#8899aa", letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 6 }}>
        {label}
      </label>
      {hint && <p style={{ fontSize: 11, color: "#556677", marginBottom: 5, marginTop: -4 }}>{hint}</p>}
      <input
        type="number"
        min={min}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: "100%",
          background: "#0d1820",
          border: "1px solid #1e3045",
          borderRadius: 6,
          color: "#f0ead6",
          fontFamily: "'DM Mono', monospace",
          fontSize: 14,
          padding: "10px 14px",
          outline: "none",
          boxSizing: "border-box",
          transition: "border-color 0.2s",
        }}
        onFocus={(e) => (e.target.style.borderColor = "#c8a96e")}
        onBlur={(e) => (e.target.style.borderColor = "#1e3045")}
      />
    </div>
  );
}

// ── Section title ─────────────────────────────────────────────────────────
function SectionTitle({ children, num }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 22, marginTop: 10 }}>
      <span style={{
        width: 26, height: 26, borderRadius: "50%", background: "#c8a96e",
        color: "#0a1018", fontSize: 12, fontWeight: 800,
        display: "flex", alignItems: "center", justifyContent: "center",
        flexShrink: 0,
      }}>{num}</span>
      <h2 style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: "#f0ead6" }}>
        {children}
      </h2>
      <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, #1e3045, transparent)" }} />
    </div>
  );
}

// ── MAIN APP ───────────────────────────────────────────────────────────────
export default function App() {
  // Données financières
  const [ca, setCa] = useState(2500000000);
  const [ebe, setEbe] = useState(380000000);
  const [rn, setRn] = useState(120000000);
  const [fdr, setFdr] = useState(902996886);
  const [tresorerie, setTresorerie] = useState(45000000);
  // Demande de crédit
  const [montant, setMontant] = useState(50000000);
  const [duree, setDuree] = useState(24);
  // Résultat
  const [result, setResult] = useState(null);
  const [visible, setVisible] = useState(false);

  const handleScore = () => {
    const cafAnnuelle = Number(rn) + (Number(ebe) - Number(rn)) * 0.5;
    const cafMensuelle = cafAnnuelle / 12;
    const donnees = {
      ca: Number(ca), ebe: Number(ebe), rn: Number(rn),
      fdr: Number(fdr), tresorerie: Number(tresorerie),
      caf_mensuelle: cafMensuelle,
    };
    const res = evaluerCredit(donnees, Number(montant), Number(duree));
    setVisible(false);
    setTimeout(() => { setResult(res); setVisible(true); }, 50);
  };

  const approved = result?.statut === "APPROUVÉ";

  return (
    <div style={{
      minHeight: "100vh",
      background: "#080f17",
      color: "#f0ead6",
      fontFamily: "'Instrument Serif', Georgia, serif",
      padding: "0 0 60px",
    }}>
      {/* Google Fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; }
        input[type=number]::-webkit-inner-spin-button { opacity: 0.3; }
        ::selection { background: #c8a96e33; }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%,100% { box-shadow: 0 0 0 0 #c8a96e33; }
          50%      { box-shadow: 0 0 0 10px #c8a96e00; }
        }
      `}</style>

      {/* Header */}
      <div style={{
        background: "linear-gradient(180deg, #0d1820 0%, #080f17 100%)",
        borderBottom: "1px solid #1e2a3a",
        padding: "28px 40px 24px",
        display: "flex", alignItems: "flex-end", gap: 20,
      }}>
        <div>
          <p style={{ margin: 0, fontSize: 11, letterSpacing: 3, color: "#c8a96e", textTransform: "uppercase", fontFamily: "'DM Mono', monospace" }}>
            Analyse de Risque — Crédit Entreprise
          </p>
          <h1 style={{ margin: "4px 0 0", fontSize: 28, fontWeight: 400, letterSpacing: -0.5, fontStyle: "italic" }}>
            Corporate Scoring
          </h1>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ textAlign: "right" }}>
          <p style={{ margin: 0, fontSize: 11, color: "#556677", fontFamily: "'DM Mono', monospace" }}>Taux TTC mensuel</p>
          <p style={{ margin: 0, fontSize: 20, color: "#c8a96e", fontFamily: "'DM Mono', monospace", fontWeight: 500 }}>
            {(TAUX_MENSUEL_TTC * 100).toFixed(5)} %
          </p>
        </div>
      </div>

      {/* Body */}
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "36px 24px 0" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28 }}>

          {/* LEFT — Inputs */}
          <div style={{
            background: "#0d1820", border: "1px solid #1e2a3a", borderRadius: 12,
            padding: "28px 28px 24px",
          }}>
            <SectionTitle num="1">Données financières (DSF)</SectionTitle>
            <Field label="Chiffre d'Affaires — CA" hint="Exercice complet" value={ca} onChange={setCa} />
            <Field label="Excédent Brut d'Exploitation — EBE" value={ebe} onChange={setEbe} />
            <Field label="Résultat Net — RN" value={rn} onChange={setRn} />
            <Field label="Fonds de Roulement — FDR" value={fdr} onChange={setFdr} />
            <Field label="Trésorerie Nette" value={tresorerie} onChange={setTresorerie} />

            <div style={{ height: 1, background: "#1e2a3a", margin: "8px 0 24px" }} />
            <SectionTitle num="2">Demande de crédit</SectionTitle>
            <Field label="Montant sollicité (FCFA)" value={montant} onChange={setMontant} min={1} />
            <Field label="Durée souhaitée (mois)" hint={`Maximum ${DUREE_MAX_MOIS} mois`} value={duree} onChange={setDuree} min={1} />

            <button
              onClick={handleScore}
              style={{
                width: "100%", marginTop: 8, padding: "14px 0",
                background: "linear-gradient(135deg, #c8a96e, #e8c98e)",
                border: "none", borderRadius: 8, cursor: "pointer",
                fontFamily: "'DM Mono', monospace", fontSize: 13, fontWeight: 700,
                color: "#0a1018", letterSpacing: 2, textTransform: "uppercase",
                animation: "pulse 2.4s infinite",
                transition: "opacity 0.2s, transform 0.1s",
              }}
              onMouseEnter={(e) => (e.target.style.opacity = "0.9")}
              onMouseLeave={(e) => (e.target.style.opacity = "1")}
              onMouseDown={(e) => (e.target.style.transform = "scale(0.98)")}
              onMouseUp={(e) => (e.target.style.transform = "scale(1)")}
            >
              ▶ Lancer le scoring
            </button>
          </div>

          {/* RIGHT — Results */}
          <div style={{
            background: "#0d1820", border: "1px solid #1e2a3a", borderRadius: 12,
            padding: "28px 28px 24px",
            minHeight: 400,
            display: "flex", flexDirection: "column",
          }}>
            <SectionTitle num="3">Résultat de l'analyse</SectionTitle>

            {!result && (
              <div style={{
                flex: 1, display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
                gap: 14, color: "#2a3a4d",
              }}>
                <svg width={56} height={56} viewBox="0 0 56 56" fill="none">
                  <circle cx={28} cy={28} r={27} stroke="#1e2a3a" strokeWidth={2} />
                  <path d="M20 28h16M28 20v16" stroke="#2a3a4d" strokeWidth={2} strokeLinecap="round" />
                </svg>
                <p style={{ fontStyle: "italic", fontSize: 15 }}>Aucune simulation lancée</p>
              </div>
            )}

            {result && (
              <div style={{
                opacity: visible ? 1 : 0,
                transform: visible ? "none" : "translateY(12px)",
                transition: "opacity 0.5s, transform 0.5s",
              }}>
                {/* Status badge */}
                <div style={{
                  display: "inline-flex", alignItems: "center", gap: 10,
                  background: approved ? "#0d2416" : "#1f0d0d",
                  border: `1px solid ${approved ? "#1a5c32" : "#5c1a1a"}`,
                  borderRadius: 8, padding: "10px 18px", marginBottom: 24,
                }}>
                  <span style={{
                    width: 10, height: 10, borderRadius: "50%",
                    background: approved ? "#2ecc71" : "#e74c3c",
                    boxShadow: `0 0 8px ${approved ? "#2ecc71" : "#e74c3c"}`,
                    display: "inline-block",
                  }} />
                  <span style={{
                    fontSize: 14, fontWeight: 700, letterSpacing: 2,
                    textTransform: "uppercase", fontFamily: "'DM Mono', monospace",
                    color: approved ? "#2ecc71" : "#e74c3c",
                  }}>
                    {result.statut}
                  </span>
                </div>

                {/* Key figures */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 22 }}>
                  {[
                    {
                      label: "Montant",
                      val: fmt(approved ? result.montantAccorde : result.montantMaxPossible) + " FCFA",
                      sub: approved ? "Accordé" : "Maximum proposé",
                    },
                    {
                      label: "Mensualité TTC",
                      val: fmt(approved ? result.mensualite : result.mensualiteProposee) + " FCFA",
                      sub: `/ ${approved ? result.duree : result.dureeOptimale} mois`,
                    },
                    {
                      label: "CAF mensuelle dispo",
                      val: fmt(result.cafMensuelle) + " FCFA",
                      sub: "Base de calcul",
                    },
                    {
                      label: "Capacité max admissible",
                      val: fmt(result.mensualiteMax) + " FCFA",
                      sub: "33 % de la CAF",
                    },
                  ].map((item) => (
                    <div key={item.label} style={{
                      background: "#0a1018", borderRadius: 8,
                      padding: "14px 16px", border: "1px solid #1e2a3a",
                    }}>
                      <p style={{ margin: 0, fontSize: 10, color: "#556677", letterSpacing: 1, textTransform: "uppercase" }}>
                        {item.label}
                      </p>
                      <p style={{ margin: "4px 0 2px", fontSize: 15, fontFamily: "'DM Mono', monospace", color: "#f0ead6" }}>
                        {item.val}
                      </p>
                      <p style={{ margin: 0, fontSize: 10, color: "#8899aa" }}>{item.sub}</p>
                    </div>
                  ))}
                </div>

                {/* Ratios */}
                <div style={{ marginBottom: 18 }}>
                  <p style={{ fontSize: 10, color: "#556677", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 12 }}>
                    Ratios de rentabilité
                  </p>
                  <Bar label="Marge EBE / CA" value={result.ratioEBE * 100} max={30} unit="%" good={result.ratioEBE > 0.1} />
                  <Bar label="Marge nette RN / CA" value={result.ratioRN * 100} max={20} unit="%" good={result.ratioRN > 0.03} />
                  <Bar
                    label={`Service dette / CAF (${fmtPct(result.ratioService)})`}
                    value={result.ratioService * 100}
                    max={100}
                    unit="%"
                    good={result.ratioService <= 0.33}
                  />
                </div>

                {/* Gauge */}
                <div style={{ display: "flex", justifyContent: "center", gap: 32, paddingTop: 8 }}>
                  <Gauge
                    value={approved ? result.mensualite : result.mensualiteProposee}
                    max={result.cafMensuelle}
                    label="Effort mensuel / CAF"
                    color={approved ? "#2ecc71" : "#e74c3c"}
                  />
                  <Gauge
                    value={result.ratioEBE * 100}
                    max={30}
                    label="Taux EBE cible 30 %"
                    color="#c8a96e"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer note */}
        <p style={{
          marginTop: 28, textAlign: "center", fontSize: 11,
          color: "#2a3a4d", fontFamily: "'DM Mono', monospace", letterSpacing: 0.5,
        }}>
          Taux annuel HT 18 % · TVA 19,25 % · Durée max 60 mois · CAF = RN + 50 % (EBE − RN) · Seuil d'admission 33 % de la CAF
        </p>
      </div>
    </div>
  );
}
