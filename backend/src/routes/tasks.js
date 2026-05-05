const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../db/database');
const { authenticate, requireProjectAccess } = require('../middleware/auth');

const VALID_STATUSES = ['todo', 'in_progress', 'review', 'done'];
const VALID_PRIORITIES = ['low', 'medium', 'high', 'urgent'];

// GET /api/tasks?projectId=xxx - list tasks for project
router.get('/', authenticate, (req, res) => {
  const { projectId } = req.query;
  const db = getDb();

  let tasks;
  if (projectId) {
    // Verify access
    const project = db.data.projects.find(p => p.id === projectId);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const isMember = db.data.projectMembers.find(pm => pm.projectId === projectId && pm.userId === req.user.id);
    const isAdmin = req.user.role === 'admin';
    if (!isMember && !isAdmin && project.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'No access to this project' });
    }
    tasks = db.data.tasks.filter(t => t.projectId === projectId);
  } else {
    // Return tasks assigned to current user or created by them
    tasks = db.data.tasks.filter(t => t.assigneeId === req.user.id || t.createdBy === req.user.id);
  }

  const enriched = tasks.map(t => {
    const assignee = t.assigneeId ? db.data.users.find(u => u.id === t.assigneeId) : null;
    const creator = db.data.users.find(u => u.id === t.createdBy);
    const project = db.data.projects.find(p => p.id === t.projectId);
    return {
      ...t,
      assigneeName: assignee ? assignee.name : null,
      assigneeAvatar: assignee ? assignee.avatar : null,
      creatorName: creator ? creator.name : 'Unknown',
      projectName: project ? project.name : 'Unknown',
      projectColor: project ? project.color : '#6366f1',
      isOverdue: t.dueDate && t.status !== 'done' && new Date(t.dueDate) < new Date()
    };
  });

  res.json(enriched);
});

// POST /api/tasks - create task
router.post('/', authenticate, (req, res) => {
  const { title, description, projectId, assigneeId, priority, dueDate, status } = req.body;

  if (!title || !title.trim()) return res.status(400).json({ error: 'Task title is required' });
  if (!projectId) return res.status(400).json({ error: 'Project ID is required' });

  const db = getDb();
  const project = db.data.projects.find(p => p.id === projectId);
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const isMember = db.data.projectMembers.find(pm => pm.projectId === projectId && pm.userId === req.user.id);
  if (!isMember && req.user.role !== 'admin' && project.ownerId !== req.user.id) {
    return res.status(403).json({ error: 'No access to this project' });
  }

  if (assigneeId) {
    const assigneeMember = db.data.projectMembers.find(pm => pm.projectId === projectId && pm.userId === assigneeId);
    const assigneeUser = db.data.users.find(u => u.id === assigneeId);
    if (!assigneeMember && assigneeUser?.role !== 'admin') {
      return res.status(400).json({ error: 'Assignee is not a project member' });
    }
  }

  const task = {
    id: uuidv4(),
    title: title.trim(),
    description: description ? description.trim() : '',
    projectId,
    assigneeId: assigneeId || null,
    priority: VALID_PRIORITIES.includes(priority) ? priority : 'medium',
    status: VALID_STATUSES.includes(status) ? status : 'todo',
    dueDate: dueDate || null,
    createdBy: req.user.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.data.tasks.push(task);
  db.write();

  const assignee = task.assigneeId ? db.data.users.find(u => u.id === task.assigneeId) : null;
  res.status(201).json({
    ...task,
    assigneeName: assignee ? assignee.name : null,
    projectName: project.name,
    projectColor: project.color
  });
});

// GET /api/tasks/:taskId
router.get('/:taskId', authenticate, (req, res) => {
  const db = getDb();
  const task = db.data.tasks.find(t => t.id === req.params.taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const project = db.data.projects.find(p => p.id === task.projectId);
  const isMember = db.data.projectMembers.find(pm => pm.projectId === task.projectId && pm.userId === req.user.id);
  if (!isMember && req.user.role !== 'admin' && project?.ownerId !== req.user.id) {
    return res.status(403).json({ error: 'No access' });
  }

  const assignee = task.assigneeId ? db.data.users.find(u => u.id === task.assigneeId) : null;
  const creator = db.data.users.find(u => u.id === task.createdBy);
  res.json({
    ...task,
    assigneeName: assignee ? assignee.name : null,
    creatorName: creator ? creator.name : 'Unknown',
    projectName: project ? project.name : 'Unknown',
    isOverdue: task.dueDate && task.status !== 'done' && new Date(task.dueDate) < new Date()
  });
});

// PUT /api/tasks/:taskId
router.put('/:taskId', authenticate, (req, res) => {
  const db = getDb();
  const task = db.data.tasks.find(t => t.id === req.params.taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const project = db.data.projects.find(p => p.id === task.projectId);
  const memberRecord = db.data.projectMembers.find(pm => pm.projectId === task.projectId && pm.userId === req.user.id);
  const isAdmin = req.user.role === 'admin' || memberRecord?.role === 'admin' || project?.ownerId === req.user.id;
  const isAssignee = task.assigneeId === req.user.id;
  const isCreator = task.createdBy === req.user.id;

  if (!isAdmin && !isAssignee && !isCreator) {
    return res.status(403).json({ error: 'No permission to edit this task' });
  }

  const { title, description, assigneeId, priority, dueDate, status } = req.body;
  const idx = db.data.tasks.findIndex(t => t.id === req.params.taskId);

  db.data.tasks[idx] = {
    ...db.data.tasks[idx],
    title: title !== undefined ? title.trim() : db.data.tasks[idx].title,
    description: description !== undefined ? description.trim() : db.data.tasks[idx].description,
    assigneeId: assigneeId !== undefined ? assigneeId : db.data.tasks[idx].assigneeId,
    priority: VALID_PRIORITIES.includes(priority) ? priority : db.data.tasks[idx].priority,
    status: VALID_STATUSES.includes(status) ? status : db.data.tasks[idx].status,
    dueDate: dueDate !== undefined ? dueDate : db.data.tasks[idx].dueDate,
    updatedAt: new Date().toISOString()
  };
  db.write();

  const assignee = db.data.tasks[idx].assigneeId
    ? db.data.users.find(u => u.id === db.data.tasks[idx].assigneeId)
    : null;
  res.json({ ...db.data.tasks[idx], assigneeName: assignee?.name || null });
});

// DELETE /api/tasks/:taskId
router.delete('/:taskId', authenticate, (req, res) => {
  const db = getDb();
  const task = db.data.tasks.find(t => t.id === req.params.taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const project = db.data.projects.find(p => p.id === task.projectId);
  const memberRecord = db.data.projectMembers.find(pm => pm.projectId === task.projectId && pm.userId === req.user.id);
  const isAdmin = req.user.role === 'admin' || memberRecord?.role === 'admin' || project?.ownerId === req.user.id;

  if (!isAdmin && task.createdBy !== req.user.id) {
    return res.status(403).json({ error: 'No permission to delete this task' });
  }

  db.data.tasks = db.data.tasks.filter(t => t.id !== req.params.taskId);
  db.write();
  res.json({ message: 'Task deleted' });
});

module.exports = router;
