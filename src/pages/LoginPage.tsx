import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TreePine, Mail, Lock, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });
  
  const { login, isLoading, error } = useAuthStore();
  const navigate = useNavigate();

  const emailError = touched.email && !email;
  const passwordError = touched.password && !password;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, password: true });

    if (!email || !password) return;

    const success = await login(email, password);
    if (success) {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/30 flex items-center justify-center p-4">
      <div className="w-full max-w-md animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-primary mx-auto mb-4 flex items-center justify-center shadow-lg">
            <TreePine className="w-9 h-9 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">TAxTA CRM</h1>
          <p className="text-muted-foreground mt-2">Yog'och savdosi boshqaruv tizimi</p>
        </div>

        {/* Login Card */}
        <div className="bg-card rounded-2xl shadow-card border border-border p-8">
          <h2 className="text-xl font-semibold text-foreground mb-6">Tizimga kirish</h2>
          
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Login */}
            <div className="space-y-2">
              <Label htmlFor="email">Login</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="email"
                  type="text"
                  placeholder="Login kiriting"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                  className={cn(
                    "pl-10",
                    emailError && "input-error border-destructive"
                  )}
                  disabled={isLoading}
                />
              </div>
              {emailError && (
                <p className="text-xs text-destructive">Login kiritilishi shart</p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label htmlFor="password">Parol</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  className={cn(
                    "pl-10",
                    passwordError && "input-error border-destructive"
                  )}
                  disabled={isLoading}
                />
              </div>
              {passwordError && (
                <p className="text-xs text-destructive">Parol kiritilishi shart</p>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-lg">
                ❌ {error}
              </div>
            )}

            {/* Submit */}
            <Button
              type="submit"
              className="w-full h-11"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Kirish...
                </>
              ) : (
                'Kirish'
              )}
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-muted-foreground mt-6">
          © 2024 TAxTA CRM. Barcha huquqlar himoyalangan.
        </p>
      </div>
    </div>
  );
}
