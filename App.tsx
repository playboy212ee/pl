
import React, { useState, useEffect, useCallback } from 'react';
import { ViewState, User, Transaction, Mediator, RecurringBillTemplate, Bill } from './types';
import Dashboard from './components/Dashboard';
import Mediators from './components/Mediators';
import DailyControl from './components/DailyControl';
import BudgetCalculator from './components/BudgetCalculator';
import Login from './components/Login';
import { LayoutDashboard, Users, Calculator, LogOut, X, Calendar, DollarSign, Clock, Repeat, Check } from 'lucide-react';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<ViewState>('dashboard');
  
  // --- STATE (Initially Empty, loaded on Login) ---
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [mediators, setMediators] = useState<Mediator[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [recurringTemplates, setRecurringTemplates] = useState<RecurringBillTemplate[]>([]);
  const [globalWeeklyFee, setGlobalWeeklyFee] = useState<number>(250);
  const [weeklyGoal, setWeeklyGoal] = useState<number>(0);

  // --- DATA ISOLATION & PERSISTENCE ---
  
  // Load data when User changes
  useEffect(() => {
    if (user) {
      const prefix = user.username;
      
      const load = <T,>(key: string, def: T): T => {
        const saved = localStorage.getItem(`${prefix}_${key}`);
        return saved ? JSON.parse(saved) : def;
      };

      setTransactions(load('transactions', []));
      setMediators(load('mediators', []));
      setBills(load('bills', []));
      setRecurringTemplates(load('recurringTemplates', []));
      setGlobalWeeklyFee(load('globalWeeklyFee', 250));
      setWeeklyGoal(load('weeklyGoal', 0));
    } else {
      // Clear state on logout
      setTransactions([]);
      setMediators([]);
      setBills([]);
      setRecurringTemplates([]);
      setGlobalWeeklyFee(250);
      setWeeklyGoal(0);
    }
  }, [user]);

  // Save data when State changes (Only if user exists)
  useEffect(() => { if (user) localStorage.setItem(`${user.username}_transactions`, JSON.stringify(transactions)); }, [transactions, user]);
  useEffect(() => { if (user) localStorage.setItem(`${user.username}_mediators`, JSON.stringify(mediators)); }, [mediators, user]);
  useEffect(() => { if (user) localStorage.setItem(`${user.username}_bills`, JSON.stringify(bills)); }, [bills, user]);
  useEffect(() => { if (user) localStorage.setItem(`${user.username}_recurringTemplates`, JSON.stringify(recurringTemplates)); }, [recurringTemplates, user]);
  useEffect(() => { if (user) localStorage.setItem(`${user.username}_globalWeeklyFee`, JSON.stringify(globalWeeklyFee)); }, [globalWeeklyFee, user]);
  useEffect(() => { if (user) localStorage.setItem(`${user.username}_weeklyGoal`, JSON.stringify(weeklyGoal)); }, [weeklyGoal, user]);

  // --- BILL GENERATOR ENGINE ---
  // Runs whenever recurringTemplates or bills change to ensure future bills exist
  useEffect(() => {
    if (!user || recurringTemplates.length === 0) return;

    let newBills: Bill[] = [];
    const today = new Date();
    
    // Look ahead 30 days
    for (let i = 0; i < 30; i++) {
        const futureDate = new Date();
        futureDate.setDate(today.getDate() + i);
        futureDate.setHours(12, 0, 0, 0); // Normalize time
        const dayOfWeek = futureDate.getDay(); // 0-6
        const dateStr = futureDate.toISOString().split('T')[0];

        recurringTemplates.forEach(template => {
            if (template.selectedDays.includes(dayOfWeek)) {
                // Check if bill already exists for this template on this date
                const exists = bills.some(b => 
                    b.templateId === template.id && 
                    b.dueDate.startsWith(dateStr)
                );
                
                // Also check if we just added it to newBills locally
                const existsLocally = newBills.some(b => 
                     b.templateId === template.id && 
                     b.dueDate.startsWith(dateStr)
                );

                if (!exists && !existsLocally) {
                    newBills.push({
                        id: Date.now().toString() + Math.random().toString(),
                        description: template.description,
                        amount: template.amount,
                        paidAmount: 0,
                        dueDate: futureDate.toISOString(),
                        status: 'pending',
                        templateId: template.id
                    });
                }
            }
        });
    }

    if (newBills.length > 0) {
        setBills(prev => [...prev, ...newBills]);
    }

  }, [recurringTemplates, user, bills.length]); // Depend on bills.length to avoid loops, but allow checking newly deleted ones if logic changes. simplified dependency.


  // --- MODALS STATE ---
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showIncomeModal, setShowIncomeModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);

  // Modal Inputs
  const [txAmount, setTxAmount] = useState('');
  const [txDesc, setTxDesc] = useState('');
  
  // Expense Specific
  const [expenseMode, setExpenseMode] = useState<'payNow' | 'schedule'>('payNow');
  const [billDueDate, setBillDueDate] = useState('');
  
  // Recurrence Inputs
  const [isRecurring, setIsRecurring] = useState(false);
  const [selectedWeekDays, setSelectedWeekDays] = useState<number[]>([]);

  // User Creation
  const [newUserName, setNewUserName] = useState('');
  const [newUserPass, setNewUserPass] = useState('');
  const [newUserHasMediator, setNewUserHasMediator] = useState(false);

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  const handleLogout = () => {
    setUser(null);
    setCurrentView('dashboard');
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    alert(`Usuário ${newUserName} criado com sucesso! (Simulação)`);
    setShowUserModal(false);
    setNewUserName('');
    setNewUserPass('');
  };

  const toggleWeekDay = (dayIndex: number) => {
    setSelectedWeekDays(prev => 
        prev.includes(dayIndex) 
        ? prev.filter(d => d !== dayIndex) 
        : [...prev, dayIndex]
    );
  };

  // --- ACTIONS ---

  const addTransaction = (type: 'income' | 'expense', amount: number, description: string) => {
      const newTx: Transaction = {
          id: Date.now().toString() + Math.random().toString(),
          type,
          amount,
          description,
          date: new Date().toISOString()
      };
      setTransactions(prev => [newTx, ...prev]);
  };

  const addBill = (amount: number, description: string, date: string) => {
    const newBill: Bill = {
      id: Date.now().toString(),
      amount,
      paidAmount: 0,
      description,
      dueDate: new Date(date + 'T12:00:00').toISOString(),
      status: 'pending'
    };
    setBills(prev => [...prev, newBill]);
  };

  const addRecurringTemplate = (amount: number, description: string, days: number[]) => {
      const newTemplate: RecurringBillTemplate = {
          id: Date.now().toString(),
          amount,
          description,
          selectedDays: days
      };
      setRecurringTemplates(prev => [...prev, newTemplate]);
      alert("Despesa fixa configurada! As contas serão geradas automaticamente.");
  };

  const handlePayBill = (billId: string, amountPaid: number) => {
    setBills(prev => prev.map(bill => {
      if (bill.id !== billId) return bill;
      
      const newPaid = bill.paidAmount + amountPaid;
      const isFullPayment = newPaid >= bill.amount;
      
      // Create transaction for this payment
      addTransaction('expense', amountPaid, `Pagamento: ${bill.description}`);

      return {
        ...bill,
        paidAmount: newPaid,
        status: isFullPayment ? 'paid' : 'partial'
      };
    }));
  };

  const handleTransactionSubmit = (e: React.FormEvent, type: 'income' | 'expense') => {
    e.preventDefault();
    if (!txAmount) return;

    const amountVal = parseFloat(txAmount);

    if (type === 'income') {
      addTransaction('income', amountVal, txDesc || 'Nova Receita');
      alert("Receita registrada!");
    } else {
      // Expense Logic
      if (expenseMode === 'payNow') {
        addTransaction('expense', amountVal, txDesc || 'Nova Despesa');
        alert("Despesa paga e registrada!");
      } else {
        // Schedule Bill Logic
        if (isRecurring) {
            if (selectedWeekDays.length === 0) {
                alert("Selecione pelo menos um dia da semana para repetir.");
                return;
            }
            addRecurringTemplate(amountVal, txDesc || 'Despesa Fixa', selectedWeekDays);
        } else {
            if (!billDueDate) {
                alert("Selecione uma data de vencimento.");
                return;
            }
            addBill(amountVal, txDesc || 'Despesa Agendada', billDueDate);
            alert("Despesa agendada nas Contas a Pagar!");
        }
      }
    }

    // Reset
    setTxAmount('');
    setTxDesc('');
    setBillDueDate('');
    setExpenseMode('payNow');
    setIsRecurring(false);
    setSelectedWeekDays([]);
    setShowIncomeModal(false);
    setShowExpenseModal(false);
  };

  const weekDays = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']; // Dom, Seg, Ter...

  return (
    <div className="min-h-screen bg-[#050505] pb-24 font-sans selection:bg-spain-yellow selection:text-black">
      
      {/* Top Header - Dark Theme */}
      <header className="bg-[#111] shadow-lg sticky top-0 z-40 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          
          {/* Logo Area */}
          <div className="flex items-center gap-3">
             <div className="flex flex-col w-8 h-6 rounded overflow-hidden">
                <div className="h-1/4 bg-[#AA151B]"></div>
                <div className="h-2/4 bg-[#F1BF00]"></div>
                <div className="h-1/4 bg-[#AA151B]"></div>
            </div>
            <h1 className="text-white text-xl font-bold tracking-widest font-mono">ESPANHA</h1>
          </div>

          {/* User Profile Area */}
          <div className="flex items-center gap-4">
             {user.permissions.canAddUsers && (
                 <button 
                    onClick={() => setShowUserModal(true)}
                    className="hidden md:flex items-center gap-2 border border-spain-yellow/30 text-spain-yellow px-4 py-1.5 rounded-full hover:bg-spain-yellow hover:text-black transition-colors text-sm font-medium"
                 >
                    <Users size={16} />
                    Novo Usuário
                 </button>
             )}
             
             <div className="flex items-center gap-3 text-right pl-4 border-l border-white/10">
                <div className="hidden sm:block leading-tight">
                  <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Usuário</p>
                  <p className="text-white font-bold text-sm uppercase">{user.username}</p>
                </div>
                <button onClick={handleLogout} className="text-red-500 hover:text-red-400 transition-colors bg-red-900/10 p-2 rounded-lg">
                  <LogOut size={20} />
                </button>
             </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 mt-6 mb-8">
        <div className="flex flex-wrap gap-4">
          <button 
            onClick={() => setCurrentView('dashboard')}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-all shadow-lg
              ${currentView === 'dashboard' 
                ? 'bg-spain-yellow text-black' 
                : 'bg-[#1a1a1a] text-gray-400 hover:bg-[#222] border border-transparent hover:border-gray-700'}
            `}
          >
            DASHBOARD
          </button>
          
          <button 
            onClick={() => setCurrentView('daily')}
             className={`px-6 py-2 rounded-lg font-bold text-sm transition-all shadow-lg
              ${currentView === 'daily' 
                ? 'bg-spain-yellow text-black' 
                : 'bg-[#1a1a1a] text-gray-400 hover:bg-[#222] border border-transparent hover:border-gray-700'}
            `}
          >
            EXTRATO
          </button>

          {user.permissions.canViewMediators && (
            <button 
                onClick={() => setCurrentView('mediators')}
                className={`px-6 py-2 rounded-lg font-bold text-sm transition-all shadow-lg flex items-center gap-2
                ${currentView === 'mediators' 
                    ? 'bg-spain-yellow text-black' 
                    : 'bg-[#1a1a1a] text-gray-400 hover:bg-[#222] border border-transparent hover:border-gray-700'}
                `}
            >
                SEMANAIS
            </button>
          )}

          {user.permissions.canViewBudget && (
             <button 
                onClick={() => setCurrentView('budget')}
                className={`px-6 py-2 rounded-lg font-bold text-sm transition-all shadow-lg flex items-center gap-2
                ${currentView === 'budget' 
                    ? 'bg-spain-yellow text-black' 
                    : 'bg-[#1a1a1a] text-gray-400 hover:bg-[#222] border border-transparent hover:border-gray-700'}
                `}
            >
                <Calculator size={16} />
                ORÇAMENTO (%)
            </button>
          )}
        </div>
      </div>

      {/* Main Content Render */}
      <main className="px-4 animate-fade-in">
        {currentView === 'dashboard' && (
          <Dashboard 
            user={user} 
            transactions={transactions} 
            bills={bills}
            onPayBill={handlePayBill}
            goal={weeklyGoal} 
            setGoal={setWeeklyGoal} 
          />
        )}
        {currentView === 'mediators' && user.permissions.canViewMediators && (
          <Mediators 
            mediators={mediators} 
            setMediators={setMediators}
            globalWeeklyFee={globalWeeklyFee}
            setGlobalWeeklyFee={setGlobalWeeklyFee}
            onAddTransaction={addTransaction}
          />
        )}
        {currentView === 'daily' && <DailyControl transactions={transactions} />}
        {currentView === 'budget' && user.permissions.canViewBudget && <BudgetCalculator />}
      </main>

      {/* Floating Action Buttons */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex gap-4 z-30 w-full max-w-sm justify-center px-4">
        <button 
            onClick={() => setShowExpenseModal(true)}
            className="flex-1 bg-spain-red text-white border border-white/10 px-6 py-4 rounded-2xl font-bold shadow-2xl flex items-center justify-center gap-2 hover:scale-105 transition-transform backdrop-blur-sm"
        >
          <span className="text-xl leading-none bg-white/20 w-6 h-6 rounded flex items-center justify-center">-</span> Nova Despesa
        </button>
        <button 
            onClick={() => setShowIncomeModal(true)}
            className="flex-1 bg-green-700 text-white border border-white/10 px-6 py-4 rounded-2xl font-bold shadow-2xl flex items-center justify-center gap-2 hover:scale-105 transition-transform backdrop-blur-sm"
        >
          <span className="text-xl leading-none bg-white/20 w-6 h-6 rounded flex items-center justify-center">+</span> Nova Receita
        </button>
      </div>

      {/* --- MODALS --- */}

      {/* Add User Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm p-4">
            <div className="bg-[#1a1a1a] w-full max-w-md p-6 rounded-2xl border border-gray-800 shadow-2xl">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-white">Criar Novo Usuário</h3>
                    <button onClick={() => setShowUserModal(false)} className="text-gray-500 hover:text-white"><X /></button>
                </div>
                <form onSubmit={handleAddUser} className="space-y-4">
                    <input 
                        type="text" placeholder="Nome de usuário" 
                        className="w-full p-3 bg-[#111] text-white rounded border border-gray-700 focus:border-spain-yellow outline-none"
                        value={newUserName} onChange={e => setNewUserName(e.target.value)}
                    />
                    <input 
                        type="password" placeholder="Senha" 
                        className="w-full p-3 bg-[#111] text-white rounded border border-gray-700 focus:border-spain-yellow outline-none"
                        value={newUserPass} onChange={e => setNewUserPass(e.target.value)}
                    />
                    <div className="flex items-center gap-3 p-3 bg-[#222] rounded border border-gray-800">
                        <input 
                            type="checkbox" id="hasMediator" 
                            checked={newUserHasMediator} onChange={e => setNewUserHasMediator(e.target.checked)}
                            className="w-5 h-5 accent-spain-yellow"
                        />
                        <label htmlFor="hasMediator" className="text-gray-300 text-sm">Acesso a Mediadores?</label>
                    </div>
                    <button className="w-full bg-spain-yellow text-black font-bold py-3 rounded-lg hover:bg-yellow-500">CRIAR</button>
                </form>
            </div>
        </div>
      )}

      {/* Expense Modal (Flexible) */}
      {showExpenseModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm p-4">
            <div className="bg-[#1a1a1a] w-full max-w-md p-6 rounded-2xl border border-spain-yellow shadow-2xl animate-fade-in relative">
                <div className="absolute top-0 left-0 w-full h-1 bg-spain-red rounded-t-2xl"></div>
                
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-spain-red">Registrar Despesa</h3>
                    <button onClick={() => setShowExpenseModal(false)} className="text-gray-500 hover:text-white"><X /></button>
                </div>
                
                <form onSubmit={(e) => handleTransactionSubmit(e, 'expense')} className="space-y-6">
                    {/* Mode Toggle */}
                    <div className="flex bg-[#111] p-1 rounded-xl border border-gray-800">
                        <button
                            type="button"
                            onClick={() => setExpenseMode('payNow')}
                            className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all ${expenseMode === 'payNow' ? 'bg-spain-red text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
                        >
                            Pagar Agora
                        </button>
                        <button
                            type="button"
                            onClick={() => setExpenseMode('schedule')}
                            className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all ${expenseMode === 'schedule' ? 'bg-spain-yellow text-black shadow-lg' : 'text-gray-500 hover:text-white'}`}
                        >
                            Agendar (Conta)
                        </button>
                    </div>

                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase block mb-2">VALOR (R$)</label>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-lg">R$</span>
                            <input 
                                type="number" 
                                placeholder="0,00" 
                                className="w-full pl-12 pr-4 py-4 bg-[#111] text-white text-3xl font-bold rounded-lg border border-gray-700 outline-none focus:border-spain-yellow transition-colors" 
                                autoFocus 
                                value={txAmount}
                                onChange={e => setTxAmount(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase block mb-2">Descrição</label>
                        <input 
                            type="text" 
                            placeholder={expenseMode === 'payNow' ? "Ex: Uber, Lanche..." : "Ex: Conta de Luz, Aluguel..."}
                            className="w-full p-4 bg-[#111] text-white rounded-lg border border-gray-700 outline-none focus:border-spain-yellow transition-colors"
                            value={txDesc}
                            onChange={e => setTxDesc(e.target.value)}
                        />
                    </div>

                    {expenseMode === 'schedule' && (
                         <div className="bg-[#222] p-4 rounded-xl border border-gray-700 space-y-4">
                            
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-gray-400 uppercase flex items-center gap-2">
                                    <Repeat size={14} /> Recorrente?
                                </label>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" className="sr-only peer" checked={isRecurring} onChange={e => setIsRecurring(e.target.checked)} />
                                    <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-spain-yellow"></div>
                                </label>
                            </div>

                            {isRecurring ? (
                                <div>
                                    <label className="text-xs font-bold text-gray-500 uppercase block mb-2">Repetir Toda:</label>
                                    <div className="flex justify-between gap-1">
                                        {weekDays.map((day, idx) => {
                                            const isSelected = selectedWeekDays.includes(idx);
                                            return (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => toggleWeekDay(idx)}
                                                    className={`w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center transition-all ${isSelected ? 'bg-spain-yellow text-black scale-110' : 'bg-[#111] text-gray-500 border border-gray-700'}`}
                                                >
                                                    {day}
                                                </button>
                                            )
                                        })}
                                    </div>
                                    <p className="text-xs text-gray-500 mt-2 text-center">A conta será gerada automaticamente nestes dias.</p>
                                </div>
                            ) : (
                                <div>
                                    <label className="text-xs font-bold text-gray-500 uppercase block mb-2 flex items-center gap-2">
                                        <Clock size={14} /> Data de Vencimento
                                    </label>
                                    <input 
                                        type="date" 
                                        className="w-full p-4 bg-[#111] text-white rounded-lg border border-spain-yellow outline-none font-bold"
                                        value={billDueDate}
                                        onChange={(e) => setBillDueDate(e.target.value)}
                                    />
                                </div>
                            )}
                        </div>
                    )}

                    <button className={`w-full font-bold py-4 rounded-xl transition-all shadow-lg text-lg flex items-center justify-center gap-2 ${expenseMode === 'payNow' ? 'bg-spain-red text-white hover:bg-red-700' : 'bg-spain-yellow text-black hover:bg-yellow-500'}`}>
                        {expenseMode === 'payNow' ? (
                            <> <DollarSign size={20} /> CONFIRMAR PAGAMENTO </>
                        ) : (
                            <> <Calendar size={20} /> {isRecurring ? 'SALVAR RECORRÊNCIA' : 'AGENDAR CONTA'} </>
                        )}
                    </button>
                </form>
            </div>
        </div>
      )}

      {/* Income Modal */}
      {showIncomeModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm p-4">
            <div className="bg-[#1a1a1a] w-full max-w-md p-6 rounded-2xl border-l-4 border-green-500 shadow-2xl">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-white">Nova Receita</h3>
                    <button onClick={() => setShowIncomeModal(false)} className="text-gray-500 hover:text-white"><X /></button>
                </div>
                <form onSubmit={(e) => handleTransactionSubmit(e, 'income')} className="space-y-4">
                    <input 
                        type="number" 
                        placeholder="Valor (R$)" 
                        className="w-full p-4 bg-[#111] text-white text-xl font-bold rounded border border-gray-700 outline-none" 
                        autoFocus 
                        value={txAmount}
                        onChange={e => setTxAmount(e.target.value)}
                    />
                    <input 
                        type="text" 
                        placeholder="Descrição" 
                        className="w-full p-3 bg-[#111] text-white rounded border border-gray-700 outline-none" 
                        value={txDesc}
                        onChange={e => setTxDesc(e.target.value)}
                    />
                    <button className="w-full bg-green-600 text-white font-bold py-3 rounded-lg hover:bg-green-700">REGISTRAR ENTRADA</button>
                </form>
            </div>
        </div>
      )}

    </div>
  );
};

export default App;
