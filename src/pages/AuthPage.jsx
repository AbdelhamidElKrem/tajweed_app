import { useState } from 'react';
import { AlertTriangle, BookOpenCheck, Lock, Mail, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

function translateAuthError(msg) {
  const m = String(msg || '').toLowerCase();
  if (m.includes('email not confirmed')) {
    return 'البريد الإلكتروني غير مؤكَّد بعد — راجع بريدك أو فعّل الحساب من لوحة Supabase.';
  }
  if (m.includes('invalid login credentials')) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  }
  if (m.includes('user already registered')) {
    return 'هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول مباشرة.';
  }
  if (m.includes('password should be at least')) {
    return 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.';
  }
  return msg || 'حدث خطأ أثناء المصادقة.';
}

export default function AuthPage() {
  const { signIn, signUp, isSupabaseConfigured } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else {
        await signUp({ email, password, fullName });
        setMessage('تم إنشاء الحساب بنجاح. يمكنك الآن تسجيل الدخول (أو تأكيد بريدك الإلكتروني إذا كان مفعلاً).');
        setMode('login');
      }
    } catch (err) {
      setError(translateAuthError(err.message));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border-2 border-emerald-800/30 shadow-xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-950 text-gold-400 flex items-center justify-center border-2 border-gold-400/60 shadow">
            <BookOpenCheck className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-extrabold text-emerald-950">
            {mode === 'login' ? 'تسجيل الدخول إلى المنصة' : 'إنشاء حساب طالب جديد'}
          </h2>
          <p className="text-xs text-gray-600">
            منصة تعليم التجويد وتصحيح التلاوة برواية ورش عن نافع
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="bg-amber-50 border border-amber-400 text-amber-950 rounded-2xl p-3.5 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>إعداد Supabase مطلوب للاتصال بقاعدة البيانات</span>
            </div>
            <p className="text-amber-800 leading-relaxed">
              انسخ ملف <code className="bg-amber-100 px-1 rounded">.env.example</code> إلى{' '}
              <code className="bg-amber-100 px-1 rounded">.env</code> وأضف قيم{' '}
              <code className="bg-amber-100 px-1 rounded">VITE_SUPABASE_URL</code> و{' '}
              <code className="bg-amber-100 px-1 rounded">VITE_SUPABASE_ANON_KEY</code>.
            </p>
          </div>
        )}

        {error && (
          <div className="bg-rose-50 border border-rose-300 text-rose-800 rounded-xl p-3 text-xs font-medium">
            {error}
          </div>
        )}

        {message && (
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl p-3 text-xs font-medium">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                الاسم الكامل
              </label>
              <div className="relative">
                <UserPlus className="w-4 h-4 text-gray-400 absolute right-3 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثال: عبد الله الإدريسي"
                  className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-cream-300 bg-cream-50/50 text-sm focus:outline-none focus:border-emerald-800"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              البريد الإلكتروني
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute right-3 top-3" />
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-cream-300 bg-cream-50/50 text-sm text-left focus:outline-none focus:border-emerald-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              كلمة المرور
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute right-3 top-3" />
              <input
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-cream-300 bg-cream-50/50 text-sm text-left focus:outline-none focus:border-emerald-800"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !isSupabaseConfigured}
            className="w-full py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white font-bold text-sm shadow transition"
          >
            {submitting
              ? 'جارٍ المعالجة...'
              : mode === 'login'
                ? 'دخول إلى المنصة'
                : 'إنشاء الحساب'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-cream-200">
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login');
              setError('');
              setMessage('');
            }}
            className="text-xs font-bold text-emerald-800 hover:text-emerald-950 transition"
          >
            {mode === 'login'
              ? 'طالب جديد؟ أنشئ حسابك من هنا'
              : 'لديك حساب بالفعل؟ سجّل الدخول'}
          </button>
        </div>
      </div>
    </div>
  );
}
