const crypto = require('crypto');

/* Claves VAPID derivadas de un secreto que ya vive solo en el servidor
   (GITHUB_TOKEN). No se guarda ninguna llave nueva en archivos ni en el
   frontend: la pública se entrega por /api/push-key y la privada nunca sale
   del servidor. Si el token rota, las suscripciones se renuevan solas en la
   próxima visita de cada usuario. */
function b64url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function clavesVapid() {
  const base = process.env.GITHUB_TOKEN || '';
  let i = 0;
  while (true) {
    const h = crypto.createHash('sha256').update('vapid-lm-produce:' + base + ':' + i).digest();
    try {
      const e = crypto.createECDH('prime256v1');
      e.setPrivateKey(h);
      return { publica: b64url(e.getPublicKey(null, 'uncompressed')), privada: b64url(h) };
    } catch (err) { i++; }
  }
}

let webpush = null;
function empuja() {
  if (!webpush) {
    webpush = require('web-push');
    const c = clavesVapid();
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:luismiguel4953@gmail.com', c.publica, c.privada);
  }
  return webpush;
}

/* items: [{sub: <suscripción push en JSON>}] — envía a cada una y resume. */
async function enviarPush(items, titulo, texto, url) {
  const wp = empuja();
  const carga = JSON.stringify({ titulo: titulo || 'LM Produce', texto: texto || '', url: url || './' });
  let enviados = 0, fallidos = 0;
  const lista = (Array.isArray(items) ? items : []).slice(0, 500);
  for (const it of lista) {
    const sub = it && it.sub ? it.sub : it;
    if (!sub || !sub.endpoint) { fallidos++; continue; }
    try { await wp.sendNotification(sub, carga); enviados++; }
    catch (e) { fallidos++; }
  }
  return { enviados, fallidos };
}

module.exports = { clavesVapid, enviarPush };
