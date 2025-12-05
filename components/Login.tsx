
import React, { useState } from 'react';
import { Shield } from 'lucide-react';
import { User } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (username === 'playboy' && password === '123456') {
      onLogin({
        username: 'Playboy',
        role: 'admin',
        permissions: {
          canViewMediators: false,
          canAddUsers: true,
          canViewBudget: false,
          canSetGoals: true
        }
      });
    } else if (username === 'espanha' && password === 'ff') {
      onLogin({
        username: 'Espanha',
        role: 'manager',
        permissions: {
          canViewMediators: true,
          canAddUsers: false,
          canViewBudget: true,
          canSetGoals: false
        }
      });
    } else {
      setError('Credenciais inválidas');
    }
  };

  return (
    <div className="min-h-screen bg-[#111] flex flex-col items-center justify-center p-4">
      <div className="mb-8 flex flex-col items-center animate-fade-in">
        {/* Flag representation */}
        <div className="flex flex-col w-20 h-14 shadow-lg mb-4 border border-white/10">
            <div className="h-1/4 bg-[#AA151B] w-full"></div>
            <div className="h-2/4 bg-[#F1BF00] w-full flex items-center justify-center">
                 {/* Coat of arms simplified */}
                 <div className="w-4 h-4 rounded-full border border-black opacity-50"></div>
            </div>
            <div className="h-1/4 bg-[#AA151B] w-full"></div>
        </div>
        <h1 className="text-4xl font-bold text-white tracking-wider">ESPANHA</h1>
      </div>

      <div className="w-full max-w-md bg-[#1a1a1a] p-8 rounded-2xl shadow-2xl border-t-4 border-spain-yellow">
        <h2 className="text-2xl font-bold text-white mb-6 text-center">Acesso Restrito</h2>
        
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="text-xs font-bold text-gray-400 uppercase">Usuário</label>
            <input 
              type="text" 
              className="w-full mt-1 p-3 bg-[#111] text-white rounded-lg border border-gray-700 focus:border-spain-yellow outline-none transition-colors"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div>
            <label className="text-xs font-bold text-gray-400 uppercase">Senha</label>
            <input 
              type="password" 
              className="w-full mt-1 p-3 bg-[#111] text-white rounded-lg border border-gray-700 focus:border-spain-yellow outline-none transition-colors"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <div className="text-red-500 text-sm font-bold text-center">{error}</div>}

          <button className="w-full bg-spain-red text-white font-bold py-4 rounded-xl hover:bg-red-700 transition-all shadow-lg">
            ENTRAR
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
