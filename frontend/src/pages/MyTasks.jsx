import { useState, useEffect } from 'react';
import { tasksAPI } from '../api/client';
import { useToast } from '../context/ToastContext';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';
import { Plus, CheckSquare, Filter } from 'lucide-react';

export default function MyTasks() {
  const { toast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ status: '', priority: '' });
  const [showForm, setShowForm] = useState(false);
  const [editTask, setEditTask] = useState(null);

  const load = () => {
    tasksAPI.list()
      .then(res => setTasks(res.data))
      .catch(() => toast('Failed to load tasks', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleStatusChange = async (taskId, status) => {
    try {
      await tasksAPI.update(taskId, { status });
      setTasks(ts => ts.map(t => t.id === taskId ? { ...t, status } : t));
    } catch { toast('Failed to update', 'error'); }
  };

  const filtered = tasks.filter(t => {
    if (filter.status && t.status !== filter.status) return false;
    if (filter.priority && t.priority !== filter.priority) return false;
    return true;
  });

  const overdueCount = tasks.filter(t => t.isOverdue).length;

  if (loading) return <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" style={{ width: 32, height: 32 }} /></div>;

  return (
    <div style={{ flex: 1, padding: 28, overflow: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.5px' }}>My Tasks</h1>
          <p style={{ color: 'var(--text-3)', fontSize: 13, marginTop: 3 }}>
            {filtered.length} task{filtered.length !== 1 ? 's' : ''}
            {overdueCount > 0 && <span style={{ color: 'var(--red)', marginLeft: 8 }}>• {overdueCount} overdue</span>}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={15} /> New Task
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-1)', border: '1px solid var(--border)', borderRadius: 8, padding: '4px 12px' }}>
          <Filter size={13} color="var(--text-3)" />
          <select value={filter.status} onChange={e => setFilter(f => ({ ...f, status: e.target.value }))}
            style={{ background: 'none', border: 'none', color: 'var(--text)', fontSize: 13, padding: '4px 0', width: 'auto' }}>
            <option value="">All Status</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="review">Review</option>
            <option value="done">Done</option>
          </select>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-1)', border: '1px solid var(--border)', borderRadius: 8, padding: '4px 12px' }}>
          <select value={filter.priority} onChange={e => setFilter(f => ({ ...f, priority: e.target.value }))}
            style={{ background: 'none', border: 'none', color: 'var(--text)', fontSize: 13, padding: '4px 0', width: 'auto' }}>
            <option value="">All Priority</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
        {(filter.status || filter.priority) && (
          <button className="btn btn-ghost btn-sm" onClick={() => setFilter({ status: '', priority: '' })}>
            Clear filters
          </button>
        )}
      </div>

      {/* Groups by status */}
      {filtered.length === 0 ? (
        <div className="empty-state" style={{ marginTop: 40 }}>
          <CheckSquare size={48} />
          <h3>No tasks found</h3>
          <p>{tasks.length === 0 ? 'Create your first task' : 'Try changing filters'}</p>
          {tasks.length === 0 && (
            <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setShowForm(true)}>
              <Plus size={14} /> Create Task
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 10 }}>
          {filtered.map(task => (
            <TaskCard key={task.id} task={task} onClick={setEditTask} onStatusChange={handleStatusChange} />
          ))}
        </div>
      )}

      {showForm && <TaskForm onSave={() => { setShowForm(false); load(); }} onClose={() => setShowForm(false)} />}
      {editTask && <TaskForm task={editTask} onSave={() => { setEditTask(null); load(); }} onClose={() => setEditTask(null)} />}
    </div>
  );
}
