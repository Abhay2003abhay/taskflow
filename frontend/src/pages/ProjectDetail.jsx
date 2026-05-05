import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { projectsAPI, tasksAPI, usersAPI } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';
import Modal from '../components/Modal';
import { Plus, ArrowLeft, Users, UserPlus, Trash2, Settings, X } from 'lucide-react';

const COLUMNS = [
  { id: 'todo', label: 'To Do', color: 'var(--text-3)' },
  { id: 'in_progress', label: 'In Progress', color: 'var(--blue)' },
  { id: 'review', label: 'Review', color: 'var(--yellow)' },
  { id: 'done', label: 'Done', color: 'var(--green)' },
];

function AddMemberModal({ projectId, onSave, onClose }) {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      await projectsAPI.addMember(projectId, { email, role });
      toast('Member added', 'success');
      onSave();
    } catch (err) {
      toast(err.response?.data?.error || 'Failed to add member', 'error');
    } finally { setLoading(false); }
  };

  return (
    <Modal title="Add Member" onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="form-group">
          <label className="form-label">Member Email</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="user@example.com" autoFocus />
        </div>
        <div className="form-group">
          <label className="form-label">Role</label>
          <select value={role} onChange={e => setRole(e.target.value)}>
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : null}
            Add Member
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function ProjectDetail() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [activeTab, setActiveTab] = useState('board');

  const load = async () => {
    try {
      const [projRes, tasksRes] = await Promise.all([
        projectsAPI.get(projectId),
        tasksAPI.list(projectId)
      ]);
      setProject(projRes.data);
      setTasks(tasksRes.data);
    } catch { toast('Failed to load project', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [projectId]);

  const handleStatusChange = async (taskId, status) => {
    try {
      await tasksAPI.update(taskId, { status });
      setTasks(ts => ts.map(t => t.id === taskId ? { ...t, status } : t));
    } catch { toast('Failed to update status', 'error'); }
  };

  const handleDeleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    try { await tasksAPI.delete(taskId); setTasks(ts => ts.filter(t => t.id !== taskId)); toast('Task deleted', 'success'); }
    catch { toast('Failed to delete', 'error'); }
  };

  const handleRemoveMember = async (userId) => {
    if (!confirm('Remove this member?')) return;
    try { await projectsAPI.removeMember(projectId, userId); toast('Member removed', 'success'); load(); }
    catch { toast('Failed to remove member', 'error'); }
  };

  const isAdmin = project?.userRole === 'admin';

  if (loading) return <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" style={{ width: 32, height: 32 }} /></div>;
  if (!project) return <div style={{ flex: 1, padding: 28 }}>Project not found</div>;

  const tasksByStatus = COLUMNS.reduce((acc, col) => {
    acc[col.id] = tasks.filter(t => t.status === col.id);
    return acc;
  }, {});

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ padding: '20px 28px', borderBottom: '1px solid var(--border)', background: 'var(--bg-1)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/projects')} style={{ padding: '6px 10px' }}>
            <ArrowLeft size={14} /> Back
          </button>
          <div style={{ width: 12, height: 12, borderRadius: '50%', background: project.color }} />
          <h1 style={{ fontSize: 20, fontWeight: 800, flex: 1 }}>{project.name}</h1>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowMembers(!showMembers)}>
              <Users size={13} /> {project.members?.length || 0} Members
            </button>
            {isAdmin && (
              <button className="btn btn-primary btn-sm" onClick={() => setShowAddMember(true)}>
                <UserPlus size={13} /> Add Member
              </button>
            )}
            <button className="btn btn-primary btn-sm" onClick={() => setShowTaskForm(true)}>
              <Plus size={13} /> Add Task
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4 }}>
          {['board', 'list'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{
              padding: '6px 14px', borderRadius: 6, fontSize: 12, fontWeight: 600,
              background: activeTab === tab ? 'var(--accent-glow)' : 'transparent',
              color: activeTab === tab ? 'var(--accent-2)' : 'var(--text-3)',
              border: activeTab === tab ? '1px solid rgba(124,92,252,0.3)' : '1px solid transparent',
            }}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Members panel */}
      {showMembers && (
        <div style={{ padding: '16px 28px', background: 'var(--bg-2)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 600 }}>MEMBERS:</span>
            {project.members?.map(m => (
              <div key={m.userId} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-1)', border: '1px solid var(--border)', borderRadius: 20, padding: '4px 10px 4px 6px' }}>
                <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: 'white' }}>
                  {m.avatar || m.name?.charAt(0)}
                </div>
                <span style={{ fontSize: 12 }}>{m.name}</span>
                <span style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'capitalize' }}>({m.role})</span>
                {isAdmin && m.userId !== user?.id && (
                  <button onClick={() => handleRemoveMember(m.userId)} style={{ background: 'none', color: 'var(--text-3)', padding: 2, marginLeft: 2 }}>
                    <X size={11} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Board view */}
      {activeTab === 'board' && (
        <div style={{ flex: 1, overflow: 'auto', padding: '20px 28px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(220px, 1fr))', gap: 14, minWidth: 900 }}>
            {COLUMNS.map(col => (
              <div key={col.id} style={{ background: 'var(--bg-1)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
                <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: col.color }} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: col.color }}>{col.label}</span>
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--text-3)', background: 'var(--bg-3)', padding: '2px 7px', borderRadius: 10 }}>
                    {tasksByStatus[col.id].length}
                  </span>
                </div>
                <div style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: 7, minHeight: 200 }}>
                  {tasksByStatus[col.id].map(task => (
                    <TaskCard key={task.id} task={task} onClick={setEditTask} onStatusChange={handleStatusChange} />
                  ))}
                  <button onClick={() => setShowTaskForm(true)} style={{
                    display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px',
                    background: 'none', color: 'var(--text-3)', fontSize: 12, borderRadius: 8,
                    border: '1px dashed var(--border)', marginTop: 4,
                    transition: 'all 0.12s'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.color = 'var(--text)'; e.currentTarget.style.borderColor = 'var(--border-light)'; }}
                  onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-3)'; e.currentTarget.style.borderColor = 'var(--border)'; }}>
                    <Plus size={12} /> Add task
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* List view */}
      {activeTab === 'list' && (
        <div style={{ flex: 1, overflow: 'auto', padding: '20px 28px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {tasks.length === 0 ? (
              <div className="empty-state">
                <Plus size={40} />
                <h3>No tasks yet</h3>
                <p>Add your first task to get started</p>
                <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setShowTaskForm(true)}>
                  <Plus size={14} /> Add Task
                </button>
              </div>
            ) : tasks.map(task => (
              <div key={task.id} style={{ position: 'relative' }}>
                <TaskCard task={task} onClick={setEditTask} onStatusChange={handleStatusChange} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      {showTaskForm && (
        <TaskForm projectId={projectId} onSave={() => { setShowTaskForm(false); load(); }} onClose={() => setShowTaskForm(false)} />
      )}
      {editTask && (
        <TaskForm task={editTask} projectId={projectId} onSave={() => { setEditTask(null); load(); }} onClose={() => setEditTask(null)} />
      )}
      {showAddMember && (
        <AddMemberModal projectId={projectId} onSave={() => { setShowAddMember(false); load(); }} onClose={() => setShowAddMember(false)} />
      )}
    </div>
  );
}
