// POST /api/chat-push — cualquier usuario con sesión válida avisa por push
// a los demás usuarios suscritos cuando escribe en el chat de la comunidad.
// El cliente pasa las suscripciones (colección pushTodos); el servidor solo envía.
const { verificarToken } = require('./_lib');
const { enviarPush } = require('./_push');

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ error: 'metodo' }); return; }
  const auth = await verificarToken(req);
  if (!auth) { res.status(401).json({ error: 'no autorizado' }); return; }
  let datos = req.body || {};
  if (typeof datos === 'string') { try { datos = JSON.parse(datos); } catch (e) { datos = {}; } }
  const items = (Array.isArray(datos.items) ? datos.items : []).filter((i) => i && i.sub).slice(0, 300);
  if (!items.length) { res.status(200).json({ ok: true, enviados: 0 }); return; }
  const titulo = String(datos.titulo || '💬 Chat LM Produce').slice(0, 80);
  const texto = String(datos.texto || 'Nuevo mensaje en el chat').slice(0, 160);
  const r = await enviarPush(items, titulo, texto, '/');
  res.status(200).json({ ok: true, enviados: r.enviados, fallidos: r.fallidos });
};
