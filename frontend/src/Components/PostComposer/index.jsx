import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Avatar from "@/Components/Avatar";
import { createPost, getAllPosts } from "@/config/redux/action/postAction";
import styles from "./styles.module.css";

const photoTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export default function PostComposer({ user }) {
  const dispatch = useDispatch();
  const picker = useRef(null);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState(null);
  const posting = useSelector((state) => Boolean(state.posts.pendingPost));
  const [error, setError] = useState("");

  useEffect(() => {
    if (photo) return () => URL.revokeObjectURL(photo.src);
  }, [photo]);

  function selectPhoto(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (!photoTypes.includes(file.type)) {
      setError("Choose a JPEG, PNG, WebP, GIF or AVIF photo.");
      return;
    }
    setError("");
    setPhoto({ file, src: URL.createObjectURL(file) });
  }

  async function publish(event) {
    event.preventDefault();
    if (posting || !text.trim()) return;
    setError("");
    const result = await dispatch(createPost({ file: photo?.file, body: text.trim() }));
    if (createPost.rejected.match(result)) {
      setError("Your post could not be published. Please try again.");
      return;
    }
    setText("");
    setPhoto(null);
    dispatch(getAllPosts());
  }

  return (
    <form className={styles.composer} onSubmit={publish} aria-label="Create a post" aria-busy={posting}>
      <div className={styles.author}>
        <Avatar user={user} size={48} />
        <div>
          <strong>{user.name}</strong>
          <span>@{user.username}</span>
        </div>
        <svg width="39" height="36" viewBox="0 0 39 36" aria-hidden="true">
          <path fill="#1236d6" d="M14 4Q15 19 28 20Q15 21 14 35Q13 21 0 20Q13 19 14 4Z" />
          <path fill="#ffa515" d="M30 0Q31 8 39 9Q31 10 30 18Q29 10 21 9Q29 8 30 0Z" />
        </svg>
      </div>
      <textarea
        aria-label="Post text"
        placeholder="What's on your mind?"
        rows={3}
        value={text}
        onChange={(event) => setText(event.target.value)}
        required
        disabled={posting}
      />
      {photo && (
        <div className={styles.preview}>
          <Image
            src={photo.src}
            alt="Selected photo preview"
            width={640}
            height={360}
            unoptimized
            onError={() => {
              setPhoto(null);
              setError("Could not open this photo. Choose another image.");
            }}
          />
          <button type="button" aria-label="Remove photo" disabled={posting}
            onClick={() => { setPhoto(null); setError(""); }}>
            &times;
          </button>
        </div>
      )}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <input ref={picker} type="file" accept={photoTypes.join(",")} hidden onChange={selectPhoto} />
        <button type="button" disabled={posting} onClick={() => picker.current.click()}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="4" />
            <circle cx="9" cy="9" r="2" />
            <path d="m4 18 4-4 3 3 5-6 5 5" />
          </svg>
          {photo ? "Change photo" : "Add photo"}
        </button>
        <button type="submit" disabled={posting || !text.trim()}>
          {posting ? "Posting..." : "Post"}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 12h18m-7-7 7 7-7 7" />
          </svg>
        </button>
      </div>
    </form>
  );
}
