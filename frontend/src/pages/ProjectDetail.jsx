import React, { useEffect, useState, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, API, formatApiError } from "@/lib/api";
import CopyBtn from "@/components/CopyBtn";
import { ArrowLeft, UploadSimple, Database, Key, Trash, Eye, EyeSlash, ArrowClockwise, ChartBar, Broadcast, Graph, Lightning, Robot, X } from "@phosphor-icons/react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [activeDataset, setActiveDataset] = useState(null);
  const [preview, setPreview] = useState(null);
  const [showKey, setShowKey] = useState(false);
  const [analytics, setAnalytics] = useState(null);
  const [tab, setTab] = useState("rest");
  const fileRef = useRef(null);

  const loadAll = async () => {
    try {
      const [{ data: p }, { data: ds }, { data: a }] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/projects/${id}/datasets`),
        api.get(`/projects/${id}/analytics`),
      ]);
      setProject(p);
      setDatasets(ds);
      setAnalytics(a);
      if (ds.length && !activeDataset) setActiveDataset(ds[0]);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
      if (e.response?.status === 404) navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); /* eslint-disable-line */ }, [id]);

  useEffect(() => {
    if (!activeDataset) { setPreview(null); return; }
    (async () => {
      try {
        const { data } = await api.get(`/datasets/${activeDataset.id}/preview?limit=25`);
        setPreview(data);
      } catch (e) {
        toast.error(formatApiError(e.response?.data?.detail));
      }
    })();
  }, [activeDataset]);

  const uploadFile = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Only .csv files are supported");
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const { data } = await api.post(`/projects/${id}/datasets`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(`Uploaded ${data.name}`);
      await loadAll();
      setActiveDataset(data);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) uploadFile(f);
  };

  const rotateKey = async () => {
    if (!window.confirm("Rotate API key? Existing consumers will break.")) return;
    try {
      const { data } = await api.post(`/projects/${id}/rotate-key`);
      setProject((p) => ({ ...p, api_key: data.api_key }));
      toast.success("API key rotated");
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    }
  };

  const deleteDataset = async (dsid) => {
    if (!window.confirm("Delete this dataset?")) return;
    try {
      await api.delete(`/datasets/${dsid}`);
      toast.success("Dataset deleted");
      setActiveDataset(null);
      await loadAll();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    }
  };

  if (loading || !project) {
    return <div className="min-h-screen flex items-center justify-center text-[#71717A] font-mono text-sm">Loading project…</div>;
  }

  const restUrl = activeDataset ? `${API}/v1/${project.id}/${activeDataset.slug}` : "";
  const gqlUrl = activeDataset ? `${API}/graphql/${project.id}/${activeDataset.slug}` : "";
  const wsUrl = activeDataset ? `${BACKEND_URL.replace(/^http/, "ws")}/api/ws/${project.id}/${activeDataset.slug}?api_key=${project.api_key}` : "";
  const mcpUrl = `${API}/mcp/${project.id}`;

  const curlExample = activeDataset ? `curl "${restUrl}?limit=10" \\
  -H "x-api-key: ${project.api_key}"` : "";
  const gqlExample = activeDataset ? `curl -X POST "${gqlUrl}" \\
  -H "x-api-key: ${project.api_key}" \\
  -H "Content-Type: application/json" \\
  -d '{"query":"{ records(limit: 10) }"}'` : "";
  const wsExample = activeDataset ? `const ws = new WebSocket("${wsUrl}");
ws.onmessage = (e) => console.log(JSON.parse(e.data));` : "";
  const mcpExample = `curl -X POST "${mcpUrl}" \\
  -H "x-api-key: ${project.api_key}" \\
  -H "Content-Type: application/json" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`;

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA]">
      <header className="sticky top-0 z-40 bg-black/60 backdrop-blur-xl border-b border-[#27272A]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              data-testid="back-to-dashboard-btn"
              onClick={() => navigate("/dashboard")}
              className="text-[#A1A1AA] hover:text-white transition-colors inline-flex items-center gap-1.5 text-sm"
            >
              <ArrowLeft size={16} /> Projects
            </button>
            <span className="text-[#27272A]">/</span>
            <span className="font-heading font-semibold" data-testid="project-name">{project.name}</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        {/* API Key card */}
        <div className="border border-[#27272A] bg-[#18181B] p-6 mb-10" data-testid="api-key-card">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <Key size={20} weight="duotone" className="text-[#CCFF00]" />
              <div>
                <div className="text-xs font-mono uppercase tracking-widest text-[#71717A]">Project API Key</div>
                <div className="text-sm text-[#A1A1AA]">Send as <code className="text-[#CCFF00]">x-api-key</code> header</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                data-testid="toggle-key-btn"
                onClick={() => setShowKey((s) => !s)}
                className="border border-[#27272A] px-3 py-2 text-xs text-[#A1A1AA] hover:text-white hover:border-white inline-flex items-center gap-1.5"
              >
                {showKey ? <EyeSlash size={12} /> : <Eye size={12} />} {showKey ? "Hide" : "Reveal"}
              </button>
              <CopyBtn value={project.api_key} testId="copy-api-key-btn" />
              <button
                data-testid="rotate-key-btn"
                onClick={rotateKey}
                className="border border-[#27272A] px-3 py-2 text-xs text-[#A1A1AA] hover:text-[#EF4444] hover:border-[#EF4444] inline-flex items-center gap-1.5"
              >
                <ArrowClockwise size={12} /> Rotate
              </button>
            </div>
          </div>
          <div className="bg-black border border-[#27272A] p-3 font-mono text-sm text-[#CCFF00] break-all" data-testid="api-key-value">
            {showKey ? project.api_key : "•".repeat(Math.min(project.api_key.length, 48))}
          </div>
        </div>

        {/* Analytics strip */}
        {analytics && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-px bg-[#27272A] mb-10">
            <StatBox label="Total requests" value={analytics.total_requests} icon={<ChartBar size={16} weight="duotone" />} />
            <StatBox label="REST" value={analytics.by_kind.rest} icon={<Lightning size={16} weight="duotone" />} />
            <StatBox label="GraphQL" value={analytics.by_kind.graphql} icon={<Graph size={16} weight="duotone" />} />
            <StatBox label="WebSocket" value={analytics.by_kind.ws} icon={<Broadcast size={16} weight="duotone" />} />
            <StatBox label="MCP" value={analytics.by_kind.mcp} icon={<Robot size={16} weight="duotone" />} />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: datasets */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xl font-semibold tracking-tight">Datasets</h2>
              <span className="text-xs font-mono text-[#71717A]">{datasets.length} total</span>
            </div>

            <div
              data-testid="upload-dropzone"
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => fileRef.current?.click()}
              className={`border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${dragOver ? "border-[#CCFF00] bg-[#CCFF00]/5" : "border-[#27272A] hover:border-[#3f3f46]"}`}
            >
              <UploadSimple size={28} weight="duotone" className="text-[#CCFF00] mx-auto mb-3" />
              <div className="font-heading font-semibold mb-1">{uploading ? "Uploading…" : "Drop CSV here"}</div>
              <div className="text-xs text-[#A1A1AA]">or click to browse</div>
              <input
                ref={fileRef}
                data-testid="upload-file-input"
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => uploadFile(e.target.files?.[0])}
              />
            </div>

            <div className="space-y-2" data-testid="datasets-list">
              {datasets.map((d) => (
                <button
                  key={d.id}
                  data-testid={`dataset-btn-${d.slug}`}
                  onClick={() => setActiveDataset(d)}
                  className={`w-full border p-4 text-left transition-colors group ${activeDataset?.id === d.id ? "border-[#CCFF00] bg-[#CCFF00]/5" : "border-[#27272A] bg-[#18181B] hover:border-[#3f3f46]"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Database size={14} weight="duotone" className={activeDataset?.id === d.id ? "text-[#CCFF00]" : "text-[#71717A]"} />
                        <span className="font-heading font-semibold truncate">{d.name}</span>
                      </div>
                      <div className="font-mono text-xs text-[#71717A]">/{d.slug}</div>
                    </div>
                    <div className="text-right text-xs font-mono text-[#71717A] flex-shrink-0">
                      <div>{d.row_count} rows</div>
                      <div>{d.columns.length} cols</div>
                    </div>
                  </div>
                </button>
              ))}
              {datasets.length === 0 && (
                <div className="text-sm text-[#71717A] py-6 text-center">No datasets yet.</div>
              )}
            </div>
          </div>

          {/* Right: dataset detail */}
          <div className="lg:col-span-8">
            {!activeDataset ? (
              <div className="border border-[#27272A] bg-[#18181B] p-16 text-center">
                <Database size={44} weight="duotone" className="text-[#CCFF00] mx-auto mb-4" />
                <h3 className="font-heading text-xl font-semibold mb-2">Upload a CSV to get started</h3>
                <p className="text-[#A1A1AA]">Your endpoints will appear here.</p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-widest text-[#71717A] mb-1">/ dataset</div>
                    <h2 className="font-heading text-3xl font-bold tracking-tighter" data-testid="active-dataset-name">{activeDataset.name}</h2>
                    <div className="text-sm text-[#A1A1AA] mt-1 font-mono">
                      {activeDataset.row_count} rows · {activeDataset.columns.length} columns
                    </div>
                  </div>
                  <button
                    data-testid={`delete-dataset-${activeDataset.id}`}
                    onClick={() => deleteDataset(activeDataset.id)}
                    className="border border-[#27272A] px-3 py-2 text-xs text-[#A1A1AA] hover:text-[#EF4444] hover:border-[#EF4444] inline-flex items-center gap-1.5"
                  >
                    <Trash size={12} /> Delete
                  </button>
                </div>

                {/* Endpoints tabs */}
                <div className="border border-[#27272A] bg-[#18181B]">
                  <div className="flex border-b border-[#27272A] overflow-x-auto" data-testid="endpoint-tabs">
                    {[
                      { k: "rest", label: "REST", icon: Lightning },
                      { k: "graphql", label: "GraphQL", icon: Graph },
                      { k: "ws", label: "WebSocket", icon: Broadcast },
                      { k: "mcp", label: "MCP", icon: Robot },
                    ].map((t) => {
                      const Icon = t.icon;
                      return (
                        <button
                          key={t.k}
                          data-testid={`tab-${t.k}`}
                          onClick={() => setTab(t.k)}
                          className={`px-5 py-3 text-sm font-mono uppercase tracking-widest transition-colors inline-flex items-center gap-2 border-b-2 ${tab === t.k ? "border-[#CCFF00] text-[#CCFF00]" : "border-transparent text-[#A1A1AA] hover:text-white"}`}
                        >
                          <Icon size={14} weight="duotone" /> {t.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="p-6">
                    {tab === "rest" && <EndpointBlock url={restUrl} example={curlExample} note="List records with limit & offset." testPrefix="rest" />}
                    {tab === "graphql" && <EndpointBlock url={gqlUrl} example={gqlExample} note="POST GraphQL queries." testPrefix="graphql" />}
                    {tab === "ws" && <EndpointBlock url={wsUrl} example={wsExample} note="Real-time streaming of all rows. API key is passed as query param." testPrefix="ws" />}
                    {tab === "mcp" && <EndpointBlock url={mcpUrl} example={mcpExample} note="JSON-RPC 2.0 with tools/list and tools/call. Compatible with Claude / Cursor agents." testPrefix="mcp" />}
                  </div>
                </div>

                {/* Preview table */}
                {preview && (
                  <div className="border border-[#27272A] bg-[#18181B]">
                    <div className="px-6 py-4 border-b border-[#27272A] flex items-center justify-between">
                      <div className="text-xs font-mono uppercase tracking-widest text-[#71717A]">Data preview</div>
                      <div className="text-xs font-mono text-[#71717A]">first 25 rows</div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm" data-testid="preview-table">
                        <thead>
                          <tr className="border-b border-[#27272A]">
                            {preview.columns.map((c) => (
                              <th key={c.name} className="px-4 py-3 text-left font-mono text-xs uppercase tracking-widest text-[#71717A] whitespace-nowrap">
                                {c.name}
                                <span className="ml-2 text-[#3f3f46]">:{c.type}</span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="font-mono text-xs">
                          {preview.rows.map((r, i) => (
                            <tr key={r.id} className={`border-b border-[#27272A]/50 ${i % 2 ? "bg-[#0b0b0d]" : ""}`}>
                              {preview.columns.map((c) => (
                                <td key={c.name} className="px-4 py-2 text-[#A1A1AA] whitespace-nowrap">
                                  {formatCell(r[c.name])}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function formatCell(v) {
  if (v === null || v === undefined) return <span className="text-[#3f3f46]">null</span>;
  if (typeof v === "boolean") return v ? "true" : "false";
  const s = String(v);
  return s.length > 60 ? s.slice(0, 60) + "…" : s;
}

function StatBox({ label, value, icon }) {
  return (
    <div className="bg-[#09090B] p-4">
      <div className="flex items-center gap-2 text-[#71717A] mb-1">
        {icon}
        <span className="text-[10px] font-mono uppercase tracking-widest">{label}</span>
      </div>
      <div className="font-heading text-2xl font-bold">{value}</div>
    </div>
  );
}

function EndpointBlock({ url, example, note, testPrefix }) {
  return (
    <div className="space-y-4">
      <div className="text-sm text-[#A1A1AA]">{note}</div>
      <div>
        <div className="text-[10px] font-mono uppercase tracking-widest text-[#71717A] mb-2">Endpoint</div>
        <div className="flex items-center gap-2">
          <div data-testid={`${testPrefix}-url`} className="flex-1 bg-black border border-[#27272A] px-3 py-2.5 font-mono text-xs text-[#CCFF00] break-all">
            {url}
          </div>
          <CopyBtn value={url} testId={`copy-${testPrefix}-url`} />
        </div>
      </div>
      <div>
        <div className="text-[10px] font-mono uppercase tracking-widest text-[#71717A] mb-2">Example</div>
        <div className="relative bg-black border border-[#27272A] p-4 font-mono text-xs text-[#A1A1AA] whitespace-pre overflow-x-auto">
          <div className="absolute top-2 right-2">
            <CopyBtn value={example} testId={`copy-${testPrefix}-example`} />
          </div>
          {example}
        </div>
      </div>
    </div>
  );
}
