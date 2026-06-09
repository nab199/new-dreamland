import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GraduationCap, ShieldCheck } from 'lucide-react';

export default function SignUpPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl w-full grid lg:grid-cols-[0.9fr_1.1fr] gap-6"
      >
        <div className="bg-stone-900 text-white rounded-3xl p-8 flex flex-col justify-between shadow-xl">
          <div>
            <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mb-6">
              <GraduationCap size={32} />
            </div>
            <p className="text-xs uppercase tracking-[0.3em] text-emerald-300 font-black mb-4">Admissions flow</p>
            <h2 className="text-3xl font-black leading-tight">Account creation is handled by admissions.</h2>
            <p className="text-stone-300 mt-4 leading-relaxed">
              Students are first registered through the admission workflow. After payment is confirmed, an admin commits the registration and the student can log in with the assigned local account.
            </p>
          </div>

          <div className="mt-10 space-y-3">
            <button
              onClick={() => navigate('/public-registration')}
              className="w-full py-4 rounded-2xl bg-white text-stone-900 font-bold hover:bg-stone-100 transition-colors"
            >
              Start admission application
            </button>
            <button
              onClick={() => navigate('/login')}
              className="w-full py-4 rounded-2xl border border-stone-700 text-white font-bold hover:bg-stone-800 transition-colors"
            >
              Back to Sign In
            </button>
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-xl border border-stone-100 overflow-hidden">
          <div className="p-8 bg-emerald-600 text-white text-center">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
              <ShieldCheck size={32} />
            </div>
            <h1 className="text-2xl font-bold">Dreamland College</h1>
            <p className="text-emerald-100 text-sm mt-1">Admissions-managed onboarding</p>
          </div>

          <div className="p-8">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5 text-sm text-emerald-900 space-y-3">
              <p className="font-bold">No public self-service sign-up.</p>
              <p>Use the admission application first. The account is created by admissions after payment confirmation and registration commit.</p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
