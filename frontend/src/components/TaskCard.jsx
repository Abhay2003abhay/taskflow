import { format } from 'date-fns';
import { Calendar, User, AlertTriangle, Circle, ArrowRight, Eye, CheckCircle2, Clock } from 'lucide-react';

const PRIORITY_CONFIG = {
  low:    { label: 'Low',    color: 'var(--text-3)' },
  medium: { label: 'Med',   color: 'var(--blue)' },
  high:   { label: 'High',  color: 'var(--orange)' },
  urgent: { label: 'Urgent',color: 'var(--red)' },
};

const STATUS_CONFIG = {
  todo:        { label: 'To Do',       icon: Circle,       cls: 'status-todo' },
  in_progress: { label: 'In Progress', icon: ArrowRight,   cls: 'status-in_progress' },
  review:      { label: 'Review',      icon: Eye,          cls: 'status-review' },
  done:        { label: 'Done',        icon: CheckCircle2, cls: 'status-done' },
};

export default function TaskCard({ task, onClick, onStatusChange }) {
  const priority = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;
  const status = STATUS_CONFIG[task.status] || STATUS_CONFIG.todo;
  const StatusIcon = status.icon;

  return (
    <div
      onClick={() => onClick && onClick(task)}
      style={{
        background: 'var(--bg-2)',
        border: '1px solid var(--border)',
        borderRadius: 10,
        padding: '14px 16px',
        cursor: 'pointer',
        transition: 'border-color 0.15s, transform 0.12s',
        borderLeft: `3px solid ${priority.color}`,
        position: 'relative',
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border-light)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none'; }}
    >
      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
        <div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.4, flex: 1 }}>
          {task.title}
        </div>
        {onStatusChange ? (
          <select
            value={task.status}
            onChange={e => { e.stopPropagation(); onStatusChange(task.id, e.target.value); }}
            onClick={e => e.stopPropagation()}
            className={`badge ${status.cls}`}
            style={{ fontSize: 10, padding: '2px 6px', border: 'none', cursor: 'pointer', width: 'auto', background: 'transparent' }}
          >
            {Object.entries(STATUS_CONFIG).map(([val, cfg]) => (
              <option key={val} value={val}>{cfg.label}</option>
            ))}
          </select>
        ) : (
          <span className={`badge ${status.cls}`} style={{ fontSize: 10 }}>
            <StatusIcon size={10} />
            {status.label}
          </span>
        )}
      </div>

      {/* Meta row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        {task.projectName && (
          <span style={{
            fontSize: 11, color: 'var(--text-3)', display: 'flex', alignItems: 'center', gap: 4
          }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: task.projectColor || 'var(--accent)', flexShrink: 0 }} />
            {task.projectName}
          </span>
        )}

        {task.assigneeName && (
          <span style={{ fontSize: 11, color: 'var(--text-3)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <User size={10} />
            {task.assigneeName}
          </span>
        )}

        {task.dueDate && (
          <span style={{
            fontSize: 11,
            color: task.isOverdue ? 'var(--red)' : 'var(--text-3)',
            display: 'flex', alignItems: 'center', gap: 4
          }}>
            {task.isOverdue ? <AlertTriangle size={10} /> : <Calendar size={10} />}
            {format(new Date(task.dueDate), 'MMM d')}
          </span>
        )}
      </div>
    </div>
  );
}
