import React from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Search,
  RefreshCw,
  Plus,
  UserPlus,
  Edit3,
  Trash2,
  Shield,
  Users,
  Loader2
} from 'lucide-react';

type UserRole = 'admin' | 'faculty' | 'student';

interface UserRecord {
  id: number;
  username: string;
  role: UserRole | 'superadmin';
  full_name?: string;
  email?: string;
  branch_id?: number | null;
}

interface BranchRecord {
  id: number;
  name: string;
}

export default function UserManagement() {
  const { token, user } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = React.useState<UserRecord[]>([]);
  const [branches, setBranches] = React.useState<BranchRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [mode, setMode] = React.useState<'create' | 'edit' | null>(null);
  const [selectedUser, setSelectedUser] = React.useState<UserRecord | null>(null);
  const [form, setForm] = React.useState({
    username: '',
    password: '',
    full_name: '',
    email: '',
    role: 'faculty' as UserRole,
    branch_id: ''
  });

  const loadData = React.useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);

    try {
      const [usersRes, branchesRes] = await Promise.all([
        axios.get('/api/users', { params: { search: query, page: 1, limit: 50 } }),
        user?.role === 'superadmin' || user?.role === 'admin'
          ? axios.get('/api/branches')
          : Promise.resolve({ data: { branches: [] } })
      ]);

      setUsers(usersRes.data.users || []);
      setBranches(branchesRes.data.branches || []);
    } catch (err: any) {
      const message = err?.response?.data?.error || 'Failed to load users';
      setError(message);
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  }, [query, showToast, token, user?.role]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setSelectedUser(null);
    setForm({
      username: '',
      password: '',
      full_name: '',
      email: '',
      role: 'faculty',
      branch_id: ''
    });
    setMode('create');
  };

  const openEdit = (record: UserRecord) => {
    setSelectedUser(record);
    setForm({
      username: record.username,
      password: '',
      full_name: record.full_name || '',
      email: record.email || '',
      role: (record.role === 'superadmin' ? 'faculty' : record.role) as UserRole,
      branch_id: record.branch_id ? String(record.branch_id) : ''
    });
    setMode('edit');
  };

  const submitForm = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;

    setSaving(true);
    try {
      if (mode === 'create') {
        await axios.post('/api/users', {
          ...form,
          branch_id: form.branch_id ? Number(form.branch_id) : null
        });
      } else if (mode === 'edit' && selectedUser) {
        await axios.put(`/api/users/${selectedUser.id}`, {
          full_name: form.full_name,
          email: form.email,
          role: form.role,
          branch_id: form.branch_id ? Number(form.branch_id) : null
        });
      }

      showToast(mode === 'create' ? 'User created successfully' : 'User updated successfully', 'success');
      setMode(null);
      setSelectedUser(null);
      await loadData();
    } catch (err: any) {
      const message = err?.response?.data?.error || 'Failed to save user';
      showToast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteUser = async (record: UserRecord) => {
    if (!window.confirm(`Delete ${record.full_name || record.username}?`)) return;

    try {
      await axios.delete(`/api/users/${record.id}`);
      showToast('User deleted successfully', 'success');
      await loadData();
    } catch (err: any) {
      const message = err?.response?.data?.error || 'Failed to delete user';
      showToast(message, 'error');
    }
  };

  const roleLabel = (value: UserRecord['role']) => {
    if (value === 'superadmin') return 'Super Admin';
    return value.charAt(0).toUpperCase() + value.slice(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-stone-900">User Management</h2>
          <p className="text-stone-500 font-medium">Create, edit, and remove staff or student accounts.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-stone-100 text-stone-700 font-bold hover:bg-stone-200 transition-colors"
          >
            <RefreshCw size={18} />
            Refresh
          </button>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition-colors"
          >
            <Plus size={18} />
            New User
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white p-4 rounded-[24px] border border-stone-100 shadow-sm">
          <div className="flex items-center gap-3">
            <Search size={18} className="text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, username, or email"
              className="w-full bg-transparent outline-none text-stone-900 placeholder:text-stone-400"
            />
          </div>
        </div>
        <div className="bg-stone-900 text-white p-4 rounded-[24px] border border-stone-800">
          <div className="flex items-center gap-3">
            <Users size={18} />
            <div>
              <p className="text-xs uppercase tracking-[3px] text-stone-400 font-bold">Visible Users</p>
              <p className="text-xl font-black">{users.length}</p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 font-medium">
          {error}
        </div>
      )}

      <div className="bg-white rounded-[28px] border border-stone-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-stone-500">
            <Loader2 className="mx-auto mb-3 animate-spin" />
            Loading users...
          </div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-stone-500">
            <UserPlus className="mx-auto mb-3" size={40} />
            No users found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-stone-50 text-left text-xs uppercase tracking-[3px] text-stone-500">
                <tr>
                  <th className="px-5 py-4">User</th>
                  <th className="px-5 py-4">Role</th>
                  <th className="px-5 py-4">Branch</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((record) => (
                  <tr key={record.id} className="border-t border-stone-100">
                    <td className="px-5 py-4">
                      <div className="font-bold text-stone-900">{record.full_name || record.username}</div>
                      <div className="text-sm text-stone-500">{record.email || record.username}</div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-100 text-stone-700 text-xs font-black uppercase tracking-[2px]">
                        <Shield size={12} />
                        {roleLabel(record.role)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-stone-600">
                      {record.branch_id ? branches.find((branch) => branch.id === record.branch_id)?.name || `Branch ${record.branch_id}` : 'All / Unassigned'}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => openEdit(record)}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-sm hover:bg-emerald-100"
                        >
                          <Edit3 size={14} />
                          Edit
                        </button>
                        <button
                          onClick={() => deleteUser(record)}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-red-50 text-red-700 font-bold text-sm hover:bg-red-100"
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {mode && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-[28px] border border-stone-100 shadow-sm p-6"
        >
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-xl font-black text-stone-900">{mode === 'create' ? 'Create User' : 'Edit User'}</h3>
              <p className="text-stone-500">Update account details and access level.</p>
            </div>
            <button
              onClick={() => setMode(null)}
              className="text-stone-500 hover:text-stone-900 font-bold"
            >
              Close
            </button>
          </div>

          <form onSubmit={submitForm} className="grid md:grid-cols-2 gap-4">
            <label className="space-y-2">
              <span className="text-sm font-bold text-stone-700">Full name</span>
              <input
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full rounded-2xl border border-stone-200 px-4 py-3 outline-none focus:border-emerald-500"
                required
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-bold text-stone-700">Email</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-2xl border border-stone-200 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-bold text-stone-700">Username</span>
              <input
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full rounded-2xl border border-stone-200 px-4 py-3 outline-none focus:border-emerald-500"
                disabled={mode === 'edit'}
                required={mode === 'create'}
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-bold text-stone-700">
                {mode === 'create' ? 'Password' : 'Password (leave blank to keep current)'}
              </span>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-2xl border border-stone-200 px-4 py-3 outline-none focus:border-emerald-500"
                required={mode === 'create'}
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-bold text-stone-700">Role</span>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                className="w-full rounded-2xl border border-stone-200 px-4 py-3 outline-none focus:border-emerald-500 bg-white"
              >
                <option value="faculty">Faculty</option>
                <option value="student">Student</option>
                {user?.role === 'superadmin' && <option value="admin">Admin</option>}
              </select>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-bold text-stone-700">Branch</span>
              <select
                value={form.branch_id}
                onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
                className="w-full rounded-2xl border border-stone-200 px-4 py-3 outline-none focus:border-emerald-500 bg-white"
              >
                <option value="">Unassigned</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="md:col-span-2 flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setMode(null)}
                className="px-5 py-3 rounded-2xl bg-stone-100 text-stone-700 font-bold hover:bg-stone-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? <Loader2 className="animate-spin" size={18} /> : <Plus size={18} />}
                {mode === 'create' ? 'Create User' : 'Save Changes'}
              </button>
            </div>
          </form>
        </motion.div>
      )}
    </div>
  );
}
