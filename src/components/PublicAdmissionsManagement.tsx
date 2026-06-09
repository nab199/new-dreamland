import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Search,
  RefreshCw,
  CheckCircle2,
  CreditCard,
  Send,
  Clock3,
  BadgeCheck,
  Building2,
  BookOpen,
  Phone,
  User,
} from 'lucide-react';

interface AdmissionRecord {
  id: number;
  full_name: string;
  phone: string;
  emergency_name: string | null;
  emergency_phone: string | null;
  program_name: string | null;
  program_degree: string | null;
  student_type: string | null;
  branch_name: string | null;
  previous_grade: string | null;
  payment_status: string;
  payment_method: string | null;
  payment_reference: string | null;
  payment_amount: number | null;
  status: string;
  submitted_at: string;
  paid_at: string | null;
  committed_at: string | null;
  reviewed_by_name: string | null;
  committed_by_name: string | null;
  committed_student_id: number | null;
}

export default function PublicAdmissionsManagement() {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [admissions, setAdmissions] = useState<AdmissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending_payment' | 'payment_confirmed' | 'committed'>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'pending' | 'paid'>('all');
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const fetchAdmissions = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params: any = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (paymentFilter !== 'all') params.payment_status = paymentFilter;
      if (searchTerm.trim()) params.search = searchTerm.trim();
      const res = await axios.get('/api/admissions', { params });
      setAdmissions(res.data);
    } catch (err) {
      console.error('Failed to fetch admissions:', err);
      showToast('Failed to load admissions', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchAdmissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, statusFilter, paymentFilter]);

  const handleRefresh = () => {
    void fetchAdmissions();
  };

  const handleMarkPaid = async (id: number) => {
    const paymentReference = window.prompt('Enter payment reference / receipt number:')?.trim();
    if (!paymentReference) return;

    const amountInput = window.prompt('Enter payment amount (optional):', '0');
    const paymentAmount = amountInput ? Number(amountInput) : 0;
    const paymentMethod = window.prompt('Enter payment method (manual/chapa/cbe):', 'manual')?.trim() || 'manual';

    setActionLoading(id);
    try {
      await axios.put(`/api/admissions/${id}/payment`, {
        payment_reference: paymentReference,
        payment_amount: Number.isFinite(paymentAmount) ? paymentAmount : 0,
        payment_method: paymentMethod,
      });
      showToast('Payment confirmed successfully', 'success');
      await fetchAdmissions();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to confirm payment', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCommit = async (id: number) => {
    const confirmCommit = window.confirm('Commit this registration and create the student account?');
    if (!confirmCommit) return;

    setActionLoading(id);
    try {
      const res = await axios.post(`/api/admissions/${id}/commit`, {});
      if (res.data?.username && res.data?.temporary_password) {
        showToast(
          `Registration committed. Username: ${res.data.username}. Temporary password: ${res.data.temporary_password}`,
          'success'
        );
      } else {
        showToast(res.data?.message || 'Registration committed', 'success');
      }
      await fetchAdmissions();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to commit registration', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const stats = {
    total: admissions.length,
    pending: admissions.filter((item) => item.status === 'pending_payment').length,
    paid: admissions.filter((item) => item.payment_status === 'paid').length,
    committed: admissions.filter((item) => item.status === 'committed').length,
  };

  const filteredAdmissions = admissions.filter((item) => {
    const search = searchTerm.trim().toLowerCase();
    if (!search) return true;
    return [
      item.full_name,
      item.phone,
      item.program_name || '',
      item.branch_name || '',
      item.previous_grade || '',
      item.payment_reference || '',
    ].some((value) => String(value).toLowerCase().includes(search));
  });

  const badge = (label: string, tone: 'emerald' | 'amber' | 'blue' | 'stone') => {
    const classes: Record<typeof tone, string> = {
      emerald: 'bg-emerald-50 text-emerald-700',
      amber: 'bg-amber-50 text-amber-700',
      blue: 'bg-blue-50 text-blue-700',
      stone: 'bg-stone-100 text-stone-600',
    };
    return <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${classes[tone]}`}>{label}</span>;
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-sm text-stone-500">Total</p>
          <p className="text-2xl font-bold text-stone-900">{stats.total}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-sm text-stone-500">Pending Payment</p>
          <p className="text-2xl font-bold text-amber-600">{stats.pending}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-sm text-stone-500">Paid</p>
          <p className="text-2xl font-bold text-blue-600">{stats.paid}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-sm text-stone-500">Committed</p>
          <p className="text-2xl font-bold text-emerald-600">{stats.committed}</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6">
        <div className="flex flex-wrap gap-4 items-center justify-between">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
              <input
                type="text"
                placeholder="Search by name, phone, program..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none w-72"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="pending_payment">Pending Payment</option>
              <option value="payment_confirmed">Payment Confirmed</option>
              <option value="committed">Committed</option>
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as any)}
              className="px-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            >
              <option value="all">All Payments</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
            </select>
          </div>

          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 px-4 py-2.5 bg-stone-100 text-stone-600 rounded-xl text-sm font-semibold hover:bg-stone-200"
          >
            <RefreshCw size={18} />
            Refresh
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredAdmissions.length === 0 ? (
          <div className="text-center py-12 text-stone-500">
            <User size={48} className="mx-auto mb-4 text-stone-300" />
            <p>No admission applications found</p>
          </div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
                <th className="px-6 py-4 font-semibold">Applicant</th>
                <th className="px-6 py-4 font-semibold">Program</th>
                <th className="px-6 py-4 font-semibold">Branch</th>
                <th className="px-6 py-4 font-semibold">Payment</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">Submitted</th>
                <th className="px-6 py-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredAdmissions.map((admission) => (
                <tr key={admission.id} className="hover:bg-stone-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-semibold text-stone-900">
                        <User size={16} className="text-stone-400" />
                        {admission.full_name}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-stone-500">
                        <Phone size={14} />
                        {admission.phone}
                      </div>
                      {admission.emergency_phone && (
                        <div className="text-xs text-stone-400">
                          Emergency: {admission.emergency_name || 'N/A'} - {admission.emergency_phone}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-stone-900 font-semibold">
                        <BookOpen size={16} className="text-stone-400" />
                        {admission.program_name || 'N/A'}
                      </div>
                      <div className="text-xs text-stone-500">
                        {admission.program_degree || 'N/A'} {admission.student_type ? `• ${admission.student_type}` : ''}
                      </div>
                      {admission.previous_grade && (
                        <div className="text-xs text-stone-500">Grade: {admission.previous_grade}</div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm text-stone-700">
                      <Building2 size={16} className="text-stone-400" />
                      {admission.branch_name || 'N/A'}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <CreditCard size={16} className="text-stone-400" />
                        {badge(admission.payment_status === 'paid' ? 'Paid' : 'Pending', admission.payment_status === 'paid' ? 'blue' : 'amber')}
                      </div>
                      <div className="text-xs text-stone-500">
                        {admission.payment_method ? `${admission.payment_method}` : 'No method yet'}
                      </div>
                      {admission.payment_reference && (
                        <div className="text-xs font-mono text-stone-500">{admission.payment_reference}</div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-2">
                      {admission.status === 'committed'
                        ? badge('Committed', 'emerald')
                        : admission.status === 'payment_confirmed'
                          ? badge('Ready to Commit', 'blue')
                          : badge('Awaiting Payment', 'amber')}
                      {admission.committed_student_id && (
                        <div className="text-xs text-stone-500 font-mono">
                          Student ID #{admission.committed_student_id}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-stone-500">
                    {new Date(admission.submitted_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {admission.payment_status !== 'paid' && admission.status !== 'committed' && (
                        <button
                          onClick={() => void handleMarkPaid(admission.id)}
                          disabled={actionLoading === admission.id}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold"
                        >
                          <CheckCircle2 size={14} />
                          Mark Paid
                        </button>
                      )}

                      {admission.payment_status === 'paid' && admission.status !== 'committed' && (
                        <button
                          onClick={() => void handleCommit(admission.id)}
                          disabled={actionLoading === admission.id}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold"
                        >
                          <Send size={14} />
                          Commit
                        </button>
                      )}

                      {admission.status === 'committed' && (
                        <span className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">
                          <BadgeCheck size={14} />
                          Done
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
        <Clock3 className="text-blue-600 mt-0.5" size={20} />
        <div>
          <h4 className="font-bold text-blue-900">Admissions Queue</h4>
          <p className="text-sm text-blue-700 mt-1">
            Online applications stay in the queue until payment is confirmed. After payment is marked as received, use Commit to create the student account and move the record into the active student tables.
          </p>
        </div>
      </div>
    </div>
  );
}
