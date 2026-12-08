const crypto = require('crypto');

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'lm-produce-lanzamientos';
const CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let certsCache = { at: 0, maxAge: 0, certs: null };

async function obtenerCerts() {
  const now = Date.now();
  if (certsCache.certs && now - certsCache.at < certsCache.maxAge * 1000) return certsCache.certs;
  const r = await fetch(CERTS_URL);
  if (!r.ok) throw new Error('No se pudieron obtener los certificados de Google');
  const certs = await r.json();
  const cc = r.headers.get('cache-control') || '';
  const m = cc.match(/max-age=(\d+)/);
  certsCache = { at: now, maxAge: m ? parseInt(m[1], 10) : 3600, certs: certs };
  return certs;
}

function decodificarParte(s) {
  return JSON.parse(Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
}

async function usuarioDesde(req) {
  const h = req.headers.authorization || '';
  const m = h.match(/^Bearer (.+)$/);
  if (!m) return null;
  const partes = m[1].split('.');
  if (partes.length !== 3) return null;
  let header, payload;
  try {
    header = decodificarParte(partes[0]);
    payload = decodificarParte(partes[1]);
  } catch (e) { return null; }
  if (header.alg !== 'RS256' || !header.kid) return null;
  const ahora = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp < ahora) return null;
  if (payload.aud !== PROJECT_ID) return null;
  if (payload.iss !== 'https://securetoken.google.com/' + PROJECT_ID) return null;
  if (!payload.sub) return null;
  let certs;
  try { certs = await obtenerCerts(); } catch (e) { return null; }
  const pem = certs[header.kid];
  if (!pem) return null;
  try {
    const pub = new crypto.X509Certificate(pem).publicKey;
    const verificador = crypto.createVerify('RSA-SHA256');
    verificador.update(partes[0] + '.' + partes[1]);
    const firma = Buffer.from(partes[2].replace(/-/g, '+').replace(/_/g, '/'), 'base64');
    if (!verificador.verify(pub, firma)) return null;
  } catch (e) { return null; }
  return { uid: payload.sub, email: payload.email || null, emailVerified: payload.email_verified === true };
}

function uidsAdmin() {
  return (process.env.ADMIN_UIDS || '')
    .split(',')
    .map(function (s) { return s.trim(); })
    .filter(Boolean);
}

async function exigirAdmin(req, res) {
  const u = await usuarioDesde(req);
  if (!u) {
    res.status(401).json({ error: 'No autenticado' });
    return null;
  }
  if (!uidsAdmin().includes(u.uid)) {
    res.status(403).json({ error: 'Acceso denegado' });
    return null;
  }
  return u;
}

module.exports = { usuarioDesde, exigirAdmin, uidsAdmin };
