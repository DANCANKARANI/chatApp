import React, { useContext, useEffect, useRef, } from 'react'
import { AuthContext } from '../context/AuthContext'
import { ChatContext } from '../context/ChatContext'
import Avatar from './Avatar'

export const Message = ({ message}) => {
 
  const  {currentUser}=useContext(AuthContext)
  const  {data}=useContext(ChatContext)
  const ref=useRef();
  const [imageFailed, setImageFailed] = React.useState(false)

  

  useEffect(()=>{
    ref.current?.scrollIntoView({behavior:"smooth"})
  },[message])

  return (
    <div className={`message ${message.senderId===currentUser.uid && "owner"}`} ref={ref}>
      <div className="messageInfo">
        <Avatar
          src={message.senderId===currentUser.uid ? currentUser.photoURL : data.user?.photoURL}
          name={message.senderId===currentUser.uid ? currentUser.displayName : data.user?.displayName}
        />
          <span>{message.date?.toDate ? message.date.toDate().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</span>
      </div>
      <div className="messageContent">
       {message.text && <p>{message.text}</p>}
      {message.img && !imageFailed && <img src={message.img} alt="Shared photo" onError={() => setImageFailed(true)} />}
      {message.img && imageFailed && <p className="imageUnavailable">Photo unavailable</p>}
      </div>
    </div>
  )
}
