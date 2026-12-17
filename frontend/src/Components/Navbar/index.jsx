import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import ProConnectLogo from "@/Components/ProConnectLogo";
import { getPendingConnectionRequests } from "@/config/redux/action/authAction";
import { reset } from "@/config/redux/reducer/authReducer";
import styles from "./styles.module.css";

export default function Navbar() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { pendingConnectionRequests, profileFetched, isTokenThere, LoggedIn } = useSelector((state) => state.auth);
  const count = pendingConnectionRequests?.length ?? 0;

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) dispatch(getPendingConnectionRequests({ token }));
  }, [dispatch]);

  function logout() {
    localStorage.removeItem("token");
    dispatch(reset());
    router.replace("/login");
  }

  return (
    <header className={styles.header}>
      <nav className={styles.navbar} aria-label="Account">
        <ProConnectLogo href="/dashboard" />
        {(profileFetched || isTokenThere || LoggedIn) && (
          <div className={styles.links}>
            <Link href="/my_connections" title="Requests" aria-label={count ? `Requests (${count})` : "Requests"}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="9" cy="8" r="4" />
                <path d="M2 21v-2a6 6 0 0 1 6-5h2a6 6 0 0 1 6 5v2m3-14v6m-3-3h6" />
              </svg>
              <span>Requests</span>
              {count > 0 && <b>{count > 99 ? "99+" : count}</b>}
            </Link>
            <Link href="/profile" title="Profile" aria-label="Profile">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 7 0 0 1 16 0Z" />
              </svg>
              <span>Profile</span>
            </Link>
            <button type="button" onClick={logout} title="Log out" aria-label="Log out">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5m0-9h11m-5-5 5 5-5 5" />
              </svg>
              <span>Log out</span>
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}
