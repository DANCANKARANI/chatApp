
import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import Img from "../images/img.png";
import Attach from "../images/attach.png";
import { AuthContext } from "../context/AuthContext";
import { ChatContext } from "../context/ChatContext";
import { arrayUnion, doc, serverTimestamp, setDoc, Timestamp, updateDoc } from "firebase/firestore";
import { db, storage } from "../firebase";
import { v4 as uuid } from "uuid";
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
const Input = () => {
  const [text, setText] = useState("");
  const [img, setImg] = useState(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const typingInterval = useRef(null);
  const isTyping = useRef(false);

  const { currentUser } = useContext(AuthContext);
  const { data } = useContext(ChatContext);

  const stopTyping = useCallback((chatId = data.chatId, userId = currentUser?.uid) => {
    if (typingInterval.current) window.clearInterval(typingInterval.current);
    typingInterval.current = null;
    if (!isTyping.current || !chatId || !userId) return;
    isTyping.current = false;
    Promise.all([
      updateDoc(doc(db, "chats", chatId), { [`typing.${userId}`]: 0 }),
      setDoc(doc(db, "userChats", data.user?.uid), { [chatId]: { typingAt: 0 } }, { merge: true }),
    ]).catch((error) => {
      console.error("Could not clear typing status:", error);
    });
  }, [data.chatId, data.user?.uid, currentUser?.uid]);

  useEffect(() => () => stopTyping(data.chatId, currentUser?.uid), [data.chatId, currentUser?.uid, stopTyping]);

  const handleTextChange = (value) => {
    setText(value);
    if (!value.trim()) {
      stopTyping();
      return;
    }
    if (!isTyping.current && data.chatId && currentUser?.uid) {
      isTyping.current = true;
      const sendHeartbeat = () => {
        const typingAt = Date.now();
        Promise.all([
          updateDoc(doc(db, "chats", data.chatId), { [`typing.${currentUser.uid}`]: typingAt }),
          setDoc(doc(db, "userChats", data.user.uid), { [data.chatId]: { typingAt } }, { merge: true }),
        ]).catch((error) => console.error("Could not update typing status:", error));
      };
      sendHeartbeat();
      typingInterval.current = window.setInterval(sendHeartbeat, 3000);
    }
  };

  
  const handleSend = async (event) => {
    event?.preventDefault();
    const messageText = text.trim();
    if ((!messageText && !img) || !data.chatId || !data.user?.uid || sending) return;
    stopTyping();
    setSending(true);
    setSendError("");
    try {
      let imageUrl = "";
      if (img) {
        const storageRef = ref(storage, `chat-images/${currentUser.uid}/${uuid()}`);
        const uploadTask = uploadBytesResumable(storageRef, img);
        await new Promise((resolve, reject) => {
          uploadTask.on("state_changed", undefined, reject, resolve);
        });
        imageUrl = await getDownloadURL(uploadTask.snapshot.ref);
      }

      await updateDoc(doc(db, "chats", data.chatId), {
        messages: arrayUnion({
          id: uuid(),
          text: messageText,
          senderId: currentUser.uid,
          date: Timestamp.now(),
          ...(imageUrl ? { img: imageUrl } : {}),
        }),
      });

      const lastMessage = { text: messageText || (imageUrl ? "Photo" : "") };
      await Promise.all([
        setDoc(doc(db, "userChats", currentUser.uid), {
          [data.chatId]: {
            userInfo: { uid: data.user.uid, displayName: data.user.displayName || "User", photoURL: data.user.photoURL || "" },
            lastMessage,
            date: serverTimestamp(),
          },
        }, { merge: true }),
        setDoc(doc(db, "userChats", data.user.uid), {
          [data.chatId]: {
            userInfo: { uid: currentUser.uid, displayName: currentUser.displayName || "User", photoURL: currentUser.photoURL || "" },
            lastMessage,
            date: serverTimestamp(),
          },
        }, { merge: true }),
      ]);
      setText("");
      setImg(null);
    } catch (sendError) {
      console.error("Message could not be sent:", sendError);
      setSendError("Could not send this message or photo. Please try again.");
    } finally {
      setSending(false);
    }
  };
  return (
    <form className="input" onSubmit={handleSend}>
      <input
        type="text"
        placeholder={!data.chatId ? "Choose a conversation to start chatting" : data.isRandom ? "Say hello to your new chat..." : "Type a message..."}
        onChange={(e) => handleTextChange(e.target.value)}
        onBlur={() => stopTyping()}
        disabled={!data.chatId || sending}
        value={text}
      />
      {sendError && <span className="sendError" role="alert">{sendError}</span>}
      <div className="send">
        <input
          type="file"
          style={{ display: "none" }}
          id="file"
          accept="image/*"
          disabled={!data.chatId || data.isRandom || sending}
          onChange={(e) => setImg(e.target.files?.[0] || null)}
        />
        {!data.isRandom && <label htmlFor="file" title={img?.name || "Attach a photo"}>
          <img src={img ? Img : Attach} alt="Attach a photo" />
        </label>}
        <button type="submit" disabled={!data.chatId || sending || (!text.trim() && !img)}>{sending ? "Sending…" : "Send"}</button>
      </div>
    </form>
  );
};

export default Input;
