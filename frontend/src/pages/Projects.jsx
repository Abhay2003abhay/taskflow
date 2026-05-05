import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { projectsAPI } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import { Plus, FolderKanban, Users, CheckSquare, Trash2, Edit2, MoreVertical } from 'lucide-react';

const COLORS = ['#7c5cfc','#3b82f6','#22c55e','#f97316','#ef4444','#eab308','#ec4899','#14b8a6'];

function ProjectForm({ project, onSave, onClose }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ name: project?.name || '', description: project?.description || '', color: project?.color || COLORS[0] });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setLoading(true);
    try {
      if (project) { await projectsAPI.update(project.id, form); toast('Project updated', 'success'); }
      else { await projectsAPI.create(form); toast('Project created', 'success'); }
      onSave();
    } catch (err) {
      toast(err.response?.data?.error || 'Failed', 'error');
    } finally { setLoading(false); }
  };

  return (
    <Modal title={project ? 'Edit Project' : 'New Project'} onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="form-group">
          <label className="form-label">Project Name *</label>
          <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Website Redesign" autoFocus />
        </div>
        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} placeholder="What's this project about?" style={{ resize: 'vertical' }} />
        </div>
        <div className="form-group">
          <label className="form-label">Color</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {COLORS.map(c => (
              <button type="button" key={c} onClick={() => setForm(f => ({ ...f, color: c }))}
                style={{ width: 28, height: 28, borderRadius: '50%', background: c, border: form.color === c ? '3px solid white' : '2px solid transparent', outline: form.color === c ? `2px solid ${c}` : 'none', cursor: 'pointer', transition: 'transform 0.1s' }}
                onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.15)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'} />
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={loading || !form.name.trim()}>
            {loading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : null}
            {project ? 'Save' : 'Create Project'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Projects() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editProject, setEditProject] = useState(null);
  const [menuOpen, setMenuOpen] = useState(null);

  const load = () => projectsAPI.list().then(res => setProjects(res.data)).catch(console.error).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this project and all its tasks?')) return;
    try { await projectsAPI.delete(id); toast('Project deleted', 'success'); load(); }
    catch { toast('Failed to delete', 'error'); }
  };

  if (loading) return <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" style={{ width: 32, height: 32 }} /></div>;

  return (
    <div style={{ flex: 1, padding: 28, overflow: 'auto' }} onClick={() => setMenuOpen(null)}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.5px' }}>Projects</h1>
          <p style={{ color: 'var(--text-3)', fontSize: 13, marginTop: 3 }}>{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={15} /> New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="empty-state" style={{ marginTop: 60 }}>
          <FolderKanban size={48} />
          <h3>No projects yet</h3>
          <p>Create your first project to get started</p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowForm(true)}>
            <Plus size={14} /> Create Project
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {projects.map(p => {
            const pct = p.taskCount ? Math.round((p.completedTasks / p.taskCount) * 100) : 0;
            return (
              <div key={p.id} className="card" style={{ padding: 0, overflow: 'hidden', transition: 'transform 0.15s, box-shadow 0.15s', position: 'relative' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}>
                {/* Color bar */}
                <div style={{ height: 4, background: p.color }} />
                <Link to={`/projects/${p.id}`} style={{ display: 'block', padding: '18px 18px 14px', textDecoration: 'none' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700 }}>{p.name}</h3>
                    <button onClick={e => { e.preventDefault(); e.stopPropagation(); setMenuOpen(menuOpen === p.id ? null : p.id); }}
                      className="btn-ghost" style={{ padding: 4, borderRadius: 6, color: 'var(--text-3)' }}>
                      <MoreVertical size={15} />
                    </button>
                  </div>
                  {p.description && <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 14, lineHeight: 1.5 }}>{p.description}</p>}
                  <div style={{ display: 'flex', gap: 14, marginBottom: 14 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-3)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <CheckSquare size={11} /> {p.taskCount} tasks
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text-3)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Users size={11} /> {p.memberCount} members
                    </span>
                  </div>
                  <div style={{ height: 4, background: 'var(--bg-3)', borderRadius: 2, overflow: 'hidden', marginBottom: 6 }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: p.color, borderRadius: 2 }} />
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{pct}% complete</span>
                </Link>

                {/* Dropdown menu */}
                {menuOpen === p.id && (
                  <div onClick={e => e.stopPropagation()} style={{
                    position: 'absolute', top: 40, right: 12, background: 'var(--bg-1)',
                    border: '1px solid var(--border)', borderRadius: 8, padding: 4,
                    minWidth: 130, zIndex: 10, boxShadow: 'var(--shadow)'
                  }}>
                    <button onClick={() => { setEditProject(p); setMenuOpen(null); }} style={{
                      display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px',
                      width: '100%', background: 'none', color: 'var(--text)', fontSize: 13, borderRadius: 6
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-2)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                      <Edit2 size={13} /> Edit
                    </button>
                    {(user?.role === 'admin' || p.ownerId === user?.id) && (
                      <button onClick={() => { handleDelete(p.id); setMenuOpen(null); }} style={{
                        display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px',
                        width: '100%', background: 'none', color: 'var(--red)', fontSize: 13, borderRadius: 6
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--red-bg)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {(showForm || editProject) && (
        <ProjectForm project={editProject} onSave={() => { setShowForm(false); setEditProject(null); load(); }} onClose={() => { setShowForm(false); setEditProject(null); }} />
      )}
    </div>
  );
}
