import React, { useContext, useEffect, useState } from 'react'
import { Message } from './Message'
import { ChatContext } from '../context/ChatContext'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
const Messages = () => {
  const {data}=useContext(ChatContext)
  const [messages,setMessages]=useState([])
  const [loading,setLoading]=useState(true)
  const [loadError,setLoadError]=useState(false)

  useEffect(()=>{
    setMessages([]);
    setLoading(true);
    setLoadError(false);
    if (!data.chatId) {
      setLoading(false);
      return undefined;
    }
    const unsub=onSnapshot(doc(db,"chats",data.chatId),(doc)=>{
      setMessages(doc.exists() ? doc.data().messages || [] : [])
      setLoading(false);
    }, (error) => {
      console.error("Could not load messages:", error);
      setLoadError(true);
      setLoading(false);
    })
    return()=>{
      unsub();
    }
  },[data.chatId])
  return (
    <div className='messages'>
   {loading && <div className="messagesStatus">Loading messages…</div>}
   {loadError && <div className="messagesStatus" role="alert">Messages could not be loaded. Check your connection and access.</div>}
   {messages.map((m)=>(
    <Message message={m} key={m.id}/>
   )) }
 </div>
  )
}
export default Messages;
