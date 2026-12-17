import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import { useSelector } from "react-redux";
import Navbar from "@/Components/Navbar";
import ProConnectLogo from "@/Components/ProConnectLogo";
import styles from "@/styles/Home.module.css";

function Arrow() {
  return (
    <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none">
      <path d="M2 12h19M13 4l8 8-8 8" stroke="currentColor" strokeWidth="2.4" />
    </svg>
  );
}

function LandingHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <ProConnectLogo />
        <Link href="/login" className={styles.joinLink}>
          Join ProConnect <Arrow />
        </Link>
      </div>
    </header>
  );
}

export default function Home() {
  const signedIn = useSelector(({ auth }) => auth.profileFetched || auth.LoggedIn);

  return (
    <div className={styles.page}>
      <Head>
        <title>ProConnect | Real friends. Real stories.</title>
        <meta name="description" content="Connect with friends on ProConnect and share the everyday moments you'd tell your friends about." />
      </Head>

      {signedIn ? <Navbar /> : <LandingHeader />}

      <main className={styles.hero}>
        <div className={styles.content}>
          <div className={styles.copy}>
            <h1>
              Real friends. <em>Real stories.</em>
            </h1>
            <p>Share the everyday moments you&apos;d tell your friends about.</p>
            <Link href={signedIn ? "/dashboard" : "/login"} className={styles.button}>
              {signedIn ? "Go to feed" : "Join now"} <Arrow />
            </Link>
          </div>
          <Image
            className={styles.friends}
            src="/images/landing-friends.webp"
            width={1254}
            height={1254}
            alt="Three friends laughing together"
            preload
            unoptimized
          />
        </div>
      </main>
    </div>
  );
}
