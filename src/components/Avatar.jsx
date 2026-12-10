import { useEffect, useState } from "react";

const Avatar = ({ src, name = "User", className = "" }) => {
  const [failed, setFailed] = useState(!src);

  useEffect(() => {
    setFailed(!src);
  }, [src]);

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "?";

  return (
    <span className={`avatar ${className}`} role="img" aria-label={`${name} avatar`}>
      {!failed && src ? (
        <img src={src} alt={name ? `${name} avatar` : "User avatar"} onError={() => setFailed(true)} />
      ) : (
        <span className="avatarInitials" aria-hidden="true">{initials}</span>
      )}
    </span>
  );
};

export default Avatar;
