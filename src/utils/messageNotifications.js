let audioContext;

const getAudioContext = () => {
  if (typeof window === "undefined") return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  audioContext ||= new AudioContextClass();
  return audioContext;
};

export const enableMessageAlerts = async () => {
  const context = getAudioContext();
  if (context?.state === "suspended") await context.resume();
  if ("Notification" in window && Notification.permission === "default") {
    await Notification.requestPermission();
  }
  localStorage.setItem("pentabyte-message-alerts", "enabled");
  return "pentabyte-message-alerts";
};

export const disableMessageAlerts = () => {
  localStorage.removeItem("pentabyte-message-alerts");
};

export const messageAlertsEnabled = () => localStorage.getItem("pentabyte-message-alerts") === "enabled";

export const playMessageSound = () => {
  const context = getAudioContext();
  if (!context || context.state !== "running") return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const start = context.currentTime;
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(880, start);
  oscillator.frequency.setValueAtTime(660, start + 0.09);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.12, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + 0.25);
};

export const showMessageNotification = async ({ title, body, chatId }) => {
  if (!("Notification" in window) || Notification.permission !== "granted" || document.visibilityState === "visible") return;
  const options = { body, icon: "/chat-icon.svg", badge: "/chat-icon.svg", tag: `message-${chatId}`, data: { url: "/" } };
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await registration.showNotification(title, options);
    else new Notification(title, options);
  } catch (error) {
    console.error("Could not show message notification:", error);
  }
};
