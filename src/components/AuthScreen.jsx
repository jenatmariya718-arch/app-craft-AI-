import React, { useState } from 'react';
import { KeyRound, LogIn, Sparkles, UserPlus } from 'lucide-react';
import { translate } from '../i18n';

const DEMO_ACCOUNTS = [
  { email: 'owner@appcraft.local', password: 'owner123', name: 'Business Owner', role: 'owner', businessId: 'demo-business' },
  { email: 'staff@appcraft.local', password: 'staff123', name: 'Counter Staff', role: 'staff', businessId: 'demo-business' }
];

const readAccounts = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('appcraft-accounts') || 'null');
    return saved?.length ? saved : DEMO_ACCOUNTS;
  } catch {
    return DEMO_ACCOUNTS;
  }
};

export default function AuthScreen({ onAuthenticated, language = 'en', onLanguageChange }) {
  const t = key => translate(language, key);
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState(() => localStorage.getItem('appcraft-remembered-email') || '');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [rememberEmail, setRememberEmail] = useState(() => Boolean(localStorage.getItem('appcraft-remembered-email')));

  const submit = (event) => {
    event.preventDefault();
    setError('');
    const normalizedEmail = email.trim().toLowerCase();
    const accounts = readAccounts();

    if (mode === 'forgot') {
      if (!normalizedEmail || !newPassword) {
        setError('Enter your email and a new password.');
        return;
      }
      if (newPassword.length < 6) {
        setError('Your new password must be at least 6 characters.');
        return;
      }
      const accountIndex = accounts.findIndex(account => account.email.toLowerCase() === normalizedEmail);
      if (accountIndex === -1) {
        setError('No AppCraft account was found for this email.');
        return;
      }
      const updatedAccounts = accounts.map((account, index) => (
        index === accountIndex ? { ...account, password: newPassword } : account
      ));
      localStorage.setItem('appcraft-accounts', JSON.stringify(updatedAccounts));
      setPassword('');
      setNewPassword('');
      setMode('login');
      setError('Password updated. You can sign in now.');
      return;
    }

    if (mode === 'register') {
      if (!name.trim() || !normalizedEmail || !password) {
        setError('Enter your name, email, and password.');
        return;
      }
      if (accounts.some(account => account.email.toLowerCase() === normalizedEmail)) {
        setError('An account with this email already exists.');
        return;
      }
      const account = { email: normalizedEmail, password, name: name.trim(), role: 'owner', businessId: `business-${normalizedEmail}` };
      localStorage.setItem('appcraft-accounts', JSON.stringify([...accounts, account]));
      onAuthenticated(account);
      return;
    }

    const account = accounts.find(item => item.email.toLowerCase() === normalizedEmail && item.password === password);
    if (!account) {
      setError('Email or password is incorrect.');
      return;
    }
    if (rememberEmail) {
      localStorage.setItem('appcraft-remembered-email', normalizedEmail);
    } else {
      localStorage.removeItem('appcraft-remembered-email');
    }
    onAuthenticated(account);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-8">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-800 bg-white shadow-2xl">
        <div className="bg-gradient-to-br from-indigo-700 to-slate-900 px-6 py-8 text-white">
          <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15"><Sparkles className="h-5 w-5" /></div><div><h1 className="text-lg font-black">AppCraft</h1><p className="text-xs text-indigo-200">{t('yourBusinessApp')}</p></div></div><div className="flex"><button type="button" onClick={() => onLanguageChange?.('en')} className={`rounded-l-lg border px-2 py-1 text-[10px] font-bold ${language === 'en' ? 'border-white bg-white text-indigo-700' : 'border-white/30 text-white'}`}>EN</button><button type="button" onClick={() => onLanguageChange?.('ta')} className={`-ml-px rounded-r-lg border px-2 py-1 text-[10px] font-bold ${language === 'ta' ? 'border-white bg-white text-indigo-700' : 'border-white/30 text-white'}`}>தமிழ்</button></div></div>
          <h2 className="mt-8 text-2xl font-black">{mode === 'login' ? t('welcomeBack') : mode === 'forgot' ? t('resetPassword') : t('createAccount')}</h2>
          <p className="mt-1 text-xs text-slate-300">{mode === 'login' ? t('signInHint') : mode === 'forgot' ? t('resetHint') : t('createHint')}</p>
        </div>

        <form onSubmit={submit} autoComplete="on" className="space-y-3 p-6">
          {mode === 'register' && <input required autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder={t('fullName')} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500" />}
          <input type="email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder={t('emailAddress')} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500" />
          {mode !== 'forgot' && <input type="password" required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={event => setPassword(event.target.value)} placeholder={t('password')} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500" />}
          {mode === 'forgot' && <input type="password" required autoComplete="new-password" value={newPassword} onChange={event => setNewPassword(event.target.value)} placeholder={t('newPassword')} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500" />}
          {mode === 'login' && <label className="flex items-center gap-2 text-xs text-slate-500"><input type="checkbox" checked={rememberEmail} onChange={event => setRememberEmail(event.target.checked)} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" /> {t('rememberEmail')}</label>}
          {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
          <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-700">{mode === 'login' ? <LogIn className="h-4 w-4" /> : mode === 'forgot' ? <KeyRound className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}{language === 'ta' ? (mode === 'login' ? 'உள்நுழையவும்' : mode === 'forgot' ? 'கடவுச்சொல்லை மாற்றவும்' : 'கணக்கை உருவாக்கவும்') : (mode === 'login' ? 'Sign in' : mode === 'forgot' ? 'Update password' : 'Create account')}</button>
          {mode === 'login' && <button type="button" onClick={() => { setMode('forgot'); setError(''); setPassword(''); }} className="w-full text-xs font-semibold text-indigo-600 hover:underline">{t('forgotPassword')}</button>}
        </form>

        <div className="border-t border-slate-100 px-6 py-4">
          <div className="flex items-center justify-between text-xs"><span className="text-slate-500">{mode === 'login' ? t('needAccount') : t('alreadyRegistered')}</span><button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setNewPassword(''); }} className="font-bold text-indigo-600 hover:underline">{language === 'ta' ? (mode === 'login' ? 'கணக்கை உருவாக்கவும்' : 'உள்நுழையவும்') : (mode === 'login' ? 'Create account' : 'Sign in')}</button></div>
        </div>
      </div>
    </div>
  );
}
