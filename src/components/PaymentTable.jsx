import React, { useState, useMemo } from 'react';
import { getAlertStatus } from '../utils/helpers';
import {
    AlertTriangle, CheckCircle, Clock, Search, Filter, AlertCircle, MoreVertical,
    PieChart as PieIcon, BarChart3, Download, FileText, TrendingUp, Calendar
} from 'lucide-react';
import {
    PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend,
    BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area, ComposedChart, Line
} from 'recharts';

const PaymentTable = ({ payments, onUpdatePayment }) => {
    const [filterSubcentro, setFilterSubcentro] = useState('Todos');
    const [filterProveedor, setFilterProveedor] = useState('Todos');
    const [searchTerm, setSearchTerm] = useState('');
    const [viewMode, setViewMode] = useState('dashboard');
    const [activeTab, setActiveTab] = useState('por_pagar');

    // Payment Verification Modal State
    const [verificationModal, setVerificationModal] = useState({ isOpen: false, payment: null });

    const handleOpenVerification = (payment) => setVerificationModal({ isOpen: true, payment });
    const handleCloseVerification = () => setVerificationModal({ isOpen: false, payment: null });

    const handleConfirmPayment = (data) => {
        console.log('Payment Verified:', data);
        // Here you would typically call an API to update the payment status
        // For now, we log it. The parent component (App.jsx) would handle the state update.
        if (onUpdatePayment) {
            onUpdatePayment(data.paymentId, { estado: 'Pagado', ...data });
        }
        alert(`✅ Pago verificado para ID: ${data.paymentId}\nFecha: ${data.paymentDate}\nArchivo: ${data.fileName || 'Ninguno'}\nNotas: ${data.description || 'Sin notas'}`);
    };

    // --- 1. Data Processing ---
    const subcentros = useMemo(() => ['Todos', ...new Set(payments.map(p => p.subcentro).filter(Boolean))], [payments]);
    const proveedores = useMemo(() => ['Todos', ...new Set(payments.map(p => p.proveedor).filter(Boolean))], [payments]);

    const filteredData = useMemo(() => {
        return payments.filter(item => {
            const matchSub = filterSubcentro === 'Todos' || item.subcentro === filterSubcentro;
            const matchProv = filterProveedor === 'Todos' || item.proveedor === filterProveedor;
            const matchSearch = item.proveedor?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.documento?.toLowerCase().includes(searchTerm.toLowerCase());

            const isPagado = ['pagado', 'pagada', 'paid', 'pago'].includes(String(item.estado || '').toLowerCase());
            const matchTab = activeTab === 'pagadas' ? isPagado : !isPagado;

            return matchSub && matchProv && matchSearch && matchTab;
        }).map(item => {
            let alertInfo;
            if (['pagado', 'pagada', 'paid', 'pago'].includes(String(item.estado || '').toLowerCase())) {
                alertInfo = { status: 'safe', label: 'PAGADO', daysDiff: 0, color: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
            } else {
                alertInfo = getAlertStatus(item.fechaVencimiento);
            }
            return { ...item, alertInfo };
        }).sort((a, b) => activeTab === 'pagadas' ? new Date(b.fechaVencimiento) - new Date(a.fechaVencimiento) : a.alertInfo.daysDiff - b.alertInfo.daysDiff);
    }, [payments, filterSubcentro, filterProveedor, searchTerm, activeTab]);

    // --- Chart Data ---
    const cashFlowData = useMemo(() => {
        const groups = {};
        filteredData.forEach(p => {
            const dateKey = p.fechaVencimiento ? p.fechaVencimiento.substring(0, 10) : 'Sin Fecha';
            if (!groups[dateKey]) groups[dateKey] = 0;
            groups[dateKey] += (p.monto || 0);
        });
        return Object.entries(groups)
            .map(([date, total]) => ({ date, total }))
            .sort((a, b) => new Date(a.date) - new Date(b.date));
    }, [filteredData]);

    const statusChartData = useMemo(() => {
        const counts = { critical: 0, danger: 0, warning: 0, safe: 0 };
        filteredData.forEach(p => { if (counts[p.alertInfo.status] !== undefined) counts[p.alertInfo.status]++ });
        return [
            { name: 'Vencidas', value: counts.critical, color: '#dc2626' },
            { name: 'Críticas', value: counts.danger, color: '#f87171' },
            { name: 'Próximas', value: counts.warning, color: '#fbbf24' },
            { name: 'Normal', value: counts.safe, color: '#10597a' }, // Brand Primary for Safe
        ].filter(d => d.value > 0);
    }, [filteredData]);

    // Helpers
    const formatCurrency = (val) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(val);
    const formatDate = (dateStr) => {
        if (!dateStr || dateStr.length < 10) return '-';
        return new Date(dateStr).toLocaleDateString('es-CO', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-20">

            {/* --- Controls Bar --- */}
            <div className="bg-white p-2 rounded-xl border-2 border-brand-800/10 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between sticky top-20 z-20">
                {/* Tabs */}
                <div className="flex bg-slate-100 p-1 rounded-lg">
                    <button onClick={() => setActiveTab('por_pagar')} className={`px-4 py-2 text-sm font-semibold rounded-md transition-all ${activeTab === 'por_pagar' ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                        Por Pagar <span className="ml-2 bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded text-[10px]">{payments.filter(p => !['pagado', 'pago'].includes(String(p.estado).toLowerCase())).length}</span>
                    </button>
                    <button onClick={() => setActiveTab('pagadas')} className={`px-4 py-2 text-sm font-semibold rounded-md transition-all ${activeTab === 'pagadas' ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                        Histórico <span className="ml-2 bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded text-[10px]">{payments.filter(p => ['pagado', 'pago'].includes(String(p.estado).toLowerCase())).length}</span>
                    </button>
                </div>

                {/* Filters */}
                <div className="flex flex-1 gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 px-2 md:px-0">
                    <div className="relative group min-w-[220px] flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-brand-500" />
                        <input type="text" placeholder="Buscar..." className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                            value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                    </div>
                    <select className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:border-brand-500 cursor-pointer min-w-[140px]"
                        value={filterSubcentro} onChange={e => setFilterSubcentro(e.target.value)}>
                        {subcentros.map(s => <option key={s} value={s}>{s === 'Todos' ? 'Todos los Centros' : s}</option>)}
                    </select>
                </div>

                {/* View Toggles */}
                <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                    <button onClick={() => setViewMode('dashboard')} className={`p-2 rounded-md ${viewMode === 'dashboard' ? 'bg-brand-50 text-brand-700 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}><BarChart3 className="w-4 h-4" /></button>
                    <button onClick={() => setViewMode('list')} className={`p-2 rounded-md ${viewMode === 'list' ? 'bg-brand-50 text-brand-700 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}><FileText className="w-4 h-4" /></button>
                </div>
            </div>

            {/* --- DASHBOARD VIEW --- */}
            {viewMode === 'dashboard' && (
                <div className="space-y-6">
                    {/* KPIs */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <KpiCard title="Total Cartera" value={formatCurrency(filteredData.reduce((a, b) => a + (b.monto || 0), 0))} icon={Calendar} color="text-brand-800" bg="bg-brand-50" />
                        <KpiCard title="Vencido Crítico" value={formatCurrency(filteredData.filter(p => p.alertInfo.status === 'critical').reduce((a, b) => a + (b.monto || 0), 0))} icon={AlertTriangle} color="text-red-600" bg="bg-red-50" />
                        <KpiCard title="Proyección 7 Días" value={formatCurrency(filteredData.filter(p => ['danger', 'warning'].includes(p.alertInfo.status)).reduce((a, b) => a + (b.monto || 0), 0))} icon={Clock} color="text-amber-600" bg="bg-amber-50" />
                        <KpiCard title="Pagos Programados" value={new Set(filteredData.map(p => p.proveedor)).size} subValue="Proveedores" icon={CheckCircle} color="text-emerald-600" bg="bg-emerald-50" />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Area Chart */}
                        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-card">
                            <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2 text-sm uppercase tracking-wide">
                                <TrendingUp className="w-4 h-4 text-brand-500" /> Flujo de Caja Proyectado
                            </h3>
                            <div className="h-64 w-full min-h-[250px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={cashFlowData}>
                                        <defs>
                                            <linearGradient id="colorBrand" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#10597a" stopOpacity={0.8} />
                                                <stop offset="95%" stopColor="#10597a" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                        <XAxis dataKey="date" tickFormatter={d => new Date(d).getDate()} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} />
                                        <YAxis tickFormatter={v => `${v / 1000000}M`} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} />
                                        <RechartsTooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} formatter={(val) => formatCurrency(val)} />
                                        <Area type="monotone" dataKey="total" stroke="#10597a" fillOpacity={1} fill="url(#colorBrand)" strokeWidth={2} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Status Donut */}
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-card flex flex-col">
                            <h3 className="font-bold text-slate-800 mb-2 text-sm uppercase tracking-wide">Estado de Cartera</h3>
                            <div className="h-64 w-full relative min-h-[250px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={statusChartData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                                            {statusChartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                                        </Pie>
                                        <RechartsTooltip formatter={val => `${val} facturas`} />
                                        <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                                    </PieChart>
                                </ResponsiveContainer>
                                <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                                    <span className="text-2xl font-bold text-slate-800">{filteredData.length}</span>
                                    <span className="text-[10px] text-slate-400 font-bold uppercase">Docs</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Table View Component */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-card overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-slate-700 text-sm">Detalle de Facturas</h3>
                            <button className="text-xs font-semibold text-brand-600 hover:text-brand-800 flex items-center gap-1">
                                <Download className="w-3 h-3" /> Exportar Excel
                            </button>
                        </div>
                        <TableContent data={filteredData} formatCurrency={formatCurrency} formatDate={formatDate} onVerifyPayment={handleOpenVerification} />
                    </div>
                </div>
            )}

            {viewMode === 'list' && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-card overflow-hidden">
                    <TableContent data={filteredData} formatCurrency={formatCurrency} formatDate={formatDate} fullHeight onVerifyPayment={handleOpenVerification} />
                </div>
            )}
            {/* Payment Verification Modal */}
            <PaymentVerificationModal
                isOpen={verificationModal.isOpen}
                payment={verificationModal.payment}
                onClose={handleCloseVerification}
                onConfirm={handleConfirmPayment}
            />
        </div>
    );
};

// Payment Verification Modal
const PaymentVerificationModal = ({ isOpen, onClose, payment, onConfirm }) => {
    const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
    const [description, setDescription] = useState('');
    const [file, setFile] = useState(null);

    if (!isOpen || !payment) return null;

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const handleSubmit = () => {
        onConfirm({
            paymentId: payment.id,
            paymentDate,
            description,
            fileName: file ? file.name : null
        });
        setPaymentDate(new Date().toISOString().split('T')[0]);
        setDescription('');
        setFile(null);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-300" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="bg-brand-800 text-white p-5">
                    <h3 className="text-lg font-bold">Verificar Pago</h3>
                    <p className="text-brand-200 text-sm mt-1">{payment.proveedor}</p>
                </div>

                {/* Body */}
                <div className="p-6 space-y-5">
                    {/* Payment Info Summary */}
                    <div className="bg-slate-50 rounded-lg p-4 flex justify-between items-center border border-slate-100">
                        <div>
                            <p className="text-xs text-slate-500">Documento</p>
                            <p className="font-semibold text-slate-800">{payment.documento || 'S/N'}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs text-slate-500">Monto</p>
                            <p className="font-bold text-lg text-brand-700">
                                {new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(payment.monto)}
                            </p>
                        </div>
                    </div>

                    {/* Payment Date */}
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Fecha de Pago</label>
                        <input
                            type="date"
                            value={paymentDate}
                            onChange={(e) => setPaymentDate(e.target.value)}
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all text-sm font-medium"
                        />
                    </div>

                    {/* File Upload */}
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Comprobante / Factura</label>
                        <div className="relative">
                            <input
                                type="file"
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={handleFileChange}
                                className="w-full px-4 py-3 bg-slate-50 border border-dashed border-slate-300 rounded-lg text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer"
                            />
                        </div>
                        {file && (
                            <p className="mt-2 text-xs text-emerald-600 font-medium flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" /> {file.name}
                            </p>
                        )}
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Notas / Descripción</label>
                        <textarea
                            rows={3}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Ej: Pago realizado por transferencia bancaria..."
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all text-sm resize-none"
                        />
                    </div>
                </div>

                {/* Footer */}
                <div className="bg-slate-50 px-6 py-4 flex justify-end gap-3 border-t border-slate-100">
                    <button onClick={onClose} className="px-5 py-2.5 text-slate-600 hover:text-slate-800 font-medium text-sm rounded-lg hover:bg-slate-100 transition-colors">
                        Cancelar
                    </button>
                    <button onClick={handleSubmit} className="px-6 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-semibold text-sm shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2">
                        <CheckCircle className="w-4 h-4" />
                        Confirmar Pago
                    </button>
                </div>
            </div>
        </div>
    );
};

// Simplified Table Content with Verification Column
const TableContent = ({ data, formatCurrency, formatDate, fullHeight, onVerifyPayment }) => {
    return (
        <div className={`overflow-x-auto ${fullHeight ? '' : 'max-h-[500px]'}`}>
            <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
                    <tr className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">
                        <th className="px-6 py-4">Estado</th>
                        <th className="px-6 py-4">Proveedor / Documento</th>
                        <th className="px-6 py-4">Centro Costos</th>
                        <th className="px-6 py-4 text-right">Valor Neto</th>
                        <th className="px-6 py-4">Fecha Pago</th>
                        <th className="px-6 py-4">Certificación</th>
                        <th className="px-6 py-4 text-center">Acciones</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                    {data.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition-colors group">
                            <td className="px-6 py-3">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold border ${item.alertInfo.color ? item.alertInfo.color.replace('text-', 'border-').replace('bg-', 'bg-opacity-10 ') : ''} ${item.alertInfo.color}`}>
                                    {item.alertInfo.status === 'critical' && <AlertTriangle className="w-3 h-3" />}
                                    {item.alertInfo.label}
                                </span>
                            </td>
                            <td className="px-6 py-3">
                                <div className="flex flex-col">
                                    <span className="font-semibold text-slate-800 text-sm group-hover:text-brand-700 transition-colors">{item.proveedor}</span>
                                    <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                                        <FileText className="w-3 h-3" /> {item.documento || 'S/N'}
                                    </span>
                                </div>
                            </td>
                            <td className="px-6 py-3"><span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">{item.subcentro}</span></td>
                            <td className="px-6 py-3 text-right font-bold text-slate-700 text-sm">{formatCurrency(item.monto)}</td>
                            <td className="px-6 py-3 text-xs text-slate-600">
                                <div className="flex flex-col">
                                    <span>{formatDate(item.fechaVencimiento)}</span>
                                    {item.alertInfo.daysDiff !== 0 && (
                                        <span className={`font-bold ${item.alertInfo.daysDiff < 0 ? 'text-red-500' : 'text-slate-400'}`}>
                                            {Math.abs(item.alertInfo.daysDiff)} días {item.alertInfo.daysDiff < 0 ? 'vencido' : 'restantes'}
                                        </span>
                                    )}
                                </div>
                            </td>
                            <td className="px-6 py-3">
                                {item.certificacionBancaria ? (
                                    <a href="#" className="flex items-center gap-2 group/link">
                                        <div className="w-8 h-8 rounded bg-red-50 text-red-600 flex items-center justify-center border border-red-100 group-hover/link:bg-red-100 transition-colors">
                                            <FileText className="w-4 h-4" />
                                        </div>
                                        <span className="text-[10px] text-slate-500 max-w-[120px] truncate underline decoration-slate-300 underline-offset-2 group-hover/link:text-red-700">
                                            {item.certificacionBancaria}
                                        </span>
                                    </a>
                                ) : (
                                    <span className="text-slate-300 text-xs">-</span>
                                )}
                            </td>
                            <td className="px-6 py-3 text-center">
                                {item.alertInfo.label !== 'PAGADO' ? (
                                    <button
                                        onClick={() => onVerifyPayment && onVerifyPayment(item)}
                                        className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-md text-xs font-semibold hover:bg-emerald-100 transition-colors border border-emerald-200 flex items-center gap-1.5 mx-auto"
                                    >
                                        <CheckCircle className="w-3 h-3" />
                                        Verificar
                                    </button>
                                ) : (
                                    <span className="text-emerald-500 text-xs font-semibold flex items-center gap-1 justify-center">
                                        <CheckCircle className="w-4 h-4" /> Pagado
                                    </span>
                                )}
                            </td>
                        </tr>
                    ))}
                    {data.length === 0 && (
                        <tr><td colSpan="7" className="p-12 text-center text-slate-400 italic">No hay registros para mostrar.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
};

const KpiCard = ({ title, value, subValue, icon: Icon, color, bg }) => (
    <div className="p-5 rounded-xl border border-slate-100 shadow-card bg-white flex items-start justify-between group hover:border-brand-200 transition-all">
        <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{title}</p>
            <h4 className={`text-2xl font-bold ${color}`}>{value}</h4>
            {subValue && <p className="text-xs text-slate-400 mt-1">{subValue}</p>}
        </div>
        <div className={`p-3 rounded-lg ${bg} ${color} group-hover:scale-110 transition-transform`}>
            <Icon className="w-5 h-5" />
        </div>
    </div>
);

export default PaymentTable;
