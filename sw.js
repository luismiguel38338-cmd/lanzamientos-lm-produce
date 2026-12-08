self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data.json(); } catch (err) {}
  var titulo = d.titulo || 'LM Produce';
  var opciones = {
    body: d.texto || '',
    icon: 'icono-192.png',
    badge: 'favicon.png',
    vibrate: [200, 100, 200],
    data: { url: d.url || './' }
  };
  e.waitUntil(self.registration.showNotification(titulo, opciones));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (lista) {
      for (var i = 0; i < lista.length; i++) {
        if ('focus' in lista[i]) return lista[i].focus();
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
