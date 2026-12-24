self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((tabs) =>
      tabs.length ? tabs[0].focus() : self.clients.openWindow("/")
    )
  );
});
