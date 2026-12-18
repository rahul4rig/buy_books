import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../../services/storeApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Button } from '../../components/ui/Button.jsx';

export function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await authApi.forgotPassword({ email });
      setSent(true);
      showToast('Password reset link sent to your email.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-3xl border border-slate/10 bg-white p-8 shadow-sm space-y-5">
        <h1 className="font-editorial text-3xl text-slate text-center">Reset Password</h1>
        {sent ? (
          <p className="text-sm text-center text-slate-muted">
            Check your inbox for the password reset instructions.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Account Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" size="lg" loading={loading} className="w-full">
              Send Reset Link
            </Button>
          </form>
        )}
        <div className="text-center">
          <Link to="/login" className="text-xs font-semibold text-violet hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
