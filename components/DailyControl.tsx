
import React, { useState, useMemo } from 'react';
import { Calendar, Filter, ArrowUpCircle, ArrowDownCircle, Search } from 'lucide-react';
import { Transaction } from '../types';

interface DailyControlProps {
  transactions: Transaction[];
}

const DailyControl: React.FC<DailyControlProps> = ({ transactions }) => {
  const [filter, setFilter] = useState<'day' | 'week' | 'month' | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredTransactions = useMemo(() => {
    const now = new Date();
    let data = transactions;

    // Time Filter
    if (filter === 'day') {
      data = data.filter(t => new Date(t.date).toDateString() === now.toDateString());
    } else if (filter === 'week') {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(now.getDate() - 7);
      data = data.filter(t => new Date(t.date) >= oneWeekAgo);
    } else if (filter === 'month') {
      data = data.filter(t => {
        const d = new Date(t.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      });
    }

    // Search Filter
    if (searchTerm) {
      data = data.filter(t => t.description.toLowerCase().includes(searchTerm.toLowerCase()));
    }

    // Sort by newest
    return data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, filter, searchTerm]);

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 text-white animate-fade-in">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold flex items-center gap-2">
            <span className="w-3 h-8 bg-spain-yellow inline-block rounded-sm"></span>
            Extrato Financeiro
          </h2>
          <p className="text-gray-400 text-sm ml-5">Histórico completo de movimentações</p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 bg-[#1a1a1a] p-1 rounded-xl border border-gray-800">
          {(['day', 'week', 'month', 'all'] as const).map((f) => (
             <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-lg text-sm font-bold capitalize transition-colors ${
                  filter === f 
                  ? 'bg-spain-yellow text-black' 
                  : 'text-gray-400 hover:text-white'
                }`}
             >
                {f === 'day' ? 'Dia' : f === 'week' ? 'Semana' : f === 'month' ? 'Mês' : 'Tudo'}
             </button>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-[#1a1a1a] p-4 rounded-xl border border-gray-800 flex items-center gap-3">
        <Search className="text-gray-500" />
        <input 
          type="text" 
          placeholder="Buscar transação..." 
          className="bg-transparent w-full text-white outline-none"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Transaction List */}
      <div className="bg-[#1a1a1a] rounded-2xl shadow-xl border border-gray-800 overflow-hidden min-h-[500px]">
        {filteredTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
             <Calendar size={48} className="mb-4 opacity-50"/>
             <p>Nenhuma movimentação encontrada neste período.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-800">
             {filteredTransactions.map((t) => (
               <div key={t.id} className="p-4 flex items-center justify-between hover:bg-[#222] transition-colors">
                  <div className="flex items-center gap-4">
                     <div className={`p-3 rounded-full ${t.type === 'income' ? 'bg-green-900/20 text-green-500' : 'bg-red-900/20 text-red-500'}`}>
                        {t.type === 'income' ? <ArrowUpCircle size={24} /> : <ArrowDownCircle size={24} />}
                     </div>
                     <div>
                        <p className="font-bold text-white text-lg">{t.description}</p>
                        <p className="text-sm text-gray-500">{new Date(t.date).toLocaleDateString()} às {new Date(t.date).toLocaleTimeString()}</p>
                     </div>
                  </div>
                  <div className={`text-xl font-bold ${t.type === 'income' ? 'text-green-500' : 'text-red-500'}`}>
                    {t.type === 'income' ? '+' : '-'} R$ {t.amount.toFixed(2)}
                  </div>
               </div>
             ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DailyControl;
