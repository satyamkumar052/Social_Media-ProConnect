import Image from "next/image";
import { useState } from "react";
import { BASE_URL } from "@/config";

export default function Avatar({ user, size = 44 }) {
  const [failed, setFailed] = useState(null);
  const file = user.profilePicture;
  return (
    <Image
      src={file && failed !== file ? `${BASE_URL}/${encodeURIComponent(file)}` : "/images/default.jpg"}
      onError={() => setFailed(file)}
      unoptimized
      width={size}
      height={size}
      style={{ borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
      alt=""
    />
  );
}
