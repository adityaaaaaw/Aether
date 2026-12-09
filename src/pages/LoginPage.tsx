import React, { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle, ShieldCheck } from 'lucide-react';
import { Logo } from '../components/brand/Logo';
import { useAuth } from '../context/useAuth';

const GoogleGLogo: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
    />
  </svg>
);

export const LoginPage: React.FC = () => {
  const {
    isAuthenticated,
    firebaseConfigured,
    evaluatorDemoAllowed,
    loading,
    error,
    signInWithGoogle,
    enterDemoMode,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = (location.state as { from?: string } | null)?.from || '/command';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const handleGoogleLogin = async () => {
    const ok = await signInWithGoogle();
    if (ok) {
      navigate(redirectTo, { replace: true });
    }
  };

  const handleDemoEnter = () => {
    enterDemoMode();
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col justify-between px-5 py-8 sm:px-8">
      <div className="max-w-[1200px] w-full mx-auto flex items-center justify-between">
        <Logo to="/" size="md" showTagline tone="light" />
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Overview
        </Link>
      </div>

      <div className="max-w-md w-full mx-auto my-10">
        <div className="p-8 sm:p-10 rounded-3xl aether-glass text-[#121417] space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tech uppercase tracking-wider text-[#1B4DFF] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              OPERATOR ACCESS
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#121417]">
              Sign in to AETHER
            </h1>
            <p className="text-sm text-[#525866] leading-relaxed">
              Authenticate with your Google account to access emergency logistics orchestration and
              incident dispatch controls.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[#FFF2EC] border border-[#FF5A1F]/35 text-xs text-[#C2410C] flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF5A1F]" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={!firebaseConfigured || loading}
              className="w-full h-12 px-5 rounded-full bg-white border border-[#747775]/45 text-[#1F1F1F] text-sm font-medium inline-flex items-center justify-center gap-3 shadow-xs hover:bg-[#F8FAFD] hover:border-[#121417]/50 transition-colors disabled:opacity-55 disabled:cursor-not-allowed"
            >
              <GoogleGLogo />
              <span>{loading ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </button>

            {!firebaseConfigured && (
              <p className="text-[11.5px] text-[#525866] text-center leading-relaxed">
                Firebase Google Sign-In is not configured in local <code>.env</code>. Add{' '}
                <code>VITE_FIREBASE_*</code> variables to enable live Google authentication.
              </p>
            )}
          </div>

          {evaluatorDemoAllowed && (
            <div className="pt-5 border-t border-[#E6E4DE]/70 space-y-2.5">
              <div className="text-[11px] font-mono-tech uppercase tracking-wider text-[#525866] text-center">
                LOCAL EVALUATION ACCESS
              </div>
              <button
                type="button"
                onClick={handleDemoEnter}
                className="w-full py-2.5 px-4 rounded-full bg-[#E5F0FF]/85 border border-[#1B4DFF]/30 text-[#1B4DFF] text-xs font-semibold hover:bg-[#1B4DFF] hover:text-white transition-colors"
              >
                Continue in Evaluator Demo Mode (Simulated)
              </button>
              <p className="text-[11px] text-[#525866] text-center">
                Local-only simulated session. Never bypasses production authentication.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="text-center text-xs text-white/60 font-mono-tech">
        AETHER · GOOGLE SIGN-IN ONLY · ZERO PASSWORDS STORED
      </div>
    </div>
  );
};
