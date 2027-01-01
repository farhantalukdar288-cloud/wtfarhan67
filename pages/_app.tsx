import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { AppProps } from 'next/app';
import '../styles/global.css';
import Snowfall from '../components/components/Snowfall';
import AmbientDetails from '../components/AmbientDetails';

const SITE_PASSWORD = '21112009';
const STORAGE_KEY = 'wtfarhan67-site-unlocked';

function SiteGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      setUnlocked(sessionStorage.getItem(STORAGE_KEY) === 'true');
    } catch {
      setUnlocked(false);
    }
    setReady(true);
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (password === SITE_PASSWORD) {
      try {
        sessionStorage.setItem(STORAGE_KEY, 'true');
      } catch {
        // The current page can still be unlocked if storage is unavailable.
      }
      setUnlocked(true);
      setError('');
    } else {
      setError('Incorrect password. Please try again.');
      setPassword('');
    }
  }

  if (!ready) return null;

  if (!unlocked) {
    return (
      <main className="site-lock">
        <div className="lock-card">
          <div className="lock-mark">F.</div>
          <p className="lock-eyebrow">PRIVATE ACCESS</p>
          <h1>SITE LOCKED</h1>
          <p className="lock-description">
            This website is temporarily private. Enter the password to continue.
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="site-password">PASSWORD</label>
            <input
              id="site-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
              required
            />
            {error && <p className="lock-error" role="alert">{error}</p>}
            <button type="submit">UNLOCK SITE</button>
          </form>
          <p className="lock-footer">TEMPORARY ACCESS RESTRICTION</p>
        </div>

        <style jsx>{`
          .site-lock {
            min-height: 100vh;
            min-height: 100dvh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            background: #080808;
            color: #f5f5f5;
            font-family: 'Roboto Condensed', Arial, sans-serif;
          }
          .lock-card {
            width: 100%;
            max-width: 390px;
            padding: 38px 28px;
            border: 1px solid #292929;
            background: #101010;
            text-align: center;
            box-shadow: 0 20px 70px rgba(0, 0, 0, .45);
          }
          .lock-mark {
            width: 54px;
            height: 54px;
            display: grid;
            place-items: center;
            margin: 0 auto 25px;
            border: 1px solid #ff2d36;
            color: #ff2d36;
            font-size: 27px;
            font-weight: 900;
          }
          .lock-eyebrow {
            margin: 0 0 10px;
            color: #ff2d36;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 4px;
          }
          h1 {
            margin: 0;
            font-family: 'Bebas Neue', Impact, sans-serif;
            font-size: clamp(42px, 12vw, 58px);
            line-height: 1;
            letter-spacing: 2px;
          }
          .lock-description {
            margin: 16px 0 28px;
            color: #999;
            font-size: 14px;
            line-height: 1.6;
          }
          form {
            display: flex;
            flex-direction: column;
            text-align: left;
          }
          label {
            margin-bottom: 9px;
            color: #bdbdbd;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 2px;
          }
          input {
            width: 100%;
            box-sizing: border-box;
            padding: 14px 15px;
            border: 1px solid #333;
            border-radius: 0;
            outline: none;
            background: #080808;
            color: #fff;
            font: inherit;
          }
          input:focus {
            border-color: #ff2d36;
          }
          button {
            margin-top: 14px;
            padding: 14px;
            border: 0;
            background: #ff2d36;
            color: #fff;
            font: inherit;
            font-size: 12px;
            font-weight: 800;
            letter-spacing: 2px;
            cursor: pointer;
          }
          button:hover {
            background: #df2029;
          }
          .lock-error {
            margin: 10px 0 0;
            color: #ff5961;
            font-size: 12px;
          }
          .lock-footer {
            margin: 26px 0 0;
            color: #555;
            font-size: 9px;
            letter-spacing: 2px;
          }
        `}</style>
      </main>
    );
  }

  return <>{children}</>;
}

export default function App({ Component, pageProps }: AppProps) {
  return (
    <SiteGate>
      <Component {...pageProps} />
      <Snowfall />
      <AmbientDetails />
    </SiteGate>
  );
}
