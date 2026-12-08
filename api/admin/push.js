const { exigirAdmin } = require('../_lib');
const { enviarPush } = require('../_push');

/* Envía una notificación push a los dispositivos que el panel entrega.
   Solo el administrador (UID verificado en el servidor) puede usarla. */
module.exports = async function (req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });
  const admin = await exigirAdmin(req, res);
  if (!admin) return;
  const datos = req.body || {};
  const r = await enviarPush(datos.items || [], datos.titulo, datos.texto, datos.url);
  return res.status(200).json({ ok: true, enviados: r.enviados, fallidos: r.fallidos });
};
