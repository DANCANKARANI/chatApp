import React, { useContext, useEffect, useRef, useState } from 'react'
import { Message } from './Message'
import { ChatContext } from '../context/ChatContext'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import { AuthContext } from '../context/AuthContext'
import { messageAlertsEnabled, playMessageSound, showMessageNotification } from '../utils/messageNotifications'
const Messages = ({ typing, typingName }) => {
  const {data}=useContext(ChatContext)
  const {currentUser}=useContext(AuthContext)
  const [messages,setMessages]=useState([])
  const [loading,setLoading]=useState(true)
  const [loadError,setLoadError]=useState(false)
  const previousMessageIds = useRef(new Set())
  const initializedMessages = useRef(false)

  useEffect(()=>{
    setMessages([]);
    setLoading(true);
    setLoadError(false);
    previousMessageIds.current = new Set();
    initializedMessages.current = false;
    if (!data.chatId) {
      setLoading(false);
      return undefined;
    }
    const unsub=onSnapshot(doc(db,"chats",data.chatId),(doc)=>{
      const nextMessages = doc.exists() ? doc.data().messages || [] : [];
      const newIncoming = nextMessages.filter((message) => (
        message?.id && !previousMessageIds.current.has(message.id) && message.senderId !== currentUser?.uid
      ));
      if (initializedMessages.current && newIncoming.length && messageAlertsEnabled()) {
        newIncoming.forEach((message) => {
          playMessageSound();
          showMessageNotification({
            title: data.user?.displayName || 'New message',
            body: message.text || (message.img ? 'Sent a photo' : 'You have a new message'),
            chatId: data.chatId,
          });
        });
      }
      previousMessageIds.current = new Set(nextMessages.map((message) => message.id).filter(Boolean));
      initializedMessages.current = true;
      setMessages(nextMessages)
      setLoading(false);
    }, (error) => {
      console.error("Could not load messages:", error);
      setLoadError(true);
      setLoading(false);
    })
    return()=>{
      unsub();
    }
  },[data.chatId, data.user?.displayName, currentUser?.uid])
  return (
    <div className='messages'>
   {loading && <div className="messagesStatus">Loading messages…</div>}
   {loadError && <div className="messagesStatus" role="alert">Messages could not be loaded. Check your connection and access.</div>}
   {messages.map((m)=>(
    <Message message={m} key={m.id}/>
   )) }
   {typing && <div className="typingMessage" aria-live="polite"><span className="typingDots"><i/><i/><i/></span><span>{typingName || "They"} is typing…</span></div>}
 </div>
  )
}
export default Messages;
