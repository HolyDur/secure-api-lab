const express = require('express');
const { users, documents, employees } = require('./data');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.get('/', (req, res) => {
  res.send('Hello World! The server is running.');
});

const loggingMiddleware = (req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.originalUrl}`);
  next();
};

app.use(loggingMiddleware);
app.use(express.json());

const authMiddleware = (req, res, next) => {
  const login = req.get('X-Login');
  const password = req.get('X-Password');
  const user = users.find((candidate) => candidate.login === login && candidate.password === password);

  if (!user) {
    return res.status(401).json({
      message:
        'Authentication failed. Provide valid credentials in the X-Login and X-Password headers.',
    });
  }

  req.user = { login: user.login, role: user.role };
  return next();
};

const adminOnlyMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied. Admin role required.' });
  }

  return next();
};

app.get('/documents', authMiddleware, (req, res) => {
  res.status(200).json(documents);
});

app.post('/documents', authMiddleware, (req, res) => {
  const { title, content } = req.body ?? {};

  if (typeof title !== 'string' || !title.trim() || typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({
      message: 'Bad Request. Fields "title" and "content" are required.',
    });
  }

  const nextId = Math.max(0, ...documents.map((document) => document.id)) + 1;
  const newDocument = { id: nextId, title: title.trim(), content: content.trim() };
  documents.push(newDocument);
  res.status(201).json(newDocument);
});

app.delete('/documents/:id', authMiddleware, (req, res) => {
  const documentId = Number.parseInt(req.params.id, 10);
  const documentIndex = documents.findIndex((document) => document.id === documentId);

  if (!Number.isInteger(documentId) || documentIndex === -1) {
    return res.status(404).json({ message: 'Document not found.' });
  }

  documents.splice(documentIndex, 1);
  return res.status(204).end();
});

app.get('/employees', authMiddleware, adminOnlyMiddleware, (req, res) => {
  res.status(200).json(employees);
});

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found.' });
});

app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ message: 'Invalid JSON body.' });
  }

  console.error(error);
  return res.status(500).json({ message: 'Internal Server Error.' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

module.exports = app;
