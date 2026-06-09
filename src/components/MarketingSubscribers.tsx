import React from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Search,
  RefreshCw,
  Download,
  Mail,
  Phone,
  Users,
  CalendarClock,
} from 'lucide-react';

interface MarketingSubscriber {
  id: number;
  email: string | null;
  phone: string | null;
  subscribed_at: string;
}

export default function MarketingSubscribers() {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [subscribers, setSubscribers] = React.useState<MarketingSubscriber[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [query, setQuery] = React.useState('');

  const loadSubscribers = React.useCallback(async () => {
    if (!token) return;

    setLoading(true);
    try {
      const res = await axios.get('/api/admin/marketing/subscribers');
      setSubscribers(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      const message = err?.response?.data?.error || 'Failed to load subscribers';
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast, token]);

  React.useEffect(() => {
    void loadSubscribers();
  }, [loadSubscribers]);

  const filteredSubscribers = subscribers.filter((subscriber) => {
    const term = query.trim().toLowerCase();
    if (!term) return true;
    return [subscriber.email || '', subscriber.phone || ''].some((value) =>
      value.toLowerCase().includes(term)
    );
  });

  const exportCsv = () => {
    const rows = [
      ['ID', 'Email', 'Phone', 'Subscribed At'],
      ...filteredSubscribers.map((subscriber) => [
        subscriber.id,
        subscriber.email || '',
        subscriber.phone || '',
        subscriber.subscribed_at || '',
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `marketing-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const stats = {
    total: subscribers.length,
    withEmail: subscribers.filter((subscriber) => !!subscriber.email).length,
    withPhone: subscribers.filter((subscriber) => !!subscriber.phone).length,
    both: subscribers.filter((subscriber) => !!subscriber.email && !!subscriber.phone).length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-stone-900">Marketing Subscribers</h2>
          <p className="text-stone-500 font-medium">
            People who subscribed from the landing page using email, phone, or both.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={loadSubscribers}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-stone-100 text-stone-700 font-bold hover:bg-stone-200 transition-colors"
          >
            <RefreshCw size={18} />
            Refresh
          </button>
          <button
            onClick={exportCsv}
            disabled={filteredSubscribers.length === 0}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition-colors disabled:opacity-50"
          >
            <Download size={18} />
            Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-sm text-stone-500">Total Leads</p>
          <p className="text-2xl font-bold text-stone-900">{stats.total}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-sm text-stone-500">Email Leads</p>
          <p className="text-2xl font-bold text-blue-600">{stats.withEmail}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-sm text-stone-500">Phone Leads</p>
          <p className="text-2xl font-bold text-emerald-600">{stats.withPhone}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-sm text-stone-500">With Both</p>
          <p className="text-2xl font-bold text-amber-600">{stats.both}</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="relative lg:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
            <input
              type="text"
              placeholder="Search by email or phone"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-stone-200 rounded-2xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>
          <div className="flex items-center gap-2 text-sm text-stone-500">
            <Users size={18} />
            {filteredSubscribers.length} visible
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredSubscribers.length === 0 ? (
          <div className="text-center py-12 text-stone-500">
            <Mail size={48} className="mx-auto mb-4 text-stone-300" />
            <p>No subscribers found</p>
          </div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
                <th className="px-6 py-4 font-semibold">Subscriber</th>
                <th className="px-6 py-4 font-semibold">Contact</th>
                <th className="px-6 py-4 font-semibold">Subscribed At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredSubscribers.map((subscriber) => (
                <tr key={subscriber.id} className="hover:bg-stone-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 font-semibold text-stone-900">
                      <Users size={16} className="text-stone-400" />
                      Subscriber #{subscriber.id}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-stone-700">
                        <Mail size={14} className="text-stone-400" />
                        {subscriber.email || 'No email provided'}
                      </div>
                      <div className="flex items-center gap-2 text-stone-700">
                        <Phone size={14} className="text-stone-400" />
                        {subscriber.phone || 'No phone provided'}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm text-stone-600">
                      <CalendarClock size={14} className="text-stone-400" />
                      {subscriber.subscribed_at
                        ? new Date(subscriber.subscribed_at).toLocaleString()
                        : 'Unknown'}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
