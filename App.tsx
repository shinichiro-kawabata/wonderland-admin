
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { TourType, TourRecord, DashboardStats, Language } from './types';
import { TOUR_COLORS, TOUR_ICONS, TRANSLATIONS, NARA_COLORS, WonderlandLogo, GUIDES } from './constants';
import RecordCard from './components/RecordCard';
import { analyzeRecords } from './services/geminiService';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const ADMIN_PASSWORD = '2025';

const WashiSelect = ({ label, value, options, onChange }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="text-[11px] font-black text-slate-500 uppercase tracking-[0.15em] mb-2.5 ml-1 block font-washi">{label}</label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-[2rem] focus:border-amber-500 focus:bg-white outline-none transition-all font-bold text-slate-900 shadow-sm flex items-center justify-between group active:scale-[0.98]"
      >
        <span className="truncate font-washi">{options[value] || value}</span>
        <svg className={`w-4 h-4 text-slate-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" /></svg>
      </button>
      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-white/98 backdrop-blur-2xl border-2 border-slate-100 rounded-[2.5rem] shadow-2xl py-3 overflow-hidden">
          <div className="max-h-60 overflow-y-auto no-scrollbar">
            {Object.entries(options).map(([val, label]) => (
              <button key={val} type="button" className={`w-full text-left px-8 py-4 text-sm font-bold font-washi hover:bg-amber-50 ${value === val ? 'text-amber-800 bg-amber-50' : 'text-slate-700'}`} onClick={() => { onChange(val); setIsOpen(false); }}>
                {label as string}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const App: React.FC = () => {
  const [lang, setLang] = useState<Language>('ja');
  const [isAdmin, setIsAdmin] = useState(false);
  const [records, setRecords] = useState<TourRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'upload' | 'dashboard' | 'history' | 'admin'>('upload');
  const [passwordInput, setPasswordInput] = useState('');
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const T = TRANSLATIONS[lang];

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    type: TourType.GION_WALK,
    guide: GUIDES[0],
    revenue: '',
    guests: '1',
    duration: 3
  });

  useEffect(() => {
    const saved = localStorage.getItem('tour_records');
    if (saved) setRecords(JSON.parse(saved));
    const savedAdmin = localStorage.getItem('is_admin');
    if (savedAdmin === 'true') setIsAdmin(true);
  }, []);

  useEffect(() => { localStorage.setItem('tour_records', JSON.stringify(records)); }, [records]);

  const stats = useMemo(() => {
    return records.reduce((acc, curr) => {
      acc.totalRevenue += curr.revenue;
      acc.totalGuests += curr.guests;
      acc.totalHours += curr.duration;
      acc.revenueByTour[curr.type] = (acc.revenueByTour[curr.type] || 0) + curr.revenue;
      return acc;
    }, { totalRevenue: 0, totalGuests: 0, totalHours: 0, revenueByTour: {} as any });
  }, [records]);

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.revenue && formData.type !== TourType.FREE_TOUR) return;
    const newRecord: TourRecord = { id: crypto.randomUUID(), date: formData.date, type: formData.type, guide: formData.guide, revenue: Number(formData.revenue.replace(/,/g, '') || 0), guests: Number(formData.guests), duration: formData.duration, createdAt: Date.now() };
    setRecords(prev => [newRecord, ...prev]);
    setFormData({ ...formData, revenue: '', guests: '1' });
    alert(lang === 'ja' ? '保存しました！' : 'Saved!');
  };

  const handleAiAnalyze = async () => {
    setIsAnalyzing(true);
    const result = await analyzeRecords(records);
    setAiInsight(result || null);
    setIsAnalyzing(false);
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) { setIsAdmin(true); localStorage.setItem('is_admin', 'true'); setActiveTab('dashboard'); setPasswordInput(''); }
    else alert('Invalid');
  };

  const handleLogout = () => { setIsAdmin(false); localStorage.removeItem('is_admin'); setActiveTab('upload'); };

  const exportToExcel = () => {
    const headers = [T.date, T.type, T.guide, T.revenue, T.guests, T.duration];
    const rows = records.map(r => [r.date, T.tours[r.type], r.guide, r.revenue, r.guests, r.duration]);
    const csvContent = "\ufeff" + [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Wonderland_Export.csv`;
    link.click();
  };

  return (
    <div className="max-w-md mx-auto min-h-screen flex flex-col pb-24 relative overflow-hidden" style={{ backgroundColor: NARA_COLORS.WASHI_CREAM }}>
      <header className="p-8 pt-14 rounded-b-[5rem] shadow-2xl z-20" style={{ backgroundColor: NARA_COLORS.TORII_RED, color: 'white' }}>
        <div className="flex justify-between items-start">
          <div className="flex items-center space-x-5">
            <WonderlandLogo className="w-12 h-12" />
            <div>
              <h1 className="text-2xl font-black font-washi leading-tight">{T.title}</h1>
              <p className="text-[10px] font-bold tracking-[0.4em] uppercase opacity-80">{T.subtitle}</p>
            </div>
          </div>
          <button onClick={() => setLang(lang === 'ja' ? 'en' : 'ja')} className="bg-white/20 px-4 py-2 rounded-full text-[10px] font-black">{lang.toUpperCase()}</button>
        </div>
      </header>

      <main className="flex-1 p-6 z-10 overflow-y-auto no-scrollbar">
        {activeTab === 'upload' && (
          <form onSubmit={handleAddRecord} className="bg-white p-10 rounded-[4.5rem] shadow-2xl space-y-8">
            <h2 className="text-2xl font-black font-washi" style={{ color: NARA_COLORS.DEER_BROWN }}>{T.upload}</h2>
            <div className="relative overflow-hidden rounded-[2rem] border-2 border-slate-100 bg-slate-50 p-5 font-bold font-washi">
               {formData.date.replace(/-/g, '/')}
               <input type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="absolute inset-0 opacity-0 cursor-pointer" required />
            </div>
            <div className="grid grid-cols-2 gap-6">
              <WashiSelect label={T.guide} value={formData.guide} options={Object.fromEntries(GUIDES.map(g => [g, g]))} onChange={(val: string) => setFormData({...formData, guide: val})} />
              <WashiSelect label={T.type} value={formData.type} options={T.tours} onChange={(val: TourType) => setFormData({...formData, type: val})} />
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="relative">
                <label className="text-[11px] font-black text-slate-500 mb-2 block font-washi">{T.revenue}</label>
                <input type="text" inputMode="numeric" value={formData.revenue} onChange={e => setFormData({...formData, revenue: e.target.value.replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ",")})} className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-[2rem] font-black text-xl pl-10" />
                <span className="absolute left-4 top-[3.2rem] text-slate-400">¥</span>
              </div>
              <WashiSelect label={T.guests} value={formData.guests} options={Object.fromEntries(Array.from({length: 15}, (_, i) => [String(i + 1), `${i + 1}人`]))} onChange={(val: string) => setFormData({...formData, guests: val})} />
            </div>
            <button type="submit" className="w-full bg-slate-900 text-white font-black py-7 rounded-[4rem] text-xl font-washi tracking-widest">{T.save} →</button>
          </form>
        )}

        {activeTab === 'dashboard' && isAdmin && (
          <div className="space-y-8">
             <div className="flex justify-between items-center">
                <h2 className="text-2xl font-black font-washi">營收儀表板</h2>
                <button onClick={exportToExcel} className="bg-emerald-600 text-white px-6 py-2 rounded-full text-xs font-black">EXCEL</button>
             </div>
             <div className="grid grid-cols-2 gap-6">
               <div className="bg-white p-8 rounded-[3.5rem] shadow-xl border-l-[10px] border-red-600">
                 <p className="text-slate-400 text-[10px] font-black mb-2">總營收</p>
                 <p className="text-2xl font-black">¥{stats.totalRevenue.toLocaleString()}</p>
               </div>
               <div className="bg-white p-8 rounded-[3.5rem] shadow-xl border-l-[10px] border-amber-500">
                 <p className="text-slate-400 text-[10px] font-black mb-2">總客數</p>
                 <p className="text-2xl font-black">{stats.totalGuests} PAX</p>
               </div>
             </div>
             
             {/* AI 分析區塊 */}
             <div className="bg-slate-900 text-white p-8 rounded-[4rem] shadow-2xl relative overflow-hidden">
                <h3 className="text-lg font-black font-washi mb-4 flex items-center">
                   <span className="mr-3">✨</span> AI 經營洞察
                </h3>
                {aiInsight ? (
                   <div className="text-sm leading-relaxed opacity-90 font-washi whitespace-pre-wrap">{aiInsight}</div>
                ) : (
                   <p className="text-sm opacity-60 mb-6">點擊下方按鈕，讓 AI 為您的營收數據進行深度分析。</p>
                )}
                <button 
                  onClick={handleAiAnalyze} 
                  disabled={isAnalyzing}
                  className="w-full bg-white text-slate-900 font-black py-4 rounded-[2.5rem] text-sm mt-4 active:scale-95 transition-transform disabled:opacity-50"
                >
                   {isAnalyzing ? '分析中...' : '一鍵產生 AI 分析報告'}
                </button>
             </div>
          </div>
        )}

        {activeTab === 'history' && isAdmin && (
          <div className="space-y-6 pb-12">
             <h2 className="text-2xl font-black font-washi mb-4">{T.history} ({records.length})</h2>
             {records.map(r => <RecordCard key={r.id} record={r} onDelete={(id) => setRecords(prev => prev.filter(x => x.id !== id))} />)}
          </div>
        )}

        {activeTab === 'admin' && (
          <div className="bg-white p-12 rounded-[5rem] shadow-2xl text-center mt-10">
            {isAdmin ? (
               <div className="py-10">
                  <WonderlandLogo className="w-20 h-20 mx-auto mb-10 text-amber-600" />
                  <button onClick={handleLogout} className="bg-slate-100 px-16 py-6 rounded-[3rem] font-black text-xs tracking-widest uppercase">登出管理者</button>
               </div>
            ) : (
              <form onSubmit={handleAdminLogin} className="space-y-12">
                <WonderlandLogo className="w-20 h-20 mx-auto mb-6 text-amber-600" />
                <h2 className="text-3xl font-black font-washi">管理者登入</h2>
                <input type="password" value={passwordInput} onChange={e => setPasswordInput(e.target.value)} className="w-full p-8 bg-slate-50 rounded-[3rem] text-center text-5xl tracking-widest font-black" placeholder="••••" />
                <button type="submit" className="w-full bg-slate-900 text-white font-black py-8 rounded-[4rem] text-2xl tracking-widest font-washi">解鎖</button>
              </form>
            )}
          </div>
        )}
      </main>

      <nav className="fixed bottom-8 left-8 right-8 h-24 bg-white/80 backdrop-blur-3xl px-12 flex justify-between items-center rounded-[4rem] shadow-2xl">
        {['upload', 'dashboard', 'history', 'admin'].map((t) => (
          <button key={t} onClick={() => setActiveTab(t as any)} className={`transition-all ${activeTab === t ? 'text-red-800 scale-125' : 'text-slate-300'}`}>
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /></svg>
          </button>
        ))}
      </nav>
    </div>
  );
};

export default App;
