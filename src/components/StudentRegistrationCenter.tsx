import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import SemesterRegistration from './SemesterRegistration';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle,
  Clock,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Undo2,
  UserCheck,
  CircleCheck,
  Layers3,
} from 'lucide-react';

interface SemesterStatus {
  registered: boolean;
  status: string | null;
  semester: { id: number; semester_name: string; academic_year: string } | null;
  registrationDate: string | null;
}

interface CourseOffering {
  id: number;
  course_id: number;
  code: string;
  title: string;
  credits: number;
  degree_level?: string;
  capacity?: number;
  prerequisites?: string;
}

interface EnrollmentRecord {
  id: number;
  course_id: number;
  semester_id: number;
  course_name: string;
  course_code: string;
  status: string;
  is_audit?: number;
  grade?: string | null;
}

interface StudentRegistrationCenterProps {
  embedded?: boolean;
}

const statusTone: Record<string, string> = {
  enrolled: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  dropped: 'bg-amber-50 text-amber-700 border-amber-200',
  withdrawn: 'bg-rose-50 text-rose-700 border-rose-200',
  pending: 'bg-blue-50 text-blue-700 border-blue-200',
};

export default function StudentRegistrationCenter({ embedded = false }: StudentRegistrationCenterProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [semesterStatus, setSemesterStatus] = useState<SemesterStatus | null>(null);
  const [availableCourses, setAvailableCourses] = useState<CourseOffering[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [selectedCourseIds, setSelectedCourseIds] = useState<number[]>([]);
  const [processing, setProcessing] = useState(false);
  const [activeActionId, setActiveActionId] = useState<number | null>(null);

  const fetchData = async () => {
    try {
      const [statusRes, periodRes, enrollmentsRes, coursesRes] = await Promise.all([
        axios.get('/api/semester-registration/status'),
        axios.get('/api/registration-periods/current').catch(() => ({ data: { period: null } })),
        axios.get('/api/enrollments').catch(() => ({ data: [] })),
        axios.get('/api/courses/available').catch(() => ({ data: [] })),
      ]);

      setSemesterStatus(statusRes.data);
      setEnrollments(enrollmentsRes.data || []);
      setAvailableCourses(
        (coursesRes.data || []).map((course: any) => ({
          ...course,
          code: course.code || course.course_code,
          title: course.title || course.name || course.course_name,
          course_id: course.course_id ?? course.courseId ?? course.id,
        }))
      );
    } catch (err) {
      console.error('Failed to load registration workspace:', err);
      showToast('Unable to load registration data', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user?.role && user.role !== 'student') {
      setLoading(false);
      return;
    }

    fetchData();
  }, [user?.role]);

  const isRegistered = semesterStatus?.registered || semesterStatus?.status === 'registered';
  const activeEnrollments = enrollments.filter((enrollment) => enrollment.status === 'enrolled');
  const enrolledCourseIds = new Set(activeEnrollments.map((enrollment) => enrollment.course_id));
  const visibleCourses = availableCourses.filter((course) => !enrolledCourseIds.has(course.course_id));
  const registrationWindowLabel = isRegistered
    ? (visibleCourses.length > 0 ? 'Ready for add/drop' : 'No courses published yet')
    : 'Complete semester registration';

  const selectedCourses = useMemo(
    () => visibleCourses.filter((course) => selectedCourseIds.includes(course.id)),
    [visibleCourses, selectedCourseIds]
  );

  const totalCredits = selectedCourses.reduce((sum, course) => sum + Number(course.credits || 0), 0);

  const refresh = async () => {
    setRefreshing(true);
    await fetchData();
  };

  const toggleCourse = (courseId: number) => {
    setSelectedCourseIds((current) =>
      current.includes(courseId)
        ? current.filter((id) => id !== courseId)
        : [...current, courseId]
    );
  };

  const clearSelection = () => setSelectedCourseIds([]);

  const handleAddSelected = async () => {
    if (!isRegistered) {
      showToast('Complete semester registration first', 'error');
      return;
    }

    if (selectedCourses.length === 0) {
      showToast('Select at least one course to add', 'error');
      return;
    }

    setProcessing(true);
    try {
      let successCount = 0;
      let waitlistedCount = 0;

      for (const course of selectedCourses) {
        const response = await axios.post('/api/enrollments', {
          course_offering_id: course.id,
          is_audit: false,
        });

        successCount += 1;
        if (response.data?.message?.toLowerCase().includes('waitlist')) {
          waitlistedCount += 1;
        }
      }

      if (waitlistedCount > 0) {
        showToast(`Added ${successCount} course(s). ${waitlistedCount} were placed on the waitlist.`, 'info');
      } else {
        showToast(`Added ${successCount} course(s) successfully.`, 'success');
      }

      clearSelection();
      await refresh();
    } catch (err: any) {
      console.error('Failed to add courses:', err);
      showToast(err.response?.data?.error || 'Failed to add selected courses', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleEnrollmentAction = async (enrollmentId: number, action: 'drop' | 'withdraw') => {
    setActiveActionId(enrollmentId);
    try {
      await axios.post(`/api/enrollments/${action}`, { enrollment_id: enrollmentId });
      showToast(
        action === 'drop' ? 'Course dropped successfully' : 'Course withdrawn successfully',
        'success'
      );
      await refresh();
    } catch (err: any) {
      console.error(`Failed to ${action} course:`, err);
      showToast(err.response?.data?.error || `Failed to ${action} course`, 'error');
    } finally {
      setActiveActionId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (user?.role && user.role !== 'student') {
    return (
      <div className="bg-white rounded-[2rem] border border-stone-200 shadow-sm p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert size={28} />
        </div>
        <h2 className="text-2xl font-black text-stone-900">Student access only</h2>
        <p className="text-stone-500 mt-3 max-w-xl mx-auto">
          This workspace is for student registration actions. Staff accounts can manage registration periods from the admin dashboard.
        </p>
        <button
          onClick={() => navigate('/dashboard')}
          className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition-colors"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!embedded && (
        <div className="bg-gradient-to-br from-stone-950 via-stone-900 to-emerald-900 text-white rounded-[2.5rem] p-8 md:p-10 shadow-2xl">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[11px] font-black uppercase tracking-[0.25em]">
                <Layers3 size={14} />
                Student Registration Center
              </div>
              <h1 className="text-3xl md:text-5xl font-black tracking-tight mt-4">
                Add, drop, and withdraw in one place.
              </h1>
              <p className="text-white/75 mt-4 text-sm md:text-base leading-relaxed max-w-2xl">
                Manage semester registration, course additions, and enrollment changes from a single workspace.
                The same workflow powers both the dashboard tab and this dedicated page.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/10 border border-white/10 font-bold hover:bg-white/15 transition-colors"
              >
                <ArrowLeft size={18} />
                Back to Dashboard
              </button>
              <button
                onClick={refresh}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-500 text-white font-bold hover:bg-emerald-400 transition-colors"
              >
                <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
                Refresh
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-[2rem] border border-stone-200 shadow-sm p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle size={22} />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-stone-400 font-black">Semester status</p>
              <p className="text-lg font-black text-stone-900 mt-1">{isRegistered ? 'Registered' : 'Not registered'}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[2rem] border border-stone-200 shadow-sm p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <Clock size={22} />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-stone-400 font-black">Registration window</p>
              <p className="text-lg font-black text-stone-900 mt-1">{registrationWindowLabel}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[2rem] border border-stone-200 shadow-sm p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <BookOpen size={22} />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-stone-400 font-black">Active courses</p>
              <p className="text-lg font-black text-stone-900 mt-1">{activeEnrollments.length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] border border-stone-200 shadow-sm p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-black text-stone-900">Semester registration</h2>
            <p className="text-stone-500 mt-1">
              Register for the current semester before adding or changing courses.
            </p>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-stone-50 border border-stone-100 text-sm text-stone-600">
            {semesterStatus?.semester
              ? `${semesterStatus.semester.semester_name} • ${semesterStatus.semester.academic_year}`
              : 'No active semester found'}
          </div>
        </div>

        <SemesterRegistration onRegistered={async () => {
          await refresh();
        }} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-6">
        <div className="bg-white rounded-[2rem] border border-stone-200 shadow-sm p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-black text-stone-900">Add courses</h2>
              <p className="text-stone-500 mt-1">
                Pick courses you want to register for this semester.
              </p>
            </div>
            <div className="text-sm text-stone-500">
              Selected credits: <span className="font-black text-stone-900">{totalCredits}</span>
            </div>
          </div>

          {!isRegistered && (
            <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800 flex items-start gap-3">
              <ShieldAlert size={20} className="mt-0.5 shrink-0" />
              <p className="text-sm leading-relaxed">
                Semester registration is required before course enrollment actions are allowed.
              </p>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-stone-50 text-stone-500 text-xs uppercase">
                  <th className="px-4 py-3 text-center w-12">Add</th>
                  <th className="px-4 py-3 text-left">Course</th>
                  <th className="px-4 py-3 text-left">Title</th>
                  <th className="px-4 py-3 text-center">Credits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {visibleCourses.length > 0 ? visibleCourses.map((course) => {
                  const selected = selectedCourseIds.includes(course.id);
                  return (
                    <tr key={course.id} className={selected ? 'bg-emerald-50/60' : 'hover:bg-stone-50'}>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => toggleCourse(course.id)}
                          disabled={!isRegistered}
                          className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-colors ${
                            selected
                              ? 'bg-emerald-600 border-emerald-600'
                              : 'border-stone-300 hover:border-emerald-500'
                          } ${!isRegistered ? 'opacity-40 cursor-not-allowed' : ''}`}
                        >
                          {selected && <CircleCheck size={14} className="text-white" />}
                        </button>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-stone-700">{course.code}</td>
                      <td className="px-4 py-3 font-semibold text-stone-900">
                        {course.title}
                        {course.degree_level && (
                          <span className="ml-2 px-2 py-1 rounded-full text-[10px] font-black uppercase bg-indigo-100 text-indigo-700">
                            {course.degree_level}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold">
                          {course.credits} CH
                        </span>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan={4} className="px-4 py-12 text-center text-stone-500">
                      No additional courses are available right now.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="text-sm text-stone-500">
              {selectedCourses.length > 0
                ? `${selectedCourses.length} course(s) selected`
                : 'Select courses to add them to your registration'}
            </div>
            <div className="flex gap-3">
              <button
                onClick={clearSelection}
                className="px-4 py-3 rounded-2xl bg-stone-100 text-stone-600 font-bold hover:bg-stone-200 transition-colors"
              >
                Clear
              </button>
              <button
                onClick={handleAddSelected}
                disabled={!isRegistered || selectedCourses.length === 0 || processing}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 text-white font-black hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {processing ? <RefreshCw size={18} className="animate-spin" /> : <UserCheck size={18} />}
                Add Selected
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-[2rem] border border-stone-200 shadow-sm p-6">
            <h2 className="text-2xl font-black text-stone-900 mb-2">Course changes</h2>
            <p className="text-stone-500 text-sm mb-5">
              Drop releases the seat and withdraw records a later-term change.
            </p>

            <div className="space-y-4">
              <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                    <Trash2 size={18} />
                  </div>
                  <div>
                    <h3 className="font-black text-stone-900">Drop</h3>
                    <p className="text-sm text-stone-500">Use during the add/drop period.</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                    <Undo2 size={18} />
                  </div>
                  <div>
                    <h3 className="font-black text-stone-900">Withdraw</h3>
                    <p className="text-sm text-stone-500">Use after the drop window when policy allows.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[2rem] border border-stone-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-black text-stone-900">My courses</h2>
                <p className="text-stone-500 text-sm mt-1">
                  Manage currently enrolled and historical registration records.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {enrollments.length > 0 ? enrollments.map((enrollment) => {
                const canChange = enrollment.status === 'enrolled';
                return (
                  <div key={enrollment.id} className="rounded-2xl border border-stone-100 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-black text-stone-900">{enrollment.course_name}</h3>
                        <p className="text-sm text-stone-500 font-mono mt-1">{enrollment.course_code}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-black uppercase border ${statusTone[enrollment.status] || 'bg-stone-50 text-stone-700 border-stone-200'}`}>
                        {enrollment.status}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {canChange ? (
                        <>
                          <button
                            onClick={() => handleEnrollmentAction(enrollment.id, 'drop')}
                            disabled={activeActionId === enrollment.id}
                            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 text-amber-700 font-bold hover:bg-amber-100 transition-colors disabled:opacity-50"
                          >
                            {activeActionId === enrollment.id ? <RefreshCw size={16} className="animate-spin" /> : <Trash2 size={16} />}
                            Drop
                          </button>
                          <button
                            onClick={() => handleEnrollmentAction(enrollment.id, 'withdraw')}
                            disabled={activeActionId === enrollment.id}
                            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 text-rose-700 font-bold hover:bg-rose-100 transition-colors disabled:opacity-50"
                          >
                            {activeActionId === enrollment.id ? <RefreshCw size={16} className="animate-spin" /> : <Undo2 size={16} />}
                            Withdraw
                          </button>
                        </>
                      ) : (
                        <div className="text-sm text-stone-500 flex items-center gap-2">
                          <ShieldAlert size={16} />
                          No changes available for this record.
                        </div>
                      )}
                    </div>
                  </div>
                );
              }) : (
                <div className="rounded-2xl border border-dashed border-stone-200 p-6 text-center text-stone-500">
                  No course registrations found yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
