'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/app-layout';

interface Transaction {
  id: string;
  title: string;
  amount: number;
  category: string;
  type: string;
  date: string;
  createdAt: string;
  updatedAt: string;
}

export default function FinancePage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState({ income: 0, expenses: 0, balance: 0, count: 0 });
  const [newTransTitle, setNewTransTitle] = useState('');
  const [newTransAmount, setNewTransAmount] = useState('');
  const [newTransCategory, setNewTransCategory] = useState('');

  const fetchData = async () => {
    try {
      const transRes = await fetch('/api/proxy/transactions');
      const transDataRaw = await transRes.json();

      // Handle different response formats
      let transData: Transaction[] = [];
      if (Array.isArray(transDataRaw)) {
        transData = transDataRaw;
      } else if (transDataRaw && Array.isArray(transDataRaw.data)) {
        transData = transDataRaw.data;
      } else if (transDataRaw && transDataRaw.error) {
        console.error('API error:', transDataRaw.error);
        transData = [];
      }

      // Calculate summary on client side
      const income = transData
        .filter((t: Transaction) => t.type === 'income')
        .reduce((sum: number, t: Transaction) => sum + t.amount, 0);

      const expenses = transData
        .filter((t: Transaction) => t.type === 'expense')
        .reduce((sum: number, t: Transaction) => sum + Math.abs(t.amount), 0);

      const summaryData = {
        income,
        expenses,
        balance: income - expenses,
        count: transData.length
      };

      setTransactions(transData);
      setSummary(summaryData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      setTransactions([]);
      setSummary({ income: 0, expenses: 0, balance: 0, count: 0 });
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addTransaction = async () => {
    const amount = parseFloat(newTransAmount);
    if (!newTransTitle.trim() || isNaN(amount) || !newTransCategory.trim()) return;

    try {
      await fetch('/api/proxy/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTransTitle,
          amount: Math.abs(amount),
          category: newTransCategory,
          type: amount >= 0 ? 'income' : 'expense',
        }),
      });

      setNewTransTitle('');
      setNewTransAmount('');
      setNewTransCategory('');
      fetchData();
    } catch (error) {
      console.error('Failed to create transaction:', error);
    }
  };

  const formatMoney = (amount: number) => {
    return '$' + amount.toLocaleString();
  };

  return (
    <AppLayout title="Financial Pulse" subtitle="EXPENSE_TRACKING">
      <div className="p-8 space-y-6">
        {/* Balance Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card border-l-4 border-l-[#10b981]">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Total Income</p>
            <h4 className="text-3xl font-bold font-mono text-[#10b981]">{formatMoney(summary.income)}</h4>
          </div>
          <div className="card border-l-4 border-l-[#ef4444]">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Total Expenses</p>
            <h4 className="text-3xl font-bold font-mono text-[#ef4444]">{formatMoney(summary.expenses)}</h4>
          </div>
          <div className="card border-l-4 border-l-[#135bec]">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Balance</p>
            <h4 className={`text-3xl font-bold font-mono ${summary.balance >= 0 ? 'text-[#10b981]' : 'text-[#ef4444]'}`}>
              {formatMoney(summary.balance)}
            </h4>
          </div>
        </div>

        {/* Add Transaction */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <span className="material-symbols-outlined text-[#10b981]">account_balance_wallet</span>
            <h3 className="font-mono text-sm font-bold uppercase tracking-tight">New Transaction</h3>
          </div>
          <div className="flex gap-3">
            <input
              type="text"
              value={newTransTitle}
              onChange={(e) => setNewTransTitle(e.target.value)}
              className="input flex-1"
              placeholder="Title"
            />
            <input
              type="number"
              value={newTransAmount}
              onChange={(e) => setNewTransAmount(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTransaction()}
              className="input w-64"
              placeholder="Amount (positive/negative)"
            />
            <input
              type="text"
              value={newTransCategory}
              onChange={(e) => setNewTransCategory(e.target.value)}
              className="input w-40"
              placeholder="Category"
            />
            <button onClick={addTransaction} className="bg-[#10b981] hover:bg-[#10b981]/80 text-white font-mono px-4 py-2 rounded-lg font-medium">
              <span className="material-symbols-outlined">add</span>
            </button>
          </div>
        </div>

        {/* Transactions List */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-white/10 bg-black/40">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#10b981]">receipt_long</span>
              <h3 className="text-[#10b981] font-mono text-xs font-bold uppercase tracking-widest">Recent Transactions</h3>
              <span className="badge bg-[#10b981] text-white ml-auto">{summary.count}</span>
            </div>
          </div>

          <div className="p-4 space-y-3 max-h-[500px] overflow-y-auto">
            {transactions.length === 0 ? (
              <div className="text-center py-8">
                <span className="material-symbols-outlined text-slate-600 text-4xl mb-2">receipt_long</span>
                <p className="text-slate-500 font-mono text-xs">No transactions yet</p>
              </div>
            ) : (
              transactions.map((t) => (
                <div key={t.id} className="card p-4 border-white/5 hover:border-white/10 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-mono text-sm font-semibold text-white truncate">{t.title}</h4>
                        <span className={`badge ${t.type === 'income' ? 'bg-[#10b981]' : 'bg-[#ef4444]'} text-white`}>{t.type}</span>
                      </div>
                      <div className="flex items-center gap-3 text-[10px] font-mono text-slate-500">
                        <span>{t.category}</span>
                        <span>•</span>
                        <span>{new Date(t.date).toISOString().split('T')[0]}</span>
                      </div>
                    </div>
                    <div className="ml-4">
                      <span className={`font-mono text-lg font-bold ${t.type === 'income' ? 'text-[#10b981]' : 'text-[#ef4444]'}`}>
                        {t.type === 'income' ? '+' : ''}{formatMoney(t.amount)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
