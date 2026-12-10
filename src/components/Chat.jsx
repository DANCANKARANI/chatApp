import React, { useContext, useEffect, useState } from 'react'
import Messages  from './Messages';
import Input from './Input'
import { ChatContext } from '../context/ChatContext';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
const Chat = ({ onlineUsers = new Set() }) => {

  const {data}=useContext(ChatContext)
  const {dispatch}=useContext(ChatContext)
  const [typingAt, setTypingAt] = useState(0)
  const [clock, setClock] = useState(Date.now())

  useEffect(() => {
    setTypingAt(0);
    if (!data.chatId || !data.user?.uid) return undefined;
    return onSnapshot(doc(db, 'chats', data.chatId), (snapshot) => {
      setTypingAt(snapshot.data()?.typing?.[data.user.uid] || 0);
    }, (error) => console.error('Could not load typing status:', error));
  }, [data.chatId, data.user?.uid]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const otherUserTyping = typeof typingAt === 'number' && typingAt > 0 && clock - typingAt < 6000;
  

  return (
    <div className={`chat ${data.chatId ? "" : "chatEmpty"}`}>
      
    <div className="chatInfo">
      {data.chatId && <button className="mobileBack" type="button" onClick={() => dispatch({ type: "CLOSE_CHAT" })} aria-label="Back to chats">‹</button>}
      <span className="activeChatName">{data.user?.displayName || "Your messages"}{data.user?.uid && onlineUsers.has(data.user.uid) && <span className="onlineDot" role="img" aria-label="Online" title="Online" />}</span>
      {otherUserTyping && <span className="typingIndicator" aria-live="polite">typing…</span>}
      
    </div>
    {data.chatId ? <><Messages key={data.chatId}/><Input/></> : <div className="emptyChat"><div className="emptyChatIcon">✦</div><h2>Make a new connection</h2><p>Choose someone from your chats, or start a random text chat and meet someone new.</p></div>}
  </div>
  );

};
export default Chat;
