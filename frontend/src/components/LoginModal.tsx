import { useState } from 'react';
import Waves from './Waves';
import { themeClasses } from '../utils/themeClasses';

interface LoginModalProps {
  onLogin: (userData: any, token: string) => void;
}

const LoginModal: React.FC<LoginModalProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Use the centralized API service from environment variable
      const apiUrl = import.meta.env.VITE_API_URL;
      console.log('🔧 LoginModal apiUrl:', apiUrl);
      const response = await fetch(`${apiUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        onLogin(data.user, data.token);
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      setError('Network error: Could not connect to backend');
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`fixed inset-0 flex items-center justify-center z-50 mobile-full-height mobile-safe-area bg-theme-app`}>
      {/* Animated Waves Background - Mobile Optimized */}
      <Waves
        lineColor="rgba(20, 184, 166, 0.4)"
        backgroundColor="transparent"
        waveSpeedX={0.02}
        waveSpeedY={0.01}
        waveAmpX={window.innerWidth <= 480 ? 25 : 40}
        waveAmpY={window.innerWidth <= 480 ? 15 : 20}
        friction={0.9}
        tension={0.01}
        maxCursorMove={window.innerWidth <= 480 ? 80 : 120}
        xGap={window.innerWidth <= 480 ? 8 : 12}
        yGap={window.innerWidth <= 480 ? 24 : 36}
      />

      {/* Login Form - Mobile Responsive */}
      <div className={`${themeClasses.card.elevated} backdrop-blur-sm p-4 sm:p-8 w-full max-w-md mx-4 sm:mx-0 relative z-10 border-white/20 mobile-portrait-card`}>
        <div className="text-center mb-6 sm:mb-8">
          <div className="mb-3 sm:mb-4">
            <img src="/final_logo.png" alt="Salix Logo" className="mx-auto h-16 w-auto max-w-16 sm:h-20 sm:max-w-20 object-contain drop-shadow-lg" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold mb-2 mobile-portrait-header">
            <span className={themeClasses.text.primary}>Salix </span>
            <span className={themeClasses.text.teal}>SOP</span>
          </h2>
          <h3 className={`text-base sm:text-lg font-medium ${themeClasses.text.secondary} mobile-portrait-text`}>SOP Documentation System</h3>
          <div className="mt-2 sm:mt-3 h-1 w-12 sm:w-16 bg-gradient-to-r from-teal-500 to-teal-600 rounded-full mx-auto"></div>
        </div>

        <form onSubmit={handleLogin} autoComplete="off">
          <div className="mb-3 sm:mb-4">
            <label htmlFor="email" className="block text-gray-700 text-sm font-bold mb-2 mobile-portrait-text">
              Email Address
            </label>
            <input
              type="email"
              id="email"
              className="w-full px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-200 bg-white/80 backdrop-blur-sm text-base mobile-portrait-text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="Enter your email address"
              autoComplete="off"
              autoFocus
            />
          </div>

          <div className="mb-4 sm:mb-6">
            <label htmlFor="password" className="block text-gray-700 text-sm font-bold mb-2 mobile-portrait-text">
              Password
            </label>
            <input
              type="password"
              id="password"
              className="w-full px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-200 bg-white/80 backdrop-blur-sm text-base mobile-portrait-text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter your password"
              autoComplete="new-password"
            />
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !email.trim() || !password.trim()}
            className="w-full bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 text-white font-bold py-2 sm:py-3 px-4 sm:px-6 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-opacity-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] shadow-lg mobile-portrait-button mobile-touch-target"
          >
            {loading ? (
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Signing In...
              </div>
            ) : (
              'Sign In'
            )}
          </button>
        </form>


      </div>
    </div>
  );
};

export default LoginModal;
