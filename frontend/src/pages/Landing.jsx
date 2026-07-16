import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ArrowRight, Lightning, Graph, Broadcast, Robot, Database, Code, CheckCircle } from "@phosphor-icons/react";

const HERO_BG = "https://images.unsplash.com/photo-1644088379091-d574269d422f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1ODh8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGRhdGElMjBuZXR3b3JrJTIwZGFya3xlbnwwfHx8fDE3ODQyMzY2OTZ8MA&ixlib=rb-4.1.0&q=85";
const RACK_IMG = "https://images.unsplash.com/photo-1762163516269-3c143e04175c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1OTN8MHwxfHNlYXJjaHwxfHxzZXJ2ZXIlMjByYWNrJTIwZGFya3xlbnwwfHx8fDE3ODQyMzY2OTZ8MA&ixlib=rb-4.1.0&q=85";
const LINES_IMG = "https://images.unsplash.com/photo-1750969185331-e03829f72c7d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1ODh8MHwxfHNlYXJjaHwzfHxhYnN0cmFjdCUyMGRhdGElMjBuZXR3b3JrJTIwZGFya3xlbnwwfHx8fDE3ODQyMzY2OTZ8MA&ixlib=rb-4.1.0&q=85";

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const cta = user ? "/dashboard" : "/register";

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA]">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-black/60 backdrop-blur-xl border-b border-[#27272A]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" data-testid="logo-link" className="flex items-center gap-2">
            <div className="w-6 h-6 bg-[#CCFF00]" />
            <span className="font-heading font-bold text-lg tracking-tight">CSVAPI</span>
            <span className="font-mono text-[10px] text-[#71717A] uppercase tracking-widest ml-1">v1.0</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm text-[#A1A1AA]">
            <a href="#features" className="link-underline hover:text-white transition-colors">Features</a>
            <a href="#endpoints" className="link-underline hover:text-white transition-colors">Endpoints</a>
            <a href="#how" className="link-underline hover:text-white transition-colors">How it works</a>
          </nav>
          <div className="flex items-center gap-3">
            {user ? (
              <button
                data-testid="header-dashboard-btn"
                onClick={() => navigate("/dashboard")}
                className="text-sm px-4 py-2 bg-[#CCFF00] text-black font-semibold hover:bg-[#B3E600] transition-colors"
              >
                Dashboard
              </button>
            ) : (
              <>
                <Link to="/login" data-testid="header-login-link" className="text-sm text-[#A1A1AA] hover:text-white transition-colors">
                  Sign in
                </Link>
                <Link
                  to="/register"
                  data-testid="header-cta-btn"
                  className="text-sm px-4 py-2 bg-[#CCFF00] text-black font-semibold hover:bg-[#B3E600] transition-colors inline-flex items-center gap-1.5"
                >
                  Get started <ArrowRight size={14} weight="bold" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative pt-40 pb-24 overflow-hidden">
        <div
          className="absolute inset-0 opacity-40"
          style={{ backgroundImage: `url(${HERO_BG})`, backgroundSize: "cover", backgroundPosition: "center" }}
        />
        <div className="absolute inset-0 bg-black/70" />
        <div className="absolute inset-0 grid-bg opacity-30" />
        <div className="relative max-w-7xl mx-auto px-6">
          <div className="max-w-4xl">
            <div className="fade-up inline-flex items-center gap-2 px-3 py-1 border border-[#27272A] bg-[#18181B]/60 text-xs font-mono text-[#A1A1AA] mb-6">
              <span className="w-1.5 h-1.5 bg-[#CCFF00]" /> UPLOAD.CSV → INSTANT.API
            </div>
            <h1 className="fade-up-delay-1 font-heading text-5xl sm:text-6xl lg:text-7xl font-bold leading-[0.95] tracking-tighter mb-6">
              Your spreadsheet.<br />
              <span className="text-[#CCFF00]">Now a real API.</span>
            </h1>
            <p className="fade-up-delay-2 text-lg text-[#A1A1AA] max-w-2xl mb-10 leading-relaxed">
              Drop a CSV. Get a REST endpoint, a GraphQL query, a live WebSocket stream,
              and an MCP server your agents can call — all with one API key. No backend to build.
            </p>
            <div className="fade-up-delay-3 flex flex-wrap items-center gap-4">
              <Link
                to={cta}
                data-testid="hero-cta-btn"
                className="px-6 py-3 bg-[#CCFF00] text-black font-semibold hover:bg-[#B3E600] transition-colors inline-flex items-center gap-2 glow-lime"
              >
                Start free <ArrowRight size={16} weight="bold" />
              </Link>
              <a
                href="#endpoints"
                data-testid="hero-secondary-btn"
                className="px-6 py-3 border border-[#27272A] text-[#FAFAFA] hover:border-white hover:bg-[#18181B] transition-colors inline-flex items-center gap-2"
              >
                <Code size={16} /> See the endpoints
              </a>
            </div>
            <div className="fade-up-delay-4 mt-14 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-3xl">
              {[
                ["REST", "GET /v1/…"],
                ["GraphQL", "POST /graphql"],
                ["WebSocket", "wss://…/ws"],
                ["MCP", "tools/call"],
              ].map(([label, path]) => (
                <div key={label}>
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#71717A] mb-1">{label}</div>
                  <div className="font-mono text-sm text-[#CCFF00]">{path}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features grid */}
      <section id="features" className="border-t border-[#27272A] py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="mb-16 max-w-3xl">
            <div className="text-xs font-mono uppercase tracking-widest text-[#CCFF00] mb-3">/ WHAT YOU GET</div>
            <h2 className="font-heading text-4xl sm:text-5xl font-bold tracking-tighter">
              Four flavors of the same data.<br />One source of truth.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* REST */}
            <div className="md:col-span-6 border border-[#27272A] bg-[#18181B] p-8 hover:border-[#CCFF00]/30 transition-colors group">
              <Lightning size={28} weight="duotone" className="text-[#CCFF00] mb-6" />
              <h3 className="font-heading text-2xl font-semibold mb-2">REST API</h3>
              <p className="text-[#A1A1AA] mb-6">List rows, get by ID, paginate. Auto-documented per dataset.</p>
              <div className="bg-black border border-[#27272A] p-4 font-mono text-xs text-[#A1A1AA] overflow-x-auto">
                <div><span className="text-[#71717A]">GET</span> <span className="text-[#CCFF00]">/api/v1/&#123;project&#125;/&#123;dataset&#125;</span></div>
                <div className="mt-1"><span className="text-[#71717A]">?limit=50&offset=0</span></div>
              </div>
            </div>
            {/* GraphQL */}
            <div className="md:col-span-6 border border-[#27272A] bg-[#18181B] p-8 hover:border-[#CCFF00]/30 transition-colors">
              <Graph size={28} weight="duotone" className="text-[#CCFF00] mb-6" />
              <h3 className="font-heading text-2xl font-semibold mb-2">GraphQL</h3>
              <p className="text-[#A1A1AA] mb-6">Query only the fields you need. Perfect for lean mobile apps.</p>
              <div className="bg-black border border-[#27272A] p-4 font-mono text-xs text-[#A1A1AA]">
                <div><span className="text-[#CCFF00]">query</span> &#123; records(limit: 10) &#125;</div>
              </div>
            </div>
            {/* WebSocket */}
            <div className="md:col-span-7 relative border border-[#27272A] bg-[#18181B] p-8 hover:border-[#CCFF00]/30 transition-colors overflow-hidden">
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: `url(${LINES_IMG})`, backgroundSize: "cover" }} />
              <div className="absolute inset-0 bg-[#18181B]/70" />
              <div className="relative">
                <Broadcast size={28} weight="duotone" className="text-[#CCFF00] mb-6" />
                <h3 className="font-heading text-2xl font-semibold mb-2">WebSocket Stream</h3>
                <p className="text-[#A1A1AA] mb-6">Real-time row streaming for dashboards, tickers, and live views.</p>
                <div className="bg-black border border-[#27272A] p-4 font-mono text-xs text-[#A1A1AA]">
                  <span className="text-[#71717A]">wss://</span><span className="text-[#CCFF00]">…/api/ws/&#123;project&#125;/&#123;dataset&#125;</span>
                </div>
              </div>
            </div>
            {/* MCP */}
            <div className="md:col-span-5 relative border border-[#27272A] bg-[#18181B] p-8 hover:border-[#CCFF00]/30 transition-colors overflow-hidden">
              <div className="absolute inset-0 opacity-25" style={{ backgroundImage: `url(${RACK_IMG})`, backgroundSize: "cover" }} />
              <div className="absolute inset-0 bg-[#18181B]/80" />
              <div className="relative">
                <Robot size={28} weight="duotone" className="text-[#CCFF00] mb-6" />
                <h3 className="font-heading text-2xl font-semibold mb-2">MCP Server</h3>
                <p className="text-[#A1A1AA]">Plug your CSV data into Claude, Cursor, and any MCP-capable agent.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-t border-[#27272A] py-24 bg-[#0b0b0d]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="mb-16">
            <div className="text-xs font-mono uppercase tracking-widest text-[#CCFF00] mb-3">/ THREE STEPS</div>
            <h2 className="font-heading text-4xl sm:text-5xl font-bold tracking-tighter">From CSV to live API in 30 seconds.</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-[#27272A]">
            {[
              { n: "01", t: "Create a project", d: "Groups your datasets. Auto-generates a scoped API key." },
              { n: "02", t: "Upload your CSV", d: "We infer schema, index rows, and build all four endpoints." },
              { n: "03", t: "Consume anywhere", d: "Web, mobile, agents — pick your protocol and go." },
            ].map((s) => (
              <div key={s.n} className="bg-[#09090B] p-10">
                <div className="font-mono text-xs text-[#71717A] mb-4">{s.n}</div>
                <h3 className="font-heading text-xl font-semibold mb-2">{s.t}</h3>
                <p className="text-[#A1A1AA] text-sm leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Endpoints preview */}
      <section id="endpoints" className="border-t border-[#27272A] py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="mb-16 max-w-3xl">
            <div className="text-xs font-mono uppercase tracking-widest text-[#CCFF00] mb-3">/ THE INTERFACE</div>
            <h2 className="font-heading text-4xl sm:text-5xl font-bold tracking-tighter">Auth is one header. That's it.</h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <div className="space-y-4">
              {[
                ["Per-project API key", "One key protects REST, GraphQL, WebSocket, and MCP."],
                ["Schema inference", "Column types are detected from your CSV automatically."],
                ["Zero server code", "No models, no migrations, no glue. Just upload."],
                ["Usage analytics", "See which endpoints are being called and how often."],
              ].map(([t, d]) => (
                <div key={t} className="flex gap-4 py-4 border-b border-[#27272A]">
                  <CheckCircle size={20} weight="duotone" className="text-[#CCFF00] flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-heading font-semibold">{t}</div>
                    <div className="text-sm text-[#A1A1AA] mt-1">{d}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-black border border-[#27272A] p-6 font-mono text-xs sticky top-24">
              <div className="text-[#71717A] mb-3"># Fetch rows from your dataset</div>
              <div className="text-[#A1A1AA]">
                <span className="text-[#CCFF00]">curl</span> https://api.csvapi.dev/api/v1/prj_123/customers \<br />
                &nbsp;&nbsp;-H <span className="text-[#22C55E]">"x-api-key: csv_••••••••"</span>
              </div>
              <div className="text-[#71717A] mt-6 mb-3"># Response</div>
              <div className="text-[#A1A1AA] leading-relaxed">
                &#123;<br />
                &nbsp;&nbsp;<span className="text-[#CCFF00]">"dataset"</span>: <span className="text-[#22C55E]">"customers"</span>,<br />
                &nbsp;&nbsp;<span className="text-[#CCFF00]">"total"</span>: 1420,<br />
                &nbsp;&nbsp;<span className="text-[#CCFF00]">"data"</span>: [ ... ]<br />
                &#125;
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="border-t border-[#27272A] py-24 relative overflow-hidden noise">
        <div className="absolute inset-0 grid-bg opacity-20" />
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <Database size={40} weight="duotone" className="text-[#CCFF00] mx-auto mb-8" />
          <h2 className="font-heading text-4xl sm:text-6xl font-bold tracking-tighter mb-6">
            Ship an API today.
          </h2>
          <p className="text-lg text-[#A1A1AA] mb-10 max-w-xl mx-auto">
            Stop writing CRUD boilerplate for spreadsheets. Upload once. Consume everywhere.
          </p>
          <Link
            to={cta}
            data-testid="footer-cta-btn"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#CCFF00] text-black font-semibold hover:bg-[#B3E600] transition-colors glow-lime"
          >
            Get your first endpoint <ArrowRight size={16} weight="bold" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-[#27272A] py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-mono text-[#71717A]">
          <div>© 2026 LogarithmicLeap. CSVAPI is built and owned by LogarithmicLeap.</div>
          <div className="flex items-center gap-4">
            <span>STATUS</span>
            <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-[#22C55E]" /> ALL SYSTEMS OPERATIONAL</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
