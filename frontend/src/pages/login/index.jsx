import Head from "next/head";
import Image from "next/image";
import ProConnectLogo from "@/Components/ProConnectLogo";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { loginUser, registerUser } from "@/config/redux/action/authAction";
import styles from "./style.module.css";

const MIN_PASSWORD_LENGTH = 6;

function AccountHeader() {
  return (
    <header className={styles.header}>
      <ProConnectLogo />
    </header>
  );
}

function PasswordField({ signingIn }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={styles.field}>
      <label htmlFor="password">Password</label>
      <div className={styles.password}>
        <input
          id="password"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={signingIn ? "current-password" : "new-password"}
          minLength={signingIn ? undefined : MIN_PASSWORD_LENGTH}
          aria-describedby={signingIn ? undefined : "password-hint"}
          required
          onInput={(event) => event.currentTarget.setCustomValidity("")}
        />
        <button
          type="button"
          className={styles.eye}
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible(!visible)}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="m3 3 18 18" />}
          </svg>
        </button>
      </div>
      {!signingIn && <small id="password-hint">At least {MIN_PASSWORD_LENGTH} characters</small>}
    </div>
  );
}

export default function Login() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { LoggedIn, isLoading } = useSelector((state) => state.auth);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState(false);

  useEffect(() => {
    if (LoggedIn) router.replace("/dashboard");
  }, [LoggedIn, router]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isLoading) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setError("");
    setRegistered(false);

    // Native minlength counts UTF-16 units. Count Unicode code points like the API.
    if (!signingIn && Array.from(values.password).length < MIN_PASSWORD_LENGTH) {
      const password = form.elements.namedItem("password");
      password.setCustomValidity(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
      password.reportValidity();
      return;
    }

    const action = signingIn ? loginUser : registerUser;
    const result = await dispatch(action(values));
    if (action.rejected.match(result)) {
      const message = result.payload?.message;
      setError(typeof message === "string" ? message : "Something went wrong. Please try again.");
    } else if (!signingIn) {
      setRegistered(true);
      setSigningIn(true);
    }
  }

  const submitLabel = signingIn ? "Sign in" : "Create account";

  return (
    <div className={styles.page}>
      <Head><title>{submitLabel} | ProConnect</title></Head>
      <AccountHeader />
      <main className={styles.main}>
        <section className={styles.panel}>
          <h1>{signingIn ? <>Welcome <em>back</em></> : <>Create your <em>account</em></>}</h1>
          <form onSubmit={handleSubmit}>
            <fieldset className={styles.fields} disabled={isLoading}>
              {!signingIn && (
                <div className={styles.names}>
                  <label className={styles.field}>
                    Name
                    <input name="name" autoComplete="name" required pattern=".*\S.*" />
                  </label>
                  <label className={styles.field}>
                    Username
                    <input name="username" autoComplete="username" required pattern=".*\S.*" />
                  </label>
                </div>
              )}
              <label className={styles.field}>
                Email address
                <input name="email" type="email" autoComplete="email" required />
              </label>
              <PasswordField key={signingIn ? "login" : "register"} signingIn={signingIn} />
            </fieldset>
            {error && <p className={styles.error} role="alert">{error}</p>}
            {registered && <p className={styles.success} role="status">Account created. Sign in to continue.</p>}
            <button className={styles.submit} type="submit" disabled={isLoading}>
              {isLoading ? "Please wait..." : submitLabel}
              <svg aria-hidden="true" width="1.15em" height="1.15em" viewBox="0 0 24 24" fill="none">
                <path d="M2 12h19M13 4l8 8-8 8" stroke="currentColor" strokeWidth="2.2" />
              </svg>
            </button>
          </form>
          <p className={styles.switch}>
            {signingIn ? "New to ProConnect?" : "Already have an account?"}{" "}
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setSigningIn(!signingIn);
                setError("");
                setRegistered(false);
              }}
            >
              {signingIn ? "Create account" : "Sign in"}
            </button>
          </p>
        </section>
        <Image
          className={styles.collage}
          src="/images/account-friends.webp"
          alt="Two friends looking at a camera over tea"
          width={1122}
          height={1402}
          preload
          unoptimized
        />
      </main>
    </div>
  );
}
