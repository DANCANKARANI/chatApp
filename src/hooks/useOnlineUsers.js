import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";

const ONLINE_WINDOW_MS = 70000;

export const useOnlineUsers = () => {
  const [presence, setPresence] = useState([]);
  const [now, setNow] = useState(Date.now());
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "onlineUsers"), (snapshot) => {
      setPresence(snapshot.docs.map((entry) => ({ uid: entry.id, lastActive: entry.data().lastActive })));
      setAvailable(true);
    }, (error) => {
      console.error("Could not load online presence:", error);
      setAvailable(false);
    });
    const timer = window.setInterval(() => setNow(Date.now()), 10000);
    return () => {
      unsubscribe();
      window.clearInterval(timer);
    };
  }, []);

  const onlineUsers = useMemo(() => new Set(
    presence
      .filter(({ lastActive }) => typeof lastActive === "number" && now - lastActive < ONLINE_WINDOW_MS)
      .map(({ uid }) => uid)
  ), [presence, now]);

  return { onlineUsers, onlineCount: available ? onlineUsers.size : null };
};
