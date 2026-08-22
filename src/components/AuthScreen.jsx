import React, { useState } from 'react';
import { KeyRound, LogIn, Sparkles, UserPlus } from 'lucide-react';
import { translate } from '../i18n';
import { apiUrl } from '../utils/api';
import ThemeToggle from './ThemeToggle';

export default function AuthScreen({ onAuthenticated, language = 'en', onLanguageChange, theme = 'light', onToggleTheme }) {
  const t = key => translate(language, key);
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [rememberEmail, setRememberEmail] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [showSuccessFlash, setShowSuccessFlash] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSigningIn(true);
    const normalizedEmail = email.trim().toLowerCase();

    if (mode === 'forgot') {
      if (!normalizedEmail || !newPassword) {
        setError('Enter your email and a new password.');
        setIsSigningIn(false);
        return;
      }
      if (newPassword.length < 6) {
        setError('Your new password must be at least 6 characters.');
        setIsSigningIn(false);
        return;
      }
      const response = await fetch(apiUrl('/api/auth/reset-password'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: normalizedEmail, password: newPassword }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error || 'Password could not be updated.'); setIsSigningIn(false); return; }
      setPassword('');
      setNewPassword('');
      setMode('login');
      setError('Password updated. You can sign in now.');
      setIsSigningIn(false);
      return;
    }

    if (mode === 'register') {
      if (!name.trim() || !normalizedEmail || !password) {
        setError('Enter your name, email, and password.');
        setIsSigningIn(false);
        return;
      }
      const response = await fetch(apiUrl('/api/auth/register'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: normalizedEmail, password, name: name.trim() }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error || 'The account could not be created.'); setIsSigningIn(false); return; }
      setShowSuccessFlash(true);
      window.setTimeout(() => onAuthenticated(data.account), 450);
      return;
    }

    const response = await fetch(apiUrl('/api/auth/login'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: normalizedEmail, password }) });
    const data = await response.json();
    if (!response.ok) { setError(data.error || 'Email or password is incorrect.'); setIsSigningIn(false); return; }
    setShowSuccessFlash(true);
    window.setTimeout(() => onAuthenticated(data.account), 450);
  };

  return (
    <div className={`login-stage flex min-h-screen items-center justify-center px-4 py-8 animate-page-enter ${showSuccessFlash ? 'login-success-flash' : ''}`}>
      <div className="login-card w-full max-w-md overflow-hidden rounded-2xl border bg-white shadow-2xl motion-card">
        <div className="relative bg-gradient-to-br from-indigo-700 to-slate-900 px-6 py-8 text-white login-brand ambient-panel">
          <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 animate-pop-in"><Sparkles className="h-5 w-5 animate-pulse-slow" /></div><div><h1 className="text-lg font-black">AppCraft</h1><p className="text-xs text-indigo-200">{t('yourBusinessApp')}</p></div></div><div className="flex items-center gap-2"><div className="flex"><button type="button" onClick={() => onLanguageChange?.('en')} className={`rounded-l-lg border px-2 py-1 text-[10px] font-bold ${language === 'en' ? 'border-white bg-white text-indigo-700' : 'border-white/30 text-white'}`}>EN</button><button type="button" onClick={() => onLanguageChange?.('ta')} className={`-ml-px rounded-r-lg border px-2 py-1 text-[10px] font-bold ${language === 'ta' ? 'border-white bg-white text-indigo-700' : 'border-white/30 text-white'}`}>தமிழ்</button></div><ThemeToggle theme={theme} onToggle={onToggleTheme} /></div></div>
          <h2 className="mt-8 text-2xl font-black">{mode === 'login' ? t('welcomeBack') : mode === 'forgot' ? t('resetPassword') : t('createAccount')}</h2>
          <p className="mt-1 text-xs text-slate-300">{mode === 'login' ? t('signInHint') : mode === 'forgot' ? t('resetHint') : t('createHint')}</p>
        </div>

        <div className="rose-gold-line" />

        <form onSubmit={submit} autoComplete="on" className="space-y-3 p-6 stagger-children">
          {mode === 'register' && <input required autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder={t('fullName')} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500" />}
          <input type="email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder={t('emailAddress')} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500" />
          {mode !== 'forgot' && <input type="password" required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={event => setPassword(event.target.value)} placeholder={t('password')} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500" />}
          {mode === 'forgot' && <input type="password" required autoComplete="new-password" value={newPassword} onChange={event => setNewPassword(event.target.value)} placeholder={t('newPassword')} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500" />}
          {mode === 'login' && <label className="flex items-center gap-2 text-xs text-slate-500"><input type="checkbox" checked={rememberEmail} onChange={event => setRememberEmail(event.target.checked)} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" /> {t('rememberEmail')}</label>}
          {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 animate-shake">{error}</p>}
          <button disabled={isSigningIn} className="login-action motion-button shine-button flex w-full items-center justify-center gap-2 py-3 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-80">{isSigningIn && !showSuccessFlash ? <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> : mode === 'login' ? <LogIn className="h-4 w-4" /> : mode === 'forgot' ? <KeyRound className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}{language === 'ta' ? (mode === 'login' ? 'உள்நுழையவும்' : mode === 'forgot' ? 'கடவுச்சொல்லை மாற்றவும்' : 'கணக்கை உருவாக்கவும்') : (mode === 'login' ? 'Sign in' : mode === 'forgot' ? 'Update password' : 'Create account')}</button>
          {mode === 'login' && <button type="button" onClick={() => { setMode('forgot'); setError(''); setPassword(''); }} className="w-full text-xs font-semibold text-indigo-600 hover:underline">{t('forgotPassword')}</button>}
        </form>

        <div className="border-t border-slate-100 px-6 py-4">
          <div className="flex items-center justify-between text-xs"><span className="text-slate-500">{mode === 'login' ? t('needAccount') : t('alreadyRegistered')}</span><button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setNewPassword(''); }} className="font-bold text-indigo-600 hover:underline">{language === 'ta' ? (mode === 'login' ? 'கணக்கை உருவாக்கவும்' : 'உள்நுழையவும்') : (mode === 'login' ? 'Create account' : 'Sign in')}</button></div>
        </div>
      </div>
    </div>
  );
}
