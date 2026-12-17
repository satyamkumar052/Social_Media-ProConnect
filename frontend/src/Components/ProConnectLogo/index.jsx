import Link from "next/link";
import styles from "./styles.module.css";

export default function ProConnectLogo({ href = "/" }) {
  return (
    <Link href={href} className={styles.brand} aria-label="ProConnect">
      <svg aria-hidden="true" viewBox="0 0 56 48" fill="none" strokeWidth="6">
        <path d="M4 48V4h16a15 15 0 1 1 0 30H4" stroke="#009ead" />
        <path d="M52 12a19 19 0 1 0 0 23" stroke="#ffa515" />
        <path d="M21 4a15 15 0 0 1 14 15" stroke="#009ead" />
      </svg>
      <span>ProConnect</span>
    </Link>
  );
}
