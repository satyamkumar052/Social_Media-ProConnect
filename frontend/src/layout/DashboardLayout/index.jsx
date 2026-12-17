import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import Avatar from "@/Components/Avatar";
import { setTokenIsThere } from "@/config/redux/reducer/authReducer";
import styles from "./index.module.css";

const links = [
  { href: "/dashboard", label: "Home", path: "M3 10 12 2l9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" },
  { href: "/discover", label: "Discover", path: "M17.5 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 6 6" },
  { href: "/messages", label: "Messages", path: "M5 4h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H9l-6 3v-4a3 3 0 0 1-1-2V7a3 3 0 0 1 3-3Zm2 6h10M7 14h6" },
  { href: "/my_connections", label: "My Connections", path: "M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM1 21a7 6 0 0 1 14 0M16 4a4 4 0 0 1 0 8m1 3a6 6 0 0 1 6 6" },
];

export default function DashboardLayout({ children }) {
  const { all_users, all_profiles_fetched } = useSelector((state) => state.auth);
  const router = useRouter();
  const dispatch = useDispatch();

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.replace("/login");
      return;
    }
    dispatch(setTokenIsThere());
  }, [dispatch, router]);

  return (
    <div className={styles.shell}>
      <div className={`${styles.layout} ${router.pathname === "/messages" ? styles.messaging : ""}`}>
        <nav className={styles.sidebar} aria-label="Main">
          {links.map(({ href, label, path }) => (
            <Link key={href} href={href} aria-current={router.pathname === href ? "page" : undefined}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
              {label}
            </Link>
          ))}
        </nav>

        <main className={styles.feed}>{children}</main>

        {router.pathname !== "/messages" && <aside className={styles.profiles}>
          <h2>Top profiles</h2>
          {all_profiles_fetched && all_users.slice(0, 5).map(({ _id, userId }) =>
            userId?.username && (
              <Link key={_id} href={`/view_profile/${encodeURIComponent(userId.username)}`} className={styles.person}>
                <Avatar user={userId} size={40} />
                <div>
                  <strong>{userId.name}</strong>
                  <span>@{userId.username}</span>
                </div>
              </Link>
            )
          )}
          <Link href="/discover" className={styles.more}>View all profiles <span aria-hidden="true">&rarr;</span></Link>
        </aside>}
      </div>
    </div>
  );
}
