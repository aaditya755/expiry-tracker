export function requestNotificationPermission() {
  if (!("Notification" in window)) {
    console.log("Browser does not support notifications");
    return;
  }

  if (Notification.permission === "default") {
    Notification.requestPermission();
  }
}

export function sendNotification(title: string, body: string) {
  if (Notification.permission === "granted") {
    new Notification(title, {
      body,
      icon: "/vercel.svg", // you can change later
    });
  }
}

export function checkExpiryNotifications(products: any[]) {
  const now = new Date();

  products.forEach((product) => {
    const expiryDate = new Date(product.expiryDate);
    const diffTime = expiryDate.getTime() - now.getTime();
    const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // Expired
    if (daysLeft < 0) {
      sendNotification(
        "❌ Product Expired",
        `${product.name} has expired`
      );
    }

    // Expiring soon (within 3 days)
    else if (daysLeft <= 3) {
      sendNotification(
        "⚠️ Expiring Soon",
        `${product.name} will expire in ${daysLeft} day(s)`
      );
    }
  });
}