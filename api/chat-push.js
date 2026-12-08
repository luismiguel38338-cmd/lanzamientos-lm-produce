const { usuarioDesde } = require('./_lib');
const { enviarPush } = require('./_push');

/* Avisa por push a los usuarios suscritos cuando alguien escribe en el chat
   de la comunidad. Exige sesión válida de cualquier usuario; el cliente
   entrega las suscripciones de los DEMÁS usuarios (colección pushTodos). */
module.exports = async function (req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });
  const u = await usuarioDesde(req);
  if (!u) return res.status(401).json({ error: 'No autenticado' });
  let datos = req.body || {};
  if (typeof datos === 'string') { try { datos = JSON.parse(datos); } catch (e) { datos = {}; } }
  const items = (Array.isArray(datos.items) ? datos.items : []).filter(function (it) { return it && it.sub; }).slice(0, 300);
  if (!items.length) return res.status(200).json({ ok: true, enviados: 0 });
  const titulo = String(datos.titulo || '💬 Chat LM Produce').slice(0, 80);
  const texto = String(datos.texto || 'Nuevo mensaje en el chat').slice(0, 160);
  const r = await enviarPush(items, titulo, texto, '/');
  return res.status(200).json({ ok: true, enviados: r.enviados, fallidos: r.fallidos });
};
