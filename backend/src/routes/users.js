const express = require('express');
const router = express.Router();
const { getDb } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

// GET /api/users - list all users (admin only)
router.get('/', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const users = db.data.users.map(({ password, ...u }) => u);
  res.json(users);
});

// GET /api/users/search?q=email
router.get('/search', authenticate, (req, res) => {
  const { q } = req.query;
  if (!q || q.length < 2) return res.json([]);

  const db = getDb();
  const users = db.data.users
    .filter(u => u.email.includes(q.toLowerCase()) || u.name.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 10)
    .map(({ password, ...u }) => u);
  res.json(users);
});

// GET /api/users/dashboard - user dashboard stats
router.get('/dashboard', authenticate, (req, res) => {
  const db = getDb();

  const myTasks = db.data.tasks.filter(t => t.assigneeId === req.user.id);
  const now = new Date();

  const stats = {
    totalTasks: myTasks.length,
    todoTasks: myTasks.filter(t => t.status === 'todo').length,
    inProgressTasks: myTasks.filter(t => t.status === 'in_progress').length,
    reviewTasks: myTasks.filter(t => t.status === 'review').length,
    doneTasks: myTasks.filter(t => t.status === 'done').length,
    overdueTasks: myTasks.filter(t => t.dueDate && t.status !== 'done' && new Date(t.dueDate) < now).length,
  };

  // Enrich tasks
  const recentTasks = myTasks
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .slice(0, 5)
    .map(t => {
      const project = db.data.projects.find(p => p.id === t.projectId);
      return {
        ...t,
        projectName: project?.name || 'Unknown',
        projectColor: project?.color || '#6366f1',
        isOverdue: t.dueDate && t.status !== 'done' && new Date(t.dueDate) < now
      };
    });

  // My projects
  const memberProjectIds = db.data.projectMembers
    .filter(pm => pm.userId === req.user.id)
    .map(pm => pm.projectId);
  const myProjects = db.data.projects
    .filter(p => memberProjectIds.includes(p.id))
    .slice(0, 6)
    .map(p => {
      const tasks = db.data.tasks.filter(t => t.projectId === p.id);
      return {
        ...p,
        taskCount: tasks.length,
        completedTasks: tasks.filter(t => t.status === 'done').length
      };
    });

  const urgentTasks = myTasks
    .filter(t => (t.priority === 'urgent' || t.priority === 'high') && t.status !== 'done')
    .map(t => {
      const project = db.data.projects.find(p => p.id === t.projectId);
      return { ...t, projectName: project?.name, projectColor: project?.color, isOverdue: t.dueDate && new Date(t.dueDate) < now };
    });

  res.json({ stats, recentTasks, myProjects, urgentTasks });
});

// GET /api/users/:userId
router.get('/:userId', authenticate, (req, res) => {
  const db = getDb();
  const user = db.data.users.find(u => u.id === req.params.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { password, ...userWithoutPassword } = user;
  res.json(userWithoutPassword);
});

module.exports = router;
