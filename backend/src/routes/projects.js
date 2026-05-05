const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../db/database');
const { authenticate, requireProjectAccess } = require('../middleware/auth');

// GET /api/projects - list user's projects
router.get('/', authenticate, (req, res) => {
  const db = getDb();
  let projects;

  if (req.user.role === 'admin') {
    projects = db.data.projects;
  } else {
    const memberProjectIds = db.data.projectMembers
      .filter(pm => pm.userId === req.user.id)
      .map(pm => pm.projectId);
    const ownedIds = db.data.projects
      .filter(p => p.ownerId === req.user.id)
      .map(p => p.id);
    const allIds = [...new Set([...memberProjectIds, ...ownedIds])];
    projects = db.data.projects.filter(p => allIds.includes(p.id));
  }

  const enriched = projects.map(p => {
    const members = db.data.projectMembers.filter(pm => pm.projectId === p.id);
    const tasks = db.data.tasks.filter(t => t.projectId === p.id);
    const owner = db.data.users.find(u => u.id === p.ownerId);
    return {
      ...p,
      memberCount: members.length,
      taskCount: tasks.length,
      completedTasks: tasks.filter(t => t.status === 'done').length,
      ownerName: owner ? owner.name : 'Unknown'
    };
  });

  res.json(enriched);
});

// POST /api/projects - create project
router.post('/', authenticate, (req, res) => {
  const { name, description, color } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Project name is required' });
  }

  const db = getDb();
  const project = {
    id: uuidv4(),
    name: name.trim(),
    description: description ? description.trim() : '',
    color: color || '#6366f1',
    ownerId: req.user.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.data.projects.push(project);

  // Add owner as member with admin role
  db.data.projectMembers.push({
    id: uuidv4(),
    projectId: project.id,
    userId: req.user.id,
    role: 'admin',
    joinedAt: new Date().toISOString()
  });

  db.write();
  res.status(201).json(project);
});

// GET /api/projects/:projectId
router.get('/:projectId', authenticate, requireProjectAccess, (req, res) => {
  const db = getDb();
  const members = db.data.projectMembers
    .filter(pm => pm.projectId === req.params.projectId)
    .map(pm => {
      const user = db.data.users.find(u => u.id === pm.userId);
      return user ? { ...pm, name: user.name, email: user.email, avatar: user.avatar } : pm;
    });

  const tasks = db.data.tasks.filter(t => t.projectId === req.params.projectId);

  res.json({ ...req.project, members, tasks, userRole: req.projectRole });
});

// PUT /api/projects/:projectId
router.put('/:projectId', authenticate, requireProjectAccess, (req, res) => {
  if (req.projectRole !== 'admin') {
    return res.status(403).json({ error: 'Only admins can edit projects' });
  }
  const { name, description, color } = req.body;
  const db = getDb();
  const idx = db.data.projects.findIndex(p => p.id === req.params.projectId);
  if (idx === -1) return res.status(404).json({ error: 'Project not found' });

  db.data.projects[idx] = {
    ...db.data.projects[idx],
    name: name || db.data.projects[idx].name,
    description: description !== undefined ? description : db.data.projects[idx].description,
    color: color || db.data.projects[idx].color,
    updatedAt: new Date().toISOString()
  };
  db.write();
  res.json(db.data.projects[idx]);
});

// DELETE /api/projects/:projectId
router.delete('/:projectId', authenticate, requireProjectAccess, (req, res) => {
  if (req.projectRole !== 'admin') {
    return res.status(403).json({ error: 'Only admins can delete projects' });
  }
  const db = getDb();
  db.data.projects = db.data.projects.filter(p => p.id !== req.params.projectId);
  db.data.tasks = db.data.tasks.filter(t => t.projectId !== req.params.projectId);
  db.data.projectMembers = db.data.projectMembers.filter(pm => pm.projectId !== req.params.projectId);
  db.write();
  res.json({ message: 'Project deleted' });
});

// POST /api/projects/:projectId/members - add member
router.post('/:projectId/members', authenticate, requireProjectAccess, (req, res) => {
  if (req.projectRole !== 'admin') {
    return res.status(403).json({ error: 'Only admins can add members' });
  }
  const { email, role } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });

  const db = getDb();
  const user = db.data.users.find(u => u.email === email.toLowerCase().trim());
  if (!user) return res.status(404).json({ error: 'User not found' });

  const existing = db.data.projectMembers.find(
    pm => pm.projectId === req.params.projectId && pm.userId === user.id
  );
  if (existing) return res.status(409).json({ error: 'User is already a member' });

  const member = {
    id: uuidv4(),
    projectId: req.params.projectId,
    userId: user.id,
    role: role === 'admin' ? 'admin' : 'member',
    joinedAt: new Date().toISOString()
  };
  db.data.projectMembers.push(member);
  db.write();

  res.status(201).json({ ...member, name: user.name, email: user.email, avatar: user.avatar });
});

// DELETE /api/projects/:projectId/members/:userId
router.delete('/:projectId/members/:userId', authenticate, requireProjectAccess, (req, res) => {
  if (req.projectRole !== 'admin') {
    return res.status(403).json({ error: 'Only admins can remove members' });
  }
  const db = getDb();
  db.data.projectMembers = db.data.projectMembers.filter(
    pm => !(pm.projectId === req.params.projectId && pm.userId === req.params.userId)
  );
  db.write();
  res.json({ message: 'Member removed' });
});

module.exports = router;
