import React, { useState } from 'react';
import FileUpload from './components/FileUpload';
import PaymentTable from './components/PaymentTable';
import { getAlertStatus } from './utils/helpers';
import { Plus, LayoutDashboard, CreditCard, X, FileText, ChevronRight, Bell } from 'lucide-react';

function App() {
    const [payments, setPayments] = useState([]);
    const [showManualForm, setShowManualForm] = useState(false);
    const [formData, setFormData] = useState({
        proveedor: '', documento: '', monto: '', fechaVencimiento: '', subcentro: ''
    });

    const [currentView, setCurrentView] = useState('Dashboard');
    const [showNotifications, setShowNotifications] = useState(false);

    // Calculate Urgent Payments
    const urgentPayments = payments.filter(p => {
        const isPaid = ['pagado', 'pagada', 'paid', 'pago'].includes(String(p.estado || '').toLowerCase());
        if (isPaid) return false;

        const { status } = getAlertStatus(p.fechaVencimiento);
        return status === 'critical' || status === 'danger';
    }).sort((a, b) => new Date(a.fechaVencimiento) - new Date(b.fechaVencimiento));

    const urgentCount = urgentPayments.length;

    const handleDataLoaded = (newPayments) => {
        setPayments(prev => [...prev, ...newPayments]);
    };

    const handleManualSubmit = (e) => {
        e.preventDefault();
        const newPayment = {
            id: Date.now(),
            ...formData,
            monto: Number(formData.monto),
            estado: 'Pendiente'
        };
        setPayments(prev => [newPayment, ...prev]);
        setShowManualForm(false);
        setFormData({ proveedor: '', documento: '', monto: '', fechaVencimiento: '', subcentro: '' });
    };

    const handleUpdatePayment = (id, updates) => {
        setPayments(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    };

    return (
        <div className="min-h-screen bg-white text-slate-800 font-sans relative overflow-hidden" onClick={() => setShowNotifications(false)}>
            {/* --- Ambient Background --- */}
            <div className="fixed inset-0 pointer-events-none">
                {/* Top Right Cyan Blob */}
                <div className="absolute -top-[20%] -right-[10%] w-[50%] h-[50%] bg-brand-500/5 rounded-full blur-[120px]" />
                {/* Bottom Left Blue Blob */}
                <div className="absolute top-[20%] -left-[10%] w-[60%] h-[60%] bg-brand-800/5 rounded-full blur-[100px]" />
                {/* Subtle Center Watermark */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.02] transform -rotate-12 pointer-events-none">
                    <svg width="600" height="600" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2a10 10 0 0 0-10 10 10 10 0 0 0 10 10 10 10 0 0 0 10-10 10 10 0 0 0-10-10z M9 12a3 3 0 0 1 3-3" />
                    </svg>
                </div>
            </div>

            {/* --- Main Content (Relative z-10) --- */}
            <div className="relative z-10">

                {/* --- Corporate Navbar --- */}
                <header className="bg-white border-b-2 border-brand-800/20 sticky top-0 z-40 bg-opacity-95 backdrop-blur-sm">
                    <div className="max-w-[1400px] mx-auto px-6 h-18 flex items-center justify-between">
                        <div className="flex items-center gap-12">
                            {/* Logo Area */}
                            <div className="flex items-center gap-3">
                                {/* Logo Icon Mockup based on DISCOL */}
                                <div className="w-10 h-10 rounded-lg bg-brand-800 flex items-center justify-center text-white shadow-md shadow-brand-800/20">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                                        <path d="M12 2a10 10 0 0 0-10 10 10 10 0 0 0 10 10 10 10 0 0 0 10-10 10 10 0 0 0-10-10z" stroke="none" fill="none" />
                                        <path d="M5 12c0-3.8 3.2-7 7-7" className="opacity-60" />
                                        <path d="M5 12c0 3.8 3.2 7 7 7" className="opacity-80" />
                                        <path d="M9 12a3 3 0 0 1 3-3" />
                                    </svg>
                                </div>
                                <div className="flex flex-col justify-center">
                                    <span className="font-bold text-2xl leading-none text-brand-900 tracking-tight">DISCOL</span>
                                    <span className="text-[10px] uppercase font-bold text-brand-500 tracking-widest mt-0.5">Gestión de Pagos</span>
                                </div>
                            </div>

                            {/* Main Nav Links */}
                            <nav className="hidden md:flex items-center gap-1">
                                {['Dashboard', 'Reportes', 'Proveedores', 'Configuración'].map((item, i) => (
                                    <button key={item}
                                        onClick={() => setCurrentView(item)}
                                        className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${currentView === item ? 'text-brand-800 bg-brand-50' : 'text-slate-500 hover:text-brand-700 hover:bg-slate-50'}`}>
                                        {item}
                                    </button>
                                ))}
                            </nav>
                        </div>

                        <div className="flex items-center gap-4 relative">
                            <button
                                onClick={(e) => { e.stopPropagation(); setShowNotifications(!showNotifications); }}
                                className={`relative p-2 transition-colors group rounded-full ${showNotifications ? 'bg-brand-50 text-brand-700' : 'text-slate-400 hover:text-brand-700'}`}
                                title={`${urgentCount} Pagos Urgentes`}
                            >
                                <Bell className={`w-5 h-5 ${urgentCount > 0 && !showNotifications ? 'animate-bounce-short text-brand-600' : ''}`} />
                                {urgentCount > 0 && (
                                    <span className="absolute top-0 right-0 min-w-[18px] h-[18px] flex items-center justify-center bg-red-600 text-white text-[10px] font-bold rounded-full border-2 border-white shadow-sm px-1">
                                        {urgentCount}
                                    </span>
                                )}
                            </button>

                            {/* Notification Dropdown */}
                            {showNotifications && (
                                <div onClick={(e) => e.stopPropagation()} className="absolute top-full right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                    <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                        <h3 className="font-bold text-slate-700 text-sm">Notificaciones</h3>
                                        {urgentCount > 0 && <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold">{urgentCount} Urgentes</span>}
                                    </div>
                                    <div className="max-h-[300px] overflow-y-auto custom-scrollbar">
                                        {urgentPayments.length === 0 ? (
                                            <div className="p-8 text-center text-slate-400 text-sm">
                                                <div className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-2 text-slate-300">
                                                    <Bell className="w-5 h-5" />
                                                </div>
                                                <p>Estás al día.<br />No hay pagos urgentes pendientes.</p>
                                            </div>
                                        ) : (
                                            <ul className="divide-y divide-slate-50">
                                                {urgentPayments.map((p, idx) => (
                                                    <li key={p.id || idx} className="p-3 hover:bg-slate-50 transition-colors flex gap-3 items-start group cursor-pointer">
                                                        <div className={`w-2 h-2 mt-1.5 rounded-full shrink-0 ${['critical'].includes(getAlertStatus(p.fechaVencimiento).status) ? 'bg-red-500' : 'bg-amber-500'}`}></div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-sm font-semibold text-slate-800 truncate group-hover:text-brand-700">{p.proveedor}</p>
                                                            <div className="flex justify-between items-baseline mt-1">
                                                                <span className="text-xs text-slate-500 truncate max-w-[120px]">{p.documento}</span>
                                                                <span className="text-xs font-bold text-slate-700">
                                                                    {new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(p.monto)}
                                                                </span>
                                                            </div>
                                                            <p className="text-[10px] text-red-500 font-medium mt-1">
                                                                Vence: {new Date(p.fechaVencimiento).toLocaleDateString('es-CO', { month: 'short', day: 'numeric' })}
                                                            </p>
                                                        </div>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                    <div className="p-2 border-t border-slate-100 bg-slate-50 text-center">
                                        <button onClick={() => { setCurrentView('Dashboard'); setShowNotifications(false); }} className="text-xs text-brand-600 font-semibold hover:text-brand-800">
                                            Ver Todo el Dashboard
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div className="h-8 w-[1px] bg-slate-200 mx-1"></div>

                            <div className="flex items-center gap-3">
                                <div className="text-right hidden sm:block">
                                    <p className="text-sm font-semibold text-slate-700">Admin Discol</p>
                                    <p className="text-xs text-slate-400">Tesoreria</p>
                                </div>
                                <div className="w-9 h-9 bg-brand-800 text-white rounded-full flex items-center justify-center font-semibold shadow-sm">
                                    AD
                                </div>
                            </div>
                        </div>
                    </div>
                </header>

                <main className="max-w-[1400px] mx-auto px-6 py-8 space-y-8">

                    {/* --- Action Bar --- */}
                    <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4 border-b border-slate-100 pb-6">
                        <div>
                            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{currentView}</h1>
                            <p className="text-slate-500 mt-2 flex items-center gap-2 text-sm">
                                <span className="text-brand-600 font-medium">{currentView === 'Dashboard' ? 'Resumen Financiero' : 'Módulo del Sistema'}</span>
                                <ChevronRight className="w-4 h-4 text-slate-300" />
                                <span>{currentView === 'Dashboard' ? 'Vencimientos de Facturas' : 'Vista Detallada'}</span>
                            </p>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowManualForm(!showManualForm)}
                                className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-lg hover:border-brand-500 hover:text-brand-700 transition-all font-medium text-sm shadow-sm"
                            >
                                {showManualForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                                {showManualForm ? 'Cancelar' : 'Registro Manual'}
                            </button>
                            <button className="flex items-center gap-2 px-5 py-2.5 bg-brand-800 text-white rounded-lg hover:bg-brand-900 transition-all font-medium text-sm shadow-md shadow-brand-900/10">
                                <LayoutDashboard className="w-4 h-4" />
                                Generar Informe
                            </button>
                        </div>
                    </div>

                    {/* --- Manual Form (Collapsible) --- */}
                    {showManualForm && (
                        <div className="bg-white p-8 rounded-xl shadow-card border border-slate-200 animate-in slide-in-from-top-4 duration-300 relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-1 h-full bg-brand-500"></div>
                            <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                                Registro Individual
                            </h3>
                            <form onSubmit={handleManualSubmit} className="grid grid-cols-1 md:grid-cols-6 gap-6">
                                <div className="md:col-span-2 group">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 group-focus-within:text-brand-600">Proveedor</label>
                                    <input required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all text-sm font-medium"
                                        value={formData.proveedor} onChange={e => setFormData({ ...formData, proveedor: e.target.value })} placeholder="Nombre de la empresa" />
                                </div>
                                <div className="group">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 group-focus-within:text-brand-600">Documento</label>
                                    <input required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all text-sm font-medium"
                                        value={formData.documento} onChange={e => setFormData({ ...formData, documento: e.target.value })} placeholder="NIT / Factura" />
                                </div>
                                <div className="group">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 group-focus-within:text-brand-600">Monto</label>
                                    <input required type="number" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all text-sm font-medium"
                                        value={formData.monto} onChange={e => setFormData({ ...formData, monto: e.target.value })} placeholder="0.00" />
                                </div>
                                <div className="group">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 group-focus-within:text-brand-600">Vencimiento</label>
                                    <input required type="date" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all text-sm font-medium text-slate-600"
                                        value={formData.fechaVencimiento} onChange={e => setFormData({ ...formData, fechaVencimiento: e.target.value })} />
                                </div>
                                <div className="group">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 group-focus-within:text-brand-600">Subcentro</label>
                                    <input required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all text-sm font-medium"
                                        value={formData.subcentro} onChange={e => setFormData({ ...formData, subcentro: e.target.value })} placeholder="Centro de Costos" />
                                </div>
                                <div className="md:col-span-6 flex justify-end mt-4 border-t border-slate-100 pt-4">
                                    <button type="button" onClick={() => setShowManualForm(false)} className="px-6 py-2.5 text-slate-500 hover:text-slate-700 font-medium text-sm mr-2">Cancelar</button>
                                    <button type="submit" className="px-8 py-2.5 bg-brand-800 text-white rounded-lg hover:bg-brand-900 font-medium text-sm shadow-lg shadow-brand-900/10">Guardar Registro</button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* --- Content Area --- */}
                    <div className="grid grid-cols-1 xl:grid-cols-4 gap-8 items-start">

                        {/* Left Sidebar: Upload & Quick Stats */}
                        <div className="xl:col-span-1 space-y-6 sticky top-24">

                            {/* Upload Component */}
                            <div className="bg-white rounded-xl shadow-card p-1 border border-brand-500/30 ring-1 ring-brand-500/10">
                                <FileUpload onDataLoaded={handleDataLoaded} />
                            </div>

                            {/* Summary / Debug Widget */}
                            <div className="bg-white p-5 rounded-xl shadow-card border border-slate-100 relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-brand-500 to-brand-800"></div>
                                <h3 className="font-bold text-slate-800 mb-4 text-sm uppercase tracking-wide flex justify-between items-center">
                                    <span>Carga Actual</span>
                                    <span className="bg-brand-50 text-brand-700 px-2 py-0.5 rounded text-xs font-bold">{payments.length}</span>
                                </h3>

                                {payments.length === 0 ? (
                                    <div className="text-center py-8 text-slate-400 text-sm border-2 border-dashed border-slate-100 rounded-lg">
                                        Sin datos cargados
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div className="flex justify-between text-sm py-2 border-b border-slate-50">
                                            <span className="text-slate-500">Proveedores</span>
                                            <span className="font-semibold text-slate-800">{new Set(payments.map(p => p.proveedor)).size}</span>
                                        </div>
                                        <div className="flex justify-between text-sm py-2 border-b border-slate-50">
                                            <span className="text-slate-500">Monto Total</span>
                                            <span className="font-semibold text-brand-700">
                                                {new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(payments.reduce((a, b) => a + (b.monto || 0), 0))}
                                            </span>
                                        </div>
                                        <div className="flex justify-between text-sm py-2">
                                            <span className="text-slate-500">Pendientes</span>
                                            <span className="font-semibold text-red-600">{payments.filter(p => !['pagado', 'pago'].includes(String(p.estado).toLowerCase())).length}</span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Branding Footer */}
                            <div className="text-center text-xs text-slate-300 mt-8">
                                DISCOL SYSTEM v2.0 <br />
                                © 2026 Todos los derechos reservados
                            </div>
                        </div>

                        {/* Main Content: Tables & Charts */}
                        <div className="xl:col-span-3">
                            {currentView === 'Dashboard' ? (
                                <PaymentTable payments={payments} onUpdatePayment={handleUpdatePayment} />
                            ) : currentView === 'Reportes' ? (
                                <div className="space-y-6 animate-in fade-in duration-500">
                                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                        <FileText className="w-5 h-5 text-brand-600" />
                                        Reporte de Pagos Verificados
                                    </h2>

                                    <div className="bg-white rounded-xl border border-slate-200 shadow-card overflow-hidden">
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left border-collapse">
                                                <thead className="bg-slate-50 border-b border-slate-100">
                                                    <tr className="text-xs uppercase tracking-wider text-slate-500 font-bold">
                                                        <th className="px-6 py-4">Fecha Pago</th>
                                                        <th className="px-6 py-4">Proveedor</th>
                                                        <th className="px-6 py-4">Documento</th>
                                                        <th className="px-6 py-4">Monto</th>
                                                        <th className="px-6 py-4">Comprobante</th>
                                                        <th className="px-6 py-4">Notas</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {payments.filter(p => ['pagado', 'pagada', 'paid', 'pago'].includes(String(p.estado || '').toLowerCase())).length === 0 ? (
                                                        <tr>
                                                            <td colSpan="6" className="p-8 text-center text-slate-400">
                                                                No hay pagos verificados aún.
                                                            </td>
                                                        </tr>
                                                    ) : (
                                                        payments.filter(p => ['pagado', 'pagada', 'paid', 'pago'].includes(String(p.estado || '').toLowerCase()))
                                                            .sort((a, b) => new Date(b.paymentDate || b.fechaVencimiento) - new Date(a.paymentDate || a.fechaVencimiento))
                                                            .map((p, idx) => (
                                                                <tr key={p.id || idx} className="hover:bg-slate-50 transition-colors">
                                                                    <td className="px-6 py-3 text-sm font-medium text-slate-700">
                                                                        {p.paymentDate ? new Date(p.paymentDate).toLocaleDateString('es-CO') : '-'}
                                                                    </td>
                                                                    <td className="px-6 py-3 font-semibold text-slate-800 text-sm">{p.proveedor}</td>
                                                                    <td className="px-6 py-3 text-xs font-mono text-slate-500">{p.documento || 'S/N'}</td>
                                                                    <td className="px-6 py-3 font-bold text-emerald-600 text-sm">
                                                                        {new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(p.monto)}
                                                                    </td>
                                                                    <td className="px-6 py-3 text-xs text-slate-500">
                                                                        {p.fileName ? (
                                                                            <span className="flex items-center gap-1 text-brand-600 font-medium">
                                                                                <FileText className="w-3 h-3" /> {p.fileName}
                                                                            </span>
                                                                        ) : (
                                                                            <span className="text-slate-300">-</span>
                                                                        )}
                                                                    </td>
                                                                    <td className="px-6 py-3 text-xs text-slate-500 max-w-[200px] truncate">
                                                                        {p.description || '-'}
                                                                    </td>
                                                                </tr>
                                                            ))
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-white rounded-xl shadow-card p-12 text-center border border-slate-100 flex flex-col items-center justify-center min-h-[400px]">
                                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 text-slate-300">
                                        {currentView === 'Proveedores' && <CreditCard className="w-8 h-8" />}
                                        {currentView === 'Configuración' && <Plus className="w-8 h-8 rotate-45" />}
                                    </div>
                                    <h2 className="text-xl font-bold text-slate-800 mb-2">Módulo de {currentView}</h2>
                                    <p className="text-slate-500 max-w-sm mx-auto">
                                        Esta sección está actualmente en desarrollo. Próximamente podrá gestionar {currentView.toLowerCase()} aquí.
                                    </p>
                                </div>
                            )}
                        </div>

                    </div>

                </main>
            </div>
        </div>
    );
}

export default App;
