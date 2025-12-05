
import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Calculator, Plus, Trash2 } from 'lucide-react';
import { BudgetCategory } from '../types';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AA151B'];

const BudgetCalculator: React.FC = () => {
  const [totalBudget, setTotalBudget] = useState<number>(0);
  const [fixedExpenses, setFixedExpenses] = useState<{id: string, name: string, value: number}[]>([
      { id: '1', name: 'Pagamento Staff (Quarta)', value: 0 },
      { id: '2', name: 'Manutenção (Sábado)', value: 0 }
  ]);
  const [categories, setCategories] = useState<BudgetCategory[]>([
      { id: '1', name: 'Evento', percentage: 20, value: 0 },
      { id: '2', name: 'Divulgação', percentage: 30, value: 0 },
      { id: '3', name: 'Influencer', percentage: 30, value: 0 },
      { id: '4', name: 'Sobras', percentage: 20, value: 0 },
  ]);

  const [netBudget, setNetBudget] = useState(0);

  useEffect(() => {
    const totalFixed = fixedExpenses.reduce((acc, curr) => acc + curr.value, 0);
    const available = Math.max(0, totalBudget - totalFixed);
    setNetBudget(available);

    setCategories(prev => prev.map(cat => ({
        ...cat,
        value: (available * cat.percentage) / 100
    })));
  }, [totalBudget, fixedExpenses]); // Recalculate when budget or fixed expenses change

  // Only update percentage distribution values when netBudget changes? No, already handled above.

  const handlePercentageChange = (id: string, newPercentage: number) => {
    setCategories(prev => {
        const others = prev.filter(p => p.id !== id);
        const updated = prev.map(p => p.id === id ? {...p, percentage: newPercentage} : p);
        return updated;
    });
  };

  const totalPercentage = categories.reduce((acc, curr) => acc + curr.percentage, 0);

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 text-white">
        <div className="flex justify-between items-center">
            <h2 className="text-3xl font-bold flex items-center gap-2">
                <span className="w-3 h-8 bg-spain-yellow inline-block rounded-sm"></span>
                Calculadora de Orçamento
            </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Input Section */}
            <div className="space-y-6">
                
                {/* Total Budget Input */}
                <div className="bg-[#1a1a1a] p-6 rounded-2xl border border-gray-800">
                    <label className="text-sm font-bold text-gray-400 uppercase">Orçamento Total da Semana</label>
                    <div className="mt-2 flex items-center bg-[#111] border border-gray-700 rounded-lg p-4">
                        <span className="text-gray-500 font-bold mr-2">R$</span>
                        <input 
                            type="number" 
                            className="bg-transparent outline-none text-2xl font-bold text-spain-yellow w-full"
                            placeholder="0,00"
                            value={totalBudget || ''}
                            onChange={(e) => setTotalBudget(Number(e.target.value))}
                        />
                    </div>
                </div>

                {/* Fixed Expenses */}
                <div className="bg-[#1a1a1a] p-6 rounded-2xl border border-gray-800">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-lg">Despesas Fixas</h3>
                        <button 
                            onClick={() => setFixedExpenses([...fixedExpenses, { id: Math.random().toString(), name: 'Nova', value: 0 }])}
                            className="text-xs bg-[#333] hover:bg-[#444] px-3 py-1 rounded-full"
                        >
                            + Adicionar
                        </button>
                    </div>
                    <div className="space-y-3">
                        {fixedExpenses.map(expense => (
                            <div key={expense.id} className="flex gap-2 items-center">
                                <input 
                                    type="text" 
                                    className="bg-[#111] text-sm text-gray-300 p-2 rounded border border-gray-700 flex-1"
                                    value={expense.name}
                                    onChange={(e) => setFixedExpenses(fixedExpenses.map(f => f.id === expense.id ? {...f, name: e.target.value} : f))}
                                />
                                <div className="relative w-32">
                                    <span className="absolute left-2 top-2 text-gray-500 text-xs">R$</span>
                                    <input 
                                        type="number" 
                                        className="bg-[#111] text-sm text-white pl-6 p-2 rounded border border-gray-700 w-full"
                                        value={expense.value || ''}
                                        onChange={(e) => setFixedExpenses(fixedExpenses.map(f => f.id === expense.id ? {...f, value: Number(e.target.value)} : f))}
                                    />
                                </div>
                                <button onClick={() => setFixedExpenses(fixedExpenses.filter(f => f.id !== expense.id))} className="text-red-500 hover:text-red-400">
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4 pt-4 border-t border-gray-800 flex justify-between text-sm">
                        <span className="text-gray-400">Total Fixo:</span>
                        <span className="text-red-500 font-bold">- R$ {fixedExpenses.reduce((a,b) => a + b.value, 0).toFixed(2)}</span>
                    </div>
                </div>

                {/* Categories */}
                <div className="bg-[#1a1a1a] p-6 rounded-2xl border border-gray-800">
                     <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-lg">Distribuição (%)</h3>
                        <span className={`text-sm font-bold ${totalPercentage === 100 ? 'text-green-500' : 'text-red-500'}`}>
                            Total: {totalPercentage}%
                        </span>
                    </div>
                    <div className="space-y-3">
                        {categories.map(cat => (
                            <div key={cat.id} className="flex items-center gap-4">
                                <span className="w-24 text-sm text-gray-300">{cat.name}</span>
                                <input 
                                    type="range" 
                                    min="0" max="100" 
                                    value={cat.percentage} 
                                    onChange={(e) => handlePercentageChange(cat.id, Number(e.target.value))}
                                    className="flex-1 accent-spain-yellow h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                                />
                                <span className="w-12 text-right font-bold text-spain-yellow">{cat.percentage}%</span>
                            </div>
                        ))}
                    </div>
                </div>

            </div>

            {/* Results Section */}
            <div className="bg-[#1a1a1a] p-8 rounded-2xl border border-gray-800 flex flex-col items-center justify-center relative">
                <div className="absolute top-6 left-6">
                    <p className="text-gray-400 text-sm uppercase font-bold">Orçamento Líquido</p>
                    <p className="text-3xl font-bold text-white">R$ {netBudget.toFixed(2)}</p>
                </div>

                <div className="w-full h-64 my-8">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={categories}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {categories.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                                ))}
                            </Pie>
                            <Tooltip 
                                contentStyle={{backgroundColor: '#111', borderColor: '#333', color: '#fff'}}
                                itemStyle={{color: '#fff'}}
                                formatter={(value: number) => `R$ ${value.toFixed(2)}`}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                <div className="w-full space-y-4">
                    {categories.map((cat, index) => (
                        <div key={cat.id} className="flex justify-between items-center p-3 rounded bg-[#111] border-l-4" style={{borderLeftColor: COLORS[index % COLORS.length]}}>
                            <span className="font-bold text-gray-300">{cat.name}</span>
                            <span className="font-bold text-xl text-white">R$ {cat.value.toFixed(2)}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    </div>
  );
};

export default BudgetCalculator;
