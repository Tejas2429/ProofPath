import { useEffect, useRef, useState } from "react";
import {
  Activity, ArrowDownToLine, ArrowRight, ArrowUpRight, BadgeCheck, BookOpenCheck,
  Check, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, Clock3, CloudUpload,
  FileText, Filter, GitCompareArrows, History, Info, LockKeyhole, Menu, MessageSquareText,
  MoreHorizontal, Scale, Search, ShieldCheck, Sparkles, Upload, Users, X,
} from "lucide-react";
import { criteria as initialCriteria, demoAssessments, demoSources, vendors } from "./demo";
import type { Assessment, Criterion, Evidence, SourceDocument } from "./types";

const statusLabel = { supported: "Meets", partial: "Partial", unknown: "Unverified", conflict: "Conflict" };
const statusRank = { supported: 3, partial: 2, unknown: 1, conflict: 0 };
const staticDemo = import.meta.env.PROD && !import.meta.env.VITE_API_BASE;

function App() {
  const [assessments, setAssessments] = useState<Assessment[]>(() => {
    try { const raw = localStorage.getItem("proofpath-assessments"); return raw ? JSON.parse(raw) as Assessment[] : demoAssessments; }
    catch { return demoAssessments; }
  });
  const [weights, setWeights] = useState<Criterion[]>(() => {
    try { const raw = localStorage.getItem("proofpath-criteria"); return raw ? JSON.parse(raw) as Criterion[] : initialCriteria; }
    catch { return initialCriteria; }
  });
  const [sources, setSources] = useState<SourceDocument[]>(() => {
    try { const raw = localStorage.getItem("proofpath-sources"); return raw ? JSON.parse(raw) as SourceDocument[] : demoSources; }
    catch { return demoSources; }
  });
  const [selectedVendor, setSelectedVendor] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("Decision room");
  const [query, setQuery] = useState("");
  const [showWeightEditor, setShowWeightEditor] = useState(false);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [reviewed, setReviewed] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("proofpath-reviewed") || "[]") as string[]; } catch { return []; }
  });
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { localStorage.setItem("proofpath-assessments", JSON.stringify(assessments)); }, [assessments]);
  useEffect(() => { localStorage.setItem("proofpath-criteria", JSON.stringify(weights)); }, [weights]);
  useEffect(() => { localStorage.setItem("proofpath-sources", JSON.stringify(sources)); }, [sources]);
  useEffect(() => { localStorage.setItem("proofpath-reviewed", JSON.stringify(reviewed)); }, [reviewed]);
  useEffect(() => { if (toast) { const id = window.setTimeout(() => setToast(""), 3600); return () => window.clearTimeout(id); } }, [toast]);

  const totalWeight = weights.reduce((a, c) => a + c.weight, 0);
  const unresolved = vendors.reduce((count, vendor) => count + weights.filter((criterion) => {
    const row = assessments.find((a) => a.vendorId === vendor.id && a.criterionId === criterion.id);
    return !row || row.status === "conflict" || row.status === "unknown";
  }).length, 0);
  const needsReview = assessments.reduce((count, row) => count + row.evidence.filter((e) => e.status === "needs-review").length, 0);
  const filteredVendors = vendors.filter((vendor) => `${vendor.name} ${vendor.tagline}`.toLowerCase().includes(query.toLowerCase()));
  const currentVendor = vendors.find((v) => v.id === selectedVendor) ?? null;
  const openQuestions = vendors.flatMap((vendor) => weights.flatMap((criterion) => {
    const row = assessments.find((a) => a.vendorId === vendor.id && a.criterionId === criterion.id);
    return !row || row.status === "conflict" || row.status === "unknown"
      ? [{ vendorId: vendor.id, criterionId: criterion.id, summary: row?.summary ?? "No evidence attached yet." }]
      : [];
  }));

  const scoreFor = (vendorId: string) => {
    const rows = weights.map((criterion) => {
      const row = assessments.find((a) => a.vendorId === vendorId && a.criterionId === criterion.id);
      const value = row ? statusRank[row.status] : 1;
      return { value, weight: criterion.weight };
    });
    const denom = rows.reduce((sum, row) => sum + row.weight, 0);
    return denom ? Math.round(rows.reduce((sum, row) => sum + row.value * row.weight, 0) / denom / 3 * 100) : 0;
  };

  const setAssessment = (vendorId: string, criterionId: string, patch: Partial<Assessment>) => {
    setAssessments((old) => {
      const ix = old.findIndex((a) => a.vendorId === vendorId && a.criterionId === criterionId);
      if (ix < 0) return [...old, { vendorId, criterionId, status: "unknown", summary: "No verified evidence yet.", evidence: [], ...patch }];
      return old.map((a, i) => i === ix ? { ...a, ...patch } : a);
    });
  };

  const reviewEvidence = (vendorId: string, criterionId: string, evidenceId: string) => {
    setAssessments((old) => old.map((a) => a.vendorId === vendorId && a.criterionId === criterionId
      ? { ...a, evidence: a.evidence.map((e) => e.id === evidenceId ? { ...e, status: "verified" } : e) } : a));
    setToast("Evidence marked as reviewed");
  };

  const updateWeight = (id: string, value: number) => setWeights((old) => old.map((c) => c.id === id ? { ...c, weight: value } : c));

  const handleUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    let added = 0;
    let newCharacters = sources.reduce((total, source) => total + source.text.length, 0);
    let newUploads = sources.filter((source) => source.vendorId === "uploaded").length;
    for (const file of Array.from(files)) {
      try {
        if (newUploads >= 8 || newCharacters >= 1_200_000) {
          setToast("This browser demo supports up to 8 uploaded files and 1.2 million extracted characters.");
          break;
        }
        let extractedText: string;
        if (staticDemo) {
          if (!/\.(txt|md|csv)$/i.test(file.name)) throw new Error("The public demo accepts TXT, Markdown, and CSV. PDF/DOCX extraction needs the local API.");
          extractedText = await file.text();
        } else {
          const form = new FormData(); form.append("file", file);
          const response = await fetch("/api/extract", { method: "POST", body: form });
          const result = await response.json() as { text?: string; detail?: string };
          if (!response.ok || !result.text) throw new Error(result.detail || "Extraction failed");
          extractedText = result.text;
        }
        if (newCharacters + extractedText.length > 1_200_000) {
          setToast("This upload would exceed the 1.2 million character browser storage limit.");
          break;
        }
        newCharacters += extractedText.length; newUploads += 1;
        const doc: SourceDocument = { id: crypto.randomUUID(), name: file.name, vendorId: "uploaded", text: extractedText, createdAt: "Just now" };
        setSources((old) => [...old, doc]); added += 1;
      } catch (error) {
        setToast(error instanceof Error ? error.message : "Could not extract this file. Start the API and try again.");
      }
    }
    setBusy(false);
    if (added) setToast(`${added} source${added > 1 ? "s" : ""} added. Assign them to a vendor in Sources.`);
  };

  const runAnalysis = async () => {
    if (staticDemo) { setToast("AI analysis is not enabled on the public demo. Run the local API for AI-assisted review."); return; }
    const docs = sources.filter((source) => source.text.trim());
    if (!docs.length) { setToast("Add a source document before running an analysis."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sources: docs.map(({ id, name, vendorId, text }) => ({ id, name, vendorId, text })), criteria: weights.map(({ id, name, detail }) => ({ id, name, detail })) }),
      });
      const payload = await response.json() as { detail?: string; assessments?: Assessment[] };
      if (!response.ok) throw new Error(payload.detail || "Analysis failed");
      if (payload.assessments?.length) {
        setAssessments((old) => [...old.filter((row) => !payload.assessments!.some((next) => next.vendorId === row.vendorId && next.criterionId === row.criterionId)), ...payload.assessments!]);
        setToast("Evidence review complete. Check every citation before relying on it.");
      }
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not run evidence review");
    } finally { setBusy(false); }
  };

  const approveDecision = () => {
    const uncited = assessments.some((row) => ["supported", "partial"].includes(row.status) && row.evidence.length === 0);
    if (unresolved || uncited) { setToast("Resolve open requirements and attach verified evidence before approving."); return; }
    setReviewed((old) => old.includes("decision") ? old : [...old, "decision"]);
    setToast("Decision approved and saved in this browser.");
  };

  const exportSummary = () => {
    const content = ["ProofPath — Decision summary", "Customer support platform selection", "", ...vendors.map((v) => `${v.name}: ${scoreFor(v.id)}% evidence alignment · $${v.annualCost.toLocaleString()}/yr`), "", "Reviewer status: " + (reviewed.includes("decision") ? "Approved" : "Draft"), "", ...assessments.map((a) => `${vendors.find((v) => v.id === a.vendorId)?.name} / ${weights.find((c) => c.id === a.criterionId)?.name}: ${statusLabel[a.status]} — ${a.summary}`)].join("\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
    const link = document.createElement("a"); link.href = url; link.download = "proofpath-decision-summary.txt"; link.click(); URL.revokeObjectURL(url);
    setToast("Decision summary exported");
  };

  const resetDemo = () => { setAssessments(demoAssessments); setWeights(initialCriteria); setSources(demoSources); setReviewed([]); setToast("Demo data restored"); };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><GitCompareArrows size={19} /></span><span>proofpath<span className="brand-period">.</span></span><span className="brand-beta">BETA</span></div>
        <button className="workspace-select"><span className="workspace-avatar">F</span><span className="workspace-copy"><b>Fieldnote Studio</b><small>Free workspace</small></span><ChevronDown size={15} /></button>
        <div className="nav-label">WORKSPACE</div>
        <nav className="nav-list">
          <button className={`nav-item ${activeTab === "Decision room" ? "active" : ""}`} onClick={() => setActiveTab("Decision room")}><Scale size={17} /> Decision room <span className="nav-count">1</span></button>
          <button className={`nav-item ${activeTab === "Sources" ? "active" : ""}`} onClick={() => setActiveTab("Sources")}><BookOpenCheck size={17} /> Sources <span className="nav-count">{sources.length}</span></button>
          <button className={`nav-item ${activeTab === "Activity" ? "active" : ""}`} onClick={() => setActiveTab("Activity")}><History size={17} /> Activity <span className="nav-dot" /></button>
        </nav>
        <div className="sidebar-rule" />
        <div className="nav-label">YOUR DECISIONS</div>
        <button className="decision-link" onClick={() => setActiveTab("Decision room")}><span className="decision-icon"><MessageSquareText size={15} /></span><span><b>Support platform</b><small>Vendor selection · Draft</small></span><ChevronRight size={14} /></button>

        <div className="sidebar-bottom">
          <div className="privacy-card"><div className="privacy-icon"><LockKeyhole size={15} /></div><div><b>Local demo workspace</b><p>Avoid uploading confidential files here.</p></div></div>
          <button className="profile-row"><span className="profile-avatar">R</span><span><b>Reviewer</b><small>Workspace owner</small></span><MoreHorizontal size={17} /></button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Decisions</span><ChevronRight size={14} /><b>Support platform</b><span className="draft-pill">DRAFT</span></div>
          <div className="top-actions"><span className="saved-indicator"><span /> Saved just now</span><button className="icon-button mobile-menu" aria-label="Menu"><Menu size={18} /></button><button className="avatar-mini">R</button></div>
        </header>

        {activeTab === "Decision room" ? <>
          <section className="hero-section">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-mark"><Scale size={13} /></span> VENDOR SELECTION <span className="eyebrow-sep">/</span> DECISION 01</div>
              <div className="title-row"><h1>Choose a support platform</h1><button className="more-button" aria-label="More actions"><MoreHorizontal size={20} /></button></div>
              <p className="hero-subtitle">A clear record of what each vendor promised, where it appears, and what still needs a human answer.</p>
              <div className="hero-meta"><span><Users size={14} /> 50 seats</span><span className="meta-divider" /><span><Clock3 size={14} /> Planning window: 3 weeks</span><span className="meta-divider" /><span className="budget-chip">Budget <b>$40k / year</b></span></div>
            </div>
            <div className="hero-buttons"><button className="button secondary" onClick={exportSummary}><ArrowDownToLine size={16} /> Export</button><button className="button primary" onClick={approveDecision}><Check size={16} /> {reviewed.includes("decision") ? "Approved" : "Approve decision"}</button></div>
          </section>

          <section className="stat-strip">
            <div className="stat-item"><span className="stat-icon slate"><FileText size={16} /></span><div><b>{vendors.length} vendors</b><small>in this review</small></div></div>
            <div className="stat-item"><span className="stat-icon mint"><BadgeCheck size={16} /></span><div><b>{weights.length} criteria</b><small>{totalWeight === 100 ? "Weights total 100%" : `Weights total ${totalWeight}%`}</small></div></div>
            <div className="stat-item"><span className={`stat-icon ${unresolved ? "amber" : "mint"}`}><CircleHelp size={16} /></span><div><b>{unresolved} open questions</b><small>need a human answer</small></div></div>
            <div className="stat-item last"><span className="stat-icon lavender"><ShieldCheck size={16} /></span><div><b>{needsReview} citations to review</b><small>before relying on findings</small></div></div>
            <button className="weight-link" onClick={() => setShowWeightEditor(!showWeightEditor)}><span>Adjust weights</span><ArrowUpRight size={14} /></button>
          </section>

          {showWeightEditor && <section className="weight-editor"><div className="weight-editor-head"><div><b>Decision criteria</b><small>Weights influence the alignment score. They never override unresolved conflicts.</small></div><button className="icon-button" onClick={() => setShowWeightEditor(false)}><X size={17} /></button></div><div className="weight-list">{weights.map((c) => <label className="weight-row" key={c.id}><span><b>{c.name}</b><small>{c.detail}</small></span><input aria-label={`${c.name} weight`} type="number" min="0" max="100" value={c.weight} onChange={(e) => updateWeight(c.id, Number(e.target.value))} /><span className="percent">%</span></label>)}</div><div className={`weight-total ${totalWeight === 100 ? "ok" : "warn"}`}><span>{totalWeight === 100 ? <CheckCircle2 size={14} /> : <Info size={14} />} Total weight</span><b>{totalWeight}%</b>{totalWeight !== 100 && <small>Consider making weights add up to 100%.</small>}</div></section>}

          <section className="content-grid">
            <div className="comparison-column">
              <div className="section-heading"><div><h2>Evidence comparison</h2><p>How well each proposal meets your requirements</p></div><div className="table-actions"><label className="search-box"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a vendor" /></label><button className="square-button" onClick={runAnalysis} disabled={busy || staticDemo} title={staticDemo ? "AI review requires the local API" : "Analyze uploaded documents"}><Sparkles size={16} /></button><button className="square-button" onClick={() => inputRef.current?.click()} title="Add source documents"><Upload size={16} /></button><input ref={inputRef} type="file" hidden multiple accept={staticDemo ? ".txt,.md,.csv" : ".pdf,.docx,.txt,.md,.csv"} onChange={(e) => { void handleUpload(e.target.files); e.target.value = ""; }} /></div></div>
              <div className="compare-card">
                <div className="compare-header"><div className="compare-label"><Filter size={14} /> REQUIREMENTS</div>{filteredVendors.map((v) => <button className="vendor-head" key={v.id} onClick={() => setSelectedVendor(v.id)}><span className={`vendor-logo ${v.color}`}>{v.short}</span><span><b>{v.name}</b><small>{v.tagline}</small></span><ArrowUpRight size={14} /></button>)}</div>
                <div className="score-row"><div className="score-label"><b>Evidence alignment</b><small>Weighted against your criteria</small></div>{filteredVendors.map((v) => <button key={v.id} className="score-cell" onClick={() => setSelectedVendor(v.id)}><span className="score-number">{scoreFor(v.id)}<small>%</small></span><span className="score-track"><i style={{ width: `${scoreFor(v.id)}%` }} /></span><span className="score-caption">{scoreFor(v.id) >= 75 ? "Strong evidence" : scoreFor(v.id) >= 55 ? "Some gaps" : "Needs review"}</span></button>)}</div>
                {weights.map((criterion) => <div className="criterion-row" key={criterion.id}><div className="criterion-label"><span className="criterion-icon">{criterion.icon === "shield" ? <ShieldCheck size={15} /> : criterion.icon === "users" ? <Users size={15} /> : criterion.icon === "coins" ? <span className="coin-icon">$</span> : criterion.icon === "plug" ? <Activity size={15} /> : <MessageSquareText size={15} />}</span><span><b>{criterion.name}</b><small>{criterion.weight}% weight</small></span></div>{filteredVendors.map((v) => {
                  const row = assessments.find((a) => a.vendorId === v.id && a.criterionId === criterion.id);
                  const status = row?.status ?? "unknown";
                  return <button className="assessment-cell" key={v.id} onClick={() => setSelectedVendor(v.id)}><span className={`status-badge ${status}`}><span className="status-dot" />{statusLabel[status]}</span><small className="cell-summary">{row?.summary ?? "No supporting evidence added."}</small>{row?.evidence.length ? <span className="citation-count"><FileText size={12} /> {row.evidence.length} {row.evidence.length === 1 ? "source" : "sources"}</span> : <span className="citation-count muted">Add evidence</span>}</button>;
                })}</div>)}
                <div className="compare-footer"><span><Info size={14} /> Scores summarize evidence coverage, not vendor quality.</span><button onClick={resetDemo}>Reset demo</button></div>
              </div>
              <div className="bottom-note"><span className="note-spark"><Sparkles size={15} /></span><p><b>{staticDemo ? "Public demo: sample evidence is ready to review." : "AI can organize evidence. You make the call."}</b><span>{staticDemo ? "AI analysis and PDF/DOCX extraction are available with the local FastAPI backend." : "Every finding links to source text. Verify quotes and resolve conflicts before using a recommendation."}</span></p><button onClick={runAnalysis} disabled={busy || staticDemo} title={staticDemo ? "Run the local API to enable AI review" : "Run evidence review"}>{busy ? "Reviewing…" : staticDemo ? "AI review needs API" : "Run evidence review"}<ArrowRight size={15} /></button></div>
            </div>

            <aside className="insights-column">
              <div className="side-card decision-summary"><div className="side-card-heading"><span className="summary-title-icon"><Activity size={15} /></span><div><b>Decision snapshot</b><small>Current state of this review</small></div><button className="icon-button tiny"><MoreHorizontal size={17} /></button></div><div className="snapshot-highlight"><span className="snapshot-kicker">HIGHEST EVIDENCE ALIGNMENT</span><div className="front-runner"><span className="vendor-logo blue">O</span><div><b>OrbitDesk</b><small>Score describes coverage only</small></div><span className="front-score">{scoreFor("orbit")}<small>%</small></span></div><div className="snapshot-warning"><span className="warning-mark">!</span><p><b>One material conflict</b><span>Sales deck says 24/7; signed order form lists weekday hours.</span></p></div><button className="text-action" onClick={() => setSelectedVendor("orbit")}>Review OrbitDesk evidence <ArrowRight size={14} /></button></div><div className="snapshot-next"><span className="next-icon"><CircleHelp size={15} /></span><div><b>What could change this?</b><p>Confirm after-hours support and verify data-retention terms.</p></div></div></div>

              <div className="side-card open-questions"><div className="side-card-heading"><span className="question-heading-icon"><CircleHelp size={15} /></span><div><b>Open questions</b><small>{unresolved} need resolution</small></div><span className="tiny-count">{unresolved}</span></div><div className="question-list">{openQuestions.slice(0, 3).map((row) => <button className="question-item" key={`${row.vendorId}-${row.criterionId}`} onClick={() => setSelectedVendor(row.vendorId)}><span className="question-priority">!</span><span><b>{vendors.find((v) => v.id === row.vendorId)?.name} · {weights.find((c) => c.id === row.criterionId)?.name}</b><small>{row.summary}</small></span><ChevronRight size={15} /></button>)}{!unresolved && <p className="empty-questions">No unresolved questions. Nice work.</p>}</div><button className="text-action all-questions" onClick={() => setActiveTab("Sources")}>View all sources <ArrowRight size={14} /></button></div>

              <div className="side-card integrity-card"><div className="integrity-head"><div className="integrity-icon"><LockKeyhole size={15} /></div><b>Review integrity</b><span className="integrity-label">{reviewed.includes("decision") ? "APPROVED" : "IN REVIEW"}</span></div><div className="integrity-progress"><span style={{ width: `${Math.max(12, 100 - unresolved * 19 - needsReview * 9)}%` }} /></div><div className="integrity-steps"><span className="step-done"><CheckCircle2 size={13} /> Sources attached</span><span className="step-done"><CheckCircle2 size={13} /> Criteria weighted</span><span className={unresolved ? "step-open" : "step-done"}>{unresolved ? <Clock3 size={13} /> : <CheckCircle2 size={13} />} {unresolved ? "Questions resolved" : "Questions resolved"}</span><span className={reviewed.includes("decision") ? "step-done" : "step-open"}>{reviewed.includes("decision") ? <CheckCircle2 size={13} /> : <Clock3 size={13} />} Reviewer approval</span></div></div>

              <div className="side-card activity-card"><div className="side-card-heading"><span className="activity-icon"><History size={15} /></span><div><b>Recent activity</b><small>Decision history</small></div><button className="text-link" onClick={() => setActiveTab("Activity")}>View all</button></div><div className="activity-event"><span className="event-line"><i /></span><span className="event-avatar">R</span><div><b>Sample vendor proposals added</b><small>Demo workspace · Today</small></div></div><div className="activity-event"><span className="event-line"><i /></span><span className="event-avatar ai"><Sparkles size={13} /></span><div><b>Illustrative evidence set loaded</b><small>Demo workspace · Human review required</small></div></div></div>
            </aside>
          </section>
        </> : activeTab === "Sources" ? <SourcesPage sources={sources} vendors={vendors} onUpload={() => inputRef.current?.click()} busy={busy} onAssign={(id, vendorId) => setSources((old) => old.map((s) => s.id === id ? { ...s, vendorId } : s))} onOpen={(vendorId) => { setSelectedVendor(vendorId); setActiveTab("Decision room"); }} inputRef={inputRef} handleUpload={handleUpload} /> : <ActivityPage reviewed={reviewed.includes("decision")} sources={sources.length} assessments={assessments.length} />}
      </main>

      {currentVendor && <EvidenceDrawer vendor={currentVendor} criteria={weights} assessments={assessments} sources={sources} onClose={() => setSelectedVendor(null)} onReview={reviewEvidence} onSetAssessment={setAssessment} score={scoreFor(currentVendor.id)} />}

      {toast && <div className="toast"><CheckCircle2 size={16} />{toast}<button onClick={() => setToast("")}><X size={14} /></button></div>}
    </div>
  );
}

function SourcesPage({ sources, vendors: vendorList, onUpload, busy, onAssign, onOpen, inputRef, handleUpload }: { sources: SourceDocument[]; vendors: typeof vendors; onUpload: () => void; busy: boolean; onAssign: (id: string, vendorId: string) => void; onOpen: (vendorId: string) => void; inputRef: React.RefObject<HTMLInputElement | null>; handleUpload: (files: FileList | null) => Promise<void> }) {
  return <section className="subpage"><div className="subpage-heading"><div><div className="eyebrow">DECISION 01 <span className="eyebrow-sep">/</span> EVIDENCE LIBRARY</div><h1>Source documents</h1><p>Every finding should lead back to a passage a reviewer can verify.</p></div><div><button className="button primary" onClick={onUpload} disabled={busy}><CloudUpload size={16} /> {busy ? "Extracting…" : "Add documents"}</button><input ref={inputRef} type="file" hidden multiple accept={staticDemo ? ".txt,.md,.csv" : ".pdf,.docx,.txt,.md,.csv"} onChange={(e) => { void handleUpload(e.target.files); e.target.value = ""; }} /></div></div><div className="source-callout"><span><LockKeyhole size={16} /></span><p><b>Browser-local demo storage</b><small>{staticDemo ? "Extracted text stays in this browser. Public demo supports TXT, Markdown, and CSV only." : "The API extracts text without saving files. Extracted text stays in this browser. Running AI review sends it to your configured model provider."}</small></p></div><div className="source-table"><div className="source-table-head"><span>DOCUMENT</span><span>VENDOR</span><span>ADDED</span><span>STATUS</span><span /></div>{sources.map((source) => <div className="source-table-row" key={source.id}><button className="source-name" onClick={() => onOpen(source.vendorId)}><span className="source-file-icon"><FileText size={17} /></span><span><b>{source.name}</b><small>{Math.max(1, Math.ceil(source.text.length / 2600))} pages · Extracted text available</small></span></button><select value={source.vendorId} onChange={(e) => onAssign(source.id, e.target.value)}><option value="uploaded">Unassigned</option>{vendorList.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select><span className="source-date">{source.createdAt}</span><span className="source-status"><CheckCircle2 size={13} /> Ready</span><button className="icon-button tiny" title="Open evidence"><ArrowUpRight size={15} /></button></div>)}</div><div className="upload-drop" onClick={onUpload}><CloudUpload size={21} /><b>Drop another document here</b><span>{staticDemo ? "TXT, Markdown, or CSV · up to 10 MB" : "PDF, DOCX, TXT, Markdown, or CSV · up to 10 MB"}</span><button className="text-action">Choose files <ArrowRight size={14} /></button></div><p className="source-footnote"><Info size={13} /> Scanned PDFs need OCR before text can be reviewed. Extraction quality depends on document formatting.</p></section>;
}

function ActivityPage({ reviewed, sources, assessments }: { reviewed: boolean; sources: number; assessments: number }) {
  return <section className="subpage"><div className="subpage-heading"><div><div className="eyebrow">DECISION 01 <span className="eyebrow-sep">/</span> AUDIT TRAIL</div><h1>Decision activity</h1><p>A transparent history of what changed and who reviewed it.</p></div><span className="history-pill"><History size={14} /> Version 1</span></div><div className="timeline-card"><div className="timeline-item"><span className="timeline-icon teal"><FileText size={15} /></span><div><b>Review workspace created</b><p>Demo decision loaded with 3 vendors, 5 criteria, and sample source citations.</p><small>Today · System</small></div><span className="timeline-tag">INITIAL STATE</span></div><div className="timeline-item"><span className="timeline-icon blue"><BookOpenCheck size={15} /></span><div><b>{sources} source documents attached</b><p>Documents are available for evidence review. Extracted text is stored in this browser.</p><small>Today · Workspace</small></div></div><div className="timeline-item"><span className="timeline-icon violet"><Sparkles size={15} /></span><div><b>{assessments} evidence assessments</b><p>Fictional sample findings. Review controls require human verification before approval.</p><small>Today · ProofPath</small></div><span className="timeline-tag">SAMPLE DATA</span></div>{reviewed && <div className="timeline-item"><span className="timeline-icon green"><CheckCircle2 size={15} /></span><div><b>Decision approved</b><p>Reviewer approval recorded locally in this browser.</p><small>Today · Reviewer</small></div><span className="timeline-tag approved">APPROVED</span></div>}</div><div className="audit-note"><ShieldCheck size={17} /><p><b>Audit trail scope</b><span>This MVP records changes in your browser. A production version should persist immutable review events server-side with access control and retention policies.</span></p></div></section>;
}

function EvidenceDrawer({ vendor, criteria: criterionList, assessments, sources, onClose, onReview, onSetAssessment, score }: { vendor: (typeof vendors)[number]; criteria: Criterion[]; assessments: Assessment[]; sources: SourceDocument[]; onClose: () => void; onReview: (vendorId: string, criterionId: string, evidenceId: string) => void; onSetAssessment: (vendorId: string, criterionId: string, patch: Partial<Assessment>) => void; score: number }) {
  const vendorSources = sources.filter((s) => s.vendorId === vendor.id);
  const rows = criterionList.map((criterion) => ({ criterion, assessment: assessments.find((a) => a.vendorId === vendor.id && a.criterionId === criterion.id) }));
  return <div className="drawer-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><aside className="evidence-drawer"><div className="drawer-head"><span className={`vendor-logo ${vendor.color}`}>{vendor.short}</span><div><small>VENDOR EVIDENCE</small><h2>{vendor.name}</h2></div><button className="icon-button" onClick={onClose}><X size={18} /></button></div><div className="drawer-score"><div><span>Evidence alignment</span><small>Score is descriptive, not a recommendation</small></div><b>{score}<small>%</small></b></div><div className="drawer-scroll"><div className="drawer-section-title"><h3>Review by requirement</h3><span>{rows.length} criteria</span></div>{rows.map(({ criterion, assessment }) => <section className="evidence-criterion" key={criterion.id}><div className="evidence-criterion-head"><div><b>{criterion.name}</b><small>{criterion.weight}% weight · {criterion.detail}</small></div><span className={`status-badge ${assessment?.status ?? "unknown"}`}><span className="status-dot" />{statusLabel[assessment?.status ?? "unknown"]}</span></div><p className="evidence-summary">{assessment?.summary ?? "No supporting evidence has been attached yet."}</p>{assessment?.evidence.map((ev) => <EvidenceQuote key={ev.id} evidence={ev} onReview={() => onReview(vendor.id, criterion.id, ev.id)} />)}{!assessment?.evidence.length && <div className="no-evidence"><CircleHelp size={14} />No verifiable citation. Keep this requirement open.</div>}<div className="review-actions"><span>Reviewer status</span><select value={assessment?.status ?? "unknown"} onChange={(e) => onSetAssessment(vendor.id, criterion.id, { status: e.target.value as Assessment["status"] })}><option value="supported">Meets</option><option value="partial">Partial</option><option value="unknown">Unverified</option><option value="conflict">Conflict</option></select></div></section>)}<div className="drawer-section-title sources-title"><h3>Attached documents</h3><span>{vendorSources.length} files</span></div>{vendorSources.length ? vendorSources.map((s) => <div className="drawer-source" key={s.id}><FileText size={15} /><span><b>{s.name}</b><small>Text extracted · {s.createdAt}</small></span><CheckCircle2 size={14} /></div>) : <div className="no-evidence">No documents assigned to this vendor yet.</div>}</div><div className="drawer-footer"><span><LockKeyhole size={13} /> Quotes are checked against source text.</span><button className="button secondary" onClick={onClose}>Done reviewing</button></div></aside></div>;
}

function EvidenceQuote({ evidence, onReview }: { evidence: Evidence; onReview: () => void }) {
  return <div className={`evidence-quote ${evidence.status === "needs-review" ? "quote-conflict" : ""}`}><div className="quote-source"><span><FileText size={12} />{evidence.source}</span><small>p. {evidence.page}</small></div><blockquote>“{evidence.quote}”</blockquote><div className="quote-foot"><span className={evidence.status === "verified" ? "verified-label" : "review-label"}>{evidence.status === "verified" ? <><CheckCircle2 size={12} /> Quote verified</> : <><CircleHelp size={12} /> Verify against signed terms</>}</span>{evidence.status !== "verified" && <button onClick={onReview}>Mark reviewed</button>}</div></div>;
}

export default App;
