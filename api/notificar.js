const { usuarioDesde, uidsAdmin } = require('./_lib');
const { enviarPush } = require('./_push');

/* Avisa al DUEÑO (p. ej. llegó un mensaje de soporte). Exige sesión válida de
   cualquier usuario y, aunque el cliente entregue otros destinos, el servidor
   SOLO envía a los UID administradores. */
module.exports = async function (req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });
  const u = await usuarioDesde(req);
  if (!u) return res.status(401).json({ error: 'No autenticado' });
  const datos = req.body || {};
  const admins = uidsAdmin();
  const items = (Array.isArray(datos.items) ? datos.items : []).filter(function (it) {
    return it && admins.includes(it.uid);
  });
  const r = await enviarPush(items, datos.titulo, datos.texto, datos.url);
  return res.status(200).json({ ok: true, enviados: r.enviados, fallidos: r.fallidos });
};
