import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Plus, FolderOpen, SignOut, ArrowRight, Database, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openCreate, setOpenCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/projects");
      setProjects(data);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const createProject = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const { data } = await api.post("/projects", { name, description });
      toast.success("Project created");
      setOpenCreate(false);
      setName(""); setDescription("");
      navigate(`/projects/${data.id}`);
    } catch (e2) {
      toast.error(formatApiError(e2.response?.data?.detail));
    } finally {
      setCreating(false);
    }
  };

  const removeProject = async (id) => {
    if (!window.confirm("Delete this project and all its datasets?")) return;
    try {
      await api.delete(`/projects/${id}`);
      toast.success("Project deleted");
      setProjects((p) => p.filter((x) => x.id !== id));
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    }
  };

  const doLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA]">
      <header className="sticky top-0 z-40 bg-black/60 backdrop-blur-xl border-b border-[#27272A]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/dashboard" data-testid="dashboard-logo-link" className="flex items-center gap-2">
            <div className="w-6 h-6 bg-[#CCFF00]" />
            <span className="font-heading font-bold text-lg">CSVAPI</span>
          </Link>
          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <div className="text-xs text-[#71717A] font-mono uppercase tracking-widest">Signed in</div>
              <div className="text-sm text-[#FAFAFA]" data-testid="user-email">{user?.email}</div>
            </div>
            <button
              data-testid="logout-btn"
              onClick={doLogout}
              className="border border-[#27272A] px-3 py-2 text-sm text-[#A1A1AA] hover:text-white hover:border-white transition-colors inline-flex items-center gap-1.5"
            >
              <SignOut size={14} /> Log out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex items-end justify-between mb-10 flex-wrap gap-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-[#CCFF00] mb-2">/ your workspace</div>
            <h1 className="font-heading text-4xl sm:text-5xl font-bold tracking-tighter">Projects</h1>
            <p className="text-[#A1A1AA] mt-2">Each project gets its own API key and endpoints.</p>
          </div>
          <button
            data-testid="new-project-btn"
            onClick={() => setOpenCreate(true)}
            className="bg-[#CCFF00] text-black font-semibold px-5 py-3 hover:bg-[#B3E600] transition-colors inline-flex items-center gap-2"
          >
            <Plus size={16} weight="bold" /> New project
          </button>
        </div>

        {loading ? (
          <div className="text-[#71717A] font-mono text-sm py-16 text-center">Loading…</div>
        ) : projects.length === 0 ? (
          <div className="border border-dashed border-[#27272A] bg-[#0b0b0d] p-16 text-center" data-testid="empty-state">
            <FolderOpen size={44} weight="duotone" className="mx-auto text-[#CCFF00] mb-6" />
            <h3 className="font-heading text-2xl font-semibold mb-2">No projects yet</h3>
            <p className="text-[#A1A1AA] mb-6">Create your first project to start uploading CSVs.</p>
            <button
              data-testid="empty-new-project-btn"
              onClick={() => setOpenCreate(true)}
              className="bg-[#CCFF00] text-black font-semibold px-5 py-2.5 hover:bg-[#B3E600] transition-colors inline-flex items-center gap-2"
            >
              <Plus size={16} weight="bold" /> Create project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="projects-grid">
            {projects.map((p) => (
              <div
                key={p.id}
                data-testid={`project-card-${p.id}`}
                className="group border border-[#27272A] bg-[#18181B] hover:border-[#CCFF00]/40 transition-colors relative"
              >
                <button
                  onClick={() => navigate(`/projects/${p.id}`)}
                  className="w-full text-left p-6"
                  data-testid={`project-open-${p.id}`}
                >
                  <div className="flex items-start justify-between mb-6">
                    <div className="w-10 h-10 bg-[#CCFF00]/10 flex items-center justify-center">
                      <Database size={18} weight="duotone" className="text-[#CCFF00]" />
                    </div>
                    <ArrowRight size={16} className="text-[#71717A] group-hover:text-[#CCFF00] transition-colors" />
                  </div>
                  <h3 className="font-heading text-xl font-semibold mb-1 line-clamp-1">{p.name}</h3>
                  <p className="text-sm text-[#A1A1AA] line-clamp-2 min-h-[2.5rem]">
                    {p.description || <span className="text-[#71717A]">No description</span>}
                  </p>
                  <div className="mt-6 pt-4 border-t border-[#27272A] flex items-center justify-between text-xs font-mono">
                    <span className="text-[#71717A]">{p.dataset_count} dataset{p.dataset_count === 1 ? "" : "s"}</span>
                    <span className="text-[#71717A]">{new Date(p.created_at).toLocaleDateString()}</span>
                  </div>
                </button>
                <button
                  data-testid={`project-delete-${p.id}`}
                  onClick={() => removeProject(p.id)}
                  className="absolute top-4 right-14 opacity-0 group-hover:opacity-100 p-1.5 text-[#71717A] hover:text-[#EF4444] transition-all"
                >
                  <Trash size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      {openCreate && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => !creating && setOpenCreate(false)}>
          <div
            data-testid="create-project-modal"
            className="w-full max-w-md bg-[#18181B] border border-[#27272A] p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-heading text-2xl font-bold tracking-tighter mb-6">New project</h2>
            <form onSubmit={createProject} className="space-y-5">
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-[#71717A] mb-2">Name</label>
                <input
                  data-testid="project-name-input"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#09090B] border border-[#27272A] px-4 py-3 focus:border-[#CCFF00] focus:outline-none transition-colors"
                  placeholder="My Data API"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-[#71717A] mb-2">Description</label>
                <textarea
                  data-testid="project-description-input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full bg-[#09090B] border border-[#27272A] px-4 py-3 focus:border-[#CCFF00] focus:outline-none transition-colors resize-none"
                  placeholder="Optional context…"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  data-testid="cancel-create-btn"
                  onClick={() => setOpenCreate(false)}
                  className="flex-1 border border-[#27272A] py-3 text-[#A1A1AA] hover:text-white hover:border-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  data-testid="submit-create-btn"
                  type="submit"
                  disabled={creating}
                  className="flex-1 bg-[#CCFF00] text-black font-semibold py-3 hover:bg-[#B3E600] transition-colors disabled:opacity-50"
                >
                  {creating ? "Creating…" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
