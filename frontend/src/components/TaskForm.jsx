import { useState, useEffect } from 'react';
import Modal from './Modal';
import { tasksAPI, projectsAPI } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function TaskForm({ task, projectId, onSave, onClose }) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    projectId: task?.projectId || projectId || '',
    assigneeId: task?.assigneeId || '',
    priority: task?.priority || 'medium',
    status: task?.status || 'todo',
    dueDate: task?.dueDate ? task.dueDate.split('T')[0] : '',
  });
  const [members, setMembers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!projectId) {
      projectsAPI.list().then(res => setProjects(res.data)).catch(() => {});
    }
  }, [projectId]);

  useEffect(() => {
    const pid = form.projectId;
    if (pid) {
      projectsAPI.get(pid).then(res => setMembers(res.data.members || [])).catch(() => {});
    }
  }, [form.projectId]);

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (!form.projectId) e.projectId = 'Project is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const payload = { ...form, dueDate: form.dueDate || null, assigneeId: form.assigneeId || null };
      if (task) {
        await tasksAPI.update(task.id, payload);
        toast('Task updated', 'success');
      } else {
        await tasksAPI.create(payload);
        toast('Task created', 'success');
      }
      onSave();
    } catch (err) {
      toast(err.response?.data?.error || 'Failed to save task', 'error');
    } finally {
      setLoading(false);
    }
  };

  const field = (key, value) => setForm(f => ({ ...f, [key]: value }));

  return (
    <Modal title={task ? 'Edit Task' : 'Create Task'} onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="form-group">
          <label className="form-label">Title *</label>
          <input value={form.title} onChange={e => field('title', e.target.value)} placeholder="What needs to be done?" autoFocus />
          {errors.title && <span className="form-error">{errors.title}</span>}
        </div>

        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea value={form.description} onChange={e => field('description', e.target.value)} placeholder="Add details..." rows={3} style={{ resize: 'vertical' }} />
        </div>

        {!projectId && (
          <div className="form-group">
            <label className="form-label">Project *</label>
            <select value={form.projectId} onChange={e => field('projectId', e.target.value)}>
              <option value="">Select project</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            {errors.projectId && <span className="form-error">{errors.projectId}</span>}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select value={form.priority} onChange={e => field('priority', e.target.value)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select value={form.status} onChange={e => field('status', e.target.value)}>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">Review</option>
              <option value="done">Done</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Assignee</label>
            <select value={form.assigneeId} onChange={e => field('assigneeId', e.target.value)}>
              <option value="">Unassigned</option>
              {members.map(m => <option key={m.userId} value={m.userId}>{m.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Due Date</label>
            <input type="date" value={form.dueDate} onChange={e => field('dueDate', e.target.value)} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : null}
            {task ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
