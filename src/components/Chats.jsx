import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { ChatContext } from "../context/ChatContext";
import Avatar from "./Avatar";

const Chats = ({ onlineUsers = new Set() }) => {
  const [chats, setChats] = useState({});
  const [clock, setClock] = useState(Date.now());

  const { currentUser } = useContext(AuthContext);
  const { dispatch } = useContext(ChatContext);

  useEffect(() => {
    if (!currentUser?.uid) return undefined;
    return onSnapshot(doc(db, "userChats", currentUser.uid), (snapshot) => {
      const rawChats = snapshot.data() || {};
      // Read the correct nested format and tolerate records made by older builds,
      // which saved dotted field names as literal keys with set().
      const entries = Object.entries(rawChats);
      const validChats = Object.fromEntries(entries.filter(([, chat]) => (
        chat && typeof chat === "object" &&
        chat.userInfo && typeof chat.userInfo === "object" &&
        typeof chat.userInfo.uid === "string"
      )));
      entries.forEach(([key, value]) => {
        if (!key.endsWith(".userInfo") || !value || typeof value.uid !== "string") return;
        const chatId = key.slice(0, -".userInfo".length);
        if (validChats[chatId]) return;
        validChats[chatId] = {
          userInfo: value,
          date: rawChats[`${chatId}.date`] || 0,
          lastMessage: rawChats[`${chatId}.lastMessage`] || null,
          typingAt: rawChats[`${chatId}.typingAt`] || 0,
        };
      });
      setChats(validChats);
    }, (error) => {
      console.error("Could not load chats:", error);
      setChats({});
    });
  }, [currentUser?.uid]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleSelect = (chatId, chat) => {
    dispatch({ type: "OPEN_CHAT", payload: { chatId, user: chat.userInfo, isRandom: Boolean(chat.isRandom) } });
  };

  return (
    <div className="chats">
      {Object.entries(chats)
        .sort((a, b) => (b[1].date?.toMillis?.() || b[1].date || 0) - (a[1].date?.toMillis?.() || a[1].date || 0))
        .map((chat) => (
          <div
            className="userChat"
            key={chat[0]}
            onClick={() => handleSelect(chat[0], chat[1])}
          >
            <Avatar src={chat[1].userInfo.photoURL || ""} name={chat[1].userInfo.displayName || "User"} />
            <div className="userChatInfo">
              <span className="userChatName">{chat[1].userInfo.displayName || "Unknown user"}{onlineUsers.has(chat[1].userInfo.uid) && <span className="onlineDot" role="img" aria-label="Online" title="Online" />}</span>
              <p className={typeof chat[1].typingAt === "number" && chat[1].typingAt > 0 && clock - chat[1].typingAt < 6000 ? "chatTypingPreview" : ""}>
                {typeof chat[1].typingAt === "number" && chat[1].typingAt > 0 && clock - chat[1].typingAt < 6000
                  ? "typing…"
                  : chat[1].lastMessage?.text || "Start a conversation"}
              </p>
            </div>
          </div>
        ))}
    </div>
  );
};
export default Chats;
