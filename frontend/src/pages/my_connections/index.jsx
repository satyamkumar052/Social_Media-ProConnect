import Link from "next/link";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AcceptConnection, getConnectionRequest, getMyConnectionsRequests } from "@/config/redux/action/authAction";
import Avatar from "@/Components/Avatar";
import DashboardLayout from "@/layout/DashboardLayout";
import UserLayout from "@/layout/UserLayout";
import styles from "./index.module.css";

function Person({ user, children }) {
  return (
    <div className={styles.userCard}>
      <Link className={styles.person} href={`/view_profile/${encodeURIComponent(user.username)}`}>
        <Avatar user={user} />
        <div className={styles.userInfo}>
          <strong>{user.name}</strong>
          <span>@{user.username}</span>
        </div>
      </Link>
      {children}
    </div>
  );
}

export default function MyConnectionsPage() {
  const dispatch = useDispatch();
  const { connectionRequest: incoming, connections: outgoing } = useSelector(state => state.auth);
  const [error, setError] = useState("");
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    Promise.all([
      dispatch(getMyConnectionsRequests({ token })).unwrap(),
      dispatch(getConnectionRequest({ token })).unwrap(),
    ]).catch(() => setError("Could not load all connections. Please refresh."));
  }, [dispatch]);

  const pending = incoming.filter(row => row.status_accepted === null && row.userId);
  const network = new Map();
  for (const row of incoming) {
    if (row.status_accepted && row.userId) network.set(row.userId._id, row.userId);
  }
  for (const row of outgoing) {
    if (row.status_accepted && row.connectionId) network.set(row.connectionId._id, row.connectionId);
  }

  async function accept(id) {
    setAccepting(true);
    setError("");
    const result = await dispatch(AcceptConnection({
      token: localStorage.getItem("token"), connectionId: id, action_type: "accept",
    }));
    if (AcceptConnection.rejected.match(result)) setError("Could not accept the request. Please refresh.");
    setAccepting(false);
  }

  return (
    <UserLayout>
      <DashboardLayout>
        <section className={styles.pageWrapper}>
          <h1>My Connections</h1>
          {error && <p role="alert">{error}</p>}
          <h2>Requests</h2>
          {!pending.length && <p>No pending requests.</p>}
          {pending.map(row => (
            <Person user={row.userId} key={row._id}>
              <button disabled={accepting} className={styles.connectedButton} onClick={() => accept(row._id)}>Accept</button>
            </Person>
          ))}
          <h2>My network</h2>
          {Array.from(network.values(), user => (
            <Person user={user} key={user._id}>
              <Link className={styles.connectedButton} href={`/messages?with=${user._id}`}>Message</Link>
            </Person>
          ))}
          {!network.size && <Link href="/discover" className={styles.connectedButton}>Discover people</Link>}
        </section>
      </DashboardLayout>
    </UserLayout>
  );
}
