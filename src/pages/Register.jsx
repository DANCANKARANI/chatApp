import React, { useEffect, useState } from "react";
import Add from "../images/add.png";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth, db, storage } from "../firebase";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { doc, setDoc } from "firebase/firestore";
import { useNavigate, Link } from "react-router-dom";

const Register = () => {
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview("");
      return undefined;
    }
    const previewUrl = URL.createObjectURL(avatarFile);
    setAvatarPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [avatarFile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    const displayName = e.target[0].value;
    const email = e.target[1].value;
    const password = e.target[2].value;
    const file = e.target[3].files[0];
    setLoading(true);

    try {
      let credential;
      try {
        credential = await createUserWithEmailAndPassword(auth, email, password);
      } catch (createError) {
        // A previous attempt may have created the auth account before Storage failed.
        if (createError.code !== "auth/email-already-in-use") throw createError;
        credential = await signInWithEmailAndPassword(auth, email, password);
      }

      let photoURL = credential.user.photoURL || "";
      let avatarUploadFailed = false;
      if (file) {
        try {
          const storageRef = ref(storage, `avatars/${credential.user.uid}/${Date.now()}`);
          await uploadBytesResumable(storageRef, file);
          photoURL = await getDownloadURL(storageRef);
        } catch (uploadError) {
          avatarUploadFailed = true;
          console.error("Avatar upload failed; completing registration without a new avatar:", uploadError);
        }
      }

      await updateProfile(credential.user, { displayName, ...(photoURL ? { photoURL } : {}) });
      await setDoc(doc(db, "users", credential.user.uid), {
        uid: credential.user.uid,
        displayName,
        email,
        photoURL,
      }, { merge: true });
      await setDoc(doc(db, "userChats", credential.user.uid), {}, { merge: true });
      navigate("/", { state: { notice: avatarUploadFailed ? "Your account is ready. Firebase Storage could not save the avatar, so your initials are shown instead." : "" } });
    } catch (registrationError) {
      console.error("Registration failed:", registrationError);
      if (registrationError.code === "auth/invalid-credential" || registrationError.code === "auth/wrong-password" || registrationError.code === "auth/user-not-found") {
        setErr("This email already has an account. Sign in with its password, or use password reset if needed.");
      } else if (registrationError.code === "auth/email-already-in-use") {
        setErr("This email already has an account. Please sign in.");
      } else if (registrationError.code === "storage/quota-exceeded") {
        setErr("Firebase Storage is over quota. Try again later or continue without an avatar.");
      } else {
        setErr("Registration could not be completed. Please check your details and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="formContainer">
      <div className="formWrapper">
        <span className="logo">Pentabyte Chat</span>
        <span className="title">Register</span>
        <form onSubmit={handleSubmit}>
          <input required type="text" placeholder="display name" />
          <input required type="email" placeholder="email" />
          <input required type="password" placeholder="password" />
          <input accept="image/*" style={{ display: "none" }} type="file" id="file" onChange={(e) => setAvatarFile(e.target.files?.[0] || null)} />
          <label htmlFor="file" className={`avatarPicker ${avatarPreview ? "hasPreview" : ""}`}>
            {avatarPreview ? <img className="avatarPreview" src={avatarPreview} alt="Selected avatar preview" /> : <img src={Add} alt="" />}
            <span>{avatarFile ? avatarFile.name : "Add an avatar"}</span>
          </label>
          <button disabled={loading}>Sign up</button>
          {loading && "Creating your account…"}
          {err && <span role="alert">{err}</span>}
        </form>
        <p>
          You do have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
