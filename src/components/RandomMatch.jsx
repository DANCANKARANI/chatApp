import { useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { AuthContext } from "../context/AuthContext";
import { ChatContext } from "../context/ChatContext";
import { db } from "../firebase";

const RandomMatch = () => {
  const { currentUser } = useContext(AuthContext);
  const { dispatch } = useContext(ChatContext);
  const [status, setStatus] = useState("idle");
  const [notice, setNotice] = useState("");
  const tryingRef = useRef(false);
  const queueRef = useMemo(() => doc(db, "matchQueue", currentUser.uid), [currentUser.uid]);

  useEffect(() => onSnapshot(queueRef, (snapshot) => {
    const queueData = snapshot.data();
    if (queueData?.status === "matched" && queueData.chatId && queueData.peer) {
      setStatus("matched");
      dispatch({ type: "OPEN_CHAT", payload: { user: queueData.peer, chatId: queueData.chatId, isRandom: true } });
    }
  }), [queueRef, dispatch]);

  useEffect(() => {
    if (status !== "searching") return undefined;
    let mounted = true;
    const findMatch = async () => {
      if (tryingRef.current) return;
      tryingRef.current = true;
      try {
        const waitingQuery = query(collection(db, "matchQueue"), where("status", "==", "waiting"), limit(20));
        const waiting = await getDocs(waitingQuery);
        const candidate = waiting.docs.find((entry) => entry.id !== currentUser.uid);
        if (!candidate) return;

        const peerUserRef = doc(db, "users", candidate.id);
        const selfUserRef = doc(db, "users", currentUser.uid);
        const selfChatsRef = doc(db, "userChats", currentUser.uid);
        const peerChatsRef = doc(db, "userChats", candidate.id);
        const chatRef = doc(collection(db, "chats"));

        const matched = await runTransaction(db, async (transaction) => {
          const selfQueue = await transaction.get(queueRef);
          const peerQueue = await transaction.get(doc(db, "matchQueue", candidate.id));
          if (selfQueue.data()?.status !== "waiting" || peerQueue.data()?.status !== "waiting") return null;

          const [selfUserSnap, peerUserSnap] = await Promise.all([
            transaction.get(selfUserRef),
            transaction.get(peerUserRef),
          ]);
          if (!selfUserSnap.exists() || !peerUserSnap.exists()) return null;
          const self = selfUserSnap.data();
          const peer = peerUserSnap.data();
          const now = serverTimestamp();
          const peerChatEntry = { userInfo: { uid: peer.uid, displayName: peer.displayName, photoURL: peer.photoURL }, date: now, lastMessage: { text: "You matched! Say hello." }, isRandom: true };
          const selfChatEntry = { userInfo: { uid: self.uid, displayName: self.displayName, photoURL: self.photoURL }, date: now, lastMessage: { text: "You matched! Say hello." }, isRandom: true };

          transaction.set(chatRef, { messages: [], isRandom: true, participants: [self.uid, peer.uid] });
          transaction.set(selfChatsRef, { [chatRef.id]: peerChatEntry }, { merge: true });
          transaction.set(peerChatsRef, { [chatRef.id]: selfChatEntry }, { merge: true });
          transaction.update(queueRef, { status: "matched", chatId: chatRef.id, peer: { uid: peer.uid, displayName: peer.displayName, photoURL: peer.photoURL } });
          transaction.update(doc(db, "matchQueue", candidate.id), { status: "matched", chatId: chatRef.id, peer: { uid: self.uid, displayName: self.displayName, photoURL: self.photoURL } });
          return { user: peer, chatId: chatRef.id };
        });
        if (matched && mounted) {
          setStatus("matched");
          dispatch({ type: "OPEN_CHAT", payload: { ...matched, isRandom: true } });
        }
      } catch (matchError) {
        console.error("Random matching failed:", matchError);
        if (mounted) setNotice("Could not find a match right now. Check your connection and try again.");
      } finally {
        tryingRef.current = false;
      }
    };
    findMatch();
    const timer = window.setInterval(findMatch, 4000);
    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, [status, currentUser.uid, dispatch, queueRef]);

  const start = async () => {
    setNotice("");
    setStatus("searching");
    try {
      await setDoc(queueRef, { uid: currentUser.uid, status: "waiting", createdAt: serverTimestamp() });
    } catch (queueError) {
      console.error("Could not join random chat queue:", queueError);
      setStatus("idle");
      setNotice("Could not join the queue. Check your connection and try again.");
    }
  };

  const cancel = async () => {
    setStatus("idle");
    try {
      await runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(queueRef);
        if (snapshot.data()?.status === "waiting") transaction.delete(queueRef);
      });
    } catch (cancelError) {
      console.error("Could not leave random chat queue:", cancelError);
      setNotice("Could not leave the queue. Please try again.");
    }
  };

  return (
    <section className="randomMatch" aria-label="Random chat">
      <div className="randomMatchCopy">
        <span className="randomMatchIcon" aria-hidden="true">✦</span>
        <div>
          <strong>Meet someone new</strong>
          <p>{status === "searching" ? "Looking for a conversation…" : status === "matched" ? "You’re connected. Have a good chat!" : "Get paired for a text-only chat."}</p>
        </div>
      </div>
      {status === "searching" ? <button className="randomMatchButton secondary" onClick={cancel}>Cancel</button> : status !== "matched" ? <button className="randomMatchButton" onClick={start}>Find a chat</button> : <button className="randomMatchButton secondary" onClick={start}>Find another</button>}
      {notice && <span className="randomMatchNotice" role="status">{notice}</span>}
    </section>
  );
};

export default RandomMatch;
