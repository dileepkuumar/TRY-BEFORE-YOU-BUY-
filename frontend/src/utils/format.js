export const inr = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0);

export const cx = (...parts) => parts.filter(Boolean).join(' ');

// Try to read the browser's location; resolve to Bengaluru centre on failure
export const getUserLocation = () =>
  new Promise((resolve) => {
    const fallback = { lat: 12.9716, lng: 77.5946 };
    if (!navigator.geolocation) return resolve(fallback);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(fallback),
      { timeout: 5000 }
    );
  });
