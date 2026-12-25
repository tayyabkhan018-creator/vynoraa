import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

const SCRIPT_URL = 'https://accounts.google.com/gsi/client';
let scriptPromise;

function loadGoogleScript() {
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        scriptPromise = undefined;
        reject(new Error('Google sign in could not load.'));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

/**
 * Google's own button, followed by an "or" divider.
 * onResult receives { user } once signed in, or { next: 'profile' | 'password', email, name, credential }.
 */
export default function GoogleSignIn({ onResult, onError, divider }) {
  const { loginWithGoogle } = useAuth();
  const buttonRef = useRef(null);
  const [status, setStatus] = useState('loading');

  // Google keeps the first callback it is given, so route it through a ref to the latest props
  const handleCredential = useRef(null);
  useEffect(() => {
    handleCredential.current = async ({ credential }) => {
      try {
        onResult({ ...(await loginWithGoogle(credential)), credential });
      } catch (err) {
        onError(err.status ? err.message : 'Could not reach the server. Check your connection and try again.');
      }
    };
  });

  useEffect(() => {
    let ignore = false;

    async function showButton() {
      try {
        const res = await api.get('/auth/google');
        if (ignore) return;
        if (!res.data.client_id) {
          setStatus('not-configured');
          return;
        }
        await loadGoogleScript();
        if (ignore || !buttonRef.current) return;
        window.google.accounts.id.initialize({
          client_id: res.data.client_id,
          callback: (response) => handleCredential.current(response),
        });
        window.google.accounts.id.renderButton(buttonRef.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          width: Math.min(400, buttonRef.current.offsetWidth),
        });
        setStatus('ready');
      } catch {
        if (!ignore) setStatus('error');
      }
    }

    showButton();
    return () => {
      ignore = true;
    };
  }, []);

  // Google sign in stays hidden until GOOGLE_CLIENT_ID is set in server/.env
  if (status === 'not-configured') return null;

  return (
    <div className="mb-6">
      <div ref={buttonRef} className={`min-h-11 flex justify-center ${status === 'loading' || status === 'ready' ? '' : 'hidden'}`} />
      {status === 'loading' && <p className="-mt-11 h-11 flex items-center justify-center text-base">Loading Google sign in...</p>}
      {status === 'error' && (
        <p className="text-base">Google sign in couldn't load. Refresh the page, or use your email instead.</p>
      )}
      <p className="mt-6 flex items-center gap-3 text-base">
        <span className="h-px flex-1 bg-[#d5d2e0]" />
        {divider}
        <span className="h-px flex-1 bg-[#d5d2e0]" />
      </p>
    </div>
  );
}
