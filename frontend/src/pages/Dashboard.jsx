import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { usersAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { CheckSquare, Clock, AlertTriangle, TrendingUp, FolderKanban, Plus, ArrowRight } from 'lucide-react';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showTaskForm, setShowTaskForm] = useState(false);

  const load = () => {
    usersAPI.dashboard()
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  if (loading) return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="spinner" style={{ width: 32, height: 32 }} />
    </div>
  );

  const stats = data?.stats || {};

  const statCards = [
    { label: 'Total Tasks', value: stats.totalTasks, icon: CheckSquare, color: 'var(--accent)' },
    { label: 'In Progress', value: stats.inProgressTasks, icon: TrendingUp, color: 'var(--blue)' },
    { label: 'In Review', value: stats.reviewTasks, icon: Clock, color: 'var(--yellow)' },
    { label: 'Overdue', value: stats.overdueTasks, icon: AlertTriangle, color: 'var(--red)' },
  ];

  return (
    <div style={{ flex: 1, padding: 28, overflow: 'auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.5px' }}>
            Good {getGreeting()}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p style={{ color: 'var(--text-3)', fontSize: 13, marginTop: 3 }}>
            Here's what's on your plate today
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowTaskForm(true)}>
          <Plus size={15} /> New Task
        </button>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 28 }}>
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card" style={{ padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 500 }}>{label}</span>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={15} color={color} />
              </div>
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)', color }}>
              {value ?? 0}
            </div>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      {stats.totalTasks > 0 && (
        <div className="card" style={{ marginBottom: 24, padding: '18px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Overall Progress</span>
            <span style={{ fontSize: 13, color: 'var(--green)', fontWeight: 700 }}>
              {Math.round((stats.doneTasks / stats.totalTasks) * 100)}% complete
            </span>
          </div>
          <div style={{ height: 8, background: 'var(--bg-3)', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${(stats.doneTasks / stats.totalTasks) * 100}%`,
              background: 'linear-gradient(90deg, var(--accent), var(--green))',
              borderRadius: 4, transition: 'width 0.5s ease'
            }} />
          </div>
          <div style={{ display: 'flex', gap: 16, marginTop: 10 }}>
            {[
              { label: 'Todo', val: stats.todoTasks, color: 'var(--text-3)' },
              { label: 'In Progress', val: stats.inProgressTasks, color: 'var(--blue)' },
              { label: 'Review', val: stats.reviewTasks, color: 'var(--yellow)' },
              { label: 'Done', val: stats.doneTasks, color: 'var(--green)' },
            ].map(({ label, val, color }) => (
              <span key={label} style={{ fontSize: 11, color: 'var(--text-3)' }}>
                <span style={{ color, fontWeight: 700 }}>{val}</span> {label}
              </span>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Recent tasks */}
        <div className="card" style={{ padding: 0 }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: 14, fontWeight: 700 }}>Recent Tasks</h3>
            <Link to="/tasks" style={{ fontSize: 12, color: 'var(--accent-2)', display: 'flex', alignItems: 'center', gap: 4 }}>
              View all <ArrowRight size={12} />
            </Link>
          </div>
          <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data?.recentTasks?.length ? data.recentTasks.map(task => (
              <TaskCard key={task.id} task={task} />
            )) : (
              <div className="empty-state" style={{ padding: '24px 0' }}>
                <CheckSquare size={28} />
                <p style={{ marginTop: 8, fontSize: 12 }}>No recent tasks</p>
              </div>
            )}
          </div>
        </div>

        {/* My projects */}
        <div className="card" style={{ padding: 0 }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: 14, fontWeight: 700 }}>My Projects</h3>
            <Link to="/projects" style={{ fontSize: 12, color: 'var(--accent-2)', display: 'flex', alignItems: 'center', gap: 4 }}>
              View all <ArrowRight size={12} />
            </Link>
          </div>
          <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data?.myProjects?.length ? data.myProjects.map(p => {
              const pct = p.taskCount ? Math.round((p.completedTasks / p.taskCount) * 100) : 0;
              return (
                <Link key={p.id} to={`/projects/${p.id}`} style={{
                  display: 'block', background: 'var(--bg-2)', border: '1px solid var(--border)',
                  borderRadius: 10, padding: '12px 14px', transition: 'border-color 0.15s',
                  borderLeft: `3px solid ${p.color}`
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-light)'}
                onMouseLeave={e => { e.currentTarget.style.borderLeftColor = p.color; e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.borderLeftColor = p.color; }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{p.name}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{p.completedTasks}/{p.taskCount}</span>
                  </div>
                  <div style={{ height: 4, background: 'var(--bg-3)', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: p.color, borderRadius: 2 }} />
                  </div>
                </Link>
              );
            }) : (
              <div className="empty-state" style={{ padding: '24px 0' }}>
                <FolderKanban size={28} />
                <p style={{ marginTop: 8, fontSize: 12 }}>No projects yet</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {showTaskForm && <TaskForm onSave={() => { setShowTaskForm(false); load(); }} onClose={() => setShowTaskForm(false)} />}
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
