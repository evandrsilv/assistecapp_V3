import { supabase } from './supabaseClient';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
    Plus, Search, LayoutDashboard, Calendar as CalendarIcon, CheckSquare,
    Edit2, Trash2, Clock, Users, ListChecks, Calendar, Grid,
    X, Sparkles, Loader2, User, Activity, FileText, Hash, Package, Tag, Briefcase, Phone, Mail, Layers,
    ChevronLeft, ChevronRight, MapPin, Factory, AlertCircle, Info,
    LogIn, Download, Bell, LogOut, History, Paperclip, Image, Film, Music, File,
    UserPlus, Lock, Unlock, Map as MapIcon, Check, Building2, RefreshCw, FolderOpen, Filter, Settings, Plane,
    LayoutGrid, LayoutList, StickyNote, Eye, EyeOff, PanelRight, PanelLeft, PanelBottom, Square, Printer
} from 'lucide-react';

import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import TaskReport from './components/TaskReport';
import ClientReport from './components/ClientReport';
import ClientManager from './components/ClientManager';

// --- CONSTANTS & TYPES ---

const TaskStatus = {
    TO_START: 'TO_START',
    IN_PROGRESS: 'IN_PROGRESS',
    WAITING_CLIENT: 'WAITING_CLIENT',
    CANCELED: 'CANCELED',
    DONE: 'DONE',

};

const Priority = {
    LOW: 'LOW',
    MEDIUM: 'MEDIUM',
    HIGH: 'HIGH',
};

const Category = {
    DEVELOPMENT: 'DEVELOPMENT',
    RNC: 'RNC',
    AFTER_SALES: 'AFTER_SALES',
    TRAINING: 'TRAINING',
    FAIRS: 'FAIRS',
};

const CategoryLabels = {
    [Category.DEVELOPMENT]: 'Desenvolvimento/Teste/Melhorias',
    [Category.RNC]: 'Atendimento de RNC',
    [Category.AFTER_SALES]: 'Pós Vendas',
    [Category.TRAINING]: 'Treinamentos',
    [Category.FAIRS]: 'Feiras / Eventos',
};

const STAGES_BY_CATEGORY = {
    [Category.DEVELOPMENT]: ['Extrusão', 'Impressão', 'Laminação', 'Acabamento', 'Faturamento', 'Agendamento de Visita'],
    [Category.RNC]: ['ANÁLISE LABORATORIAL', 'TESTES', 'ACOMPANHAMENTO NO CLIENTE', 'RETORNO AO CLIENTE', 'ANÁLISE DE RETENÇÕES', 'DEFINIÇÃO'],
    [Category.AFTER_SALES]: [],
    [Category.TRAINING]: [],
    [Category.FAIRS]: []
};

const StatusLabels = {
    [TaskStatus.TO_START]: 'A Iniciar',
    [TaskStatus.IN_PROGRESS]: 'Em Andamento',
    [TaskStatus.WAITING_CLIENT]: 'Aguardando Cliente',
    [TaskStatus.CANCELED]: 'Cancelada',
    [TaskStatus.DONE]: 'Finalizada',

};

const StatusColors = {
    [TaskStatus.TO_START]: 'bg-gray-100 text-gray-700 border-gray-200',
    [TaskStatus.IN_PROGRESS]: 'bg-blue-50 text-blue-700 border-blue-200',
    [TaskStatus.WAITING_CLIENT]: 'bg-amber-50 text-amber-700 border-amber-200',
    [TaskStatus.CANCELED]: 'bg-red-50 text-red-700 border-red-200',
    [TaskStatus.DONE]: 'bg-emerald-50 text-emerald-700 border-emerald-200',

};

const PriorityColors = {
    [Priority.LOW]: 'bg-slate-100 text-slate-600',
    [Priority.MEDIUM]: 'bg-orange-100 text-orange-600',
    [Priority.HIGH]: 'bg-red-100 text-red-600',
};

const StageStatusLabels = {
    NOT_STARTED: 'Não Iniciada',
    IN_PROGRESS: 'Em Andamento',
    COMPLETED: 'Finalizada',
    DATE_TO_DEFINE: 'A Definir Data',
    DEVOLVIDO: 'Devolvido',
    SOLUCIONADO: 'Solucionado',
    'EM NEGOCIAÇÃO': 'Em Negociação',
    FINALIZADO: 'Finalizado',
    CANCELED: 'Cancelada',
};

// --- COMPONENTES ---

// 0. User Avatar Component
const UserAvatar = ({ user, size = 32, showStatus = false }) => {
    const initials = user.username ? user.username.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() : '??';
    const bgColor = user.color || '#64748b';
    const isOnline = user.last_seen && (new Date() - new Date(user.last_seen) < 2 * 60 * 1000); // Online if seen in last 2 mins

    return (
        <div className="relative inline-block" title={user.username}>
            <div
                className="rounded-full flex items-center justify-center text-white font-bold shadow-sm border border-white/20"
                style={{ width: size, height: size, backgroundColor: bgColor, fontSize: size * 0.4 }}
            >
                {initials}
            </div>
            {showStatus && isOnline && (
                <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full ring-2 ring-white bg-green-500" />
            )}
        </div>
    );
};

// 0.1 Profile Modal
const ProfileModal = ({ isOpen, onClose, currentUser, onUpdate }) => {
    const [name, setName] = useState('');
    const [color, setColor] = useState('#64748b');
    const [appBg, setAppBg] = useState('#e2e8f0');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen && currentUser) {
            setName(currentUser.username);
            setColor(currentUser.color || '#64748b');
            setAppBg(currentUser.app_bg || '#e2e8f0');
        }
    }, [isOpen, currentUser]);

    const handleSave = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await onUpdate({ username: name, color, app_bg: appBg });
            onClose();
        } catch (error) {
            console.error(error);
            alert('Erro ao atualizar perfil');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden">
                <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <h2 className="text-lg font-bold text-slate-800">Editar Perfil</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
                </div>
                <form onSubmit={handleSave} className="p-6 space-y-4">
                    <div className="flex justify-center mb-6">
                        <UserAvatar user={{ username: name, color }} size={64} />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">Nome de Exibição</label>
                        <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md outline-none focus:ring-2 focus:ring-brand-500" required />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">Cor do Avatar</label>
                        <div className="flex gap-2 flex-wrap">
                            {['#64748b', '#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#d946ef', '#f43f5e'].map(c => (
                                <button
                                    key={c}
                                    type="button"
                                    onClick={() => setColor(c)}
                                    className={`w-8 h-8 rounded-full border-2 ${color === c ? 'border-slate-800 scale-110' : 'border-transparent hover:scale-105'} transition-all`}
                                    style={{ backgroundColor: c }}
                                />
                            ))}
                        </div>
                        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-full mt-2 h-8 cursor-pointer" />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2 border-t pt-4">Cor de Fundo do App</label>
                        <div className="flex gap-2 flex-wrap mb-2">
                            {['#e2e8f0', '#f1f5f9', '#f8fafc', '#d1d5db', '#1e293b', '#0f172a', '#111827', '#000000'].map(bg => (
                                <button
                                    key={bg}
                                    type="button"
                                    onClick={() => setAppBg(bg)}
                                    className={`w-8 h-8 rounded-lg border-2 ${appBg === bg ? 'border-brand-500 scale-110 shadow-md' : 'border-slate-200 hover:border-slate-300'} transition-all`}
                                    style={{ backgroundColor: bg }}
                                    title={bg}
                                />
                            ))}
                        </div>
                        <input type="color" value={appBg} onChange={(e) => setAppBg(e.target.value)} className="w-full h-8 cursor-pointer rounded border border-slate-200" />
                    </div>
                    <button type="submit" disabled={loading} className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-2">
                        {loading ? <Loader2 className="animate-spin" size={18} /> : <Check size={18} />} Salvar Alterações
                    </button>
                </form>
            </div>
        </div>
    );
};

// 1. Settings Modal
const SettingsModal = ({ isOpen, onClose, customCategories, onSaveCategories }) => {
    const [categories, setCategories] = useState([]);
    const [activeTab, setActiveTab] = useState('LIST');
    const [editingId, setEditingId] = useState(null);

    const [editLabel, setEditLabel] = useState('');
    const [editFields, setEditFields] = useState({ op: true, pedido: true, item: true, rnc: false, visitation: true, deadlineMode: 'PRIORITY' });
    const [editStages, setEditStages] = useState([]);
    const [newStageName, setNewStageName] = useState('');

    useEffect(() => {
        if (isOpen) setCategories(JSON.parse(JSON.stringify(customCategories)));
    }, [isOpen, customCategories]);

    if (!isOpen) return null;

    const handleEdit = (cat) => {
        if (cat.isNative) return;
        setEditingId(cat.id);
        setEditLabel(cat.label);
        setEditFields({ ...cat.fields });
        setEditStages([...cat.stages]);
        setActiveTab('EDIT');
    };

    const handleCreate = () => {
        const newId = crypto.randomUUID();
        setEditingId(newId);
        setEditLabel('Nova Categoria');
        setEditFields({ op: true, pedido: true, item: true, rnc: false, visitation: true, deadlineMode: 'PRIORITY' });
        setEditStages([]);
        setActiveTab('EDIT');
    };

    const handleDelete = (id) => {
        if (confirm('Tem certeza? Tarefas existentes nesta categoria podem ficar inconsistentes.')) {
            const newCats = categories.filter(c => c.id !== id);
            setCategories(newCats);
            onSaveCategories(newCats);
        }
    };

    const saveCurrentEdit = () => {
        if (!editingId) return;
        const newConfig = { id: editingId, label: editLabel, isNative: false, fields: editFields, stages: editStages };
        let newCategories = [...categories];
        const index = newCategories.findIndex(c => c.id === editingId);
        if (index >= 0) newCategories[index] = newConfig;
        else newCategories.push(newConfig);

        setCategories(newCategories);
        onSaveCategories(newCategories);
        setActiveTab('LIST');
        setEditingId(null);
    };

    const addStage = () => {
        if (newStageName.trim()) { setEditStages([...editStages, newStageName.trim()]); setNewStageName(''); }
    };

    const removeStage = (idx) => setEditStages(editStages.filter((_, i) => i !== idx));
    const moveStage = (idx, direction) => {
        if (idx + direction < 0 || idx + direction >= editStages.length) return;
        const newStages = [...editStages];
        const temp = newStages[idx];
        newStages[idx] = newStages[idx + direction];
        newStages[idx + direction] = temp;
        setEditStages(newStages);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
                <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <div className="flex items-center gap-2"><Settings className="text-brand-600" /><h2 className="text-xl font-bold text-slate-800">Gerenciar Tipos de Tarefa</h2></div>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
                </div>
                <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
                    {activeTab === 'LIST' ? (
                        <div className="space-y-4">
                            <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg text-sm text-blue-800 mb-6"><p>Crie novos tipos de tarefas personalizados com campos e etapas específicas.</p></div>
                            <div className="space-y-2">
                                {categories.map(cat => (
                                    <div key={cat.id} className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between">
                                        <div><h3 className="font-bold text-slate-800">{cat.label}</h3><p className="text-xs text-slate-500">{cat.isNative ? 'Padrão do Sistema' : `${cat.stages.length} etapas definidas`}</p></div>
                                        <div className="flex gap-2">{cat.isNative ? (<span className="px-3 py-1 bg-slate-100 text-slate-500 text-xs rounded-full font-medium">Nativo</span>) : (<><button onClick={() => handleEdit(cat)} className="px-3 py-1.5 text-sm bg-white border border-slate-300 hover:bg-slate-50 rounded-lg text-slate-700 font-medium">Editar</button><button onClick={() => handleDelete(cat.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button></>)}</div>
                                    </div>
                                ))}
                            </div>
                            <button onClick={handleCreate} className="w-full py-3 mt-4 border-2 border-dashed border-slate-300 rounded-lg text-slate-500 hover:border-brand-500 hover:text-brand-600 font-medium flex items-center justify-center gap-2 transition-colors"><Plus size={20} /> Criar Novo Tipo Personalizado</button>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                                <label className="block text-sm font-bold text-slate-700 mb-1">Nome</label>
                                <input type="text" value={editLabel} onChange={(e) => setEditLabel(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md outline-none focus:ring-2 focus:ring-brand-500" placeholder="Ex: Manutenção" />
                            </div>
                            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                                <h3 className="font-bold text-slate-800 mb-3 border-b pb-2">Campos</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={editFields.op} onChange={(e) => setEditFields({ ...editFields, op: e.target.checked })} className="w-4 h-4 text-brand-600 rounded" /><span className="text-sm text-slate-700">Campo OP</span></label>
                                    <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={editFields.pedido} onChange={(e) => setEditFields({ ...editFields, pedido: e.target.checked })} className="w-4 h-4 text-brand-600 rounded" /><span className="text-sm text-slate-700">Campo Pedido</span></label>
                                    <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={editFields.item} onChange={(e) => setEditFields({ ...editFields, item: e.target.checked })} className="w-4 h-4 text-brand-600 rounded" /><span className="text-sm text-slate-700">Campo Item</span></label>
                                    <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={editFields.rnc} onChange={(e) => setEditFields({ ...editFields, rnc: e.target.checked })} className="w-4 h-4 text-brand-600 rounded" /><span className="text-sm text-slate-700">Campo RNC</span></label>
                                    <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={editFields.visitation} onChange={(e) => setEditFields({ ...editFields, visitation: e.target.checked })} className="w-4 h-4 text-brand-600 rounded" /><span className="text-sm text-slate-700">Agendamento de Visita</span></label>
                                </div>
                                <div className="mt-4"><label className="block text-sm font-bold text-slate-700 mb-1">Modo de Prazo</label><select value={editFields.deadlineMode} onChange={(e) => setEditFields({ ...editFields, deadlineMode: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-md"><option value="PRIORITY">Prioridade + Data</option><option value="DATE">Apenas Data</option></select></div>
                            </div>
                            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                                <h3 className="font-bold text-slate-800 mb-3 border-b pb-2">Etapas</h3>
                                <div className="space-y-2 mb-4">
                                    {editStages.map((stage, idx) => (
                                        <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2 rounded border border-slate-200">
                                            <div className="flex flex-col gap-0.5 text-slate-400"><button onClick={() => moveStage(idx, -1)} disabled={idx === 0} className="hover:text-brand-600 disabled:opacity-30">▲</button><button onClick={() => moveStage(idx, 1)} disabled={idx === editStages.length - 1} className="hover:text-brand-600 disabled:opacity-30">▼</button></div>
                                            <span className="flex-1 font-medium text-slate-700">{stage}</span>
                                            <button onClick={() => removeStage(idx)} className="text-slate-400 hover:text-red-500"><Trash2 size={16} /></button>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex gap-2"><input type="text" value={newStageName} onChange={(e) => setNewStageName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addStage())} placeholder="Nova etapa..." className="flex-1 px-3 py-2 border border-slate-300 rounded-md outline-none focus:ring-2 focus:ring-brand-500" /><button onClick={addStage} className="bg-slate-800 text-white px-4 py-2 rounded-md hover:bg-slate-700">Adicionar</button></div>
                            </div>
                            <div className="flex justify-end gap-3 pt-4"><button onClick={() => setActiveTab('LIST')} className="px-4 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg">Cancelar</button><button onClick={saveCurrentEdit} className="px-6 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-lg flex items-center gap-2"><Check size={18} /> Salvar Tipo</button></div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// 2. Login Screen (Manual Auth)
const LoginScreen = ({ onLogin }) => {
    const [isRegistering, setIsRegistering] = useState(false);
    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [loading, setLoading] = useState(false);

    const handleAction = async (e) => {
        e.preventDefault();
        setError('');
        setSuccessMsg('');
        setLoading(true);

        if (!email.trim() || !password.trim() || (isRegistering && !username.trim())) {
            setError('Por favor, preencha todos os campos.');
            setLoading(false);
            return;
        }

        try {
            if (isRegistering) {
                // 1. Check if user already exists
                let { data: existingUser, error: selectError } = await supabase
                    .from('users')
                    .select('email')
                    .eq('email', email)
                    .single();

                if (selectError && selectError.code !== 'PGRST116') { // Ignore 'exact one row' error
                    throw selectError;
                }
                if (existingUser) {
                    throw new Error('Este e-mail já está em uso.');
                }

                // 2. Insert new user
                // SECURITY WARNING: Storing plain text passwords. This is NOT secure.
                // In a real application, this logic must be on a server with password hashing (e.g., bcrypt).
                const { data: newUser, error: insertError } = await supabase
                    .from('users')
                    .insert({
                        username,
                        email,
                        password_hash: password // Storing plain text password
                    })
                    .select()
                    .single();

                if (insertError) throw insertError;

                setSuccessMsg('Conta criada com sucesso! Faça o login.');
                setIsRegistering(false);
                setPassword('');

            } else { // Logging in
                // 1. Fetch user by email
                let { data: user, error: selectError } = await supabase
                    .from('users')
                    .select('*')
                    .eq('email', email)
                    .single();

                if (selectError || !user) {
                    throw new Error('E-mail ou senha inválidos.');
                }

                // 2. Compare password (insecure plain text comparison)
                if (user.password_hash !== password) {
                    throw new Error('E-mail ou senha inválidos.');
                }

                onLogin(user);
            }
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200">
                <div className="bg-brand-600 p-8 text-center relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-full bg-white/10 opacity-50 transform rotate-12 scale-150 pointer-events-none"></div>
                    <div className="relative z-10"><div className="mx-auto bg-white/20 w-16 h-16 rounded-xl flex items-center justify-center text-white mb-4 backdrop-blur-sm shadow-lg"><CheckSquare size={32} strokeWidth={3} /></div><h1 className="text-2xl font-bold text-white mb-2">AssisTecApp</h1><p className="text-brand-100 text-sm">{isRegistering ? 'Crie sua conta' : 'Entre para gerenciar tarefas'}</p></div>
                </div>
                <div className="p-8">
                    <form onSubmit={handleAction} className="space-y-5">
                        {error && (<div className="bg-red-50 text-red-600 p-3 rounded-lg text-xs font-medium flex items-center gap-2"><AlertCircle size={14} />{error}</div>)}
                        {successMsg && (<div className="bg-emerald-50 text-emerald-600 p-3 rounded-lg text-xs font-medium flex items-center gap-2"><CheckSquare size={14} />{successMsg}</div>)}

                        {isRegistering && (
                            <div><label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">Usuário</label><div className="relative"><User className="absolute left-3 top-2.5 text-slate-400" size={18} /><input type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none" placeholder="Seu nome de usuário" /></div></div>
                        )}

                        <div><label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">E-mail</label><div className="relative"><Mail className="absolute left-3 top-2.5 text-slate-400" size={18} /><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none" placeholder="seu@email.com" autoFocus /></div></div>
                        <div><label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">Senha</label><div className="relative"><Lock className="absolute left-3 top-2.5 text-slate-400" size={18} /><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none" placeholder="Sua senha" /></div></div>
                        <button type="submit" disabled={loading} className="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-3 rounded-lg shadow-lg shadow-brand-500/20 flex items-center justify-center gap-2 transition-all active:scale-95 mt-2 disabled:opacity-50">
                            {loading ? <Loader2 className="animate-spin" /> : (isRegistering ? <><UserPlus size={20} /><span>Criar Conta</span></> : <><LogIn size={20} /><span>Entrar</span></>)}
                        </button>
                    </form>
                    <div className="mt-6 pt-4 border-t border-slate-100 text-center"><button onClick={() => { setIsRegistering(!isRegistering); setError(''); setSuccessMsg(''); setPassword(''); }} className="text-sm text-slate-500 hover:text-brand-600 font-medium transition-colors">{isRegistering ? 'Já tem uma conta? Faça login' : 'Não tem conta? Registre-se'}</button></div>
                </div>
            </div>
        </div>
    );
};

// 3. Task Card
const StatusBgColors = {
    [TaskStatus.TO_START]: 'bg-slate-100 border-slate-300',
    [TaskStatus.IN_PROGRESS]: 'bg-blue-100 border-blue-300',
    [TaskStatus.WAITING_CLIENT]: 'bg-amber-100 border-amber-300',
    [TaskStatus.CANCELED]: 'bg-red-100 border-red-300',
    [TaskStatus.DONE]: 'bg-emerald-100 border-emerald-300',

};

const TaskCard = ({ task, onEdit, onDelete, users, currentUser }) => {
    const canEdit = task.user_id === currentUser?.id || (task.assigned_users && task.assigned_users.includes(currentUser?.id));
    const handleDragStart = (e) => {
        e.dataTransfer.setData('taskId', task.id);
        e.dataTransfer.effectAllowed = 'move';
    };

    const dateStr = task.due_date ? new Date(task.due_date).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : null;
    const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== TaskStatus.DONE;
    const activeStagesCount = task.stages ? Object.values(task.stages).filter((s) => s?.active).length : 0;
    const completedStagesCount = task.stages ? Object.values(task.stages).filter(s => ['COMPLETED', 'SOLUCIONADO', 'FINALIZADO'].includes(s.status)).length : 0;
    const progressPct = activeStagesCount > 0 ? Math.round((completedStagesCount / activeStagesCount) * 100) : 0;

    return (
        <div
            draggable={canEdit}
            onDragStart={handleDragStart}
            className={`bg-white p-3 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-all group relative animate-in fade-in duration-300 flex flex-col cursor-pointer hover:-translate-y-0.5 active:grayscale-[0.5] active:scale-95 ${!canEdit ? 'opacity-90' : ''}`}
            onClick={() => onEdit(task)}
        >
            <div className="flex justify-between items-start mb-1.5">
                <div className="flex gap-1 items-center">
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider ${PriorityColors[task.priority]}`}>
                        {task.priority === Priority.LOW ? 'Baixa' : task.priority === Priority.MEDIUM ? 'Média' : 'Alta'}
                    </span>
                    {task.visibility === 'PRIVATE' && <Lock size={10} className="text-amber-500" title="Privada" />}
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {canEdit && <button onClick={(e) => { e.stopPropagation(); onDelete(task.id); }} className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={12} /></button>}
                </div>
            </div>

            <h3 className="font-bold text-slate-800 mb-1 leading-tight text-xs break-words">
                <span className="text-slate-600 block text-[10px] uppercase tracking-wide opacity-75">{task.client || 'Sem Cliente'}</span>
                {task.title}
            </h3>
            {task.description && <p className="text-slate-500 text-[10px] mb-2 line-clamp-1 leading-relaxed">{task.description}</p>}

            <div className="mt-auto space-y-1.5">
                <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-slate-200/50">
                    <div className={`flex items-center gap-1 ${isOverdue ? 'text-red-500 font-bold' : 'text-slate-400'}`}>
                        {dateStr ? <><Calendar size={10} /><span>{dateStr}</span></> : null}
                    </div>
                    {/* Assignees Avatars */}
                    <div className="flex -space-x-1.5 overflow-hidden">
                        {users && task.assigned_users && task.assigned_users.map(uId => {
                            const u = users.find(user => user.id === uId);
                            if (!u) return null;
                            return (
                                <div
                                    key={uId}
                                    className="w-4 h-4 rounded-full border border-white flex items-center justify-center text-white font-bold text-[7px]"
                                    style={{ backgroundColor: u.color }}
                                    title={u.username}
                                >
                                    {u.username[0].toUpperCase()}
                                </div>
                            );
                        })}
                    </div>
                </div>
                {activeStagesCount > 0 && (
                    <div className="flex items-center gap-2 mt-1">
                        <div className="h-1.5 flex-1 bg-slate-100 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-brand-500 rounded-full transition-all duration-500"
                                style={{ width: `${progressPct}%` }}
                            />
                        </div>
                        <span className="text-[9px] font-bold text-slate-500">{progressPct}%</span>
                    </div>
                )}
            </div>
            {/* Corner Fold Effect */}
            <div className="absolute top-0 right-0 w-3 h-3 bg-slate-100 rounded-bl-lg opacity-50 group-hover:opacity-100 transition-opacity"></div>
        </div >
    );
};

// 4. Notes Panel
const NotesPanel = ({ isOpen, onClose, notes, onSave, onDelete, currentUser, horizontal = false }) => {
    const [content, setContent] = useState('');
    const [date, setDate] = useState('');
    const [isPublic, setIsPublic] = useState(false);
    const [priority, setPriority] = useState('LOW');
    const [loading, setLoading] = useState(false);
    const [editingNote, setEditingNote] = useState(null);
    const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' or 'MY'
    const [showToday, setShowToday] = useState(false);
    const [isFormOpen, setIsFormOpen] = useState(false);

    const todayStr = new Date().toISOString().split('T')[0];

    useEffect(() => {
        if (editingNote) {
            setContent(editingNote.content);
            setDate(editingNote.note_date || '');
            setIsPublic(editingNote.is_public);
            setPriority(editingNote.priority || 'LOW');
            setIsFormOpen(true);
        } else {
            setContent('');
            setDate('');
            setIsPublic(false);
            setPriority('LOW');
            // Don't auto-close form when cancelling edit, to allow adding new note easily if needed
        }
    }, [editingNote]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!content.trim()) return;
        setLoading(true);
        try {
            const payload = {
                content,
                note_date: date || null,
                is_public: isPublic,
                priority
            };
            if (editingNote) payload.id = editingNote.id;

            await onSave(payload);
            setEditingNote(null);
            setContent('');
            setDate('');
            setIsPublic(false);
            setPriority('LOW');
            setIsFormOpen(false);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const filteredNotes = useMemo(() => {
        let list = [...notes];
        if (filterMode === 'MY') {
            list = list.filter(n => n.user_id === currentUser.id);
        }
        if (showToday) {
            list = list.filter(n => {
                // Notes with dates: show only if date matches today
                if (n.note_date) {
                    return n.note_date === todayStr;
                }
                // Notes without dates: always show (they're treated as current day)
                return true;
            });
        }
        return list;
    }, [notes, filterMode, showToday, currentUser, todayStr]);

    const priorityColors = {
        LOW: 'bg-white border-slate-200',
        MEDIUM: 'bg-amber-200 border-amber-400 shadow-orange-100',
        HIGH: 'bg-rose-200 border-rose-400 shadow-rose-100'
    };

    if (!isOpen) return null;

    return (
        <div className={`${horizontal ? 'w-full' : 'w-80'} h-full max-h-full bg-white rounded-xl border border-slate-200 flex flex-col animate-in slide-in-from-right duration-300 overflow-hidden shadow-sm`}>
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50 shrink-0">
                <h3 className="font-bold text-slate-700 flex items-center gap-2 text-sm">
                    <StickyNote size={18} className="text-brand-500" /> Notas e Lembretes
                </h3>
                <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>

            <div className={`flex-1 overflow-y-auto p-4 custom-scrollbar bg-slate-50/30 ${horizontal ? 'space-y-0 flex gap-4' : 'space-y-4'}`}>
                {/* Left side in horizontal, or top in vertical */}
                <div className={`${horizontal ? 'w-72 shrink-0 space-y-4' : 'space-y-4'}`}>
                    {/* Filters */}
                    <div className="flex flex-col gap-2 p-1.5 bg-slate-100/80 rounded-xl border border-slate-200/50">
                        <div className="flex gap-1">
                            <button
                                onClick={() => setFilterMode('ALL')}
                                className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all ${filterMode === 'ALL' ? 'bg-white text-brand-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:bg-slate-200'}`}
                            >
                                Todas Públicas
                            </button>
                            <button
                                onClick={() => setFilterMode('MY')}
                                className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all ${filterMode === 'MY' ? 'bg-white text-brand-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:bg-slate-200'}`}
                            >
                                Minhas Notas
                            </button>
                        </div>
                        <button
                            onClick={() => setShowToday(!showToday)}
                            className={`w-full py-1.5 text-[10px] font-black rounded-lg transition-all flex items-center justify-center gap-1.5 ${showToday ? 'bg-brand-600 text-white shadow-md' : 'bg-white text-slate-500 border border-slate-200'}`}
                        >
                            <CalendarIcon size={12} /> {showToday ? 'Mostrando Hoje' : 'Filtrar por Hoje'}
                        </button>
                    </div>

                    {/* New Note Toggle - Cleaner & Smaller */}
                    {!isFormOpen && !editingNote && (
                        <button
                            onClick={() => setIsFormOpen(true)}
                            className="w-full py-2 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 hover:text-brand-600 hover:border-brand-400 hover:bg-brand-50/50 transition-all flex items-center justify-center gap-2 group bg-white/50"
                        >
                            <Plus size={16} className="group-hover:scale-110 transition-transform" />
                            <span className="text-[10px] font-black uppercase tracking-tight">Nova Anotação</span>
                        </button>
                    )}

                    {isFormOpen && (
                        <form onSubmit={handleSubmit} className="space-y-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/50 animate-in zoom-in-95 duration-200">
                            <div className="flex justify-between items-center mb-1">
                                <span className="text-[10px] font-bold text-brand-600 uppercase tracking-widest">{editingNote ? 'Editar Nota' : 'Nova Nota'}</span>
                                <button type="button" onClick={() => { setEditingNote(null); setIsFormOpen(false); }} className="text-slate-400 hover:text-red-500 p-1"><X size={14} /></button>
                            </div>
                            <textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                placeholder="Escreva um lembrete..."
                                className="w-full h-24 px-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none resize-none bg-slate-50/50 font-medium placeholder:text-slate-400"
                                required
                            />
                            <div className="flex flex-col gap-2">
                                <div className="flex gap-2">
                                    <input
                                        type="date"
                                        value={date}
                                        onChange={(e) => setDate(e.target.value)}
                                        className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-brand-500 font-bold bg-slate-50/50"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setIsPublic(!isPublic)}
                                        className={`px-3 py-2 rounded-lg text-xs font-bold transition-all border flex items-center gap-2 ${isPublic ? 'bg-brand-50 border-brand-200 text-brand-600 shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-500'}`}
                                    >
                                        {isPublic ? <Users size={14} /> : <Lock size={14} />}
                                        {isPublic ? 'Público' : 'Privado'}
                                    </button>
                                </div>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {['LOW', 'MEDIUM', 'HIGH'].map(p => (
                                        <button
                                            key={p}
                                            type="button"
                                            onClick={() => setPriority(p)}
                                            className={`py-1.5 text-[9px] font-black rounded-lg uppercase transition-all border ${priority === p ? (p === 'HIGH' ? 'bg-rose-600 border-rose-700 text-white shadow-md' : p === 'MEDIUM' ? 'bg-orange-600 border-orange-700 text-white shadow-md' : 'bg-slate-700 border-slate-800 text-white shadow-md') : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'}`}
                                        >
                                            {p === 'LOW' ? 'Baixa' : p === 'MEDIUM' ? 'Média' : 'Alta'}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className={`w-full font-black py-2.5 rounded-xl text-xs transition-all shadow-lg active:scale-95 disabled:opacity-50 uppercase tracking-widest ${editingNote ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-200' : 'bg-brand-600 hover:bg-brand-700 text-white shadow-brand-200'}`}
                            >
                                {loading ? 'Salvando...' : editingNote ? 'Salvar Alterações' : 'Criar Agora'}
                            </button>
                        </form>
                    )}
                </div>

                <div className={`flex-1 py-1 ${horizontal ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 content-start' : 'space-y-3'}`}>
                    {filteredNotes.map(note => (
                        <div key={note.id} className={`p-4 rounded-2xl border-2 group relative transition-all shadow-md h-fit ${priorityColors[note.priority || 'LOW']} ${note.priority === 'HIGH' ? 'border-rose-400' : note.priority === 'MEDIUM' ? 'border-orange-400' : 'border-slate-200'}`}>
                            <div className="flex justify-between items-start mb-2">
                                <span className={`text-[10px] font-black flex items-center gap-1.5 uppercase tracking-tighter ${note.priority === 'HIGH' ? 'text-rose-800' : note.priority === 'MEDIUM' ? 'text-orange-900' : 'text-slate-500'}`}>
                                    {note.is_public ? <Users size={12} className="opacity-70" /> : <Lock size={12} className="opacity-70" />}
                                    {note.note_date ? new Date(note.note_date).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : 'Sem data'}
                                </span>
                                {note.user_id === currentUser.id && (
                                    <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-all scale-90 group-hover:scale-100">
                                        <button onClick={() => setEditingNote(note)} className="p-1.5 bg-white/50 rounded-lg text-slate-700 hover:text-brand-600 hover:bg-white transition-all shadow-sm border border-slate-200" title="Editar"><Edit2 size={12} /></button>
                                        <button onClick={() => onDelete(note.id)} className="p-1.5 bg-white/50 rounded-lg text-slate-700 hover:text-red-600 hover:bg-white transition-all shadow-sm border border-slate-200" title="Excluir"><Trash2 size={12} /></button>
                                    </div>
                                )}
                            </div>
                            <p className={`text-xs whitespace-pre-wrap leading-relaxed font-bold break-words line-clamp-3 text-ellipsis overflow-hidden ${note.priority === 'HIGH' ? 'text-rose-950' : note.priority === 'MEDIUM' ? 'text-orange-950' : 'text-slate-800'}`}>{note.content}</p>
                            {note.user_id !== currentUser.id && (
                                <div className="mt-3 pt-2.5 border-t border-black/5 text-[10px] text-slate-600 font-bold flex items-center gap-1.5">
                                    <div className="w-5 h-5 rounded-full bg-brand-100 flex items-center justify-center text-brand-600 text-[8px] border border-brand-200">
                                        {note.users?.username?.[0].toUpperCase()}
                                    </div>
                                    <span className="italic">@{note.users?.username || 'Usuário'}</span>
                                </div>
                            )}
                        </div>
                    ))}
                    {filteredNotes.length === 0 && (
                        <div className={`text-center py-10 opacity-40 ${horizontal ? 'col-span-full' : ''}`}>
                            <StickyNote size={32} className="mx-auto mb-2 text-slate-300" />
                            <p className="text-xs text-slate-500 italic">Nenhuma nota encontrada</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// 5. Calendar View
const CalendarView = ({ tasks, onEditTask, onUpdateTask, notes = [] }) => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [viewMode, setViewMode] = useState('MONTH'); // MONTH, YEAR, DAY
    const [selectedEventId, setSelectedEventId] = useState(null);
    const [dragOverDate, setDragOverDate] = useState(null);
    const calendarRef = useRef(null);
    const popupRef = useRef(null); // New ref for the popup

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const day = currentDate.getDate();
    const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

    const getDaysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
    const getFirstDayOfMonth = (y, m) => new Date(y, m, 1).getDay();

    useEffect(() => {
        const handleClickOutside = (event) => {
            // Close if clicking outside the popup (if it exists)
            // We ignore clicks inside the popupRef
            if (popupRef.current && !popupRef.current.contains(event.target)) {
                setSelectedEventId(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const todayStr = useMemo(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }, []);

    // Extração de eventos
    const events = useMemo(() => {
        const extractedEvents = [];
        for (const task of tasks) {
            if (task.status === TaskStatus.DONE || task.status === TaskStatus.CANCELED) continue; // DONE and CANCELED tasks hidden

            let mainIdentifier = task.title;
            if (task.category === Category.DEVELOPMENT) {
                mainIdentifier = (task.client && task.client.trim() !== '') ? task.client : task.title;
            }

            if (task.stages) {
                for (const [stageName, stage] of Object.entries(task.stages)) {
                    if (!stage) continue;
                    const isStageFinished = ['COMPLETED', 'SOLUCIONADO', 'FINALIZADO', 'DEVOLVIDO'].includes(stage.status);
                    if (isStageFinished) continue;
                    if (stage.active && stage.date) {
                        if (stageName === 'Agendamento de Visita') {
                            extractedEvents.push({
                                id: `${task.id}-visit`,
                                taskId: task.id,
                                date: stage.date,
                                title: `${mainIdentifier} / Visita`,
                                type: 'VISIT',
                                isCompleted: false,
                                originalTask: task,
                                stageName: stageName,
                                detailsData: stage.visitationDetails || {}
                            });
                        } else {
                            extractedEvents.push({
                                id: `${task.id}-${stageName}`,
                                taskId: task.id,
                                date: stage.date,
                                title: `${mainIdentifier} / ${stageName}`,
                                type: 'PRODUCTION',
                                isCompleted: false,
                                originalTask: task,
                                stageName: stageName,
                                detailsData: { description: stage.description }
                            });
                        }
                    }
                }
            }
            if (task.due_date) {
                extractedEvents.push({
                    id: `${task.id}-due`,
                    taskId: task.id,
                    date: task.due_date,
                    title: `${mainIdentifier} / Entrega`,
                    type: 'DEADLINE',
                    isCompleted: false,
                    originalTask: task,
                    detailsData: { description: task.description }
                });
            }

            // Include Travel dates if defined
            if (task.travels && Array.isArray(task.travels)) {
                task.travels.forEach((travel, idx) => {
                    if (travel.isDateDefined && travel.date) {
                        const teamStr = Array.isArray(travel.team) ? travel.team.filter(Boolean).join(', ') : '';
                        extractedEvents.push({
                            id: `${task.id}-travel-${travel.id || idx}`,
                            taskId: task.id,
                            date: travel.date,
                            title: `${mainIdentifier} / Viagem${teamStr ? ` (${teamStr})` : ''}`,
                            type: 'VISIT',
                            isCompleted: false,
                            originalTask: task,
                            travelId: travel.id,
                            travelIdx: idx,
                            // stageName: 'Agendamento de Visita', // REMOVED: confusing drag logic
                            detailsData: { description: `Viagem agendada. Contato: ${travel.contacts || 'Não informado'} (${travel.role || '-'})` }
                        });
                    }
                });
            }
        }
        return extractedEvents;
    }, [tasks]);

    // Handlers
    const handleMoveEvent = async (eventId, newDate) => {
        const ev = events.find(e => e.id === eventId);
        if (!ev) return;
        const task = ev.originalTask;
        if (ev.type === 'DEADLINE') {
            onUpdateTask({ ...task, due_date: newDate });
        } else if (ev.type === 'VISIT' && (ev.travelId !== undefined || ev.travelIdx !== undefined)) {
            // Find the travel to update
            let targetIdx = -1;
            if (ev.travelId) {
                targetIdx = task.travels.findIndex(tr => tr.id === ev.travelId);
            }
            if (targetIdx === -1 && ev.travelIdx !== undefined) {
                targetIdx = ev.travelIdx;
            }

            if (targetIdx !== -1 && task.travels[targetIdx]) {
                const updatedTravels = [...task.travels];
                updatedTravels[targetIdx] = {
                    ...updatedTravels[targetIdx],
                    date: newDate,
                    id: updatedTravels[targetIdx].id || crypto.randomUUID() // Ensure ID on move
                };
                onUpdateTask({ ...task, travels: updatedTravels });
            }
        } else {
            const updatedStages = { ...task.stages };
            updatedStages[ev.stageName] = { ...updatedStages[ev.stageName], date: newDate };
            onUpdateTask({ ...task, stages: updatedStages });
        }
    };

    const renderHeader = () => {
        const monthYear = `${monthNames[month]} ${year}`;
        return (
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                    <button onClick={() => setViewMode('MONTH')} className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${viewMode === 'MONTH' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Mês</button>
                    <button onClick={() => setViewMode('YEAR')} className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${viewMode === 'YEAR' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Ano</button>
                </div>
                <h2 className="text-lg font-bold text-slate-800 tracking-tight">{monthYear}</h2>
                <div className="flex items-center gap-2">
                    <button onClick={() => setCurrentDate(new Date(year, month - 1))} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><ChevronLeft size={20} /></button>
                    <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1.5 text-xs font-bold text-brand-600 hover:bg-brand-50 rounded-lg transition-colors border border-brand-100">Hoje</button>
                    <button onClick={() => setCurrentDate(new Date(year, month + 1))} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><ChevronRight size={20} /></button>
                </div>
            </div>
        );
    };

    const renderDays = () => {
        const days = [];
        const daysOfWeek = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
        for (let i = 0; i < 7; i++) {
            days.push(<div key={i} className="text-center py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50/50 border-b border-slate-200">{daysOfWeek[i]}</div>);
        }
        return <div className="grid grid-cols-7">{days}</div>;
    };

    const renderCells = () => {
        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month + 1, 0);
        const startDate = new Date(year, month, 1 - monthStart.getDay());
        const endDate = new Date(year, month + 1, 7 - monthEnd.getDay() - 1);

        const rows = [];
        let days = [];
        let day = new Date(startDate);
        while (day <= endDate) {
            for (let i = 0; i < 7; i++) {
                const formattedDate = day.toISOString().split('T')[0];
                const dayEvents = events.filter(e => e.date === formattedDate);
                const dayNotes = notes.filter(n => n.note_date === formattedDate);
                const isCurrentMonth = day.getMonth() === month;
                const isToday = formattedDate === todayStr;
                const isSelected = dragOverDate === formattedDate;

                const currentDay = new Date(day);
                days.push(
                    <div
                        key={day.toString()}
                        className={`min-h-[120px] bg-white border-r border-b border-slate-100 relative group/cell transition-all flex flex-col ${!isCurrentMonth ? 'bg-slate-50/30' : ''} ${isSelected ? 'bg-brand-50/50' : ''}`}
                        onDragOver={(e) => { e.preventDefault(); setDragOverDate(formattedDate); }}
                        onDragLeave={() => setDragOverDate(null)}
                        onDrop={(e) => {
                            e.preventDefault();
                            setDragOverDate(null);
                            const eventId = e.dataTransfer.getData('eventId');
                            handleMoveEvent(eventId, formattedDate);
                        }}
                    >
                        <div className="flex justify-between items-center p-2">
                            <span className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full transition-transform group-hover/cell:scale-110 ${isToday ? 'bg-brand-600 text-white shadow-md' : isCurrentMonth ? 'text-slate-700' : 'text-slate-300'}`}>
                                {currentDay.getDate()}
                            </span>
                            {dayNotes.length > 0 && (
                                <div className="relative group/note cursor-pointer">
                                    <StickyNote size={14} className="text-amber-500 fill-amber-100 animate-in zoom-in duration-300" />
                                    <div className="absolute top-full right-0 z-50 bg-white border border-slate-200 shadow-xl rounded-lg p-2 w-48 hidden group-hover/note:block animate-in fade-in zoom-in duration-150">
                                        <p className="text-[10px] font-bold text-slate-400 mb-1 border-b pb-1">NOTAS DO DIA</p>
                                        <div className="space-y-1.5">
                                            {dayNotes.map(n => (
                                                <p key={n.id} className="text-xs text-slate-600 border-l-2 border-amber-300 pl-1.5 line-clamp-2">{n.content}</p>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="flex-1 px-1.5 pb-2 space-y-1 overflow-y-auto custom-scrollbar max-h-[90px]">
                            {dayEvents.map(ev => {
                                const isVisit = ev.type === 'VISIT';
                                const isDeadline = ev.type === 'DEADLINE';
                                const colorClass = isVisit ? 'bg-blue-50 text-blue-700 border-blue-200' : isDeadline ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-slate-50 text-slate-700 border-slate-200';
                                return (
                                    <div
                                        key={ev.id}
                                        draggable
                                        onDragStart={(e) => { e.dataTransfer.setData('eventId', ev.id); e.dataTransfer.effectAllowed = 'move'; }}
                                        onClick={(e) => { e.stopPropagation(); setSelectedEventId(ev.id); }}
                                        className={`group/ev text-[10px] p-1.5 rounded-md border truncate cursor-pointer transition-all shadow-sm hover:translate-x-0.5 active:grayscale-[0.5] ${colorClass} ${selectedEventId === ev.id ? 'ring-2 ring-brand-400 ring-offset-1' : ''}`}
                                        title={ev.title}
                                    >
                                        <span className="flex items-center gap-1">
                                            {isVisit && <MapPin size={10} />}
                                            {isDeadline && <AlertCircle size={10} />}
                                            {!isVisit && !isDeadline && <Check size={10} />}
                                            <span className="truncate">{ev.title}</span>
                                        </span>
                                        {selectedEventId === ev.id && (
                                            <div
                                                className="absolute left-full top-0 ml-2 z-[60] bg-white border border-slate-200 shadow-2xl rounded-xl p-4 w-72 animate-in fade-in zoom-in duration-200"
                                                ref={calendarRef}
                                            >
                                                <div className="flex justify-between items-start mb-3">
                                                    <h4 className="text-sm font-bold text-slate-800 leading-tight pr-4">{ev.title}</h4>
                                                    <div className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${isDeadline ? 'bg-rose-100 text-rose-700' : 'bg-brand-100 text-brand-700'}`}>
                                                        {ev.type}
                                                    </div>
                                                </div>
                                                <div className="space-y-3">
                                                    <p className="text-xs text-slate-500 leading-relaxed font-medium">{ev.detailsData?.description || 'Nenhuma descrição disponível'}</p>
                                                    <div className="flex gap-2 pt-2 border-t border-slate-100">
                                                        <button onClick={() => onEditTask(ev.originalTask)} className="flex-1 bg-brand-600 hover:bg-brand-700 text-white text-[10px] font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5"><Eye size={14} /> Detalhes</button>
                                                        <button onClick={() => setSelectedEventId(null)} className="px-3 py-2 text-slate-400 hover:text-slate-600 text-[10px] font-bold rounded-lg transition-colors border border-slate-200">Fechar</button>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                );
                day.setDate(day.getDate() + 1);
            }
        }
        return <div className="grid grid-cols-7 border-l border-t border-slate-100">{days}</div>;
    };
    const handlePrev = () => {
        if (viewMode === 'MONTH') setCurrentDate(new Date(year, month - 1, 1));
        else if (viewMode === 'DAY') setCurrentDate(new Date(year, month, day - 1));
        else setCurrentDate(new Date(year - 1, month, 1));
    };
    const handleNext = () => {
        if (viewMode === 'MONTH') setCurrentDate(new Date(year, month + 1, 1));
        else if (viewMode === 'DAY') setCurrentDate(new Date(year, month, day + 1));
        else setCurrentDate(new Date(year + 1, month, 1));
    };
    const handleToday = () => { setCurrentDate(new Date()); setViewMode('MONTH'); };
    const handleMonthClick = (monthIndex) => { setCurrentDate(new Date(year, monthIndex, 1)); setViewMode('MONTH'); };
    const handleDayDoubleClick = (dayNum) => { setCurrentDate(new Date(year, month, dayNum)); setViewMode('DAY'); };

    // Drag
    const handleDragStart = (e, event) => { e.stopPropagation(); e.dataTransfer.setData('application/json', JSON.stringify({ taskId: event.taskId, type: event.type, stageName: event.stageName, travelId: event.travelId, travelIdx: event.travelIdx })); e.dataTransfer.effectAllowed = 'move'; };
    const handleDragOver = (e, dateStr) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (dragOverDate !== dateStr) setDragOverDate(dateStr); };
    const handleDrop = (e, targetDateStr) => {
        e.preventDefault(); setDragOverDate(null);
        const dataStr = e.dataTransfer.getData('application/json');
        if (!dataStr) return;
        try {
            const { taskId, type, stageName } = JSON.parse(dataStr);
            const task = tasks.find(t => t.id === taskId);
            if (!task) return;
            if (type === 'DEADLINE') onUpdateTask({ id: taskId, due_date: targetDateStr });
            else if (type === 'VISIT' && !stageName) {
                // It is a Travel event from 'travels' array
                const { travelId, travelIdx } = JSON.parse(dataStr);
                let targetIdx = -1;
                if (travelId) targetIdx = task.travels.findIndex(tr => tr.id === travelId);
                if (targetIdx === -1 && travelIdx !== undefined) targetIdx = travelIdx;

                if (targetIdx !== -1 && task.travels[targetIdx]) {
                    const updatedTravels = [...task.travels];
                    updatedTravels[targetIdx] = {
                        ...updatedTravels[targetIdx],
                        date: targetDateStr,
                        id: updatedTravels[targetIdx].id || crypto.randomUUID()
                    };
                    onUpdateTask({ id: taskId, travels: updatedTravels });
                }
            } else if ((type === 'PRODUCTION' || type === 'VISIT') && stageName) {
                const currentStage = task.stages[stageName];
                if (currentStage) onUpdateTask({ id: taskId, stages: { ...task.stages, [stageName]: { ...currentStage, date: targetDateStr } } });
            }
        } catch (error) { console.error(error); }
    };

    // Status Change
    const handleStatusChange = (event, newStatus) => {
        if (event.type === 'DEADLINE') {
            onUpdateTask({ id: event.originalTask.id, status: newStatus });
        } else if (event.stageName) {
            const stage = event.originalTask.stages[event.stageName];
            onUpdateTask({ id: event.originalTask.id, stages: { ...event.originalTask.stages, [event.stageName]: { ...stage, status: newStatus } } });
        }
        setSelectedEventId(null);
    };

    const getEventsForDay = (dayNum) => { const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`; return events.filter(e => e.date === dateStr); };
    const getEventsCountForMonth = (mIndex) => events.filter(e => { const [eY, eM] = e.date.split('-').map(Number); return eY === year && (eM - 1) === mIndex; }).length;

    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);
    const calendarDays = [];
    for (let i = 0; i < firstDay; i++) calendarDays.push(null);
    for (let i = 1; i <= daysInMonth; i++) calendarDays.push(i);

    // Event Details Renderer
    const renderDetails = (event) => {
        if (event.type === 'VISIT') {
            const details = event.detailsData;
            return (
                <div className="space-y-1 text-xs">
                    {details?.scheduledWith && <p><span className="font-semibold text-slate-700">Com:</span> {details.scheduledWith}</p>}
                    {details?.accompaniedBy && <p><span className="font-semibold text-slate-700">Acomp:</span> {details.accompaniedBy}</p>}
                    {details?.contactInfo && <p><span className="font-semibold text-slate-700">Contato:</span> {details.contactInfo}</p>}
                </div>
            )
        }
        return (
            <div className="text-xs">
                {event.detailsData.description ? <p className="text-slate-600 line-clamp-4">{event.detailsData.description}</p> : <p className="text-slate-400 italic">Sem descrição.</p>}
            </div>
        )
    };

    // Status Options Renderer
    const renderStatusOptions = (event) => {
        let options = [];
        let currentStatus = '';

        if (event.type === 'DEADLINE') {
            currentStatus = event.originalTask.status;
            options = Object.keys(TaskStatus).map(k => ({ value: k, label: StatusLabels[k] }));
        } else {
            // Stage Statuses
            currentStatus = event.originalTask.stages[event.stageName]?.status;
            options = [
                { value: 'NOT_STARTED', label: 'Não Iniciada' },
                { value: 'IN_PROGRESS', label: 'Em Andamento' },
                { value: 'COMPLETED', label: 'Finalizada' },
                // Add others if needed
            ];
            if (event.type === 'VISIT') {
                options = [
                    { value: 'NOT_STARTED', label: 'Não Iniciada' },
                    { value: 'IN_PROGRESS', label: 'Em Andamento' },
                    { value: 'COMPLETED', label: 'Finalizada' },
                ]
            }
        }

        return (
            <div className="mt-2 pt-2 border-t border-slate-100">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1 block">Alterar Status</label>
                <select
                    value={currentStatus}
                    onChange={(e) => handleStatusChange(event, e.target.value)}
                    className="w-full text-xs p-1.5 rounded border border-slate-200 bg-slate-50 outline-none focus:border-brand-500"
                >
                    {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
            </div>
        );
    }

    return (
        <div ref={calendarRef} className="h-full flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in zoom-in duration-300">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50">
                <div className="flex items-center gap-4">
                    <h2 className="text-2xl font-bold text-slate-800 capitalize min-w-[200px]">
                        {viewMode === 'MONTH' ? <>{monthNames[month]} <span className="text-slate-400 font-light">{year}</span></> :
                            viewMode === 'DAY' ? <>{day} de {monthNames[month]}</> :
                                <span className="text-slate-800 font-bold">{year}</span>}
                    </h2>
                    <div className="flex items-center bg-white rounded-lg border border-slate-300 shadow-sm">
                        <button onClick={handlePrev} className="p-2 hover:bg-slate-100 text-slate-600 rounded-l-lg"><ChevronLeft size={20} /></button>
                        <button onClick={handleToday} className="px-4 py-2 text-sm font-medium border-l border-r border-slate-300 hover:bg-slate-100 text-slate-700">Hoje</button>
                        <button onClick={handleNext} className="p-2 hover:bg-slate-100 text-slate-600 rounded-r-lg"><ChevronRight size={20} /></button>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex bg-slate-200 p-0.5 rounded-lg">
                        <button onClick={() => setViewMode('MONTH')} className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1 ${viewMode === 'MONTH' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}><CalendarIcon size={14} /> Mês</button>
                        <button onClick={() => setViewMode('YEAR')} className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1 ${viewMode === 'YEAR' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}><Grid size={14} /> Ano</button>
                    </div>
                    {viewMode === 'MONTH' && (<div className="hidden lg:flex gap-4 text-xs font-medium text-slate-500 border-l pl-4 border-slate-300"><div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-red-100 border border-red-300"></div><span>Atrasado</span></div><div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300"></div><span>Visita</span></div><div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-amber-100 border border-amber-300"></div><span>Etapa</span></div><div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-blue-100 border border-blue-300"></div><span>Prazo</span></div></div>)}
                    {viewMode === 'DAY' && <button onClick={() => setViewMode('MONTH')} className="text-xs text-brand-600 font-bold hover:underline">Voltar ao Mês</button>}
                </div>
            </div>

            {/* Content */}
            {viewMode === 'MONTH' && (
                <>
                    <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">{['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (<div key={d} className="py-2 text-center text-xs font-semibold text-slate-500 uppercase">{d}</div>))}</div>
                    <div className="flex-1 grid grid-cols-7 auto-rows-fr overflow-y-auto">
                        {calendarDays.map((calDay, index) => {
                            if (calDay === null) return <div key={`empty-${index}`} className="bg-slate-50/50 border-b border-r border-slate-100 min-h-[120px]" />;
                            const cDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(calDay).padStart(2, '0')}`;
                            const dEvents = getEventsForDay(calDay);
                            const isToday = calDay === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear();
                            const isDrag = dragOverDate === cDateStr;
                            return (
                                <div key={calDay} onDragOver={(e) => handleDragOver(e, cDateStr)} onDrop={(e) => handleDrop(e, cDateStr)} className={`border-b border-r border-slate-200 p-2 min-h-[120px] flex flex-col gap-1 group ${isDrag ? 'bg-emerald-50 ring-2 ring-emerald-400' : isToday ? 'bg-blue-50/30' : 'hover:bg-slate-50'}`}>
                                    <div className="flex justify-between items-start mb-1 cursor-pointer" onDoubleClick={() => handleDayDoubleClick(calDay)} title="Clique duplo para ver detalhes">
                                        <span className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full transition-all hover:scale-110 ${isToday ? 'bg-brand-600 text-white shadow-md' : 'text-slate-700 bg-white hover:bg-slate-200'}`}>{calDay}</span>
                                    </div>
                                    <div className="space-y-1 flex-1 relative">
                                        {dEvents.slice(0, dEvents.length > 3 ? 2 : dEvents.length).map(ev => {
                                            const isOver = ev.date < todayStr && !ev.isCompleted;
                                            const isSel = selectedEventId === ev.id;
                                            let bg = isOver ? 'bg-red-100 text-red-800 border-red-200' : ev.type === 'VISIT' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : ev.type === 'PRODUCTION' ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-blue-50 text-blue-700 border-blue-200';
                                            return (
                                                <div key={ev.id} className="relative">
                                                    <div draggable onDragStart={(e) => handleDragStart(e, ev)} onClick={(e) => { e.stopPropagation(); isSel ? setSelectedEventId(null) : setSelectedEventId(ev.id); }} onDoubleClick={(e) => { e.stopPropagation(); onEditTask(ev.originalTask); setSelectedEventId(null); }} className={`w-full px-2 py-1.5 rounded text-[10px] font-medium border shadow-sm cursor-grab flex items-center gap-1.5 ${bg} ${isSel ? 'ring-2 ring-brand-400 z-10' : ''}`}>
                                                        {isOver ? <AlertCircle size={10} /> : ev.type === 'VISIT' ? <MapPin size={10} /> : ev.type === 'PRODUCTION' ? <Factory size={10} /> : <Clock size={10} />}
                                                        <span className="truncate pointer-events-none">{ev.title}</span>
                                                    </div>
                                                    {isSel && (<div ref={popupRef} className="absolute z-50 left-0 top-full mt-1 w-72 bg-white rounded-lg shadow-xl border border-slate-200 p-4"><div className="flex justify-between mb-3 border-b pb-2"><h4 className="font-bold text-slate-800 text-sm">{ev.title}</h4><button onClick={() => setSelectedEventId(null)}><X size={14} /></button></div><div className="mb-4">{renderDetails(ev)}</div>{renderStatusOptions(ev)}</div>)}
                                                </div>
                                            );
                                        })}
                                        {dEvents.length > 3 && (
                                            <div className="flex items-center gap-1 px-1 py-1 rounded-md bg-slate-100 border border-slate-200 cursor-pointer hover:bg-slate-200 transition-colors" title={`${dEvents.length - 2} mais tarefas`} onClick={() => handleDayDoubleClick(calDay)}>
                                                <span className="text-[10px] font-bold text-slate-500 mx-1">+{dEvents.length - 2}</span>
                                                <div className="flex gap-0.5">
                                                    {dEvents.slice(2).map((ev, i) => {
                                                        const isOver = ev.date < todayStr && !ev.isCompleted;
                                                        let colorClass = isOver ? 'bg-red-400' : ev.type === 'VISIT' ? 'bg-emerald-400' : ev.type === 'PRODUCTION' ? 'bg-amber-400' : 'bg-blue-400';
                                                        return <div key={i} className={`w-1.5 h-1.5 rounded-full ${colorClass}`} />;
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}

            {viewMode === 'YEAR' && (
                <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {monthNames.map((name, idx) => {
                            const count = getEventsCountForMonth(idx);
                            const isCurrent = idx === new Date().getMonth() && year === new Date().getFullYear();
                            return (
                                <div key={name} onClick={() => handleMonthClick(idx)} className={`relative p-6 rounded-xl border cursor-pointer transition-all hover:shadow-md hover:border-brand-300 hover:scale-[1.02] ${isCurrent ? 'bg-white border-brand-200 ring-2 ring-brand-100' : 'bg-white border-slate-200'}`}>
                                    <div className="flex justify-between items-start mb-4"><h3 className={`text-lg font-bold ${isCurrent ? 'text-brand-700' : 'text-slate-700'}`}>{name}</h3>{isCurrent && <span className="text-[10px] font-bold bg-brand-100 text-brand-600 px-2 py-1 rounded-full uppercase">Atual</span>}</div>
                                    <div className="flex items-center gap-2"><div className={`text-3xl font-bold ${count > 0 ? 'text-slate-800' : 'text-slate-300'}`}>{count}</div><span className="text-xs font-medium text-slate-500 uppercase">Eventos</span></div>
                                    {count > 0 && (<div className="mt-4 flex gap-1">{Array.from({ length: Math.min(count, 5) }).map((_, i) => (<div key={i} className="w-1.5 h-1.5 rounded-full bg-brand-400"></div>))}{count > 5 && <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>}</div>)}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {viewMode === 'DAY' && (
                <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
                    <div className="max-w-3xl mx-auto space-y-4">
                        {getEventsForDay(day).length === 0 ? (
                            <div className="text-center py-12 text-slate-400">
                                <CalendarIcon size={48} className="mx-auto mb-4 opacity-20" />
                                <p>Nenhum evento para este dia.</p>
                            </div>
                        ) : (
                            getEventsForDay(day).map(ev => {
                                const isOver = ev.date < todayStr && !ev.isCompleted;
                                let borderClass = isOver ? 'border-l-4 border-l-red-500' : ev.type === 'VISIT' ? 'border-l-4 border-l-emerald-500' : 'border-l-4 border-l-blue-500';
                                return (
                                    <div key={ev.id} className={`bg-white rounded-xl shadow-sm border border-slate-200 p-4 hover:shadow-md transition-shadow ${borderClass}`}>
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    {ev.type === 'VISIT' ? <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"><MapPin size={10} /> Visita</span> :
                                                        ev.type === 'DEADLINE' ? <span className="bg-blue-100 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"><Clock size={10} /> Entrega</span> :
                                                            <span className="bg-amber-100 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"><Factory size={10} /> Produção</span>}
                                                    <span className="text-xs text-slate-400 font-mono">{ev.date.split('-').reverse().join('/')}</span>
                                                </div>
                                                <h3 className="text-lg font-bold text-slate-800 cursor-pointer hover:text-brand-600" onClick={() => onEditTask(ev.originalTask)}>{ev.title}</h3>
                                                <div className="mt-2 text-sm text-slate-600">{renderDetails(ev)}</div>
                                            </div>
                                            <div className="w-48">
                                                {renderStatusOptions(ev)}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

// 5. Activity Log
const ActivityLogView = ({ logs, users }) => {
    const [filterUser, setFilterUser] = useState('');

    // Create a map for quick user lookup: id -> username
    const userMap = useMemo(() => {
        return users.reduce((acc, u) => ({ ...acc, [u.id]: u.username }), {});
    }, [users]);

    const filteredLogs = useMemo(() => {
        return logs.filter(log => {
            if (filterUser && log.user_id !== filterUser) return false;
            return true;
        }).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    }, [logs, filterUser]);

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[calc(100vh-8rem)]">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="bg-brand-100 p-2 rounded-lg text-brand-600"><History size={20} /></div>
                    <div><h2 className="text-lg font-bold text-slate-800">Atividades</h2><p className="text-xs text-slate-500">Histórico de alterações</p></div>
                </div>
                <div className="flex gap-2">
                    <select
                        value={filterUser}
                        onChange={(e) => setFilterUser(e.target.value)}
                        className="bg-white border border-slate-300 text-xs rounded-lg px-3 py-2 outline-none focus:border-brand-500 text-slate-600"
                    >
                        <option value="">Todos Usuários</option>
                        {users.map(u => <option key={u.id} value={u.id}>{u.username}</option>)}
                    </select>
                </div>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-0">
                {filteredLogs.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 flex flex-col items-center">
                        <History size={48} className="mb-2 opacity-20" />
                        <p>Nenhuma atividade registrada.</p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {filteredLogs.map(log => {
                            const userName = userMap[log.user_id] || 'Desconhecido';
                            const userInitial = userName.charAt(0).toUpperCase();

                            return (
                                <div key={log.id} className="p-4 flex gap-4 hover:bg-slate-50 transition-colors">
                                    <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-500 shrink-0" title={userName}>
                                        {userInitial}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-center gap-2">
                                                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-0.5">{log.action}</p>
                                                <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full">{userName}</span>
                                            </div>
                                            <span className="text-[10px] text-slate-400 whitespace-nowrap ml-2">{new Date(log.timestamp).toLocaleString()}</span>
                                        </div>
                                        <p className="text-sm text-slate-600 leading-snug mt-1">{log.details}</p>
                                        {log.metadata && Object.keys(log.metadata).length > 0 && (
                                            <div className="mt-1 text-[10px] text-slate-400 font-mono bg-slate-100 p-1 rounded inline-block">
                                                {JSON.stringify(log.metadata)}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

// 6. Client History
const ClientHistoryView = ({ tasks, onOpenClientReport, users, currentUser }) => {
    const [selectedClient, setSelectedClient] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isClientManagerOpen, setIsClientManagerOpen] = useState(false);

    // Filters
    const [filterCategory, setFilterCategory] = useState('');
    const [filterMonth, setFilterMonth] = useState('');
    const [filterYear, setFilterYear] = useState('');
    const [filterVisitation, setFilterVisitation] = useState('ALL'); // ALL, YES, NO

    const clients = useMemo(() => {
        const unique = Array.from(new Set(tasks.filter(t => t.client).map(t => t.client)));
        // Case-insensitive sorting
        return unique.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
    }, [tasks]);

    const filteredClients = clients.filter(c => c.toLowerCase().includes(searchTerm.toLowerCase()));

    const clientTasks = useMemo(() => {
        if (!selectedClient) return [];
        let list = tasks.filter(t => t.client === selectedClient);

        // Apps Filters
        if (filterCategory) list = list.filter(t => t.category === filterCategory);

        if (filterVisitation !== 'ALL') {
            const isRequired = filterVisitation === 'YES';
            list = list.filter(t => (t.visitation && t.visitation.required) === isRequired);
        }

        if (filterMonth) {
            list = list.filter(t => {
                if (!t.createdAt) return false;
                const d = new Date(t.createdAt);
                return (d.getMonth() + 1) === parseInt(filterMonth);
            });
        }

        if (filterYear) {
            list = list.filter(t => {
                if (!t.createdAt) return false;
                const d = new Date(t.createdAt);
                return d.getFullYear() === parseInt(filterYear);
            });
        }

        return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }, [tasks, selectedClient, filterCategory, filterVisitation, filterMonth, filterYear]);

    const handlePrint = () => {
        if (!onOpenClientReport) {
            console.error('onOpenClientReport prop is missing');
            return;
        }
        onOpenClientReport({
            clientName: selectedClient,
            tasks: clientTasks,
            filters: {
                category: filterCategory,
                month: filterMonth,
                year: filterYear,
                visitation: filterVisitation
            }
        });
    };

    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: 6 }, (_, i) => currentYear - i); // Last 5 years + current
    const months = [
        { val: 1, label: 'Janeiro' }, { val: 2, label: 'Fevereiro' }, { val: 3, label: 'Março' },
        { val: 4, label: 'Abril' }, { val: 5, label: 'Maio' }, { val: 6, label: 'Junho' },
        { val: 7, label: 'Julho' }, { val: 8, label: 'Agosto' }, { val: 9, label: 'Setembro' },
        { val: 10, label: 'Outubro' }, { val: 11, label: 'Novembro' }, { val: 12, label: 'Dezembro' }
    ];

    return (
        <div className="h-[calc(100vh-8rem)] flex bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <ClientManager
                isOpen={isClientManagerOpen}
                onClose={() => setIsClientManagerOpen(false)}
                currentUser={currentUser}
            />
            {/* Sidebar List - Hidden on Print */}
            <div className="w-1/3 min-w-[280px] border-r border-slate-200 bg-slate-50 flex flex-col print:hidden">
                <div className="p-4 border-b bg-white">
                    <div className="flex justify-between items-center mb-3">
                        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2"><Briefcase size={20} className="text-brand-600" /> Carteira</h2>
                        <button
                            onClick={() => setIsClientManagerOpen(true)}
                            className="bg-brand-50 text-brand-600 p-2 rounded-lg hover:bg-brand-100 transition-colors"
                            title="Gerenciar Clientes"
                        >
                            <Settings size={18} />
                        </button>
                    </div>
                    <div className="relative"><Search className="absolute left-3 top-2.5 text-slate-400" size={16} /><input type="text" placeholder="Buscar..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-9 pr-4 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-brand-500" /></div></div>
                <div className="flex-1 overflow-y-auto custom-scrollbar">{filteredClients.map(client => (<button key={client} onClick={() => { setSelectedClient(client); }} className={`w-full text-left p-4 flex justify-between items-center ${selectedClient === client ? 'bg-white border-l-4 border-l-brand-600 shadow-sm' : 'border-l-4 border-transparent hover:bg-white'}`}><span className="font-medium text-slate-700">{client}</span><span className="text-xs bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">{tasks.filter(t => t.client === client).length}</span></button>))}</div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col bg-slate-50/50" id="client-print-area">
                {!selectedClient ? <div className="h-full flex flex-col items-center justify-center text-slate-400 print:hidden"><FolderOpen size={48} className="mb-4" /><p>Selecione um cliente para ver o histórico</p></div> :
                    <div className="flex-1 flex flex-col overflow-hidden">
                        {/* Header & Filters */}
                        <div className="p-6 pb-2 print:p-0">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><User className="text-brand-500" />{selectedClient}</h1>
                                    <div className="text-sm text-slate-500">{clientTasks.length} tarefas encontradas</div>
                                </div>
                                <button onClick={handlePrint} className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-700 transition-colors print:hidden"><Download size={16} /> Imprimir</button>
                            </div>

                            {/* Filter Bar */}
                            <div className="flex flex-wrap gap-2 mb-4 bg-white p-3 rounded-lg border border-slate-200 print:hidden shadow-sm">
                                <div className="flex items-center gap-2">
                                    <Filter size={14} className="text-slate-400" />
                                    <span className="text-xs font-bold text-slate-500 uppercase">Filtros:</span>
                                </div>
                                <select value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)} className="bg-slate-50 border border-slate-200 text-xs rounded-md px-2 py-1.5 outline-none focus:border-brand-500">
                                    <option value="">Todos os Meses</option>
                                    {months.map(m => <option key={m.val} value={m.val}>{m.label}</option>)}
                                </select>
                                <select value={filterYear} onChange={(e) => setFilterYear(e.target.value)} className="bg-slate-50 border border-slate-200 text-xs rounded-md px-2 py-1.5 outline-none focus:border-brand-500">
                                    <option value="">Todos os Anos</option>
                                    {years.map(y => <option key={y} value={y}>{y}</option>)}
                                </select>
                                <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="bg-slate-50 border border-slate-200 text-xs rounded-md px-2 py-1.5 outline-none focus:border-brand-500">
                                    <option value="">Todas Categorias</option>
                                    {Object.keys(CategoryLabels).map(k => <option key={k} value={k}>{CategoryLabels[k]}</option>)}
                                </select>
                                <select value={filterVisitation} onChange={(e) => setFilterVisitation(e.target.value)} className="bg-slate-50 border border-slate-200 text-xs rounded-md px-2 py-1.5 outline-none focus:border-brand-500">
                                    <option value="ALL">Viagens: Todas</option>
                                    <option value="YES">Com Viagem Necessária</option>
                                    <option value="NO">Sem Viagem</option>
                                </select>
                                {(filterMonth || filterYear || filterCategory || filterVisitation !== 'ALL') && (
                                    <button onClick={() => { setFilterMonth(''); setFilterYear(''); setFilterCategory(''); setFilterVisitation('ALL'); }} className="text-xs text-red-500 hover:text-red-700 font-medium ml-auto">Limpar filtros</button>
                                )}
                            </div>
                        </div>

                        {/* Task List */}
                        <div className="flex-1 overflow-y-auto custom-scrollbar px-6 pb-6 space-y-4 print:px-0 print:overflow-visible">
                            {clientTasks.length === 0 ? (
                                <div className="text-center py-10 text-slate-400 italic bg-white rounded-xl border border-dashed border-slate-300">Nenhuma tarefa encontrada com os filtros selecionados.</div>
                            ) : (
                                clientTasks.map(t => (
                                    <div key={t.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 break-inside-avoid print:shadow-none print:border-slate-300">
                                        <div className="flex justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-bold text-slate-800 text-base">{t.title}</h3>
                                                {t.visibility === 'PRIVATE' && <Lock size={14} className="text-amber-500" title="Privada" />}
                                            </div>
                                            <div className="flex gap-2 items-center">
                                                {/* Assignees in history */}
                                                <div className="flex -space-x-1 overflow-hidden">
                                                    {users && t.assigned_users && t.assigned_users.map(uId => {
                                                        const u = users.find(user => user.id === uId);
                                                        if (!u) return null;
                                                        return (
                                                            <div key={uId} className="w-5 h-5 rounded-full border border-white flex items-center justify-center text-white font-bold text-[8px]" style={{ backgroundColor: u.color }} title={u.username}>
                                                                {u.username[0].toUpperCase()}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                                <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase border h-fit whitespace-nowrap ${StatusColors[t.status]}`}>{StatusLabels[t.status]}</div>
                                            </div>
                                        </div>
                                        {t.description && <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded mb-2 print:bg-transparent print:p-0 print:mb-1">{t.description}</p>}

                                        {/* Show travels summary if exists */}
                                        {t.visitation && t.visitation.required && t.travels && t.travels.length > 0 && (
                                            <div className="mt-2 pt-2 border-t border-slate-100">
                                                <p className="text-xs font-bold text-slate-500 mb-1">Registro de Viagens:</p>
                                                <div className="space-y-1">
                                                    {t.travels.map((travel, idx) => (
                                                        <div key={idx} className="text-xs flex gap-2 text-slate-600 bg-slate-50 px-2 py-1 rounded">
                                                            <span className="font-mono font-medium">{new Date(travel.date).toLocaleDateString()}</span>
                                                            <span>|</span>
                                                            <span className="text-slate-800">{travel.team && Array.isArray(travel.team) ? travel.team.join(', ') : travel.team}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {t.attachments && t.attachments.length > 0 && (
                                            <div className="mt-2 print:hidden">
                                                <div className="text-xs font-bold text-slate-500 mb-1 flex gap-1"><Paperclip size={12} />Arquivos</div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    {t.attachments.map(a => (<div key={a.id} className="flex justify-between items-center p-2 border rounded bg-white"><span className="text-xs truncate">{a.name}</span><a href={a.content} download={a.name} className="text-brand-600"><Download size={14} /></a></div>))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>}
            </div>

            {/* Print Styles for Client History */}
            <style>{`
                @media print {
                    #client-print-area { position: absolute; left: 0; top: 0; width: 100%; height: auto; overflow: visible; background: white; z-index: 50; }
                    body * { visibility: hidden; }
                    #client-print-area, #client-print-area * { visibility: visible; }
                    .print\\:hidden { display: none !important; }
                }
            `}</style>
        </div>
    );
};

// 7. Map View
const MapView = ({ tasks, mapFilter, setMapFilter, users }) => {
    // Custom Icons
    const blueIcon = new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });

    const greenIcon = new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });

    const technicians = useMemo(() => {
        const set = new Set();
        tasks.forEach(t => {
            if (t.travels) {
                t.travels.forEach(tr => {
                    const team = Array.isArray(tr.team) ? tr.team : [tr.team];
                    team.forEach(m => { if (m && m.trim()) set.add(m.trim()); });
                });
            }
        });
        return Array.from(set).sort();
    }, [tasks]);

    const filteredTasks = useMemo(() => {
        return tasks.filter(t => {
            if (!t.geo || !t.geo.lat) return false;

            // Status Filter
            if (mapFilter.status === 'ACTIVE') {
                if (t.status === TaskStatus.DONE || t.status === TaskStatus.CANCELED) return false;
            } else if (mapFilter.status === 'FINISHED') {
                if (t.status !== TaskStatus.DONE && t.status !== TaskStatus.CANCELED) return false;
            }
            // If 'ALL', no status filter

            // Date Filter (using travel dates or due_date)
            if (mapFilter.month !== 'ALL' || mapFilter.year !== 'ALL') {
                let matchDate = false;
                const datesToCheck = [];
                if (t.due_date) datesToCheck.push(t.due_date);
                if (t.created_at) datesToCheck.push(t.created_at);
                if (t.createdAt) datesToCheck.push(t.createdAt);
                if (t.travels) t.travels.forEach(tr => { if (tr.date) datesToCheck.push(tr.date); });

                if (datesToCheck.length === 0) return false;

                matchDate = datesToCheck.some(d => {
                    const dateObj = new Date(d);
                    const mMatch = mapFilter.month === 'ALL' || (dateObj.getUTCMonth() + 1).toString() === mapFilter.month;
                    const yMatch = mapFilter.year === 'ALL' || dateObj.getUTCFullYear().toString() === mapFilter.year;
                    return mMatch && yMatch;
                });
                if (!matchDate) return false;
            }

            // Technician Filter
            if (mapFilter.userId !== 'ALL') {
                if (!t.travels) return false;
                const hasTech = t.travels.some(tr => {
                    const team = Array.isArray(tr.team) ? tr.team : [tr.team];
                    return team.some(m => m === mapFilter.userId);
                });
                if (!hasTech) return false;
            }

            return true;
        });
    }, [tasks, mapFilter]);

    useEffect(() => {
        delete L.Icon.Default.prototype._getIconUrl;
        L.Icon.Default.mergeOptions({
            iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
            iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
            shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
        });
    }, []);

    const months = [
        { v: '1', l: 'Janeiro' }, { v: '2', l: 'Fevereiro' }, { v: '3', l: 'Março' },
        { v: '4', l: 'Abril' }, { v: '5', l: 'Maio' }, { v: '6', l: 'Junho' },
        { v: '7', l: 'Julho' }, { v: '8', l: 'Agosto' }, { v: '9', l: 'Setembro' },
        { v: '10', l: 'Outubro' }, { v: '11', l: 'Novembro' }, { v: '12', l: 'Dezembro' }
    ];

    const years = Array.from({ length: 5 }, (_, i) => (new Date().getFullYear() - 2 + i).toString());

    return (
        <div className="flex flex-col h-[calc(100vh-8rem)] bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">
            {/* Map Filters Header */}
            <div className="bg-slate-50 border-b border-slate-200 p-3 flex flex-wrap gap-3 items-center z-10 shrink-0">
                <div className="flex items-center gap-2 bg-white border rounded-lg px-2 py-1 shadow-sm">
                    <Filter size={14} className="text-slate-400" />
                    <select
                        value={mapFilter.status}
                        onChange={e => setMapFilter(p => ({ ...p, status: e.target.value }))}
                        className="text-xs font-bold text-slate-700 bg-transparent outline-none cursor-pointer"
                    >
                        <option value="ACTIVE">Viagens Ativas</option>
                        <option value="FINISHED">Viagens Finalizadas</option>
                        <option value="ALL">Todas as Viagens</option>
                    </select>
                </div>

                <div className="flex items-center gap-2">
                    <select
                        value={mapFilter.month}
                        onChange={e => setMapFilter(p => ({ ...p, month: e.target.value }))}
                        className="text-xs bg-white border border-slate-200 rounded-lg px-2 py-1.5 outline-none hover:border-brand-500 transition-colors"
                    >
                        <option value="ALL">Todos os Meses</option>
                        {months.map(m => <option key={m.v} value={m.v}>{m.l}</option>)}
                    </select>
                    <select
                        value={mapFilter.year}
                        onChange={e => setMapFilter(p => ({ ...p, year: e.target.value }))}
                        className="text-xs bg-white border border-slate-200 rounded-lg px-2 py-1.5 outline-none hover:border-brand-500 transition-colors"
                    >
                        <option value="ALL">Todos os Anos</option>
                        {years.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                </div>

                <div className="flex items-center gap-2 flex-1 min-w-[150px]">
                    <Users size={14} className="text-slate-400" />
                    <select
                        value={mapFilter.userId}
                        onChange={e => setMapFilter(p => ({ ...p, userId: e.target.value }))}
                        className="flex-1 text-xs bg-white border border-slate-200 rounded-lg px-2 py-1.5 outline-none hover:border-brand-500 transition-colors"
                    >
                        <option value="ALL">Quem foi? (Todos)</option>
                        {technicians.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                </div>

                <div className="text-[10px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-4 ml-auto">
                    <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500"></span> Ativas</div>
                    <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Finalizadas</div>
                </div>
            </div>

            <div className="flex-1 relative z-0">
                {filteredTasks.length === 0 && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-50/50 z-10 text-slate-400 backdrop-blur-[1px]">
                        <div className="text-center">
                            <MapPin size={32} className="mx-auto mb-2 opacity-20" />
                            <p className="font-medium">Nenhum local encontrado para estes filtros.</p>
                        </div>
                    </div>
                )}
                <MapContainer center={[-23.5505, -46.6333]} zoom={4} style={{ height: '100%', width: '100%' }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap' />
                    {filteredTasks.map(t => {
                        const isFinished = t.status === TaskStatus.DONE || t.status === TaskStatus.CANCELED;
                        return (
                            <Marker
                                key={t.id}
                                position={[t.geo.lat, t.geo.lng]}
                                position={[t.geo.lat, t.geo.lng]}
                                icon={isFinished ? greenIcon : blueIcon}
                            >
                                <Popup>
                                    <div className="p-1">
                                        <div className="flex justify-between items-center mb-0.5">
                                            <div className="text-[10px] font-black uppercase tracking-tight text-brand-600">{StatusLabels[t.status]}</div>
                                            {t.visibility === 'PRIVATE' && <Lock size={10} className="text-amber-500" title="Privada" />}
                                        </div>
                                        <div className="font-bold text-slate-800 border-b pb-1 mb-1">{t.client || t.title}</div>
                                        <div className="text-xs text-slate-600 flex items-start gap-1"><MapPin size={10} className="mt-0.5 shrink-0" /> {t.location}</div>
                                        {/* Assignees in Map Popup */}
                                        {t.assigned_users && t.assigned_users.length > 0 && (
                                            <div className="flex gap-1 mt-1">
                                                {t.assigned_users.map(uId => {
                                                    const u = (users || []).find(user => user.id === uId);
                                                    if (!u) return null;
                                                    return (
                                                        <div key={uId} className="w-3.5 h-3.5 rounded-full flex items-center justify-center text-white font-bold text-[6px]" style={{ backgroundColor: u.color }} title={u.username}>
                                                            {u.username[0].toUpperCase()}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                        {t.travels && t.travels.length > 0 && (
                                            <div className="mt-2 text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded border border-slate-100 italic">
                                                Última equipe: {t.travels[t.travels.length - 1].team?.join(', ')}
                                            </div>
                                        )}
                                    </div>
                                </Popup>
                            </Marker>
                        );
                    })}
                </MapContainer>
            </div>
        </div>
    );
};


// 7.5 Travels View
const TravelsView = ({ tasks }) => {
    const [filters, setFilters] = useState({ client: '', status: '', team: '', date: '', dateMode: 'ALL', category: '' });

    // Flatten tasks into trips
    const trips = useMemo(() => {
        const list = [];
        tasks.forEach(task => {
            if (!task.visitation?.required) return;

            // If has specific travels
            if (task.travels && task.travels.length > 0) {
                task.travels.forEach(t => {
                    list.push({
                        id: t.id,
                        taskId: task.id,
                        client: task.client || task.title,
                        taskStatus: task.status,
                        category: task.category,
                        location: task.location, // Global location
                        date: t.date,
                        isDateDefined: t.isDateDefined,
                        team: Array.isArray(t.team) ? t.team : [t.team],
                        contacts: t.contacts,
                        role: t.role,
                        description: task.description
                    });
                });
            } else {
                // Legacy or just marked as required but no trips added yet (shows as generic trip)
                list.push({
                    id: task.id + '_main',
                    taskId: task.id,
                    client: task.client || task.title,
                    taskStatus: task.status,
                    category: task.category,
                    location: task.location,
                    date: task.due_date, // Fallback
                    isDateDefined: !!task.due_date,
                    team: [],
                    contacts: task.contacts?.client || '',
                    role: '',
                    description: task.description
                });
            }
        });
        return list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    }, [tasks]);

    const filteredTrips = useMemo(() => {
        return trips.filter(trip => {
            if (filters.client && !trip.client.toLowerCase().includes(filters.client.toLowerCase())) return false;
            if (filters.status && trip.taskStatus !== filters.status) return false;
            if (filters.category && trip.category !== filters.category) return false;
            if (filters.team) {
                const search = filters.team.toLowerCase();
                if (!trip.team.some(m => m.toLowerCase().includes(search))) return false;
            }
            if (filters.date) {
                if (!trip.date) return false;
                const tripDate = new Date(trip.date);
                const filterDate = new Date(filters.date);

                if (filters.dateMode === 'DAY') {
                    if (trip.date !== filters.date) return false;
                } else if (filters.dateMode === 'MONTH') {
                    const dStr = trip.date.substring(0, 7);
                    const fStr = filters.date.substring(0, 7);
                    if (dStr !== fStr) return false;
                }
            }
            return true;
        });
    }, [trips, filters]);

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 h-[calc(100vh-8rem)] flex flex-col overflow-hidden">
            {/* Header & Filters */}
            <div className="p-4 border-b border-slate-200 bg-slate-50 print:hidden">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2"><Plane className="text-brand-600" /> Controle de Viagens</h2>
                    <button onClick={handlePrint} className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-700 transition-colors"><Download size={16} /> Imprimir Relatório</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                    <div className="relative"><Search className="absolute left-2.5 top-2.5 text-slate-400" size={14} /><input type="text" placeholder="Filtrar Cliente..." value={filters.client} onChange={e => setFilters(p => ({ ...p, client: e.target.value }))} className="w-full pl-8 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs outline-none focus:border-brand-500" /></div>

                    <select value={filters.status} onChange={e => setFilters(p => ({ ...p, status: e.target.value }))} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs outline-none focus:border-brand-500 text-slate-600">
                        <option value="">Todos Status</option>
                        {Object.keys(TaskStatus).map(k => <option key={k} value={k}>{StatusLabels[k]}</option>)}
                    </select>

                    <select value={filters.category} onChange={e => setFilters(p => ({ ...p, category: e.target.value }))} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs outline-none focus:border-brand-500 text-slate-600">
                        <option value="">Todos Tipos</option>
                        {Object.keys(CategoryLabels).map(k => <option key={k} value={k}>{CategoryLabels[k]}</option>)}
                    </select>

                    <div className="relative"><Users className="absolute left-2.5 top-2.5 text-slate-400" size={14} /><input type="text" placeholder="Filtrar Equipe..." value={filters.team} onChange={e => setFilters(p => ({ ...p, team: e.target.value }))} className="w-full pl-8 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs outline-none focus:border-brand-500" /></div>

                    <div className="flex gap-1 md:col-span-2">
                        <select value={filters.dateMode} onChange={e => setFilters(p => ({ ...p, dateMode: e.target.value }))} className="w-24 px-2 py-2 bg-white border border-slate-300 rounded-lg text-xs outline-none focus:border-brand-500 text-slate-600">
                            <option value="ALL">Todo Período</option>
                            <option value="MONTH">Mês</option>
                            <option value="DAY">Dia</option>
                        </select>
                        {filters.dateMode !== 'ALL' && (
                            <input type={filters.dateMode === 'MONTH' ? 'month' : 'date'} value={filters.date} onChange={e => setFilters(p => ({ ...p, date: e.target.value }))} className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs outline-none focus:border-brand-500 text-slate-600" />
                        )}
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="flex-1 overflow-auto bg-white p-0 " id="print-area">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm print:shadow-none">
                        <tr>
                            <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">Data</th>
                            <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">Cliente / Local</th>
                            <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">Detalhes</th>
                            <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">Equipe</th>
                            <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">Contato</th>
                            <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {filteredTrips.length === 0 ? (
                            <tr><td colSpan="6" className="p-8 text-center text-slate-400 italic">Nenhuma viagem encontrada para os filtros.</td></tr>
                        ) : (
                            filteredTrips.map((trip, idx) => (
                                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                    <td className="p-4 align-top">
                                        <div className="flex flex-col">
                                            <span className={`text-xs font-bold ${!trip.isDateDefined ? 'text-amber-600' : 'text-slate-700'}`}>
                                                {trip.isDateDefined ? new Date(trip.date).toLocaleDateString() : 'A Definir'}
                                            </span>
                                            {trip.isDateDefined && <span className="text-[10px] text-slate-400 uppercase">{new Date(trip.date).toLocaleDateString('pt-BR', { weekday: 'short' })}</span>}
                                        </div>
                                    </td>
                                    <td className="p-4 align-top">
                                        <div className="font-bold text-sm text-slate-800">{trip.client}</div>
                                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-1"><MapPin size={10} /> {trip.location || 'Local não definido'}</div>
                                    </td>
                                    <td className="p-4 align-top">
                                        <div className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded inline-block mb-1">{CategoryLabels[trip.category]}</div>
                                        {trip.description && <p className="text-xs text-slate-400 line-clamp-2 mt-1">{trip.description}</p>}
                                    </td>
                                    <td className="p-4 align-top">
                                        <div className="flex flex-wrap gap-1">
                                            {trip.team.length > 0 ? trip.team.map((m, i) => (
                                                <span key={i} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-[10px] font-medium border border-blue-100">{m}</span>
                                            )) : <span className="text-[10px] text-slate-300 italic">-</span>}
                                        </div>
                                    </td>
                                    <td className="p-4 align-top">
                                        <div className="text-xs text-slate-700 font-medium">{trip.contacts || '-'}</div>
                                        <div className="text-[10px] text-slate-400">{trip.role}</div>
                                    </td>
                                    <td className="p-4 align-top">
                                        <span className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase border ${StatusColors[trip.taskStatus]}`}>
                                            {StatusLabels[trip.taskStatus]}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Print Styles */}
            <style>{`
                @media print {
                    @page { margin: 1cm; size: landscape; }
                    body * { visibility: hidden; }
                    #print-area, #print-area * { visibility: visible; }
                    #print-area { position: absolute; left: 0; top: 0; width: 100%; height: auto; overflow: visible; }
                    /* Hide scrollbars in print */
                    ::-webkit-scrollbar { display: none; }
                }
            `}</style>
        </div>
    );
};

// 8. Task Modal
const MapClickHandler = ({ onLocationSelect }) => { useMapEvents({ click(e) { onLocationSelect(e.latlng.lat, e.latlng.lng); } }); return null; };

const TaskModal = ({ isOpen, onClose, onSave, initialData, customCategories, currentUser, onDelete, logs, users, allClients = [], onOpenReport }) => {
    const [category, setCategory] = useState(Category.DEVELOPMENT);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [status, setStatus] = useState(TaskStatus.TO_START);
    const [priority, setPriority] = useState(Priority.MEDIUM);
    const [client, setClient] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [op, setOp] = useState('');
    const [pedido, setPedido] = useState('');
    const [item, setItem] = useState('');
    const [rnc, setRnc] = useState('');
    const [location, setLocation] = useState('');
    const [geo, setGeo] = useState(null);
    const [visitationRequired, setVisitationRequired] = useState(false);
    const [stages, setStages] = useState({});
    const [attachments, setAttachments] = useState([]);
    const [expandedStages, setExpandedStages] = useState(new Set());
    const [isMapPickerOpen, setIsMapPickerOpen] = useState(false);
    const [mapPickerGeo, setMapPickerGeo] = useState(null);
    const [newCustomStageName, setNewCustomStageName] = useState('');

    // New States for Overhaul
    const [travels, setTravels] = useState([]);
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [searchLocation, setSearchLocation] = useState('');
    const [locationSearching, setLocationSearching] = useState(false);
    const [locationError, setLocationError] = useState('');

    const lastActivity = useMemo(() => {
        if (!initialData || !logs || !users) return null;
        const taskLogs = logs.filter(l => l.metadata?.taskId === initialData.id);
        if (taskLogs.length === 0) return null;
        const latest = taskLogs[0]; // logs are already sorted by timestamp desc
        const user = users.find(u => u.id === latest.user_id);
        return {
            action: latest.action,
            details: latest.details,
            timestamp: latest.timestamp,
            userName: user ? user.username : 'Sistema'
        };
    }, [initialData, logs, users]);


    const [isCanceling, setIsCanceling] = useState(false);
    const [cancellationReason, setCancellationReason] = useState('');

    // Reopen Protocol State
    const [isReopening, setIsReopening] = useState(false);
    const [reopenReason, setReopenReason] = useState('');
    const [pendingStatus, setPendingStatus] = useState(null);

    const [assignedUsers, setAssignedUsers] = useState([]);
    const [visibility, setVisibility] = useState('PUBLIC');

    const canEdit = useMemo(() => {
        if (!initialData) return true;
        return initialData.user_id === currentUser.id || (initialData.assigned_users && initialData.assigned_users.includes(currentUser.id));
    }, [initialData, currentUser]);

    const fileInputRef = useRef(null);

    const currentConfig = useMemo(() => customCategories.find(c => c.id === category) || customCategories[0], [category, customCategories]);

    const initializeStages = (config) => {
        const newStages = {};
        config.stages.forEach(s => { newStages[s] = { active: false, description: '', status: 'NOT_STARTED' }; });
        return newStages;
    };

    useEffect(() => {
        if (isOpen) {
            // Reset transient states
            setIsReopening(false);
            setReopenReason('');
            setPendingStatus(null);
            setIsCanceling(false);
            setCancellationReason('');

            if (initialData) {
                const catId = initialData.category || Category.DEVELOPMENT;
                const config = customCategories.find(c => c.id === catId);
                setCategory(catId);
                setTitle(initialData.title); setDescription(initialData.description); setStatus(initialData.status); setPriority(initialData.priority);
                setClient(initialData.client || ''); setDueDate(initialData.due_date || ''); setOp(initialData.op || ''); setPedido(initialData.pedido || ''); setItem(initialData.item || ''); setRnc(initialData.rnc || ''); setLocation(initialData.location || ''); setGeo(initialData.geo || null); setVisitationRequired(initialData.visitation?.required || false); setAttachments(initialData.attachments || []);

                // Load extended data
                setTravels(initialData.travels ? initialData.travels.map(t => ({ // Migration for old data
                    ...t,
                    team: Array.isArray(t.team) ? t.team : [t.team || '']
                })) : []);
                setComments(initialData.comments || []);
                setAssignedUsers(initialData.assigned_users || []);
                setVisibility(initialData.visibility || 'PUBLIC');

                if (config && initialData.stages) {
                    const merged = {};
                    // First, load standard stages
                    config.stages.forEach(s => {
                        const ex = initialData.stages[s];
                        merged[s] = ex ? { ...ex, status: ex.status || 'NOT_STARTED' } : { active: false, description: '', status: 'NOT_STARTED' };
                    });
                    // Then, load any custom stages that might exist in initialData but not in config
                    Object.keys(initialData.stages).forEach(k => {
                        if (!config.stages.includes(k)) {
                            // It's a custom stage
                            merged[k] = initialData.stages[k];
                        }
                    });
                    setStages(merged);
                } else if (config) setStages(initializeStages(config));
            } else {
                const defCat = Category.DEVELOPMENT;
                const defConf = customCategories.find(c => c.id === defCat);
                setCategory(defCat); setTitle(''); setDescription(''); setStatus(TaskStatus.TO_START); setPriority(Priority.MEDIUM); setClient(''); setDueDate(''); setOp(''); setPedido(''); setItem(''); setRnc(''); setLocation(''); setGeo(null); setVisitationRequired(false); setAttachments([]);
                setComments([]);
                setAssignedUsers([]); setVisibility('PUBLIC');
                setIsCanceling(false); setCancellationReason('');
                setIsReopening(false); setReopenReason(''); setPendingStatus(null);

                if (defConf) {
                    setStages(initializeStages(defConf));
                    setVisitationRequired(false); // DISABLED BY DEFAULT per user request
                    setTravels([]);
                } else {
                    setTravels([]);
                }
            }
        }
    }, [isOpen, initialData, customCategories]);

    const handleCategoryChange = (newCat) => {
        if (category === newCat) return;
        setCategory(newCat);
        const conf = customCategories.find(c => c.id === newCat);
        if (conf) {
            setStages(initializeStages(conf));
            if (!initialData) {
                setVisitationRequired(!!conf.fields?.visitation);
                if (conf.fields?.visitation && travels.length === 0) handleAddTravel();
            }
        }
        setExpandedStages(new Set());
    };

    const convertFileToBase64 = (file) => new Promise((resolve, reject) => { const reader = new FileReader(); reader.readAsDataURL(file); reader.onload = () => resolve(reader.result); reader.onerror = reject; });
    const handleFileChange = async (e) => { if (e.target.files) { const newFiles = []; for (const file of Array.from(e.target.files)) { const b64 = await convertFileToBase64(file); newFiles.push({ id: Math.random().toString(36).substr(2, 9), name: file.name, type: file.type, size: file.size, content: b64, createdAt: Date.now() }); } setAttachments(prev => [...prev, ...newFiles]); } };

    const handleAddCustomStage = () => {
        if (!newCustomStageName.trim()) return;
        setStages(prev => ({
            ...prev,
            [newCustomStageName.trim()]: { active: true, description: '', status: 'NOT_STARTED', date: '' }
        }));
        setNewCustomStageName('');
    };

    const handleDeleteCustomStage = (stageName) => {
        setStages(prev => {
            const next = { ...prev };
            delete next[stageName];
            return next;
        });
    };

    const handleSearchLocation = async () => {
        if (!searchLocation.trim()) return;
        setLocationSearching(true);
        setLocationError('');
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchLocation)}`);
            const data = await response.json();
            if (data && data.length > 0) {
                const first = data[0];
                const lat = parseFloat(first.lat);
                const lon = parseFloat(first.lon);
                setGeo({ lat, lng: lon });
                setLocation(first.display_name); // Auto-fill location text with full name
                setSearchLocation(''); // Clear search input
            } else {
                setLocationError('Local não encontrado.');
            }
        } catch (err) {
            setLocationError('Erro na busca.');
        } finally {
            setLocationSearching(false);
        }
    };

    const handleAddTravel = () => {
        setTravels([...travels, { id: generateId(), date: '', isDateDefined: false, team: [''], contacts: '', role: '' }]);
    };

    const updateTravel = (id, field, value) => {
        setTravels(travels.map(t => t.id === id ? { ...t, [field]: value } : t));
    };

    const handleTeamMemberChange = (travelId, index, value) => {
        setTravels(prev => prev.map(t => {
            if (t.id === travelId) {
                const newTeam = [...t.team];
                newTeam[index] = value;
                return { ...t, team: newTeam };
            }
            return t;
        }));
    };

    const addTeamMember = (travelId) => {
        setTravels(prev => prev.map(t => {
            if (t.id === travelId) {
                return { ...t, team: [...t.team, ''] };
            }
            return t;
        }));
    };

    const removeTeamMember = (travelId, index) => {
        setTravels(prev => prev.map(t => {
            if (t.id === travelId) {
                const newTeam = t.team.filter((_, i) => i !== index);
                return { ...t, team: newTeam };
            }
            return t;
        }));
    };

    const removeTravel = (id) => {
        setTravels(travels.filter(t => t.id !== id));
    };

    const handlePostComment = () => {
        if (!newComment.trim()) return;
        const comment = {
            id: generateId(),
            text: newComment,
            createdAt: Date.now(),
            user: currentUser?.username || 'Usuário' // Assuming there is a currentUser prop or context, fallback to 'Usuário'
        };
        setComments([...comments, comment]);
        setNewComment('');
    };

    const handleCancelTask = () => {
        if (!cancellationReason.trim()) return;

        const cancelComment = {
            id: Date.now(),
            text: `🔴 TAREFA CANCELADA: ${cancellationReason}`,
            user: currentUser?.username || 'Usuário',
            createdAt: new Date().toISOString()
        };

        const updatedComments = [...comments, cancelComment];

        onSave({
            ...initialData,
            status: TaskStatus.CANCELED,
            comments: updatedComments
        });
        onClose();
    };

    const handleStatusChange = (newStatus) => {
        // Enforce justification for Restricted Statuses: DONE, CANCELED, and TO_START
        // User specifically requested to treat TO_START task status changes as requiring justification
        const restrictedStatuses = [TaskStatus.DONE, TaskStatus.CANCELED, TaskStatus.TO_START];

        if (initialData && restrictedStatuses.includes(initialData.status)) {
            // Always trigger justification modal if the task was in a restricted state
            setPendingStatus(newStatus);
            setIsReopening(true);
            return;
        }
        setStatus(newStatus);
    };

    const confirmReopen = () => {
        if (!reopenReason.trim()) return;

        const reopenComment = {
            id: Date.now(),
            text: `📝 ALTERAÇÃO DE STATUS: ${reopenReason} (De ${StatusLabels[initialData.status]} para ${StatusLabels[pendingStatus]})`,
            user: currentUser?.username || 'Usuário',
            createdAt: new Date().toISOString()
        };

        setComments([...comments, reopenComment]);
        setStatus(pendingStatus);
        setIsReopening(false);
        setReopenReason('');
        setPendingStatus(null);
    };

    const cancelReopen = () => {
        setIsReopening(false);
        setReopenReason('');
        setPendingStatus(null);
    };

    const [clientsRegistry, setClientsRegistry] = useState([]);

    // Fetch clients for auto-complete and address fill
    useEffect(() => {
        if (isOpen && currentUser) {
            const fetchClients = async () => {
                const { data } = await supabase.from('clients').select('*').eq('user_id', currentUser.id);
                setClientsRegistry(data || []);
            };
            fetchClients();
        }
    }, [isOpen, currentUser]);

    const handleClientChange = (e) => {
        const val = e.target.value;
        setClient(val);

        const found = clientsRegistry.find(c => c.name.toLowerCase() === val.toLowerCase());
        if (found) {
            const fullAddress = found.street
                ? `${found.street}, ${found.number || ''} - ${found.neighborhood || ''}, ${found.city || ''}/${found.state || ''}`
                : found.address;

            if ((!location || location === '') && fullAddress) {
                setLocation(fullAddress);
                setSearchLocation(fullAddress);
            }
        }
    };

    // Also trigger finding client address when enabling visitation if client is already filled
    useEffect(() => {
        if (visitationRequired && client) {
            // We check if we need to auto-fill location OR searchLocation
            const found = clientsRegistry.find(c => c.name.toLowerCase() === client.toLowerCase());
            if (found) {
                const fullAddress = found.street
                    ? `${found.street}, ${found.number || ''} - ${found.neighborhood || ''}, ${found.city || ''}/${found.state || ''}`
                    : found.address;

                if (fullAddress) {
                    if (!location) setLocation(fullAddress);
                    // Always ensure search box has the address ready when enabling visitation
                    if (!searchLocation) setSearchLocation(fullAddress);
                }
            }
        }
    }, [visitationRequired, client, clientsRegistry]);

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({
            category,
            // title: client, // Title removed, use client
            description,
            status,
            priority,
            client,
            due_date: dueDate,
            op,
            pedido,
            item,
            rnc,
            location,
            geo,
            visitation: { required: visitationRequired },
            stages,
            attachments,
            travels,
            comments,
            assigned_users: assignedUsers,
            visibility
        });
        onClose();
    };

    if (!isOpen || !currentConfig) return null;

    return (
        <>
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
                <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-slate-700 animate-in fade-in zoom-in duration-200">
                    <div className="flex justify-between px-6 py-4 border-b border-slate-700 bg-slate-900 rounded-t-xl">
                        <div className="flex flex-col">
                            <h2 className="text-xl font-semibold text-white">{initialData ? 'Editar' : 'Nova'} Tarefa</h2>
                            {lastActivity && (
                                <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1.5">
                                    <History size={10} className="text-brand-400" />
                                    <span>Última alteração por <span className="font-bold text-slate-300">{lastActivity.userName}</span> em {new Date(lastActivity.timestamp).toLocaleString()}</span>
                                </div>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            {initialData && onOpenReport && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        onOpenReport(initialData);
                                        onClose();
                                    }}
                                    className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors"
                                    title="Imprimir Relatório"
                                >
                                    <Printer size={16} />
                                    Relatório
                                </button>
                            )}
                            <button onClick={onClose}><X size={20} className="text-slate-400 hover:text-white" /></button>
                        </div>
                    </div>
                    <div className="overflow-y-auto custom-scrollbar p-6">
                        <datalist id="clientSuggestions">
                            {clientsRegistry.map((c) => <option key={c.id} value={c.name} />)}
                            {/* Fallback to existing allClients if needed, but registry is better source for auto-fill */}
                        </datalist>
                        <datalist id="userSuggestions">
                            {users.map((u) => <option key={u.id} value={u.username} />)}
                        </datalist>
                        <form id="taskForm" onSubmit={handleSubmit} className="space-y-6">
                            <div className="bg-slate-800 p-4 rounded-lg border border-slate-600">
                                <label className="block text-xs font-semibold text-brand-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                                    <Layers size={14} />Tipo de Tarefa
                                </label>
                                <select
                                    value={category}
                                    onChange={(e) => handleCategoryChange(e.target.value)}
                                    className="w-full bg-slate-700 text-white border-none rounded-lg p-2.5 font-medium focus:ring-2 focus:ring-brand-500 outline-none"
                                >
                                    {(customCategories || []).map(c => (
                                        <option key={c.id} value={c.id}>{c.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-4">
                                {/* Title Removed */}
                                <div><label className="text-sm font-medium text-slate-300">Cliente (Identificador Principal)</label><div className="relative"><Building2 className="absolute left-3 top-2.5 text-slate-400" size={16} /><input type="text" required list="clientSuggestions" value={client} onChange={handleClientChange} className="w-full pl-10 pr-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg outline-none font-bold" placeholder="Nome do Cliente" /></div></div>
                                <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
                                    {currentConfig.fields.op && <div><label className="text-xs font-medium text-slate-400">OP</label><input type="text" value={op} onChange={(e) => setOp(e.target.value)} className="w-full px-3 py-2 bg-white text-slate-900 rounded-lg text-sm" /></div>}
                                    {currentConfig.fields.pedido && <div><label className="text-xs font-medium text-slate-400">Pedido</label><input type="text" value={pedido} onChange={(e) => setPedido(e.target.value)} className="w-full px-3 py-2 bg-white text-slate-900 rounded-lg text-sm" /></div>}
                                    {currentConfig.fields.item && <div><label className="text-xs font-medium text-slate-400">Item</label><input type="text" value={item} onChange={(e) => setItem(e.target.value)} className="w-full px-3 py-2 bg-white text-slate-900 rounded-lg text-sm" /></div>}
                                    {currentConfig.fields.rnc && <div><label className="text-xs font-medium text-slate-400">RNC</label><input type="text" value={rnc} onChange={(e) => setRnc(e.target.value)} className="w-full px-3 py-2 bg-white text-slate-900 rounded-lg text-sm" /></div>}
                                </div>
                                <div><label className="text-sm font-medium text-slate-300">Descrição</label><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="w-full px-3 py-2 bg-white text-slate-900 rounded-lg resize-none text-sm" /></div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="text-sm font-medium text-slate-300">Status</label><select value={status} onChange={(e) => handleStatusChange(e.target.value)} disabled={!canEdit} className="w-full px-3 py-2 bg-white text-slate-900 rounded-lg"><option value={TaskStatus.TO_START}>A Iniciar</option><option value={TaskStatus.IN_PROGRESS}>Em Andamento</option><option value={TaskStatus.WAITING_CLIENT}>Aguardando Cliente</option><option value={TaskStatus.DONE}>Finalizada</option><option value={TaskStatus.CANCELED}>Cancelada</option></select></div>
                                    <div><label className="text-sm font-medium text-slate-300">Prioridade</label><select value={priority} onChange={(e) => setPriority(e.target.value)} disabled={!canEdit} className="w-full px-3 py-2 bg-white text-slate-900 rounded-lg"><option value={Priority.LOW}>Baixa</option><option value={Priority.MEDIUM}>Média</option><option value={Priority.HIGH}>Alta</option></select></div>
                                </div>

                                {isReopening && (
                                    <div className="bg-amber-950 border-2 border-amber-500 p-5 rounded-xl my-4 relative shadow-2xl">
                                        <div className="absolute top-0 right-0 p-4 opacity-10"><Unlock size={120} className="text-amber-500" /></div>
                                        <div className="relative z-10">
                                            <h4 className="text-amber-400 font-black text-base flex items-center gap-2 mb-3 uppercase tracking-wide">
                                                <Unlock size={20} /> Alteração Restrita
                                            </h4>
                                            <p className="text-sm text-amber-100/90 mb-4 font-medium leading-relaxed max-w-md">
                                                Esta tarefa já foi concluída. Para alterar seu status, é <strong>obrigatório</strong> informar o motivo da reabertura.
                                            </p>
                                            <div className="space-y-3">
                                                <label className="text-xs font-bold text-amber-500 uppercase tracking-wider">Motivo / Justificativa</label>
                                                <textarea
                                                    value={reopenReason}
                                                    onChange={(e) => setReopenReason(e.target.value)}
                                                    placeholder="Digite aqui o motivo pelo qual esta tarefa precisa ser reaberta..."
                                                    className="w-full bg-slate-950/80 border border-amber-500/50 rounded-lg p-3 text-sm text-white focus:border-amber-400 focus:ring-2 focus:ring-amber-500/50 outline-none resize-none placeholder-slate-500"
                                                    rows={3}
                                                    autoFocus
                                                />
                                            </div>
                                            <div className="flex gap-3 justify-end mt-4">
                                                <button type="button" onClick={cancelReopen} className="px-4 py-2 rounded-lg text-sm text-amber-200 hover:bg-amber-900/50 font-bold transition-colors">Cancelar</button>
                                                <button type="button" onClick={confirmReopen} disabled={!reopenReason.trim()} className="px-6 py-2 rounded-lg text-sm bg-amber-500 text-slate-900 hover:bg-amber-400 font-black shadow-lg shadow-amber-900/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95 flex items-center gap-2">
                                                    <Unlock size={16} /> Confirmar e Reabrir
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Visibility Toggle */}
                                    <div className="bg-slate-700/30 p-3 rounded-lg border border-slate-700">
                                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Eye size={12} /> Visibilidade</label>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setVisibility('PUBLIC')}
                                                disabled={!canEdit}
                                                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium transition-all ${visibility === 'PUBLIC' ? 'bg-emerald-500 text-white shadow-lg' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                                            >
                                                Público
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setVisibility('PRIVATE')}
                                                disabled={!canEdit}
                                                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium transition-all ${visibility === 'PRIVATE' ? 'bg-amber-600 text-white shadow-lg' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                                            >
                                                Privado
                                            </button>
                                        </div>
                                    </div>

                                    {/* Assignment Selector */}
                                    <div className="bg-slate-700/30 p-3 rounded-lg border border-slate-700">
                                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Users size={12} /> Responsáveis</label>
                                        <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto custom-scrollbar">
                                            {users.filter(u => u.id !== currentUser.id).map(u => {
                                                const isAssigned = assignedUsers.includes(u.id);
                                                return (
                                                    <button
                                                        key={u.id}
                                                        type="button"
                                                        disabled={!canEdit}
                                                        onClick={() => {
                                                            if (isAssigned) setAssignedUsers(assignedUsers.filter(id => id !== u.id));
                                                            else setAssignedUsers([...assignedUsers, u.id]);
                                                        }}
                                                        className={`w-7 h-7 rounded-full border-2 transition-all hover:scale-110 flex items-center justify-center text-[10px] font-bold ${isAssigned ? 'border-brand-500 scale-105 shadow-sm' : 'border-slate-500 opacity-40 grayscale'} disabled:cursor-not-allowed`}
                                                        style={{ backgroundColor: u.color }}
                                                        title={u.username}
                                                    >
                                                        {u.username.substring(0, 1).toUpperCase()}
                                                    </button>
                                                );
                                            })}
                                            {users.filter(u => u.id !== currentUser.id).length === 0 && <span className="text-[10px] text-slate-500 italic">Nenhum outro usuário disponível</span>}
                                        </div>
                                    </div>
                                </div>

                                {/* Combined Location & Travel Section */}
                                <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                                    <div className="flex items-center gap-2 mb-4">
                                        <input
                                            type="checkbox"
                                            id="visitationRequired"
                                            checked={visitationRequired}
                                            onChange={(e) => {
                                                setVisitationRequired(e.target.checked);
                                                if (e.target.checked && travels.length === 0) handleAddTravel(); // Auto add one trip
                                            }}
                                            className="w-5 h-5 text-brand-600 rounded focus:ring-brand-500 border-gray-300"
                                        />
                                        <label htmlFor="visitationRequired" className="text-white font-bold text-sm cursor-pointer select-none">Necessidade de Viagem</label>
                                    </div>

                                    {visitationRequired && (
                                        <div className="space-y-4 pl-0 md:pl-2 animate-in fade-in slide-in-from-top-2 duration-300">
                                            {/* Location Search (Single Source for all travels) */}
                                            <div className="bg-slate-900 border border-slate-700 p-3 rounded-lg relative">
                                                <label className="text-xs font-bold text-brand-400 uppercase tracking-wider mb-2 block flex items-center gap-1"><MapPin size={12} /> Localização (Destino)</label>
                                                <div className="flex gap-2 mb-2">
                                                    <input type="text" value={searchLocation} onChange={(e) => setSearchLocation(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearchLocation())} placeholder="Buscar cidade/local..." className="flex-1 px-3 py-2 bg-slate-800 text-white border border-slate-600 rounded-lg text-sm outline-none" />
                                                    <button type="button" onClick={handleSearchLocation} disabled={locationSearching} className="bg-brand-600 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1">{locationSearching ? <Loader2 className="animate-spin" size={16} /> : <Search size={16} />}</button>
                                                </div>
                                                {locationError && <p className="text-red-400 text-xs mb-2">{locationError}</p>}
                                                <div className="flex gap-2">
                                                    <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full px-3 py-2 bg-slate-800 border-slate-700 text-white rounded-lg text-sm" placeholder="Endereço exato..." />
                                                    <button type="button" onClick={() => setIsMapPickerOpen(true)} className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors ${geo ? 'bg-emerald-500 text-white border-emerald-600' : 'bg-slate-700 text-slate-300 border-slate-600'}`}>{geo ? 'Alfinete' : 'Mapa'}</button>
                                                </div>
                                            </div>

                                            {/* Travels List */}
                                            <div>
                                                <div className="flex justify-between items-center mb-2 mt-4">
                                                    <h4 className="text-xs font-bold text-slate-400 uppercase">Viagens Agendadas</h4>
                                                    <button type="button" onClick={handleAddTravel} className="text-xs bg-slate-700 text-white px-3 py-1.5 rounded hover:bg-slate-600 font-medium">+ Nova Viagem</button>
                                                </div>
                                                <div className="space-y-3">
                                                    {travels.map((travel, idx) => (
                                                        <div key={travel.id} className="bg-slate-900 border border-slate-600 rounded p-3 relative">
                                                            <button type="button" onClick={() => removeTravel(travel.id)} className="absolute top-2 right-2 text-slate-500 hover:text-red-500"><X size={14} /></button>
                                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                {/* Date Section */}
                                                                <div>
                                                                    <label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">Quando?</label>
                                                                    <div className="flex flex-col gap-2">
                                                                        <div className="flex items-center gap-2">
                                                                            <input type="checkbox" checked={!travel.isDateDefined} onChange={(e) => updateTravel(travel.id, 'isDateDefined', !e.target.checked)} className="w-3 h-3 text-brand-600 rounded bg-slate-800 border-slate-600" />
                                                                            <span className="text-[10px] text-slate-300">A Definir Data</span>
                                                                        </div>
                                                                        {travel.isDateDefined && <input type="date" value={travel.date} onChange={(e) => updateTravel(travel.id, 'date', e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded text-xs px-2 py-1.5 text-white focus:border-brand-500 outline-none" />}
                                                                    </div>
                                                                </div>

                                                                {/* Team Section */}
                                                                <div>
                                                                    <label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">Quem vai?</label>
                                                                    <div className="space-y-1.5">
                                                                        {(Array.isArray(travel.team) ? travel.team : ['']).map((member, mIdx) => (
                                                                            <div key={mIdx} className="flex gap-1">
                                                                                <input
                                                                                    type="text"
                                                                                    value={member}
                                                                                    onChange={(e) => handleTeamMemberChange(travel.id, mIdx, e.target.value)}
                                                                                    className="w-full bg-slate-800 border border-slate-600 rounded text-xs px-2 py-1 text-white placeholder-slate-600 focus:border-brand-500 outline-none"
                                                                                    placeholder="Nome do técnico..."
                                                                                    list="userSuggestions"
                                                                                />
                                                                                {mIdx === (travel.team || ['']).length - 1 ? (
                                                                                    <button type="button" onClick={() => addTeamMember(travel.id)} className="bg-brand-600/20 text-brand-500 hover:bg-brand-600/40 p-1 rounded"><Plus size={14} /></button>
                                                                                ) : (
                                                                                    <button type="button" onClick={() => removeTeamMember(travel.id, mIdx)} className="bg-red-500/20 text-red-500 hover:bg-red-500/40 p-1 rounded"><X size={14} /></button>
                                                                                )}
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>

                                                                {/* Contact Section */}
                                                                <div className="md:col-span-2 grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                                                                    <div><label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">Contato no Cliente</label><input type="text" value={travel.contacts} onChange={(e) => updateTravel(travel.id, 'contacts', e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded text-xs px-2 py-1.5 text-white focus:border-brand-500 outline-none" /></div>
                                                                    <div><label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">Cargo</label><input type="text" value={travel.role} onChange={(e) => updateTravel(travel.id, 'role', e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded text-xs px-2 py-1.5 text-white focus:border-brand-500 outline-none" /></div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <hr className="border-slate-700" />
                            <div className="bg-slate-800 p-4 rounded-lg">
                                <div className="flex justify-between mb-3"><h3 className="text-sm text-white flex gap-2"><Paperclip size={16} /> Anexos</h3><button type="button" onClick={() => fileInputRef.current.click()} className="text-xs bg-slate-700 text-slate-200 px-3 py-1.5 rounded">Adicionar</button><input type="file" ref={fileInputRef} onChange={handleFileChange} multiple className="hidden" /></div>
                                {attachments.length === 0 ? <p className="text-xs text-slate-500 text-center">Vazio</p> : (
                                    <div className="space-y-2">
                                        {attachments.map(a => (
                                            <div key={a.id} className="flex justify-between items-center bg-slate-700/50 p-2 rounded group/att">
                                                <span className="text-xs text-slate-200 truncate flex-1">{a.name}</span>
                                                <div className="flex items-center gap-2">
                                                    <a href={a.content} download={a.name} className="p-1.5 text-slate-400 hover:text-brand-400 transition-colors" title="Baixar Arquivo">
                                                        <Download size={14} />
                                                    </a>
                                                    <button type="button" onClick={() => setAttachments(p => p.filter(x => x.id !== a.id))} className="p-1.5 text-slate-400 hover:text-red-400 transition-colors">
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <hr className="border-slate-700" />
                            <div>
                                <h3 className="text-sm text-white mb-3">Etapas</h3>
                                <div className="space-y-3">
                                    {/* Combine config stages with any other keys in stages state to show custom ones */}
                                    {Array.from(new Set([...currentConfig.stages, ...Object.keys(stages)])).map(s => {
                                        const sd = stages[s];
                                        const isCustom = !currentConfig.stages.includes(s);
                                        if (!sd) return null;
                                        return (
                                            <div key={s} className="border rounded-lg bg-slate-800/30 border-slate-700/50 p-3 flex flex-col gap-2">
                                                <div className="flex items-center gap-3">
                                                    <input type="checkbox" checked={sd.active} onChange={() => setStages(p => ({ ...p, [s]: { ...p[s], active: !p[s].active } }))} className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-brand-600 focus:ring-brand-500" />
                                                    <div
                                                        className="flex-1 text-sm text-slate-200 font-medium cursor-pointer select-none hover:text-white"
                                                        onDoubleClick={() => setStages(p => ({ ...p, [s]: { ...p[s], showObs: !p[s].showObs } }))}
                                                        title="Clique duas vezes para abrir observações"
                                                    >
                                                        {s} {isCustom && <span className="text-[10px] text-brand-400 bg-brand-900/30 px-1.5 py-0.5 rounded border border-brand-800/50 ml-2">Personalizado</span>}
                                                    </div>
                                                    <button type="button" onClick={() => { const nx = sd.status === 'NOT_STARTED' ? 'IN_PROGRESS' : sd.status === 'IN_PROGRESS' ? 'COMPLETED' : 'NOT_STARTED'; setStages(p => ({ ...p, [s]: { ...p[s], status: nx } })); }} className={`text-[10px] font-bold px-2 py-1 rounded transition-colors ${sd.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : sd.status === 'IN_PROGRESS' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'bg-slate-700 text-slate-400 border border-slate-600'}`}>{StageStatusLabels[sd.status] || sd.status}</button>
                                                    {isCustom && (
                                                        <button type="button" onClick={() => handleDeleteCustomStage(s)} className="text-slate-500 hover:text-red-400 p-1"><Trash2 size={14} /></button>
                                                    )}
                                                </div>
                                                {sd.active && (
                                                    <div className="pl-7 mt-1 space-y-2">
                                                        <div>
                                                            <label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">Prazo / Agendamento</label>
                                                            <input
                                                                type="date"
                                                                value={sd.date || ''}
                                                                onChange={(e) => setStages(p => ({ ...p, [s]: { ...p[s], date: e.target.value } }))}
                                                                className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-white focus:border-brand-500 outline-none"
                                                            />
                                                        </div>
                                                        {sd.showObs && (
                                                            <textarea
                                                                value={sd.observation || ''}
                                                                onChange={(e) => setStages(p => ({ ...p, [s]: { ...p[s], observation: e.target.value } }))}
                                                                placeholder="Observações da etapa..."
                                                                className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-xs text-slate-300 resize-none"
                                                                rows={2}
                                                            />
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}

                                    {/* Add Custom Stage Input */}
                                    <div className="mt-4 pt-3 border-t border-slate-700/50">
                                        <label className="text-xs text-slate-400 mb-2 block">Adicionar nova etapa personalizada</label>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                value={newCustomStageName}
                                                onChange={(e) => setNewCustomStageName(e.target.value)}
                                                placeholder="Nome da etapa..."
                                                className="flex-1 bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:border-brand-500 outline-none placeholder:text-slate-600"
                                                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddCustomStage())}
                                            />
                                            <button
                                                type="button"
                                                onClick={handleAddCustomStage}
                                                disabled={!newCustomStageName.trim()}
                                                className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-3 py-2 rounded flex items-center gap-1 text-sm font-medium transition-colors"
                                            >
                                                <Plus size={16} /> Add
                                            </button>
                                        </div>
                                    </div>

                                    {/* Comments Section */}
                                    <hr className="border-slate-700 my-4" />
                                    <div>
                                        <h3 className="text-sm text-white mb-3">Comentários ({comments.length})</h3>
                                        <div className="space-y-3 mb-3 max-h-40 overflow-y-auto custom-scrollbar">
                                            {comments.length === 0 && <p className="text-xs text-slate-500 text-center py-2">Nenhum comentário.</p>}
                                            {comments.map(c => (
                                                <div key={c.id} className="bg-slate-800/50 p-2 rounded border border-slate-700/50">
                                                    <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                                                        <span className="font-bold text-slate-300">{c.user}</span>
                                                        <span>{new Date(c.createdAt).toLocaleDateString()} {new Date(c.createdAt).toLocaleTimeString().slice(0, 5)}</span>
                                                    </div>
                                                    <p className="text-xs text-slate-200">{c.text}</p>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                value={newComment}
                                                onChange={(e) => setNewComment(e.target.value)}
                                                placeholder="Escreva um comentário..."
                                                className="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:border-brand-500 outline-none"
                                                onKeyDown={(e) => e.key === 'Enter' && handlePostComment()}
                                            />
                                            <button type="button" onClick={handlePostComment} className="bg-slate-700 hover:bg-slate-600 text-white px-3 py-2 rounded text-sm"><Check size={16} /></button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                    <div className="p-4 border-t border-slate-700 bg-slate-900 rounded-b-xl">
                        <div className="flex justify-between items-center">
                            {initialData && status !== TaskStatus.CANCELED && !isCanceling && (
                                <button
                                    type="button"
                                    onClick={() => setIsCanceling(true)}
                                    className="flex items-center gap-2 text-red-400 hover:text-red-300 hover:bg-red-900/30 px-4 py-2 rounded-lg transition-colors text-sm font-medium border border-transparent hover:border-red-900/50"
                                >
                                    <X size={18} /> Cancelar Tarefa
                                </button>
                            )}

                            {isCanceling ? (
                                <div className="flex-1 flex gap-2 items-center animate-in fade-in slide-in-from-right-2 justify-end">
                                    <input
                                        type="text"
                                        placeholder="Motivo do cancelamento (Obrigatório)..."
                                        className="flex-1 border border-red-800 bg-red-900/20 text-red-200 placeholder-red-700 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-600"
                                        value={cancellationReason}
                                        onChange={e => setCancellationReason(e.target.value)}
                                        autoFocus
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setIsCanceling(false)}
                                        className="text-slate-400 hover:bg-slate-800 px-3 py-2 rounded-lg text-sm"
                                    >
                                        Voltar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleCancelTask}
                                        disabled={!cancellationReason.trim()}
                                        className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-sm"
                                    >
                                        Confirmar
                                    </button>
                                </div>
                            ) : (
                                <div className="flex gap-3 ml-auto">
                                    {initialData && (
                                        <button
                                            type="button"
                                            onClick={() => onDelete(initialData.id)}
                                            className="px-3 py-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors mr-auto"
                                            title="Excluir Permanentemente"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    )}
                                    <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-slate-300 bg-slate-800 rounded-lg hover:bg-slate-700 transition-colors">Cancelar</button>
                                    <button type="submit" form="taskForm" className="px-6 py-2 text-sm text-white bg-brand-600 rounded-lg hover:bg-brand-500 shadow-lg shadow-brand-500/20 font-bold transition-all active:scale-95">Salvar</button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            {isMapPickerOpen && (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"><div className="bg-white rounded-xl w-full max-w-4xl h-[80vh] flex flex-col"><div className="flex justify-between p-4 border-b"><h3>Local</h3><button onClick={() => setIsMapPickerOpen(false)}><X size={20} /></button></div><div className="flex-1"><MapContainer center={[-23.5505, -46.6333]} zoom={13} style={{ height: '100%' }}><TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" /><MapClickHandler onLocationSelect={(lat, lng) => setMapPickerGeo({ lat, lng })} />{mapPickerGeo && <Marker position={[mapPickerGeo.lat, mapPickerGeo.lng]}><Popup>Aqui</Popup></Marker>}</MapContainer></div><div className="p-4 border-t flex justify-end gap-3"><button onClick={() => { if (mapPickerGeo) { setGeo(mapPickerGeo); setIsMapPickerOpen(false); } }} disabled={!mapPickerGeo} className="bg-brand-600 text-white px-6 py-2 rounded-lg">Confirmar</button></div></div></div>)}
        </>
    );
};

const generateId = () => Math.random().toString(36).substr(2, 9);
const INITIAL_NATIVE_CATEGORIES = [
    { id: Category.DEVELOPMENT, label: CategoryLabels[Category.DEVELOPMENT], isNative: true, stages: STAGES_BY_CATEGORY[Category.DEVELOPMENT], fields: { op: true, pedido: true, item: true, rnc: false, visitation: true, deadlineMode: 'PRIORITY' } },
    { id: Category.RNC, label: CategoryLabels[Category.RNC], isNative: true, stages: STAGES_BY_CATEGORY[Category.RNC], fields: { op: true, pedido: true, item: true, rnc: true, visitation: false, deadlineMode: 'PRIORITY' } },
    { id: Category.AFTER_SALES, label: CategoryLabels[Category.AFTER_SALES], isNative: true, stages: STAGES_BY_CATEGORY[Category.AFTER_SALES], fields: { op: false, pedido: false, item: false, rnc: false, visitation: false, deadlineMode: 'DATE' } },
    { id: Category.TRAINING, label: CategoryLabels[Category.TRAINING], isNative: true, stages: STAGES_BY_CATEGORY[Category.TRAINING], fields: { op: false, pedido: false, item: false, rnc: false, visitation: false, deadlineMode: 'DATE' } },
    { id: Category.FAIRS, label: CategoryLabels[Category.FAIRS], isNative: true, stages: STAGES_BY_CATEGORY[Category.FAIRS], fields: { op: false, pedido: false, item: false, rnc: false, visitation: false, deadlineMode: 'DATE' } }
];

// 9. APP
const App = () => {
    const [currentUser, setCurrentUser] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [logs, setLogs] = useState([]);
    const [customCategories, setCustomCategories] = useState(INITIAL_NATIVE_CATEGORIES);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isOnlineListOpen, setIsOnlineListOpen] = useState(false);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [focusedColumn, setFocusedColumn] = useState(null);
    const [collapsedColumns, setCollapsedColumns] = useState({});
    const [columnWidths, setColumnWidths] = useState({});
    const [columnHeights, setColumnHeights] = useState({});
    const [resizingColumn, setResizingColumn] = useState(null);
    const [kanbanViewMode, setKanbanViewMode] = useState('list');
    const [mapFilter, setMapFilter] = useState({
        status: 'ACTIVE',
        month: 'ALL',
        year: new Date().getFullYear().toString(),
        userId: 'ALL'
    });
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [editingTask, setEditingTask] = useState(undefined);
    const [searchTerm, setSearchTerm] = useState('');
    const [viewMode, setViewMode] = useState('kanban');
    const [calendarLayout, setCalendarLayout] = useState('RIGHT'); // RIGHT, LEFT, BOTTOM, FULL
    const [kanbanUserFilter, setKanbanUserFilter] = useState('ALL'); // ALL, MY
    const [selectedBoard, setSelectedBoard] = useState('ALL');
    const [columnFilters, setColumnFilters] = useState({});
    const [isCustomTypesDropdownOpen, setIsCustomTypesDropdownOpen] = useState(false);

    // New States for Online Users
    const [users, setUsers] = useState([]);
    const [isProfileOpen, setIsProfileOpen] = useState(false);

    // Notes & Reminders State
    const [notes, setNotes] = useState([]);
    const [isNotesPanelOpen, setIsNotesPanelOpen] = useState(false);

    // Click Outside Refs
    const customTypesDropdownRef = useRef(null);

    // Handle Click Outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (isCustomTypesDropdownOpen && customTypesDropdownRef.current && !customTypesDropdownRef.current.contains(event.target)) {
                setIsCustomTypesDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isCustomTypesDropdownOpen]);

    // Kanban Date Filter State
    const [kanbanDate, setKanbanDate] = useState(new Date());
    const [kanbanFilterMode, setKanbanFilterMode] = useState('YEAR'); // 'YEAR' or 'MONTH'

    // Client Report State
    const [isClientReportOpen, setIsClientReportOpen] = useState(false);
    const [clientReportData, setClientReportData] = useState(null);

    // Task Report State
    const [isReportOpen, setIsReportOpen] = useState(false);
    const [reportTask, setReportTask] = useState(null);
    const [reportData, setReportData] = useState(null);

    const todayStr = useMemo(() => {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }, []);

    const isToday = (dateStr) => {
        if (!dateStr) return false;
        // Supports YYYY-MM-DD and DD/MM/YYYY just in case
        if (dateStr.startsWith(todayStr)) return true;
        const [y, m, d] = todayStr.split('-');
        const brFormat = `${d}/${m}/${y}`;
        return dateStr.startsWith(brFormat);
    };

    const todayTasksCount = useMemo(() => {
        return tasks.filter(t => {
            if (t.status === TaskStatus.DONE || t.status === TaskStatus.CANCELED) return false;

            // 1. Check main due date
            if (isToday(t.due_date)) return true;

            // 2. Check active stages with dates
            if (t.stages) {
                const hasStageToday = Object.values(t.stages).some(s =>
                    s && s.active && isToday(s.date) &&
                    !['COMPLETED', 'SOLUCIONADO', 'FINALIZADO', 'DEVOLVIDO'].includes(s.status)
                );
                if (hasStageToday) return true;
            }

            // 3. Check travels
            if (t.travels && Array.isArray(t.travels)) {
                if (t.travels.some(tr => tr.isDateDefined && isToday(tr.date))) return true;
            }

            return false;
        }).length;
    }, [tasks, todayStr]);

    const filteredTasksVisibility = useMemo(() => {
        if (!currentUser) return [];
        return tasks.filter(t => {
            // Visibility Check
            const isOwner = t.user_id === currentUser.id;
            const isAssigned = t.assigned_users && t.assigned_users.includes(currentUser.id);
            if (t.visibility === 'PRIVATE' && !isOwner && !isAssigned) return false;

            // Search Filter
            const matchesSearch = (t.title?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
                (t.client?.toLowerCase() || '').includes(searchTerm.toLowerCase());
            return matchesSearch;
        });
    }, [tasks, currentUser, searchTerm]);

    const allClients = useMemo(() => {
        const set = new Set(tasks.map(t => t.client).filter(Boolean));
        return Array.from(set).sort();
    }, [tasks]);

    const kanbanBoards = useMemo(() => {
        if (!currentUser) return { ALL: { label: 'Tarefas', tasks: [] } };

        // Filter tasks by kanbanDate (month/year)
        const kanbanYear = kanbanDate.getFullYear();
        const kanbanMonth = kanbanDate.getMonth();

        const dateFilteredTasks = filteredTasksVisibility.filter(t => {
            // Use due_date if available, otherwise use created_at or createdAt
            const dateToCheck = t.due_date || t.created_at || t.createdAt;
            if (!dateToCheck) return false; // Only exclude if no date at all

            const taskDate = new Date(dateToCheck);

            if (kanbanFilterMode === 'YEAR') {
                // Show all tasks from the selected year
                return taskDate.getFullYear() === kanbanYear;
            } else {
                // Show only tasks from the selected month
                return taskDate.getFullYear() === kanbanYear && taskDate.getMonth() === kanbanMonth;
            }
        });

        const boards = {
            ALL: { label: 'Todas as Tarefas', tasks: dateFilteredTasks }
        };

        customCategories.forEach(cat => {
            boards[cat.id] = {
                label: cat.label,
                tasks: dateFilteredTasks.filter(t => t.category === cat.id)
            };
        });

        return boards;
    }, [customCategories, filteredTasksVisibility, currentUser, kanbanDate, kanbanFilterMode]);

    const todayNotesCount = useMemo(() => notes.filter(n => {
        // Notes with dates: check if date matches today
        if (n.note_date || n.date) {
            return isToday(n.note_date) || isToday(n.date);
        }
        // Notes without dates: always count as today's notes
        return true;
    }).length, [notes, todayStr]);
    const formattedHeaderDate = useMemo(() => {
        const d = new Date();
        const month = d.toLocaleDateString('pt-BR', { month: 'long' });
        return `${d.getDate()} de ${month.charAt(0).toUpperCase() + month.slice(1)}`;
    }, []);

    useEffect(() => {
        if (currentUser) {
            fetchTasks();
            fetchLogs();
            fetchNotes();
            fetchCustomCategories();

            // Load Preferences
            const savedCollapsed = localStorage.getItem(`assistec_collapsed_${currentUser.id}`);
            if (savedCollapsed) setCollapsedColumns(JSON.parse(savedCollapsed));
            const savedWidths = localStorage.getItem(`assistec_widths_${currentUser.id}`);
            if (savedWidths) setColumnWidths(JSON.parse(savedWidths));
            const savedHeights = localStorage.getItem(`assistec_heights_${currentUser.id}`);
            if (savedHeights) setColumnHeights(JSON.parse(savedHeights));
            const savedMapFilter = localStorage.getItem(`assistec_mapfilter_${currentUser.id}`);
            if (savedMapFilter) setMapFilter(JSON.parse(savedMapFilter));
            const savedViewMode = localStorage.getItem(`assistec_viewmode_${currentUser.id}`);
            if (savedViewMode) setKanbanViewMode(savedViewMode);

            // Heartbeat & User Fetch
            updateHeartbeat();
            fetchUsers();
            fetchNotes();

            // Load Preferences
            const savedNotesPanel = localStorage.getItem(`assistec_notes_open_${currentUser.id}`);
            if (savedNotesPanel) setIsNotesPanelOpen(JSON.parse(savedNotesPanel));
            const interval = setInterval(() => {
                updateHeartbeat();
                fetchUsers();
            }, 60000); // Every minute

            return () => clearInterval(interval);
        } else {
            setTasks([]);
            setLogs([]);
            setCustomCategories(INITIAL_NATIVE_CATEGORIES);
            setUsers([]);
            setCollapsedColumns({});
            setKanbanViewMode('list');
        }
    }, [currentUser]);

    // Save Preferences
    useEffect(() => {
        if (currentUser) {
            localStorage.setItem(`assistec_collapsed_${currentUser.id}`, JSON.stringify(collapsedColumns));
        }
    }, [collapsedColumns, currentUser]);

    useEffect(() => {
        if (currentUser) {
            localStorage.setItem(`assistec_widths_${currentUser.id}`, JSON.stringify(columnWidths));
        }
    }, [columnWidths, currentUser]);

    useEffect(() => {
        if (currentUser) {
            localStorage.setItem(`assistec_heights_${currentUser.id}`, JSON.stringify(columnHeights));
        }
    }, [columnHeights, currentUser]);

    useEffect(() => {
        if (currentUser) {
            localStorage.setItem(`assistec_mapfilter_${currentUser.id}`, JSON.stringify(mapFilter));
        }
    }, [mapFilter, currentUser]);

    useEffect(() => {
        if (currentUser) {
            localStorage.setItem(`assistec_viewmode_${currentUser.id}`, kanbanViewMode);
        }
    }, [kanbanViewMode, currentUser]);

    useEffect(() => {
        if (currentUser) {
            localStorage.setItem(`assistec_notes_open_${currentUser.id}`, JSON.stringify(isNotesPanelOpen));
        }
    }, [isNotesPanelOpen, currentUser]);

    // Resizing Logic
    useEffect(() => {
        const handleMouseMove = (e) => {
            if (!resizingColumn) return;
            const columnId = resizingColumn;
            const mouseX = e.clientX;
            const mouseY = e.clientY;
            const columnElement = document.getElementById(`kanban-column-${columnId}`);
            if (!columnElement) return;

            const rect = columnElement.getBoundingClientRect();
            let newWidth = mouseX - rect.left;
            let newHeight = mouseY - rect.top;

            // Width Constraints
            if (newWidth < 60) {
                setCollapsedColumns(p => ({ ...p, [columnId]: true }));
                setResizingColumn(null);
                return;
            }
            if (newWidth > 800) newWidth = 800;

            // Height Constraints
            if (newHeight < 100) newHeight = 100;
            if (newHeight > 2000) newHeight = 2000;

            // If we are dragging a collapsed column open
            if (collapsedColumns[columnId] && newWidth > 120) {
                setCollapsedColumns(p => ({ ...p, [columnId]: false }));
            }

            setColumnWidths(prev => ({ ...prev, [columnId]: newWidth }));
            setColumnHeights(prev => ({ ...prev, [columnId]: newHeight }));
        };

        const handleMouseUp = () => setResizingColumn(null);

        if (resizingColumn) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [resizingColumn, collapsedColumns]);

    const updateHeartbeat = async () => {
        if (!currentUser) return;
        await supabase.from('users').update({ last_seen: new Date().toISOString() }).eq('id', currentUser.id);
    };

    const fetchUsers = async () => {
        const { data } = await supabase.from('users').select('id, username, last_seen, color');
        if (data) setUsers(data);
    };

    const handleUpdateProfile = async (updates) => {
        if (!currentUser) return;
        const { data, error } = await supabase.from('users').update(updates).eq('id', currentUser.id).select().single();
        if (error) {
            console.error('Erro detalhado:', error);
            alert(`Erro ao atualizar perfil: ${error.message}\n${error.details || ''}`);
            throw error;
        }
        setCurrentUser(data); // Update local state
        setUsers(users.map(u => u.id === currentUser.id ? { ...u, ...updates } : u)); // Update user list
    };

    async function fetchTasks() {
        if (!currentUser) return;
        const { data, error } = await supabase.from('tasks')
            .select('*')
            .or(`visibility.eq.PUBLIC,user_id.eq.${currentUser.id},assigned_users.cs.{${currentUser.id}}`)
            .order('created_at', { ascending: false });
        if (error) console.error('Error fetching tasks:', error);
        else setTasks(data);
    }

    async function fetchLogs() {
        // Fetch all logs to allow team visibility
        const { data, error } = await supabase.from('logs').select('*').order('timestamp', { ascending: false }).limit(100);
        if (error) console.error('Error fetching logs:', error);
        else setLogs(data);
    }

    const fetchCustomCategories = async () => {
        const { data, error } = await supabase.from('custom_categories').select('*').eq('user_id', currentUser.id);
        if (error) console.error('Error fetching custom categories:', error);
        else {
            const mapped = (data || []).map(c => ({
                ...c,
                isNative: c.is_native // Map DB snake_case to frontend camelCase
            }));
            setCustomCategories([...INITIAL_NATIVE_CATEGORIES, ...mapped]);
        }
    };

    const fetchNotes = async () => {
        if (!currentUser) return;
        // Fetch notes that are either public or owned by the currentUser
        const { data, error } = await supabase.from('notes')
            .select('*, users(username)')
            .or(`is_public.eq.true,user_id.eq.${currentUser.id}`)
            .order('created_at', { ascending: false });

        if (error) console.error('Error fetching notes:', error);
        else setNotes(data || []);
    };

    const handleSaveNote = async (noteData) => {
        if (!currentUser) return;
        const { id, ...payload } = noteData;

        const { error } = await supabase.from('notes').upsert({
            id: id,
            ...payload,
            user_id: currentUser.id
        });

        if (error) {
            console.error('Error saving note:', error);
            alert('Erro ao salvar nota');
        } else {
            fetchNotes();
        }
    };

    const handleDeleteNote = async (noteId) => {
        if (!window.confirm('Excluir esta nota?')) return;
        const { error } = await supabase.from('notes').delete().eq('id', noteId);
        if (error) console.error('Error deleting note:', error);
        else fetchNotes();
    };

    const logActivity = async (action, details, metadata = {}) => {
        if (!currentUser) return;
        const { error } = await supabase.from('logs').insert({
            user_id: currentUser.id,
            action,
            details,
            metadata,
            timestamp: new Date().toISOString()
        });
        if (error) console.error('Error logging activity:', error);
        else fetchLogs();
    };

    const handleSaveTask = async (taskData) => {
        // Handle both snake_case and camelCase from different sources
        const dueDateValue = taskData.due_date || taskData.dueDate || null;
        const { dueDate, due_date, ...otherProps } = taskData;
        const taskId = editingTask?.id || taskData.id;

        if (taskId) {
            // Permission Check for update
            const existingTask = tasks.find(t => t.id === taskId);
            if (existingTask) {
                const canEdit = existingTask.user_id === currentUser.id || (existingTask.assigned_users && existingTask.assigned_users.includes(currentUser.id));
                if (!canEdit) {
                    alert('Você não tem permissão para alterar esta tarefa.');
                    return;
                }
            }

            const taskToSave = {
                ...otherProps,
                due_date: dueDateValue,
                updated_at: new Date().toISOString()
            };

            const { id, users, ...updatePayload } = taskToSave; // Remove 'users' or 'id' if present in taskData

            // Explicitly ensure travels are included if present in original data
            if (otherProps.travels) {
                updatePayload.travels = otherProps.travels;
            }

            // Cascade Status to Stages
            if (taskToSave.status === TaskStatus.CANCELED || taskToSave.status === TaskStatus.DONE) {
                const newStageStatus = taskToSave.status === TaskStatus.DONE ? 'COMPLETED' : 'CANCELED';
                if (updatePayload.stages || taskData.stages) {
                    const sourceStages = updatePayload.stages || taskData.stages;
                    const cascadedStages = {};
                    Object.keys(sourceStages).forEach(k => {
                        cascadedStages[k] = { ...sourceStages[k], status: newStageStatus };
                    });
                    updatePayload.stages = cascadedStages;
                } else {
                    // If no stages in payload but exist in DB, we should technically update them too, 
                    // but for now we rely on the object passed to handleSaveTask which usually contains full data
                    // If taskData contains stages, use them.
                    if (taskData.stages) {
                        const cascadedStages = {};
                        Object.keys(taskData.stages).forEach(k => {
                            cascadedStages[k] = { ...taskData.stages[k], status: newStageStatus };
                        });
                        updatePayload.stages = cascadedStages;
                    }
                }
            }

            const { data, error } = await supabase.from('tasks').update(updatePayload).eq('id', taskId).select().single();
            if (error) {
                console.error('Error updating task:', error);
                alert(`Erro ao atualizar tarefa: ${error.message}`);
            } else {
                setTasks(tasks.map(t => t.id === taskId ? data : t));
                logActivity('TAREFA_ATUALIZADA', `Tarefa "${data.client || data.title}" atualizada.`, { taskId });
            }
        } else {
            // Create
            const taskToSave = {
                ...otherProps,
                user_id: currentUser.id,
                due_date: dueDateValue,
                updated_at: new Date().toISOString()
            };
            const { data, error } = await supabase.from('tasks').insert(taskToSave).select().single();
            if (error) {
                console.error('Error creating task. Sent data:', taskToSave, 'Supabase error:', error);
                alert(`Erro ao criar tarefa: ${error.message}`);
            } else {
                setTasks([data, ...tasks]);
                logActivity('TAREFA_CRIADA', `Nova tarefa para "${data.client || data.title}" criada.`, { taskId: data.id });
            }
        }
        fetchTasks(); // Re-fetch to be safe
        setIsModalOpen(false);
        setEditingTask(undefined);
    };

    const handleDeleteTask = async (taskId) => {
        const task = tasks.find(t => t.id === taskId);
        if (!task) return;

        // Permission Check
        const canEdit = task.user_id === currentUser.id || (task.assigned_users && task.assigned_users.includes(currentUser.id));
        if (!canEdit) {
            alert('Você não tem permissão para excluir esta tarefa.');
            return;
        }

        if (window.confirm('Tem certeza que deseja excluir permanentemente? Isso apagerá todo o histórico.')) {
            // Delete logs first
            const { error: logsError } = await supabase.from('logs').delete().contains('metadata', { taskId: taskId });
            if (logsError) console.error('Error deleting logs:', logsError);

            // Delete task
            const { error } = await supabase.from('tasks').delete().eq('id', taskId);

            if (error) {
                console.error('Error deleting task:', error);
            } else {
                setTasks(tasks.filter(t => t.id !== taskId));
                // We don't log 'TAREFA_EXCLUIDA' because the logs are gone anyway for this task,
                // and keeping a log for a deleted task contradicts "hard delete with no history" request.
                // But global logs might want to know. However, user said "historico delas também sumam".
                fetchLogs(); // Refresh logs to clear them from view
            }
        }
    };

    const handleOpenClientReport = (reportData) => {
        setClientReportData(reportData);
        setIsClientReportOpen(true);
    };

    const fetchCompleteTaskData = async (taskId) => {
        try {
            // Fetch activity logs for this task
            const { data: activityLogs, error: logsError } = await supabase
                .from('logs')
                .select('*, users(username, color)')
                .contains('metadata', { taskId: taskId })
                .order('timestamp', { ascending: true });

            if (logsError) console.error('Error fetching activity logs:', logsError);

            // Fetch attachments for this task (if you have an attachments table)
            // For now, we'll assume attachments might be stored or we return empty array
            const attachments = []; // TODO: Implement if you have attachments table

            // Get assigned users details
            const task = tasks.find(t => t.id === taskId);
            const assignedUsers = task?.assigned_users
                ? users.filter(u => task.assigned_users.includes(u.id))
                : [];

            // Get category label
            const categoryConfig = customCategories.find(c => c.id === task?.category);
            const categoryLabel = categoryConfig?.label || task?.category;

            return {
                activityLogs: activityLogs || [],
                attachments,
                assignedUsers,
                categoryLabel
            };
        } catch (error) {
            console.error('Error fetching complete task data:', error);
            return {
                activityLogs: [],
                attachments: [],
                assignedUsers: [],
                categoryLabel: ''
            };
        }
    };

    const handleOpenReport = async (task) => {
        setReportTask(task);
        const data = await fetchCompleteTaskData(task.id);
        setReportData(data);
        setIsReportOpen(true);
    };


    const handleTaskDrop = async (taskId, newStatus) => {
        const task = tasks.find(t => t.id === taskId);
        if (!task || task.status === newStatus) return;

        // Check permissions
        const canEdit = task.user_id === currentUser.id || (task.assigned_users && task.assigned_users.includes(currentUser.id));
        if (!canEdit) {
            alert('Você não tem permissão para mover esta tarefa.');
            return;
        }

        // Reopen Protocol: Block Dragging from DONE/CANCELED to active
        if ((task.status === TaskStatus.DONE || task.status === TaskStatus.CANCELED) && newStatus !== TaskStatus.DONE && newStatus !== TaskStatus.CANCELED) {
            alert('Para reabrir uma tarefa finalizada ou cancelada, é necessário editá-la e informar o motivo da reabertura.');
            return;
        }

        // If canceling, open modal to force reason
        if (newStatus === TaskStatus.CANCELED) {
            setEditingTask({ ...task, status: newStatus });
            setIsModalOpen(true);
            return;
        }

        let updatedStages = { ...task.stages };
        if (newStatus === TaskStatus.DONE) {
            // Automatically complete all stages
            Object.keys(updatedStages).forEach(s => {
                updatedStages[s] = { ...updatedStages[s], status: 'FINALIZADO' };
            });
        }

        const updates = {
            status: newStatus,
            stages: updatedStages,
            updated_at: new Date().toISOString()
        };

        const { data, error } = await supabase.from('tasks').update(updates).eq('id', taskId).select().single();
        if (error) {
            console.error('Error dropping task:', error);
            alert('Erro ao mover tarefa');
        } else {
            setTasks(tasks.map(t => t.id === taskId ? data : t));
            logActivity('MOVIMENTAÇÃO_TAREFAS', `Tarefa "${task.client || task.title}" movida para ${StatusLabels[newStatus]} via Drag & Drop.`, { taskId });
        }
    };

    const handleLogout = () => {
        setCurrentUser(null);
        // Optionally, clear local storage or session data here
    };

    const handleSaveCategories = async (newCategories) => {
        try {
            const customCatsToSave = newCategories
                .filter(c => !c.isNative)
                .map(c => ({
                    id: c.id, // Explicitly keep the ID
                    label: c.label,
                    fields: c.fields,
                    stages: c.stages,
                    is_native: false,
                    user_id: currentUser.id
                }));

            // Use UPSERT instead of delete-all-insert to prevent ID loss/change
            if (customCatsToSave.length > 0) {
                const { error } = await supabase.from('custom_categories').upsert(customCatsToSave);
                if (error) throw error;
            } else {
                // Even if empty, we might need to handle deletions separately if we had a proper deletion tracking
                // For now, this logic implies we only ADD/UPDATE via this modal.
            }

            // To handle deletions correctly with upsert, we would need to know which IDs were removed.
            // But since the modal passes the 'whole new list', deletion is tricky with upsert alone UNLESS we delete those NOT in the list.
            // Let's stick to the safer delete-insert strategy BUT WITH UUIDs to minimize format errors, 
            // OR improve it to: delete WHERE user_id = current AND id NOT IN (new IDs).

            const currentIds = customCatsToSave.map(c => c.id);
            if (currentIds.length > 0) {
                const { error: deleteError } = await supabase
                    .from('custom_categories')
                    .delete()
                    .eq('user_id', currentUser.id)
                    .not('id', 'in', `(${currentIds.join(',')})`);
                if (deleteError) console.error("Error cleaning up old categories:", deleteError);
            } else {
                // If list is empty, delete all for user
                await supabase.from('custom_categories').delete().eq('user_id', currentUser.id);
            }

            await fetchCustomCategories();
            setIsSettingsOpen(false);
            alert('Categorias salvas com sucesso!');
        } catch (err) {
            console.error('Error saving categories:', err);
            alert(`Erro ao salvar categorias: ${err.message}`);
        }
    };


    if (!currentUser) {
        return <LoginScreen onLogin={setCurrentUser} />;
    }



    return (
        <div className="flex h-screen font-sans" style={{ backgroundColor: currentUser.app_bg || '#e2e8f0' }}>
            {/* Sidebar */}
            {/* Sidebar */}
            <aside className={`${isSidebarCollapsed ? 'w-20' : 'w-64'} bg-white border-r border-slate-200 flex flex-col shrink-0 transition-all duration-300`}>
                <div className={`p-4 border-b border-slate-200 flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
                    {!isSidebarCollapsed && (
                        <div className="flex items-center gap-2 overflow-hidden">
                            <CheckSquare size={32} className="text-brand-600 shrink-0" />
                            <h1 className="text-2xl font-bold text-brand-600 truncate">AssisTec</h1>
                        </div>
                    )}
                    {isSidebarCollapsed && (
                        <div className="flex flex-col items-center gap-2">
                            <CheckSquare size={24} className="text-brand-600" />
                        </div>
                    )}
                    <button onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors">
                        {isSidebarCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
                    </button>
                </div>
                {!isSidebarCollapsed && (
                    <div className="px-4 pb-2">
                        <p className="text-xs text-slate-500 mt-2 truncate">Bem-vindo, <span className="font-semibold">{currentUser.username}</span></p>
                    </div>
                )}

                <nav className="flex-1 p-2 space-y-1">
                    {[
                        { id: 'kanban', label: 'Tarefas', icon: LayoutDashboard, color: 'text-blue-500' },
                        { id: 'calendar', label: 'Calendário', icon: CalendarIcon, color: 'text-indigo-500' },
                        { id: 'map', label: 'Mapa', icon: MapIcon, color: 'text-emerald-500' },
                        { id: 'clients', label: 'Clientes', icon: Briefcase, color: 'text-orange-500' },
                        { id: 'travels', label: 'Viagens', icon: Plane, color: 'text-sky-500' },
                        { id: 'activity', label: 'Atividades', icon: History, color: 'text-slate-500' }
                    ].map(item => (
                        <button
                            key={item.id}
                            onClick={() => setViewMode(item.id)}
                            className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-3'} py-2.5 rounded-lg text-sm font-medium transition-all ${viewMode === item.id ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'} group`}
                            title={isSidebarCollapsed ? item.label : ''}
                        >
                            <item.icon size={20} className={`${isSidebarCollapsed ? item.color + ' scale-110' : ''}`} />
                            {!isSidebarCollapsed && <span>{item.label}</span>}
                        </button>
                    ))}
                </nav>
                <div className="p-2 border-t border-slate-200 mt-2 space-y-2">
                    <button onClick={() => setIsProfileOpen(true)} className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'gap-3 px-3'} py-2.5 rounded-lg text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 transition-colors`}>
                        <UserAvatar user={currentUser} size={isSidebarCollapsed ? 28 : 24} />
                        {!isSidebarCollapsed && (
                            <div className="flex flex-col items-start leading-none overflow-hidden">
                                <span className="font-bold truncate w-full text-left">{currentUser.username}</span>
                                <span className="text-[10px] text-brand-600">Editar Perfil</span>
                            </div>
                        )}
                    </button>

                    <div className={`pt-2 ${isSidebarCollapsed ? 'flex justify-center' : 'px-3'}`}>
                        {isSidebarCollapsed ? (
                            <div className="relative group cursor-pointer" title="Equipe Online">
                                <span className="bg-brand-100 text-brand-600 px-1.5 py-0.5 rounded-full text-[10px] font-bold border border-brand-200">
                                    {users.filter(u => u.last_seen && (new Date() - new Date(u.last_seen) < 5 * 60 * 1000)).length}
                                </span>
                            </div>
                        ) : (
                            <>
                                <button
                                    onClick={() => setIsOnlineListOpen(!isOnlineListOpen)}
                                    className="w-full flex justify-between items-center text-[10px] uppercase font-bold text-slate-400 mb-2 hover:text-slate-600 focus:outline-none group"
                                >
                                    <span className="flex items-center gap-2">
                                        Equipe Online
                                        {!isOnlineListOpen && (
                                            <span className="bg-brand-100 text-brand-600 px-1.5 rounded-full text-[9px] min-w-[16px] h-4 flex items-center justify-center opacity-75 group-hover:opacity-100 transition-opacity">
                                                {users.filter(u => u.last_seen && (new Date() - new Date(u.last_seen) < 5 * 60 * 1000)).length}
                                            </span>
                                        )}
                                    </span>
                                    <ChevronRight size={14} className={`transform transition-transform ${isOnlineListOpen ? 'rotate-90' : ''}`} />
                                </button>
                                {isOnlineListOpen && (
                                    <div className="flex flex-wrap gap-1 animate-in slide-in-from-top-2 duration-200">
                                        {users.filter(u => u.last_seen && (new Date() - new Date(u.last_seen) < 5 * 60 * 1000)).map(u => (
                                            <UserAvatar key={u.id} user={u} size={28} showStatus={true} />
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    <div className="border-t border-slate-100 my-2"></div>

                    <button onClick={() => setIsSettingsOpen(true)} className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'gap-3 px-3'} py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50`} title="Configurações">
                        <Settings size={20} />{!isSidebarCollapsed && <span>Configurações</span>}
                    </button>
                    <button onClick={handleLogout} className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'gap-3 px-3'} py-2.5 rounded-lg text-sm font-medium text-red-500 hover:bg-red-50`} title="Sair">
                        <LogOut size={20} />{!isSidebarCollapsed && <span>Sair</span>}
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col p-6 overflow-hidden">
                <header className="mb-6 flex justify-between items-center gap-4">
                    <div className="flex-1 max-w-xs">
                        <div className="relative">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                                type="text"
                                placeholder="Buscar..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-full shadow-sm outline-none focus:ring-2 focus:ring-brand-500 text-sm transition-all"
                            />
                        </div>
                    </div>

                    {/* Daily Summary Cluster */}
                    <div className="flex items-center gap-4 px-4 py-1.5 bg-white/60 backdrop-blur-md border border-slate-200 rounded-2xl shadow-sm transition-all hover:shadow-md">
                        <div className="flex flex-col items-center border-r border-slate-200 pr-4">
                            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 leading-none mb-1">Hoje</span>
                            <span className="text-sm font-bold text-slate-700 leading-none">{formattedHeaderDate}</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2" title="Tarefas para hoje">
                                <div className="p-1.5 bg-brand-50 text-brand-600 rounded-xl">
                                    <CalendarIcon size={16} />
                                </div>
                                <span className="text-sm font-black text-slate-700">{todayTasksCount}</span>
                            </div>
                            <div className="flex items-center gap-2" title="Notas de hoje">
                                <div className="p-1.5 bg-amber-50 text-amber-600 rounded-xl">
                                    <StickyNote size={16} />
                                </div>
                                <span className="text-sm font-black text-slate-700">{todayNotesCount}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {viewMode === 'calendar' && (
                            <div className="flex bg-white/50 border border-slate-200 p-0.5 rounded-lg gap-0.5 shadow-sm">
                                {[
                                    { id: 'RIGHT', icon: PanelRight, label: 'Notas na Direita' },
                                    { id: 'LEFT', icon: PanelLeft, label: 'Notas na Esquerda' },
                                    { id: 'BOTTOM', icon: PanelBottom, label: 'Notas em Baixo' },
                                    { id: 'FULL', icon: Square, label: 'Foco no Calendário' }
                                ].map(lay => (
                                    <button
                                        key={lay.id}
                                        onClick={() => setCalendarLayout(lay.id)}
                                        className={`p-2 rounded-md transition-all ${calendarLayout === lay.id ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:bg-white hover:text-brand-600'}`}
                                        title={lay.label}
                                    >
                                        <lay.icon size={16} />
                                    </button>
                                ))}
                            </div>
                        )}
                        <button
                            onClick={() => { setEditingTask(undefined); setIsModalOpen(true); }}
                            className="flex items-center gap-2 bg-brand-600 text-white font-bold px-5 py-3 rounded-full shadow-lg hover:bg-brand-700 transition-all active:scale-95 group"
                        >
                            <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
                            <span>Nova Tarefa</span>
                        </button>
                    </div>
                </header>

                <div className="flex-1 overflow-hidden -mr-6 -mb-6 pr-6 pb-6 flex flex-col">
                    {viewMode === 'kanban' && (
                        <div className="flex-1 flex flex-col min-h-0">
                            <div className="mb-4 border-b border-slate-200 sticky top-0 bg-slate-100 z-10 -ml-6 pl-6 flex justify-between items-center pr-6 shrink-0">
                                <div className="flex space-x-2 pb-0">
                                    {Object.entries(kanbanBoards).map(([key, board]) => {
                                        const category = customCategories.find(cat => cat.id === key);
                                        const isNative = !category || category.isNative;

                                        if (!isNative && key !== 'ALL') return null; // Skip custom types here
                                        return (
                                            <button
                                                key={key}
                                                onClick={() => setSelectedBoard(key)}
                                                className={`px-4 py-3 font-medium text-sm whitespace-nowrap relative ${selectedBoard === key ? 'border-b-2 border-brand-600 text-brand-600' : 'text-slate-500 hover:text-slate-800'}`}
                                            >
                                                {board.label}
                                            </button>
                                        );
                                    })}

                                    {/* EDITADAS dropdown */}
                                    {customCategories.some(cat => !cat.isNative) && (
                                        <div className="relative" ref={customTypesDropdownRef}>
                                            <button
                                                onClick={() => setIsCustomTypesDropdownOpen(!isCustomTypesDropdownOpen)}
                                                className={`px-4 py-3 font-medium text-sm whitespace-nowrap flex items-center gap-1 ${customCategories.some(cat => !cat.isNative && selectedBoard === cat.id) ? 'border-b-2 border-brand-600 text-brand-600' : 'text-slate-500 hover:text-slate-800'}`}
                                            >
                                                EDITADAS
                                                <ChevronRight size={14} className={`transition-transform ${isCustomTypesDropdownOpen ? 'rotate-90' : ''}`} />
                                            </button>

                                            {isCustomTypesDropdownOpen && (
                                                <div className="absolute top-full left-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl z-50 min-w-[200px] max-h-[400px] overflow-y-auto py-1">
                                                    {customCategories.filter(cat => !cat.isNative).map(cat => (
                                                        <button
                                                            key={cat.id}
                                                            onClick={() => { setSelectedBoard(cat.id); setIsCustomTypesDropdownOpen(false); }}
                                                            className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-50 ${selectedBoard === cat.id ? 'bg-brand-50 text-brand-600 font-medium' : 'text-slate-700'}`}
                                                        >
                                                            {cat.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <div className="flex gap-2 items-center shrink-0 ml-4">
                                    {/* Date Navigation */}
                                    <div className="flex items-center gap-2 bg-white rounded-lg border border-slate-300 shadow-sm">
                                        <button
                                            onClick={() => setKanbanDate(new Date(kanbanDate.getFullYear(), kanbanDate.getMonth() - 1, 1))}
                                            className="p-2 hover:bg-slate-100 text-slate-600 rounded-l-lg"
                                        >
                                            <ChevronLeft size={16} />
                                        </button>
                                        <button
                                            onClick={() => setKanbanDate(new Date())}
                                            className="px-3 py-1.5 text-xs font-medium border-l border-r border-slate-300 hover:bg-slate-100 text-slate-700 whitespace-nowrap"
                                        >
                                            Hoje
                                        </button>
                                        <button
                                            onClick={() => setKanbanDate(new Date(kanbanDate.getFullYear(), kanbanDate.getMonth() + 1, 1))}
                                            className="p-2 hover:bg-slate-100 text-slate-600 rounded-r-lg"
                                        >
                                            <ChevronRight size={16} />
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="text-sm font-bold text-slate-700 px-3 py-1.5 bg-white rounded-lg border border-slate-200 shadow-sm whitespace-nowrap cursor-pointer hover:bg-slate-50" onClick={() => setKanbanFilterMode(kanbanFilterMode === 'YEAR' ? 'MONTH' : 'YEAR')}>
                                            {kanbanFilterMode === 'YEAR' ? kanbanDate.getFullYear() : `${['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][kanbanDate.getMonth()]} ${kanbanDate.getFullYear()}`}
                                        </div>
                                        <div className="flex bg-slate-200 p-0.5 rounded-lg">
                                            <button
                                                onClick={() => setKanbanFilterMode('YEAR')}
                                                className={`px-2 py-1 rounded-md text-[10px] font-black uppercase transition-all ${kanbanFilterMode === 'YEAR' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                                title="Ver ano completo"
                                            >
                                                Ano
                                            </button>
                                            <button
                                                onClick={() => setKanbanFilterMode('MONTH')}
                                                className={`px-2 py-1 rounded-md text-[10px] font-black uppercase transition-all ${kanbanFilterMode === 'MONTH' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                                title="Ver mês específico"
                                            >
                                                Mês
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex bg-slate-200 p-0.5 rounded-lg shrink-0">
                                        <button
                                            onClick={() => setKanbanUserFilter('ALL')}
                                            className={`px-3 py-1 rounded-md text-[10px] font-black uppercase transition-all ${kanbanUserFilter === 'ALL' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                        >
                                            Todas
                                        </button>
                                        <button
                                            onClick={() => setKanbanUserFilter('MY')}
                                            className={`px-3 py-1 rounded-md text-[10px] font-black uppercase transition-all ${kanbanUserFilter === 'MY' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                        >
                                            Minhas
                                        </button>
                                    </div>
                                    <div className="flex bg-slate-200 p-0.5 rounded-lg shrink-0">
                                        <button onClick={() => setKanbanViewMode('list')} title="Visualização em Lista" className={`p-1.5 rounded-md transition-all ${kanbanViewMode === 'list' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                                            <LayoutList size={16} />
                                        </button>
                                        <button onClick={() => setKanbanViewMode('grid')} title="Visualização em Grade" className={`p-1.5 rounded-md transition-all ${kanbanViewMode === 'grid' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                                            <LayoutGrid size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-4 items-start overflow-x-auto pb-4 h-full custom-scrollbar">
                                {Object.keys(TaskStatus).map(statusKey => {
                                    if (focusedColumn && focusedColumn !== statusKey) return null;
                                    const isFocused = focusedColumn === statusKey;
                                    const isCollapsed = collapsedColumns[statusKey];
                                    const customWidth = columnWidths[statusKey];
                                    const customHeight = columnHeights[statusKey];

                                    const priorities = { [Priority.HIGH]: 3, [Priority.MEDIUM]: 2, [Priority.LOW]: 1 };
                                    let columnTasks = kanbanBoards[selectedBoard]?.tasks.filter(t => t.status === statusKey) || [];

                                    // Ownership Filter
                                    if (kanbanUserFilter === 'MY') {
                                        columnTasks = columnTasks.filter(t =>
                                            t.user_id === currentUser.id ||
                                            (t.assigned_users && t.assigned_users.includes(currentUser.id))
                                        );
                                    }

                                    const colFilter = columnFilters[statusKey] || '';
                                    if (colFilter) {
                                        columnTasks = columnTasks.filter(t => (t.client || '').toLowerCase().includes(colFilter.toLowerCase()));
                                    }

                                    columnTasks.sort((a, b) => {
                                        const pA = priorities[a.priority] || 0;
                                        const pB = priorities[b.priority] || 0;
                                        if (pB !== pA) return pB - pA;
                                        return new Date(a.due_date || a.createdAt) - new Date(b.due_date || b.createdAt);
                                    });

                                    // Render Collapsed View (Squares)
                                    if (!isFocused && isCollapsed) {
                                        const label = StatusLabels[statusKey];
                                        const isDone = statusKey === TaskStatus.DONE;
                                        const isCanceled = statusKey === TaskStatus.CANCELED;
                                        const isPending = statusKey === TaskStatus.PENDING;
                                        const isInProgress = statusKey === TaskStatus.IN_PROGRESS;
                                        const isWaiting = statusKey === TaskStatus.WAITING_CLIENT;

                                        let bgClass = 'bg-white border-slate-200 shadow-slate-100';
                                        let textClass = 'text-slate-700';

                                        if (isDone) { bgClass = 'bg-emerald-50 border-emerald-200 shadow-emerald-100'; textClass = 'text-emerald-700'; }
                                        else if (isCanceled) { bgClass = 'bg-red-50 border-red-200 shadow-red-100'; textClass = 'text-red-700'; }
                                        else if (isPending) { bgClass = 'bg-slate-50 border-slate-200 shadow-slate-100'; textClass = 'text-slate-700'; }
                                        else if (isInProgress) { bgClass = 'bg-blue-50 border-blue-200 shadow-blue-100'; textClass = 'text-blue-700'; }
                                        else if (isWaiting) { bgClass = 'bg-amber-50 border-amber-200 shadow-amber-100'; textClass = 'text-amber-700'; }

                                        return (
                                            <div
                                                key={statusKey}
                                                id={`kanban-column-${statusKey}`}
                                                className={`w-28 h-28 ${bgClass} border-2 rounded-2xl flex flex-col items-center justify-center p-2 cursor-pointer hover:shadow-lg transition-all shrink-0 select-none relative group shadow-sm drop-target`}
                                                onClick={() => setCollapsedColumns(p => ({ ...p, [statusKey]: false }))}
                                                onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('ring-4', 'ring-brand-500/20'); }}
                                                onDragLeave={(e) => { e.currentTarget.classList.remove('ring-4', 'ring-brand-500/20'); }}
                                                onDrop={(e) => {
                                                    e.preventDefault();
                                                    e.currentTarget.classList.remove('ring-4', 'ring-brand-500/20');
                                                    const taskId = e.dataTransfer.getData('taskId');
                                                    handleTaskDrop(taskId, statusKey);
                                                }}
                                            >
                                                {/* Corner Resize Handle to Expand */}
                                                <div
                                                    className="absolute right-0 bottom-0 w-4 h-4 cursor-nwse-resize hover:bg-brand-500/20 rounded-br-2xl"
                                                    onMouseDown={(e) => { e.stopPropagation(); setResizingColumn(statusKey); }}
                                                />

                                                <span className={`text-[10px] font-black uppercase text-center leading-tight mb-2 ${textClass}`}>
                                                    {label}
                                                </span>
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-inner ${isDone ? 'bg-emerald-100 text-emerald-800' : isCanceled ? 'bg-red-100 text-red-800' : isPending ? 'bg-slate-100 text-slate-800' : isInProgress ? 'bg-blue-100 text-blue-800' : isWaiting ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-800'}`}>
                                                    {columnTasks.length}
                                                </div>
                                            </div>
                                        );
                                    }

                                    // Render Expanded View
                                    return (
                                        <div
                                            key={statusKey}
                                            id={`kanban-column-${statusKey}`}
                                            style={{
                                                width: isFocused ? '100%' : (customWidth || 320),
                                                height: isFocused ? '100%' : (customHeight || 'auto'),
                                                minHeight: isFocused ? '100%' : '400px'
                                            }}
                                            className={`${StatusBgColors[statusKey]} rounded-2xl p-4 border-2 border-transparent shadow-sm flex flex-col transition-all duration-300 relative ${isFocused ? 'max-w-5xl mx-auto' : 'shrink-0'}`}
                                            onDoubleClick={() => setFocusedColumn(isFocused ? null : statusKey)}
                                            onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('border-brand-500/30', 'bg-brand-50/10'); }}
                                            onDragLeave={(e) => { e.currentTarget.classList.remove('border-brand-500/30', 'bg-brand-50/10'); }}
                                            onDrop={(e) => {
                                                e.preventDefault();
                                                e.currentTarget.classList.remove('border-brand-500/30', 'bg-brand-50/10');
                                                const taskId = e.dataTransfer.getData('taskId');
                                                handleTaskDrop(taskId, statusKey);
                                            }}
                                        >
                                            {/* Corner Resize Handle */}
                                            {!isFocused && (
                                                <div
                                                    className="absolute right-0 bottom-0 w-5 h-5 cursor-nwse-resize hover:bg-brand-500/30 rounded-br-2xl transition-colors z-20 flex items-end justify-end p-0.5 group"
                                                    onMouseDown={(e) => { e.stopPropagation(); setResizingColumn(statusKey); }}
                                                    title="Arraste para redimensionar (L x A)"
                                                >
                                                    <div className="w-2.5 h-2.5 border-r-2 border-b-2 border-slate-400 group-hover:border-brand-600 rounded-br-sm"></div>
                                                </div>
                                            )}

                                            <div className="flex flex-col gap-3 mb-5 px-1 shrink-0">
                                                <div className="flex justify-between items-center select-none">
                                                    <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm uppercase tracking-tight">
                                                        {StatusLabels[statusKey]}
                                                        <span className="bg-white/60 px-2 py-0.5 rounded-full text-[10px] text-slate-600 shadow-sm border border-white/50">{columnTasks.length}</span>
                                                    </h3>

                                                    <div className="flex items-center gap-1">
                                                        {isFocused && (
                                                            <button onClick={() => setFocusedColumn(null)} className="flex items-center gap-1.5 bg-white/80 hover:bg-white px-3 py-1.5 rounded-full text-[10px] font-bold uppercase text-slate-700 transition-all border border-slate-200 shadow-sm"><X size={14} /> Voltar</button>
                                                        )}
                                                        {!isFocused && (
                                                            <>
                                                                <button
                                                                    onClick={() => {
                                                                        setColumnWidths(p => { const n = { ...p }; delete n[statusKey]; return n; });
                                                                        setColumnHeights(p => { const n = { ...p }; delete n[statusKey]; return n; });
                                                                    }}
                                                                    className="text-slate-400 hover:text-brand-600 p-1.5 hover:bg-white/50 rounded-full transition-colors"
                                                                    title="Resetar Tamanho"
                                                                >
                                                                    <RefreshCw size={14} />
                                                                </button>
                                                                <button onClick={() => setCollapsedColumns(p => ({ ...p, [statusKey]: true }))} className="text-slate-400 hover:text-slate-700 p-1.5 hover:bg-white/50 rounded-full transition-colors" title="Recolher Aba"><ChevronLeft size={16} /></button>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="relative">
                                                    <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                                    <input
                                                        type="text"
                                                        placeholder="Filtrar..."
                                                        value={columnFilters[statusKey] || ''}
                                                        onChange={e => setColumnFilters(p => ({ ...p, [statusKey]: e.target.value }))}
                                                        className="w-full pl-8 pr-2 py-1.5 text-xs rounded-lg bg-white/40 border border-white/20 focus:bg-white transition-all outline-none placeholder:text-slate-500"
                                                    />
                                                </div>
                                            </div>

                                            <div className={`overflow-y-auto h-full custom-scrollbar pr-1 ${kanbanViewMode === 'grid' ? 'grid grid-cols-2 gap-3 content-start' : 'space-y-3'}`}>
                                                {columnTasks.map(task => (
                                                    <TaskCard key={task.id} task={task} onEdit={(t) => { setEditingTask(t); setIsModalOpen(true); }} onDelete={handleDeleteTask} users={users} currentUser={currentUser} />
                                                ))}
                                                {columnTasks.length === 0 && (
                                                    <div className={`${kanbanViewMode === 'grid' ? 'col-span-2' : ''} text-center py-8 text-slate-500 text-sm italic opacity-75 bg-white/20 rounded-lg mx-2 border border-white/20`}>
                                                        Nenhuma tarefa
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                    {viewMode === 'calendar' && (
                        <div className={`flex-1 flex overflow-hidden relative ${calendarLayout === 'BOTTOM' ? 'flex-col' : calendarLayout === 'LEFT' ? 'flex-row-reverse' : 'flex-row'}`}>

                            <div className="flex-1 overflow-auto bg-white rounded-xl m-4 shadow-sm border border-slate-200">
                                <CalendarView
                                    tasks={tasks}
                                    onEditTask={(t) => { setEditingTask(t); setIsModalOpen(true); }}
                                    onUpdateTask={handleSaveTask}
                                    notes={notes}
                                />
                            </div>
                            {isNotesPanelOpen && calendarLayout !== 'FULL' && (
                                <div className={`shrink-0 flex flex-col ${calendarLayout === 'BOTTOM' ? 'h-64 px-4 pb-4' : 'h-[calc(100%-2rem)] my-4 mr-4 mx-4'}`}>
                                    <NotesPanel
                                        isOpen={isNotesPanelOpen}
                                        onClose={() => setIsNotesPanelOpen(false)}
                                        notes={notes}
                                        onSave={handleSaveNote}
                                        onDelete={handleDeleteNote}
                                        currentUser={currentUser}
                                        horizontal={calendarLayout === 'BOTTOM'}
                                    />
                                </div>
                            )}
                            {!isNotesPanelOpen && calendarLayout !== 'FULL' && (
                                <button
                                    onClick={() => setIsNotesPanelOpen(true)}
                                    className={`bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-brand-600 transition-colors shadow-sm ${calendarLayout === 'BOTTOM' ? 'h-10 mx-4 mb-4 rounded-b-xl border-t-0' : 'w-10 my-4 mr-4 rounded-r-xl border-l-0 py-4 flex-col'}`}
                                    title="Abrir Notas"
                                >
                                    <StickyNote size={20} className={calendarLayout === 'BOTTOM' ? 'mr-3' : 'mb-4'} />
                                    <div className={`${calendarLayout === 'BOTTOM' ? '' : 'rotate-90 origin-center'} whitespace-nowrap text-[10px] font-black uppercase tracking-widest ${calendarLayout === 'BOTTOM' ? '' : 'mt-4'}`}>Notas</div>
                                </button>
                            )}
                        </div>
                    )}
                    {viewMode === 'activity' && <div className="flex-1 overflow-y-auto custom-scrollbar"><ActivityLogView logs={logs} users={users} /></div>}
                    {viewMode === 'clients' && <div className="flex-1 overflow-y-auto custom-scrollbar"><ClientHistoryView tasks={tasks} onOpenClientReport={handleOpenClientReport} users={users} currentUser={currentUser} /></div>}
                    {viewMode === 'travels' && <div className="flex-1 overflow-y-auto custom-scrollbar"><TravelsView tasks={tasks} /></div>}
                    {viewMode === 'map' && <div className="flex-1 flex flex-col"><MapView tasks={tasks} mapFilter={mapFilter} setMapFilter={setMapFilter} users={users} /></div>}
                </div>
            </main>

            <TaskModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSaveTask}
                initialData={editingTask}
                customCategories={customCategories}
                currentUser={currentUser}
                onDelete={handleDeleteTask}
                logs={logs}
                users={users}
                allClients={allClients}
                onOpenReport={handleOpenReport}
            />
            <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} customCategories={customCategories} onSaveCategories={handleSaveCategories} />
            <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} currentUser={currentUser} onUpdate={handleUpdateProfile} />

            {isReportOpen && reportTask && reportData && (
                <TaskReport
                    task={reportTask}
                    data={reportData}
                    onClose={() => setIsReportOpen(false)}
                    currentUser={currentUser}
                />
            )}

            {isClientReportOpen && clientReportData && (
                <ClientReport
                    clientName={clientReportData.clientName}
                    tasks={clientReportData.tasks}
                    filters={clientReportData.filters}
                    onClose={() => setIsClientReportOpen(false)}
                    currentUser={currentUser}
                />
            )}
        </div>
    );
}
export default App;