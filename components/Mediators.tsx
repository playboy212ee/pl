
import React, { useState } from 'react';
import { User, Plus, FileText, Check, AlertTriangle, XCircle, Search, Calendar, DollarSign, Upload, CheckCircle, PauseCircle, Trash2, Settings, File, Clock, X, Pencil, ArrowLeft } from 'lucide-react';
import { Mediator } from '../types';

interface MediatorsProps {
  mediators: Mediator[];
  setMediators: React.Dispatch<React.SetStateAction<Mediator[]>>;
  globalWeeklyFee: number;
  setGlobalWeeklyFee: React.Dispatch<React.SetStateAction<number>>;
  onAddTransaction: (type: 'income' | 'expense', amount: number, description: string) => void;
}

// Extend Partial Mediator to include form-specific fields like formatted date string
interface MediatorFormData extends Partial<Mediator> {
  entryDateStr?: string; // Formatted YYYY-MM-DD for input[type="date"]
}

const Mediators: React.FC<MediatorsProps> = ({ mediators, setMediators, globalWeeklyFee, setGlobalWeeklyFee, onAddTransaction }) => {
  const [view, setView] = useState<'list' | 'form' | 'detail'>('list');
  const [selectedMediator, setSelectedMediator] = useState<Mediator | null>(null);
  
  // Settings toggle
  const [showSettings, setShowSettings] = useState(false);

  // Form State
  const [formData, setFormData] = useState<MediatorFormData>({
    address: { street: '', number: '', neighborhood: '', city: '', state: '', cep: '' },
    contacts: { father: '', mother: '' },
    docsUrl: [],
    entryDateStr: new Date().toISOString().split('T')[0],
    weeklyValue: globalWeeklyFee
  });
  const [loadingCep, setLoadingCep] = useState(false);
  const [profilePic, setProfilePic] = useState<string | null>(null);

  // Payment State for Detail View
  const [paymentAmount, setPaymentAmount] = useState<string>('');

  // Helper to convert File to Base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
  };

  // CPF Mask Function
  const maskCPF = (value: string) => {
    return value
      .replace(/\D/g, '') // remove non-digits
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})/, '$1-$2')
      .replace(/(-\d{2})\d+?$/, '$1'); // capture max 11 chars
  };

  const getPaymentDay = (dateString: string) => {
    if (!dateString) return 'Data indefinida';
    // Create date object and adjust for timezone issues if strictly needed, 
    // but usually splitting T works for local interpretation if stored as ISO
    const date = new Date(dateString);
    const days = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    return days[date.getDay()];
  };

  // --- ACTIONS ---

  const handleCreateNew = () => {
    setSelectedMediator(null);
    setFormData({
        address: { street: '', number: '', neighborhood: '', city: '', state: '', cep: '' },
        contacts: { father: '', mother: '' },
        docsUrl: [],
        entryDateStr: new Date().toISOString().split('T')[0],
        weeklyValue: globalWeeklyFee
    });
    setProfilePic(null);
    setView('form');
  };

  const handleEdit = (mediator: Mediator, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedMediator(mediator);
    setFormData({
        ...mediator,
        entryDateStr: mediator.entryDate ? mediator.entryDate.split('T')[0] : new Date().toISOString().split('T')[0]
    });
    setProfilePic(mediator.photoUrl);
    setView('form');
  };

  const handleOpenDetail = (mediator: Mediator) => {
    setSelectedMediator(mediator);
    setPaymentAmount(''); 
    setView('detail');
  };

  const handleDelete = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    
    if(window.confirm("Tem certeza que deseja excluir este mediador?")) {
        setMediators(prev => prev.filter(m => m.id !== id));
        if (selectedMediator?.id === id) {
            setSelectedMediator(null);
            setView('list');
        }
    }
  };

  const handlePause = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    setMediators(prev => prev.map(m => m.id === id ? {...m, status: m.status === 'paused' ? 'pending' : 'paused'} : m));
    if (selectedMediator?.id === id) {
        setSelectedMediator(prev => prev ? {...prev, status: prev.status === 'paused' ? 'pending' : 'paused'} : null);
    }
  };

  const fetchCep = async (cep: string) => {
    const cleanCep = cep.replace(/\D/g, '');
    if (cleanCep.length === 8) {
        setLoadingCep(true);
        try {
            const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
            const data = await response.json();
            if (!data.erro) {
                setFormData(prev => ({
                    ...prev,
                    address: {
                        street: data.logradouro,
                        neighborhood: data.bairro,
                        city: data.localidade,
                        state: data.uf,
                        number: prev.address?.number || '',
                        cep: cleanCep
                    }
                }));
            }
        } catch (error) {
            console.error("Erro ao buscar CEP", error);
        } finally {
            setLoadingCep(false);
        }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'profile' | 'doc') => {
    const file = e.target.files?.[0];
    if (file) {
        try {
            const base64 = await fileToBase64(file);
            if (type === 'doc') {
                setFormData(prev => ({
                    ...prev,
                    docsUrl: [...(prev.docsUrl || []), base64]
                }));
            }
            if (type === 'profile') {
                setProfilePic(base64);
            }
        } catch (err) {
            console.error("Error converting file", err);
        }
    }
  };

  const handleSave = () => {
     // Prepare Entry Date
     // We append T12:00:00 to avoid timezone rolling back the date when converting to ISO
     const entryIso = formData.entryDateStr ? new Date(formData.entryDateStr + 'T12:00:00').toISOString() : new Date().toISOString();

     if (selectedMediator) {
         // EDIT EXISTING
         const updatedMediator: Mediator = {
             ...selectedMediator,
             name: formData.name || selectedMediator.name,
             cpf: formData.cpf || selectedMediator.cpf,
             photoUrl: profilePic,
             docsUrl: formData.docsUrl || [],
             address: formData.address as any,
             contacts: formData.contacts as any,
             entryDate: entryIso,
             weeklyValue: formData.weeklyValue ?? selectedMediator.weeklyValue
         };
         setMediators(prev => prev.map(m => m.id === selectedMediator.id ? updatedMediator : m));
         setSelectedMediator(updatedMediator); // Update current view
         setView('detail'); // Go back to detail
     } else {
         // CREATE NEW
         const newMediator: Mediator = {
             id: Date.now().toString(),
             name: formData.name || 'Novo Mediador',
             cpf: formData.cpf || '',
             photoUrl: profilePic,
             docsUrl: formData.docsUrl || [],
             address: formData.address as any,
             contacts: formData.contacts as any,
             entryDate: entryIso,
             weeklyValue: formData.weeklyValue ?? globalWeeklyFee,
             status: 'pending',
             dueAmount: formData.weeklyValue ?? globalWeeklyFee
         };
         setMediators(prev => [...prev, newMediator]);
         setView('list');
     }

     // Reset Form
     setFormData({ 
       address: { street: '', number: '', neighborhood: '', city: '', state: '', cep: '' }, 
       contacts: { father: '', mother: '' },
       docsUrl: [],
       entryDateStr: new Date().toISOString().split('T')[0],
       weeklyValue: globalWeeklyFee
    });
     setProfilePic(null);
  };

  // Payment Logic
  const handleTotalClick = () => {
      if (selectedMediator) {
          setPaymentAmount(selectedMediator.dueAmount.toString());
      }
  };

  const handleConfirmPayment = () => {
      if (!selectedMediator || !paymentAmount) return;
      
      const val = parseFloat(paymentAmount);
      if (val <= 0) return;

      const newDueAmount = Math.max(0, selectedMediator.dueAmount - val);
      const newStatus: Mediator['status'] = newDueAmount === 0 ? 'paid' : 'pending'; 

      const updatedMediator: Mediator = { 
          ...selectedMediator, 
          dueAmount: newDueAmount, 
          status: newStatus,
          lastPaymentDate: new Date().toISOString()
      };

      setMediators(prev => prev.map(m => m.id === selectedMediator.id ? updatedMediator : m));
      setSelectedMediator(updatedMediator);
      onAddTransaction('income', val, `Pagamento Semanal - ${selectedMediator.name}`);

      setPaymentAmount('');
      alert("Pagamento registrado com sucesso!");
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-white">
        <div>
          <h2 className="text-3xl font-bold flex items-center gap-2">
            <span className="w-3 h-8 bg-spain-yellow inline-block rounded-sm"></span>
            {view === 'form' ? (selectedMediator ? 'Editar Mediador' : 'Novo Cadastro') : (view === 'detail' ? 'Perfil do Mediador' : 'Mediadores')}
          </h2>
          <p className="text-gray-400 text-sm ml-5">
            {view === 'form' ? 'Preencha os dados abaixo' : 'Gestão da equipe e pagamentos'}
          </p>
        </div>
        
        <div className="flex items-center gap-3">
            {view === 'list' && (
              <>
                 <button 
                   onClick={() => setShowSettings(!showSettings)}
                   className={`p-3 rounded-xl transition-all border ${showSettings ? 'bg-spain-yellow text-black border-spain-yellow' : 'bg-[#222] border-gray-700 hover:border-white'}`}
                   title="Configurar Valor Semanal Global"
                 >
                   <Settings size={20} />
                 </button>
                 <button 
                    onClick={handleCreateNew}
                    className="bg-spain-yellow text-black font-bold px-6 py-3 rounded-xl shadow-lg hover:bg-yellow-400 transition-all flex items-center gap-2"
                >
                    <Plus size={20} />
                    Adicionar Mediador
                </button>
              </>
            )}
            {view !== 'list' && (
            <button 
            onClick={() => {
                if(view === 'form' && selectedMediator) setView('detail'); // Cancel edit goes back to detail
                else setView('list'); // Otherwise go to list
            }}
            className="bg-[#222] text-white border border-gray-700 font-medium px-6 py-3 rounded-xl hover:bg-[#333] transition-all flex items-center gap-2"
            >
            <ArrowLeft size={18} /> Voltar
            </button>
            )}
        </div>
      </div>

      {/* Global Settings Panel */}
      {showSettings && view === 'list' && (
        <div className="bg-[#1a1a1a] p-4 rounded-xl border border-gray-700 flex items-center justify-between gap-4 animate-fade-in">
           <div className="flex items-center gap-2">
              <DollarSign className="text-spain-yellow" />
              <div>
                <p className="font-bold text-white text-sm">Valor Semanal Padrão</p>
                <p className="text-xs text-gray-500">Valor aplicado a novos mediadores</p>
              </div>
           </div>
           <div className="flex items-center gap-2 bg-[#111] border border-gray-700 rounded-lg px-3 py-2">
              <span className="text-gray-400 font-bold">R$</span>
              <input 
                type="number" 
                value={globalWeeklyFee}
                onChange={(e) => setGlobalWeeklyFee(Number(e.target.value))}
                className="w-20 bg-transparent text-white font-bold outline-none"
              />
           </div>
        </div>
      )}

      {/* Main Content */}
      <div className="bg-[#1a1a1a] rounded-3xl p-6 md:p-8 shadow-2xl min-h-[600px] border-t-8 border-spain-red">
        
        {view === 'list' && (
          <div className="space-y-6">
            {mediators.length === 0 ? (
                <div className="text-center py-20">
                    <div className="bg-[#222] w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-800">
                        <User className="text-gray-600" size={40}/>
                    </div>
                    <h3 className="text-xl font-bold text-gray-300">Nenhum mediador cadastrado</h3>
                    <p className="text-gray-500">Clique em adicionar para começar.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {mediators.map((mediator) => (
                    <div 
                    key={mediator.id} 
                    onClick={() => handleOpenDetail(mediator)}
                    className={`
                        cursor-pointer group relative overflow-hidden rounded-2xl border-2 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 bg-[#222]
                        ${mediator.status === 'late' ? 'border-red-900/50 hover:border-red-600' : ''}
                        ${mediator.status === 'pending' ? 'border-yellow-900/50 hover:border-yellow-600' : ''}
                        ${mediator.status === 'paid' ? 'border-green-900/50 hover:border-green-600' : ''}
                        ${mediator.status === 'paused' ? 'border-gray-700 hover:border-gray-500 opacity-75' : ''}
                    `}
                    >
                    {/* Action Buttons overlaid on Card */}
                    <div className="absolute top-4 right-4 z-10 flex gap-2">
                        <button 
                            onClick={(e) => handleEdit(mediator, e)}
                            className="p-2 bg-blue-900/50 hover:bg-blue-600 rounded-full text-white backdrop-blur-sm transition-colors"
                            title="Editar"
                        >
                            <Pencil size={14} />
                        </button>
                         <button 
                            onClick={(e) => handlePause(mediator.id, e)}
                            className="p-2 bg-black/50 hover:bg-black/80 rounded-full text-white backdrop-blur-sm transition-colors"
                            title={mediator.status === 'paused' ? "Ativar" : "Pausar"}
                        >
                            <PauseCircle size={14} />
                        </button>
                        <button 
                            onClick={(e) => handleDelete(mediator.id, e)}
                            className="p-2 bg-red-900/80 hover:bg-red-600 rounded-full text-white backdrop-blur-sm transition-colors"
                            title="Excluir"
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>

                    <div className="p-6 pt-8 flex items-start gap-4">
                        {mediator.photoUrl ? (
                             <img src={mediator.photoUrl} alt={mediator.name} className="w-16 h-16 rounded-full object-cover border-2 border-gray-700" />
                        ) : (
                             <div className="w-16 h-16 rounded-full bg-[#111] border-2 border-gray-700 flex items-center justify-center">
                                <User className="text-gray-500" />
                             </div>
                        )}
                       
                        <div className="flex-1">
                          <h3 className="font-bold text-lg text-gray-200 group-hover:text-spain-yellow transition-colors pr-8">{mediator.name}</h3>
                          <p className="text-sm text-gray-500 mb-1">CPF: {mediator.cpf}</p>
                          
                          <div className="flex items-center gap-1.5 text-xs text-spain-yellow font-bold uppercase tracking-wide mb-3 bg-spain-yellow/10 px-2 py-1 rounded w-fit">
                             <Clock size={12} />
                             Vencimento: Toda {getPaymentDay(mediator.entryDate)}
                          </div>
                          
                          <div className="flex items-center gap-2 text-xs font-medium">
                              {mediator.status === 'late' && <span className="text-red-400 bg-red-900/20 px-2 py-1 rounded flex items-center gap-1"><AlertTriangle size={12} /> Atrasado</span>}
                              {mediator.status === 'pending' && <span className="text-yellow-400 bg-yellow-900/20 px-2 py-1 rounded flex items-center gap-1"><Calendar size={12} /> Pendente</span>}
                              {mediator.status === 'paid' && <span className="text-green-400 bg-green-900/20 px-2 py-1 rounded flex items-center gap-1"><Check size={12} /> Pago</span>}
                              {mediator.status === 'paused' && <span className="text-gray-400 bg-gray-800 px-2 py-1 rounded flex items-center gap-1"><PauseCircle size={12} /> Pausado</span>}
                          </div>
                        </div>
                    </div>
                    </div>
                ))}
                </div>
            )}
          </div>
        )}

        {view === 'form' && (
          <div className="max-w-3xl mx-auto animate-fade-in">
            <h3 className="text-xl font-bold text-gray-200 mb-6 border-b border-gray-800 pb-4">
                {selectedMediator ? `Editando: ${selectedMediator.name}` : 'Novo Cadastro'}
            </h3>
            <form className="space-y-6">
              
              {/* Photo Upload */}
              <div className="flex justify-center">
                <label className="w-32 h-32 rounded-full bg-[#222] border-2 border-dashed border-gray-700 flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:border-spain-yellow hover:text-spain-yellow transition-colors relative overflow-hidden group">
                  {profilePic ? <img src={profilePic} className="w-full h-full object-cover" /> : (
                      <>
                        <User size={32} />
                        <span className="text-xs mt-2">Foto Perfil</span>
                      </>
                  )}
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Settings size={20} className="text-white"/>
                  </div>
                  <input type="file" className="hidden" onChange={(e) => handleFileChange(e, 'profile')} accept="image/*" />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-400">Nome Completo</label>
                  <input 
                    type="text" 
                    className="w-full p-3 bg-[#222] text-white rounded-lg border border-gray-700 focus:border-spain-yellow outline-none" 
                    placeholder="Ex: João Silva" 
                    value={formData.name || ''}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-400">CPF</label>
                  <input 
                    type="text" 
                    className="w-full p-3 bg-[#222] text-white rounded-lg border border-gray-700 focus:border-spain-yellow outline-none" 
                    placeholder="000.000.000-00" 
                    maxLength={14}
                    value={formData.cpf || ''}
                    onChange={e => setFormData({...formData, cpf: maskCPF(e.target.value)})}
                  />
                </div>
              </div>

              {/* Endereço com CEP */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-400">Endereço (Busca por CEP)</label>
                <div className="grid grid-cols-3 gap-2">
                   <div className="relative">
                     <input 
                        type="text" 
                        className="w-full p-3 bg-[#222] text-white rounded-lg border border-gray-700 focus:border-spain-yellow outline-none" 
                        placeholder="CEP (00000-000)"
                        value={formData.address?.cep || ''}
                        onChange={(e) => setFormData({...formData, address: {...formData.address!, cep: e.target.value}})}
                        onBlur={(e) => fetchCep(e.target.value)} 
                    />
                     {loadingCep && <div className="absolute right-3 top-3"><div className="w-5 h-5 border-2 border-spain-yellow border-t-transparent rounded-full animate-spin"></div></div>}
                   </div>
                   
                   <input type="text" className="col-span-2 p-3 bg-[#222] text-white rounded-lg border border-gray-700 outline-none" placeholder="Rua" value={formData.address?.street} onChange={(e) => setFormData({...formData, address: {...formData.address!, street: e.target.value}})} />
                   <input type="text" className="p-3 bg-[#222] text-white rounded-lg border border-gray-700 focus:border-spain-yellow outline-none" placeholder="Número" value={formData.address?.number || ''} onChange={e => setFormData({...formData, address: {...formData.address!, number: e.target.value}})} />
                   <input type="text" className="col-span-1 p-3 bg-[#222] text-white rounded-lg border border-gray-700 outline-none" placeholder="Bairro" value={formData.address?.neighborhood} onChange={(e) => setFormData({...formData, address: {...formData.address!, neighborhood: e.target.value}})} />
                   <input type="text" className="col-span-1 p-3 bg-[#222] text-white rounded-lg border border-gray-700 outline-none" placeholder="Cidade" value={formData.address?.city} onChange={(e) => setFormData({...formData, address: {...formData.address!, city: e.target.value}})} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-400">Contato Pai</label>
                  <input 
                    type="text" 
                    className="w-full p-3 bg-[#222] text-white rounded-lg border border-gray-700 outline-none" 
                    placeholder="(11) 99999-9999" 
                    value={formData.contacts?.father || ''}
                    onChange={e => setFormData({...formData, contacts: {...formData.contacts!, father: e.target.value}})}
                    />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-400">Contato Mãe</label>
                  <input 
                    type="text" 
                    className="w-full p-3 bg-[#222] text-white rounded-lg border border-gray-700 outline-none" 
                    placeholder="(11) 99999-9999" 
                    value={formData.contacts?.mother || ''}
                    onChange={e => setFormData({...formData, contacts: {...formData.contacts!, mother: e.target.value}})}
                  />
                </div>
              </div>

               {/* Configuration Fields for Edit/Create */}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#222] p-4 rounded-lg border border-gray-800">
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-gray-400 flex items-center gap-2">
                            <Calendar size={14} className="text-spain-yellow" />
                            Data de Entrada / Pagamento
                        </label>
                        <input 
                            type="date" 
                            className="w-full p-3 bg-[#111] text-white rounded-lg border border-gray-700 outline-none focus:border-spain-yellow"
                            value={formData.entryDateStr}
                            onChange={(e) => setFormData({...formData, entryDateStr: e.target.value})}
                        />
                        <p className="text-xs text-gray-500">Define o dia da semana do vencimento.</p>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-gray-400 flex items-center gap-2">
                            <DollarSign size={14} className="text-spain-yellow" />
                            Valor Semanal Individual
                        </label>
                        <input 
                            type="number" 
                            className="w-full p-3 bg-[#111] text-white rounded-lg border border-gray-700 outline-none focus:border-spain-yellow font-bold"
                            value={formData.weeklyValue}
                            onChange={(e) => setFormData({...formData, weeklyValue: Number(e.target.value)})}
                        />
                         <p className="text-xs text-gray-500">Padrão atual: R$ {globalWeeklyFee}</p>
                    </div>
               </div>

              <div className="space-y-2">
                 <label className="text-sm font-semibold text-gray-400">Documentos</label>
                 
                 {/* Visual list of uploaded files (Images) */}
                 {formData.docsUrl && formData.docsUrl.length > 0 && (
                    <div className="flex flex-wrap gap-4 mb-4">
                      {formData.docsUrl.map((docBase64, idx) => (
                        <div key={idx} className="relative group w-24 h-24 rounded-lg overflow-hidden border border-gray-700">
                          <img src={docBase64} alt={`Doc ${idx}`} className="w-full h-full object-cover" />
                           {/* Ability to remove doc could be added here */}
                        </div>
                      ))}
                    </div>
                 )}

                 <label className="w-full p-8 bg-[#222] rounded-lg border-2 border-dashed border-gray-700 flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:bg-[#2a2a2a] hover:border-spain-yellow transition-colors">
                    <Upload size={24} className="mb-2" />
                    <span className="text-sm">Clique para adicionar RG, CPF e Comprovantes (Imagem)</span>
                    <input type="file" className="hidden" onChange={(e) => handleFileChange(e, 'doc')} accept="image/*" />
                 </label>
              </div>

              <button type="button" onClick={handleSave} className="w-full bg-spain-yellow text-black font-bold py-4 rounded-xl hover:bg-yellow-500 transition-colors shadow-lg">
                {selectedMediator ? 'Salvar Alterações' : 'Cadastrar Mediador'}
              </button>
            </form>
          </div>
        )}

        {view === 'detail' && selectedMediator && (
          <div className="animate-fade-in">
            {/* Profile Header */}
            <div className="flex flex-col md:flex-row gap-6 mb-8 border-b border-gray-800 pb-8">
              {selectedMediator.photoUrl ? (
                <img 
                    src={selectedMediator.photoUrl} 
                    alt={selectedMediator.name} 
                    className="w-32 h-32 rounded-2xl object-cover border-4 border-gray-700 shadow-lg"
                />
              ) : (
                <div className="w-32 h-32 rounded-2xl bg-[#222] flex items-center justify-center border-4 border-gray-700">
                    <User size={48} className="text-gray-500"/>
                </div>
              )}
              
              <div className="flex-1">
                <div className="flex justify-between items-start">
                   <div>
                    <h2 className="text-2xl font-bold text-white">{selectedMediator.name}</h2>
                    <p className="text-gray-500 mb-2">Membro desde {new Date(selectedMediator.entryDate).toLocaleDateString()}</p>
                    <div className="inline-flex items-center gap-2 text-xs font-bold text-spain-yellow bg-spain-yellow/10 px-3 py-1 rounded-full uppercase">
                       <Clock size={14} />
                       Vencimento: Toda {getPaymentDay(selectedMediator.entryDate)}
                    </div>
                   </div>
                   <div className="flex gap-2">
                       {/* Control Buttons */}
                        <button onClick={(e) => handleEdit(selectedMediator, e)} className="p-2 bg-blue-900/20 text-blue-500 rounded-lg hover:text-white hover:bg-blue-600" title="Editar">
                            <Pencil size={20} />
                        </button>
                        <button onClick={(e) => handlePause(selectedMediator.id, e)} className="p-2 bg-gray-800 text-gray-400 rounded-lg hover:text-white hover:bg-gray-700" title="Pausar/Ativar">
                            <PauseCircle size={20} />
                        </button>
                        <button onClick={(e) => handleDelete(selectedMediator.id, e)} className="p-2 bg-red-900/20 text-red-500 rounded-lg hover:bg-red-900/40" title="Excluir">
                            <Trash2 size={20} />
                        </button>
                   </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                  <div className="bg-[#222] p-4 rounded-xl border border-gray-800">
                     <p className="text-xs text-gray-500 uppercase font-bold">Valor Semanal</p>
                     <p className="text-xl font-bold text-gray-200">R$ {selectedMediator.weeklyValue},00</p>
                  </div>
                   <div className="bg-[#222] p-4 rounded-xl border border-gray-800">
                     <p className="text-xs text-gray-500 uppercase font-bold">Em Aberto</p>
                     <p className="text-xl font-bold text-white">R$ {selectedMediator.dueAmount.toFixed(2)}</p>
                  </div>
                  <div className={`p-4 rounded-xl border ${selectedMediator.status === 'late' ? 'bg-red-900/10 border-red-900/30' : 'bg-green-900/10 border-green-900/30'}`}>
                     <p className={`text-xs uppercase font-bold ${selectedMediator.status === 'late' ? 'text-red-500' : 'text-green-500'}`}>Status Atual</p>
                     <p className={`text-xl font-bold ${selectedMediator.status === 'late' ? 'text-red-500' : 'text-green-500'}`}>
                        {selectedMediator.status === 'late' ? 'ATRASADO' : 'EM DIA'}
                     </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               {/* Info Column */}
               <div className="space-y-6">
                  <h4 className="font-bold text-lg flex items-center gap-2 text-white">
                    <User size={18} className="text-spain-yellow" /> Dados Pessoais
                  </h4>
                  <div className="space-y-3 text-sm text-gray-400 bg-[#222] p-6 rounded-2xl border border-gray-800">
                    <p><strong className="text-gray-200">CPF:</strong> {selectedMediator.cpf}</p>
                    <p><strong className="text-gray-200">Endereço:</strong> {selectedMediator.address.street}, {selectedMediator.address.number} - {selectedMediator.address.city}/{selectedMediator.address.state}</p>
                    <p><strong className="text-gray-200">Pai:</strong> {selectedMediator.contacts.father}</p>
                    <p><strong className="text-gray-200">Mãe:</strong> {selectedMediator.contacts.mother}</p>
                  </div>

                  <h4 className="font-bold text-lg flex items-center gap-2 text-white">
                    <FileText size={18} className="text-spain-yellow" /> Documentos Galeria
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    {selectedMediator.docsUrl.length > 0 ? selectedMediator.docsUrl.map((docImg, i) => (
                        <div key={i} className="aspect-video bg-[#222] rounded-lg overflow-hidden border border-gray-700 hover:border-spain-yellow cursor-pointer shadow-md">
                             <img src={docImg} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" alt={`Documento ${i}`} />
                        </div>
                    )) : (
                        <p className="text-gray-500 text-sm">Nenhum documento.</p>
                    )}
                  </div>
               </div>

               {/* Payment Column */}
               <div className="space-y-6">
                  <h4 className="font-bold text-lg flex items-center gap-2 text-white">
                    <DollarSign size={18} className="text-spain-yellow" /> Registrar Pagamento
                  </h4>
                  
                  <div className="bg-[#222] border border-gray-800 p-6 rounded-2xl shadow-sm">
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-400 mb-1">Valor do Pagamento</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">R$</span>
                        <input 
                            type="number" 
                            className="w-full pl-10 pr-4 py-3 bg-[#111] border border-gray-700 rounded-lg outline-none focus:border-green-500 text-lg font-bold text-white" 
                            placeholder="0,00"
                            value={paymentAmount}
                            onChange={(e) => setPaymentAmount(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-400 mb-2">Tipo</label>
                      <div className="flex gap-2">
                        <button 
                            onClick={handleTotalClick}
                            className="flex-1 py-2 bg-green-900/20 text-green-500 font-bold rounded-lg border border-green-900/50 hover:bg-green-900/30 transition-colors"
                        >
                            Total (R$ {selectedMediator.dueAmount})
                        </button>
                        <button 
                            onClick={() => setPaymentAmount('')}
                            className="flex-1 py-2 bg-[#333] text-gray-400 font-bold rounded-lg border border-gray-700 hover:bg-[#444] transition-colors"
                        >
                            Limpar
                        </button>
                      </div>
                    </div>

                    <button 
                        onClick={handleConfirmPayment}
                        className="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition-colors shadow-md flex justify-center items-center gap-2"
                    >
                      <CheckCircle size={20} />
                      Confirmar Pagamento
                    </button>
                  </div>
               </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Mediators;
