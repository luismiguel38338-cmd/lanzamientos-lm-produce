const admin = require('firebase-admin');

let app = null;

function init() {
  if (app) return app;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('Falta la variable FIREBASE_SERVICE_ACCOUNT');
  const sa = JSON.parse(raw);
  app = admin.initializeApp({ credential: admin.credential.cert(sa) });
  return app;
}

function correosAdmin() {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map(function (s) { return s.trim().toLowerCase(); })
    .filter(Boolean);
}

async function usuarioDesde(req) {
  const h = req.headers.authorization || '';
  const m = h.match(/^Bearer (.+)$/);
  if (!m) return null;
  init();
  try {
    return await admin.auth().verifyIdToken(m[1]);
  } catch (e) {
    return null;
  }
}

async function exigirAdmin(req, res) {
  const u = await usuarioDesde(req);
  if (!u) {
    res.status(401).json({ error: 'No autenticado' });
    return null;
  }
  if (!correosAdmin().includes((u.email || '').toLowerCase())) {
    res.status(403).json({ error: 'Acceso denegado' });
    return null;
  }
  return u;
}

module.exports = { init, correosAdmin, usuarioDesde, exigirAdmin, admin };
