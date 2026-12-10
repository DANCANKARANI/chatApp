import { signOut } from 'firebase/auth'
import React, { useContext } from 'react'
import { auth } from '../firebase'
import { AuthContext } from '../context/AuthContext'
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { useEffect, useState } from 'react'
import Avatar from './Avatar'

const Navbar = ({ onlineCount }) => {
  const {currentUser}=useContext(AuthContext)
  const [profile, setProfile] = useState({})

  useEffect(() => {
    if (!currentUser?.uid) return undefined
    return onSnapshot(doc(db, 'users', currentUser.uid), (snapshot) => {
      setProfile(snapshot.data() || {})
    })
  }, [currentUser?.uid])

  useEffect(() => {
    if (!currentUser?.uid) return undefined;
    const presenceRef = doc(db, 'onlineUsers', currentUser.uid);
    const heartbeat = () => {
      if (document.visibilityState !== 'hidden') {
        setDoc(presenceRef, { lastActive: Date.now(), updatedAt: serverTimestamp() }, { merge: true })
          .catch((error) => console.error('Could not update online presence:', error));
      }
    };
    heartbeat();
    const heartbeatTimer = window.setInterval(heartbeat, 25000);
    const refreshOnVisible = () => {
      if (document.visibilityState === 'visible') heartbeat();
    };
    document.addEventListener('visibilitychange', refreshOnVisible);
    return () => {
      window.clearInterval(heartbeatTimer);
      document.removeEventListener('visibilitychange', refreshOnVisible);
      setDoc(presenceRef, { lastActive: Date.now() - 70000 }, { merge: true })
        .catch((error) => console.error('Could not clear online presence:', error));
    };
  }, [currentUser?.uid]);

  const displayName = profile.displayName || currentUser.displayName || 'You'
  
  return (
    <div className='navbar'>
    <span className='logo'>Pentabyte Chat</span>
      <span className="onlineCount" aria-live="polite"><span className="onlineDot onlineCountDot" aria-hidden="true" />{onlineCount === null ? "—" : onlineCount} online</span>
      <div className='user'>
          <Avatar src={profile.photoURL || currentUser.photoURL} name={displayName} className="userAvatar" />
          <span>{displayName}</span>
          <button onClick={()=>signOut(auth)}>logout</button>
      </div>
    </div>
  )
}
export default Navbar;
