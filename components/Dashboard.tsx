
import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  DollarSign, 
  AlertCircle, 
  CheckCircle, 
  BrainCircuit,
  AlertTriangle,
  Edit2,
  Calendar,
  X
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { User, Transaction, Bill } from '../types';

interface DashboardProps {
  user: User;
  transactions: Transaction[];
  bills: Bill[];
  onPayBill: (billId: string, amount: number) => void;
  goal: number;
  setGoal: (val: number) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, transactions, bills, onPayBill, goal, setGoal }) => {
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [tempGoal, setTempGoal] = useState(goal);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');

  // Calculate totals dynamically
  const totals = useMemo(() => {
    const revenue = transactions.filter(t => t.type === 'income').reduce((acc, curr) => acc + curr.amount, 0);
    const expenses = transactions.filter(t => t.type === 'expense').reduce((acc, curr) => acc + curr.amount, 0);
    const balance = revenue - expenses;
    const pendingBills = bills.filter(b => b.status !== 'paid').reduce((acc, curr) => acc + (curr.amount - curr.paidAmount), 0);
    const paidBills = bills.reduce((acc, curr) => acc + curr.paidAmount, 0); 

    return { revenue, expenses, balance, pendingBills, paidBills };
  }, [transactions, bills]);

  // Real Chart Data grouped by date
  const chartData = useMemo(() => {
    // 1. Group transactions by date
    const grouped: Record<string, { income: number; expense: number }> = {};
    
    // Get last 7 days keys initialized to 0
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(today.getDate() - i);
        const dateStr = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); // DD/MM
        grouped[dateStr] = { income: 0, expense: 0 };
    }

    // Populate with data
    transactions.forEach(t => {
        const date = new Date(t.date);
        const dateStr = date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        
        if (grouped[dateStr]) { // Only chart days within the initialized range or handle dynamic range
             if (t.type === 'income') grouped[dateStr].income += t.amount;
             else grouped[dateStr].expense += t.amount;
        }
    });

    // Convert to array
    return Object.keys(grouped).map(key => ({
        name: key,
        Entrada: grouped[key].income,
        Saída: grouped[key].expense,
        Saldo: grouped[key].income - grouped[key].expense
    }));

  }, [transactions]);

  const sortedBills = useMemo(() => {
    return [...bills]
        .filter(b => b.status !== 'paid')
        .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  }, [bills]);

  const handleSaveGoal = () => {
    setGoal(tempGoal);
    setIsEditingGoal(false);
  };

  const checkStatus = (bill: Bill) => {
      if (bill.status === 'paid') return 'Pago';
      const now = new Date();
      const due = new Date(bill.dueDate);
      // Reset hours for clean comparison
      now.setHours(0,0,0,0);
      due.setHours(0,0,0,0);

      if (due < now) return 'Atrasado';
      if (due.getTime() === now.getTime()) return 'Vence Hoje';
      return 'Pendente';
  };

  const handleConfirmPayment = () => {
      if (!selectedBill || !paymentAmount) return;
      const amount = parseFloat(paymentAmount);
      if (amount <= 0) return;
      
      onPayBill(selectedBill.id, amount);
      setSelectedBill(null);
      setPaymentAmount('');
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      
      {/* Overview Cards */}
      <div className="space-y-4">
        <div className="flex justify-between items-center text-white">
          <h2 className="text-2xl font-bold">Visão Geral</h2>
          
          <div className="flex items-center gap-4">
             {user.permissions.canSetGoals && (
                <div className="bg-[#1a1a1a] border border-gray-800 px-4 py-2 rounded-lg flex items-center gap-3">
                  <span className="text-xs text-gray-400 uppercase font-bold">Meta Semanal</span>
                  {isEditingGoal ? (
                    <div className="flex items-center gap-2">
                       <input 
                        type="number" 
                        className="w-24 bg-[#333] text-white px-2 py-1 rounded text-sm outline-none border border-spain-yellow"
                        value={tempGoal}
                        onChange={(e) => setTempGoal(Number(e.target.value))}
                       />
                       <button onClick={handleSaveGoal} className="text-green-500 font-bold text-xs">OK</button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-spain-yellow font-bold text-lg">R$ {goal.toFixed(2)}</span>
                      <button onClick={() => { setTempGoal(goal); setIsEditingGoal(true); }} className="text-gray-500 hover:text-white">
                        <Edit2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
             )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Saldo */}
          <div className="bg-[#111] text-white p-6 rounded-2xl shadow-lg relative overflow-hidden border-l-4 border-spain-yellow">
            <div className="relative z-10">
              <h3 className="text-spain-yellow text-xs font-bold uppercase tracking-wider mb-1">SALDO EM CAIXA</h3>
              <div className={`text-3xl font-bold mb-1 ${totals.balance < 0 ? 'text-red-500' : 'text-white'}`}>
                R$ {totals.balance.toFixed(2)}
              </div>
              <p className="text-gray-400 text-xs">Receitas - Despesas Pagas</p>
            </div>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 bg-spain-yellow text-black p-3 rounded-full">
              <TrendingUp size={24} />
            </div>
          </div>

          {/* Card 2: Receita Total */}
          <div className="bg-[#1a1a1a] p-6 rounded-2xl shadow-lg relative border-l-4 border-spain-red">
            <div>
              <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-1">RECEITA TOTAL</h3>
              <div className="text-3xl font-bold text-green-500 mb-1">R$ {totals.revenue.toFixed(2)}</div>
              <p className="text-gray-500 text-xs">Entradas confirmadas</p>
            </div>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 bg-[#333] text-green-500 p-3 rounded-full">
              <DollarSign size={24} />
            </div>
          </div>

           {/* Card 3: Contas a Pagar */}
           <div className="bg-[#1a1a1a] p-6 rounded-2xl shadow-lg relative border-l-4 border-spain-red">
            <div>
              <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-1">CONTAS A PAGAR</h3>
              <div className="text-3xl font-bold text-spain-yellow mb-1">R$ {totals.pendingBills.toFixed(2)}</div>
              <p className="text-gray-500 text-xs">Pendentes de pagamento</p>
            </div>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 bg-[#333] text-spain-yellow p-3 rounded-full">
              <AlertCircle size={24} />
            </div>
          </div>

          {/* Card 4: Despesas Pagas */}
          <div className="bg-[#1a1a1a] p-6 rounded-2xl shadow-lg relative border-l-4 border-spain-red">
            <div>
              <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-1">DESPESAS TOTAIS</h3>
              <div className="text-3xl font-bold text-gray-200 mb-1">R$ {totals.expenses.toFixed(2)}</div>
              <p className="text-gray-500 text-xs">Saídas do caixa</p>
            </div>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 bg-[#333] text-gray-200 p-3 rounded-full">
              <CheckCircle size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Fluxo Financeiro (Chart) */}
        <div className="lg:col-span-2 bg-[#1a1a1a] rounded-2xl p-6 shadow-lg min-h-[400px] flex flex-col border border-gray-800">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-gray-200 text-lg">Fluxo Financeiro (7 Dias)</h3>
            <button className="flex items-center gap-2 bg-[#000] text-spain-yellow text-xs font-bold px-4 py-2 rounded-lg hover:bg-gray-900 transition-colors border border-spain-yellow/20">
              <BrainCircuit size={16} />
              CONSULTAR IA
            </button>
          </div>
          
          <div className="flex-1 w-full h-full min-h-[300px]">
             <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorEntrada" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorSaida" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#666'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#666'}} />
                  <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#333" />
                  <Tooltip 
                    contentStyle={{backgroundColor: '#111', borderRadius: '8px', border: '1px solid #333', boxShadow: '0 4px 12px rgba(0,0,0,0.5)', color: '#fff'}} 
                    labelStyle={{color: '#fff'}}
                  />
                  <Area type="monotone" dataKey="Entrada" stroke="#22c55e" strokeWidth={2} fillOpacity={1} fill="url(#colorEntrada)" />
                  <Area type="monotone" dataKey="Saída" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorSaida)" />
                </AreaChart>
             </ResponsiveContainer>
          </div>
        </div>

        {/* Contas a Pagar (Functional) */}
        <div className="bg-[#1a1a1a] rounded-2xl p-6 shadow-lg h-full border border-gray-800 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
                 <AlertTriangle className="text-spain-yellow" size={20} />
                 <h3 className="font-bold text-gray-200 text-lg">Contas a Pagar</h3>
            </div>
            <span className="text-xs bg-[#222] px-2 py-1 rounded text-gray-400 border border-gray-700">{sortedBills.length} pendentes</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar pr-1 max-h-[400px]">
             {sortedBills.length === 0 ? (
                 <div className="flex flex-col items-center justify-center h-full text-center space-y-4 py-10 opacity-50">
                    <div className="bg-[#222] p-4 rounded-full border border-gray-700">
                        <CheckCircle size={32} className="text-green-500" />
                    </div>
                    <p className="text-gray-400 text-sm">Nenhuma conta pendente.</p>
                </div>
             ) : (
                 sortedBills.map(bill => {
                     const status = checkStatus(bill);
                     const remaining = bill.amount - bill.paidAmount;
                     const dayName = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'][new Date(bill.dueDate).getDay()];

                     return (
                         <div 
                             key={bill.id} 
                             onClick={() => { setSelectedBill(bill); setPaymentAmount(remaining.toString()); }}
                             className={`group p-4 rounded-xl border transition-all cursor-pointer hover:scale-[1.02] active:scale-95
                                ${status === 'Atrasado' ? 'bg-red-900/10 border-red-900/30 hover:border-red-500' : 'bg-[#222] border-gray-700 hover:border-spain-yellow'}
                             `}
                         >
                             <div className="flex justify-between items-start mb-2">
                                <h4 className="font-bold text-gray-200 group-hover:text-white">{bill.description}</h4>
                                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded
                                    ${status === 'Atrasado' ? 'bg-red-500 text-white' : 
                                      status === 'Vence Hoje' ? 'bg-spain-yellow text-black' : 'bg-gray-700 text-gray-300'}
                                `}>
                                    {status}
                                </span>
                             </div>
                             
                             <div className="flex justify-between items-end">
                                <div>
                                    <p className="text-xs text-gray-500 flex items-center gap-1">
                                        <Calendar size={10} />
                                        {new Date(bill.dueDate).toLocaleDateString()} ({dayName})
                                    </p>
                                    {bill.paidAmount > 0 && (
                                        <p className="text-xs text-green-500 mt-1">Pago: R$ {bill.paidAmount.toFixed(2)}</p>
                                    )}
                                </div>
                                <p className="text-lg font-bold text-spain-yellow">R$ {remaining.toFixed(2)}</p>
                             </div>
                         </div>
                     )
                 })
             )}
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {selectedBill && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm p-4">
              <div className="bg-[#1a1a1a] w-full max-w-sm p-6 rounded-2xl border border-spain-yellow shadow-2xl animate-fade-in relative">
                <div className="absolute top-0 left-0 w-full h-1 bg-spain-yellow rounded-t-2xl"></div>
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-white">Pagar Conta</h3>
                    <button onClick={() => setSelectedBill(null)} className="text-gray-500 hover:text-white"><X /></button>
                </div>

                <div className="mb-6 p-4 bg-[#222] rounded-xl border border-gray-700">
                    <p className="text-gray-400 text-sm mb-1">Descrição</p>
                    <p className="font-bold text-white text-lg">{selectedBill.description}</p>
                    <div className="flex justify-between mt-4 text-sm">
                        <span className="text-gray-500">Valor Total:</span>
                        <span className="text-gray-300">R$ {selectedBill.amount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Restante:</span>
                        <span className="text-spain-yellow font-bold">R$ {(selectedBill.amount - selectedBill.paidAmount).toFixed(2)}</span>
                    </div>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase block mb-2">Valor a Pagar Agora</label>
                        <input 
                            type="number" 
                            className="w-full p-4 bg-[#111] text-white text-2xl font-bold rounded-lg border border-gray-700 outline-none focus:border-green-500"
                            value={paymentAmount}
                            onChange={(e) => setPaymentAmount(e.target.value)}
                        />
                    </div>
                    <div className="flex gap-2">
                         <button 
                            onClick={() => setPaymentAmount((selectedBill.amount - selectedBill.paidAmount).toString())}
                            className="flex-1 py-2 bg-[#222] text-xs font-bold uppercase rounded border border-gray-700 hover:bg-[#333] text-gray-300"
                         >
                            Pagar Tudo
                         </button>
                    </div>

                    <button 
                        onClick={handleConfirmPayment}
                        className="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition-colors shadow-lg flex items-center justify-center gap-2"
                    >
                        <CheckCircle size={20} /> CONFIRMAR
                    </button>
                </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default Dashboard;
