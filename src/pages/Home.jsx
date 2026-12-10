import React, { useContext, useEffect, useState } from 'react'
import Sidebar from '../components/Sidebar'
import Chat from '../components/Chat'
import { ChatContext } from '../context/ChatContext'
import { useLocation, useNavigate } from 'react-router-dom'
import { useOnlineUsers } from '../hooks/useOnlineUsers'
export const Home = () => {
  const { data } = useContext(ChatContext);
  const { onlineUsers, onlineCount } = useOnlineUsers();
  const location = useLocation();
  const navigate = useNavigate();
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!location.state?.notice) return undefined;
    setNotice(location.state.notice);
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <div className={`home ${data.chatId ? 'hasChat' : ''}`}>
         {notice && <div className="appNotice" role="status">{notice}</div>}
         <div className="container">
         <Sidebar onlineUsers={onlineUsers} onlineCount={onlineCount}/>
         
         <Chat onlineUsers={onlineUsers}/>
         </div>
        
    </div>
   
  )
}
