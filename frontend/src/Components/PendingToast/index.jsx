import { useSelector } from "react-redux";
import styles from "./styles.module.css";

export default function PendingToast() {
  const post = useSelector((state) => state.posts.pendingPost);
  const profilePhoto = useSelector((state) => state.auth.uploadingPhoto);
  const deleting = useSelector((state) =>
    Object.values(state.posts.deleteStatus).filter(status => status === "pending").length
  );

  return (
    <div className={styles.stack} role="status" aria-atomic="true">
      {post && (
        <p>{post === "photo" ? "Uploading photo and publishing post…" : "Publishing post…"}</p>
      )}
      {profilePhoto && <p>Uploading profile photo…</p>}
      {deleting > 0 && <p>{deleting === 1 ? "Deleting post…" : `Deleting ${deleting} posts…`}</p>}
    </div>
  );
}
