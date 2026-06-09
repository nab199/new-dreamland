import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { useToast } from '../context/ToastContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, 
  MapPin, 
  Phone, 
  ChevronLeft, 
  AlertCircle, 
  GraduationCap,
  ShieldCheck,
  Send,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';

export default function PublicRegistration() {
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const navigate = useNavigate();
  
  const [step, setStep] = useState(1);
  const [branches, setBranches] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [registrationReceipt, setRegistrationReceipt] = useState<{ applicationId: number; status: string; paymentStatus: string } | null>(null);
  
  const [formData, setFormData] = useState({
    given_name: '', father_name: '', grandfather_name: '', birth_date: '', region: '', zone: '', woreda: '', kebele: '',
    phone: '', emergency_name: '', emergency_phone: '',
    program_id: '', program_degree: '', student_type: '', branch_id: '',
    previous_grade: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const availablePrograms = React.useMemo(() => {
    if (!formData.program_degree) return [];
    return programs.filter((program) => program.degree_level === formData.program_degree);
  }, [formData.program_degree, programs]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [bRes, pRes] = await Promise.all([
          axios.get('/api/public/branches'),
          axios.get('/api/public/programs')
        ]);
        setBranches(bRes.data);
        setPrograms(pRes.data);
      } catch (err) {
        console.error('Failed to fetch public data', err);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    setFormData((prev) => {
      if (!prev.program_id) return prev;
      const stillAvailable = availablePrograms.some((program) => String(program.id) === String(prev.program_id));
      return stillAvailable ? prev : { ...prev, program_id: '' };
    });
  }, [availablePrograms]);

  const validateStep = (currentStep: number) => {
    const newErrors: Record<string, string> = {};
    
    if (currentStep === 1) {
      if (!formData.given_name) newErrors.given_name = 'Name is required';
      if (!formData.father_name) newErrors.father_name = "Father's name is required";
      if (!formData.grandfather_name) newErrors.grandfather_name = "Grandfather's name is required";
      if (!formData.phone) newErrors.phone = 'Phone number is required';
      if (!formData.birth_date) newErrors.birth_date = 'Birth date (EC) is required';
    } else if (currentStep === 2) {
      if (!formData.program_id) newErrors.program_id = 'Program is required';
      if (!formData.program_degree) newErrors.program_degree = 'Degree level is required';
      if (!formData.branch_id) newErrors.branch_id = 'Branch is required';
      if (!formData.previous_grade) newErrors.previous_grade = 'Previous grade is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(3)) {
      return;
    }
    
    setIsLoading(true);
    try {
      const response = await axios.post('/api/public/register-student', {
        ...formData,
        full_name: [formData.given_name, formData.father_name, formData.grandfather_name].filter(Boolean).join(' ')
      });
      setRegistrationReceipt({
        applicationId: response.data.application_id,
        status: response.data.status,
        paymentStatus: response.data.payment_status
      });
      showToast('Application submitted successfully. Please complete payment and wait for admin approval.', 'success');
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Registration failed.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = () => {
    if (validateStep(step)) setStep(step + 1);
  };

  const prevStep = () => setStep(step - 1);

  return (
    <div className="min-h-screen bg-stone-50 py-20 px-6">
      <AnimatePresence>
        {registrationReceipt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-md bg-white rounded-[2rem] shadow-2xl border border-stone-100 p-8"
            >
              <div className="w-16 h-16 mx-auto mb-5 bg-emerald-100 rounded-full flex items-center justify-center">
                <CheckCircle2 className="text-emerald-600" size={32} />
              </div>
              <h3 className="text-2xl font-black text-stone-900 text-center">Application submitted</h3>
              <p className="text-stone-500 text-center mt-2">
                Your data has been sent to the admin queue and is waiting for payment confirmation.
              </p>

              <div className="mt-6 space-y-3">
                <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-stone-400 font-black">Application ID</p>
                  <p className="text-xl font-black text-emerald-600 font-mono mt-1">{registrationReceipt.applicationId}</p>
                </div>
                <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-stone-400 font-black">Payment status</p>
                  <p className="text-lg font-bold text-stone-900 font-mono mt-1">{registrationReceipt.paymentStatus}</p>
                </div>
              </div>

              <button
                onClick={() => {
                  setRegistrationReceipt(null);
                  navigate('/');
                }}
                className="mt-8 w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all"
              >
                Back to Home
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-3xl mx-auto">
        <button 
          onClick={() => navigate('/')} 
          className="flex items-center gap-2 text-stone-500 hover:text-emerald-600 mb-8 font-bold transition-colors"
        >
          <ChevronLeft size={20} /> Back to Home
        </button>

        <div className="bg-white rounded-[2.5rem] shadow-xl shadow-stone-200/50 border border-stone-100 overflow-hidden">
          {/* Progress Bar */}
          <div className="h-2 bg-stone-100 flex">
            <motion.div 
              className="h-full bg-emerald-600"
              initial={{ width: '0%' }}
              animate={{ width: `${(step / 3) * 100}%` }}
            />
          </div>

          <div className="p-10 md:p-16">
            <div className="mb-12">
              <h2 className="text-3xl font-black text-stone-900 mb-2">Register at Dreamland</h2>
              <p className="text-stone-500 font-medium">Step {step} of 3: {
                step === 1 ? 'Personal Information' : 
                step === 2 ? 'Academic Choices' : 'Review'
              }</p>
              <p className="text-sm text-stone-500 mt-2">
                Your application will be queued for admin review. Final registration is committed only after payment is confirmed.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div className="grid md:grid-cols-2 gap-6">
                      <InputField label="Name" name="given_name" icon={User} required formData={formData} setFormData={setFormData} errors={errors} />
                      <InputField label="Father's Name" name="father_name" icon={User} required formData={formData} setFormData={setFormData} errors={errors} />
                      <div className="md:col-span-2">
                        <InputField label="Grandfather's Name" name="grandfather_name" icon={User} required formData={formData} setFormData={setFormData} errors={errors} />
                      </div>
                      <InputField label="Birth Date (EC)" name="birth_date" placeholder="DD/MM/YYYY" required formData={formData} setFormData={setFormData} errors={errors} />
                    </div>

                    <div className="relative">
                      <label className="block text-sm font-bold text-stone-700 mb-2">Phone Number</label>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
                        <input 
                          type="tel" 
                          value={formData.phone}
                          onChange={(e) => {
                            setFormData({...formData, phone: e.target.value});
                          }}
                          className={`w-full pl-12 pr-4 py-4 bg-stone-50 border ${errors.phone ? 'border-red-500' : 'border-stone-200'} rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all`}
                          placeholder="+251..."
                          required
                        />
                        {errors.phone && <AlertCircle className="absolute right-4 top-1/2 -translate-y-1/2 text-red-500" size={18} />}
                      </div>
                      {errors.phone && <p className="text-red-500 text-xs mt-2 font-medium">{errors.phone}</p>}
                    </div>

                    <div className="grid md:grid-cols-2 gap-6 pt-4 border-t border-stone-100">
                      <InputField label="Emergency Contact Name" name="emergency_name" icon={User} formData={formData} setFormData={setFormData} errors={errors} />
                      <InputField label="Emergency Phone" name="emergency_phone" icon={Phone} formData={formData} setFormData={setFormData} errors={errors} />
                    </div>

                    <button 
                      type="button" 
                      onClick={nextStep}
                      className="w-full py-5 bg-emerald-600 text-white rounded-2xl font-bold text-lg hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-600/20 flex items-center justify-center gap-2"
                    >
                      Continue to Academic Choices <ArrowRight size={20} />
                    </button>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div className="grid md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-bold text-stone-700 mb-2">Program Degree</label>
                        <select 
                          name="program_degree" 
                          value={formData.program_degree} 
                          onChange={(e) => setFormData({...formData, program_degree: e.target.value, program_id: ''})} 
                          className="w-full px-4 py-4 bg-stone-50 border border-stone-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500"
                          required
                        >
                          <option value="">Select Level</option>
                          {['Masters', 'Degree', 'Diploma', 'Short Term'].map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-stone-700 mb-2">Program</label>
                        <select 
                          name="program_id" 
                          value={formData.program_id} 
                          onChange={(e) => setFormData({...formData, program_id: e.target.value})} 
                          className="w-full px-4 py-4 bg-stone-50 border border-stone-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500"
                          required
                          disabled={!formData.program_degree}
                        >
                          <option value="">{availablePrograms.length > 0 ? 'Select Program' : 'No programs available for this level'}</option>
                          {availablePrograms.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-bold text-stone-700 mb-2">Branch</label>
                        <select 
                          name="branch_id" 
                          value={formData.branch_id} 
                          onChange={(e) => setFormData({...formData, branch_id: e.target.value})} 
                          className="w-full px-4 py-4 bg-stone-50 border border-stone-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500"
                          required
                        >
                          <option value="">Select Branch</option>
                          {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </select>
                      </div>
                      <InputField label="Entrance/CGPA Grade" name="previous_grade" icon={GraduationCap} required formData={formData} setFormData={setFormData} errors={errors} />
                    </div>

                    <div className="flex gap-4 pt-6">
                      <button 
                        type="button" 
                        onClick={prevStep}
                        className="flex-1 py-4 border-2 border-stone-200 text-stone-600 rounded-2xl font-bold hover:bg-stone-50 transition-all"
                      >
                        Back
                      </button>
                      <button 
                        type="button" 
                        onClick={nextStep}
                        className="flex-[2] py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg hover:bg-emerald-700 shadow-lg shadow-emerald-600/20"
                      >
                        Continue to Security
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div className="p-6 bg-stone-900 rounded-[2rem] text-white flex items-center gap-6 mb-8">
                      <div className="w-16 h-16 bg-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
                        <ShieldCheck size={32} />
                      </div>
                      <div>
                        <h4 className="font-bold text-lg">Review and Submit</h4>
                        <p className="text-stone-400 text-sm">The school admin creates the login account after payment is confirmed and the registration is committed.</p>
                      </div>
                    </div>

                    <div className="rounded-[2rem] border border-stone-200 bg-stone-50 p-6 space-y-4">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="text-emerald-600 shrink-0 mt-0.5" size={18} />
                        <p className="text-sm text-stone-700">This is an admission application, not a login registration.</p>
                      </div>
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="text-emerald-600 shrink-0 mt-0.5" size={18} />
                        <p className="text-sm text-stone-700">Payment must be confirmed by the admissions office before the account is committed.</p>
                      </div>
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="text-emerald-600 shrink-0 mt-0.5" size={18} />
                        <p className="text-sm text-stone-700">The admin will create the login credentials after the registration is approved.</p>
                      </div>
                    </div>

                    <div className="flex gap-4 pt-6">
                      <button 
                        type="button" 
                        onClick={prevStep}
                        className="flex-1 py-4 border-2 border-stone-200 text-stone-600 rounded-2xl font-bold hover:bg-stone-50 transition-all"
                      >
                        Back
                      </button>
                      <button 
                        type="submit" 
                        disabled={isLoading}
                        className="flex-[2] py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg hover:bg-emerald-700 shadow-xl shadow-emerald-600/30 flex items-center justify-center"
                      >
                        {isLoading ? <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Submit Application'}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

const InputField = ({ label, name, type = "text", icon: Icon, formData, setFormData, errors, ...props }: any) => (
  <div className="relative">
    <label className="block text-sm font-bold text-stone-700 mb-2">{label}</label>
    <div className="relative">
      {Icon && <Icon className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={18} />}
      <input 
        type={type} 
        name={name}
        value={formData[name as keyof typeof formData]}
        onChange={(e) => setFormData({...formData, [name]: e.target.value})}
        className={`w-full ${Icon ? 'pl-12' : 'pl-4'} pr-4 py-4 bg-stone-50 border ${errors[name] ? 'border-red-500' : 'border-stone-200'} rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all`}
        {...props}
      />
      {errors[name] && <AlertCircle className="absolute right-4 top-1/2 -translate-y-1/2 text-red-500" size={18} />}
    </div>
    {errors[name] && <p className="text-red-500 text-xs mt-1 font-medium">{errors[name]}</p>}
  </div>
);
