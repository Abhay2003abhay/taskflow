const jwt = require('jsonwebtoken');
const { getDb } = require('../db/database');

const JWT_SECRET = process.env.JWT_SECRET || 'taskflow_secret_key_2024';

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const db = getDb();
    const user = db.data.users.find(u => u.id === decoded.userId);
    if (!user) return res.status(401).json({ error: 'User not found' });

    req.user = { id: user.id, email: user.email, name: user.name, role: user.role };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

function requireProjectAccess(req, res, next) {
  const db = getDb();
  const projectId = req.params.projectId || req.body.projectId;
  
  const project = db.data.projects.find(p => p.id === projectId);
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const isMember = db.data.projectMembers.find(
    pm => pm.projectId === projectId && pm.userId === req.user.id
  );
  const isAdmin = req.user.role === 'admin';
  const isOwner = project.ownerId === req.user.id;

  if (!isMember && !isAdmin && !isOwner) {
    return res.status(403).json({ error: 'No access to this project' });
  }

  req.project = project;
  req.projectRole = isOwner || isAdmin ? 'admin' : (isMember ? isMember.role : 'member');
  next();
}

module.exports = { authenticate, requireAdmin, requireProjectAccess, JWT_SECRET };
