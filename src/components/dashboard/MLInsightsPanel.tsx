import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Brain, Loader2, TrendingUp, AlertTriangle, ShieldCheck, Sparkles, Clock3, BadgeInfo } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { MLService } from '../../services/ai/mlService';

type ModelSummary = {
  sampleCount: number;
  trainedAt: string | null;
  status?: 'ready' | 'warming_up' | 'limited';
  trust?: number;
};

interface MLInsightsPanelProps {
  students?: any[];
  attendance?: any[];
  enrollments?: any[];
}

export default function MLInsightsPanel({
  students = [],
  attendance = [],
  enrollments = [],
}: MLInsightsPanelProps) {
  const { token, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<ModelSummary | null>(null);

  useEffect(() => {
    let mounted = true;

    const loadSummary = async () => {
      if (!token) {
        if (mounted) setLoading(false);
        return;
      }

      try {
        const res = await axios.get('/api/ai/model-summary');
        if (mounted) setSummary(res.data);
      } catch (error) {
        console.error('Failed to load ML model summary', error);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadSummary();

    return () => {
      mounted = false;
    };
  }, [token]);

  const insight = useMemo(() => {
    const activeStudents = students.filter((student) => student?.full_name);
    const goodStanding = activeStudents.filter((student) => String(student?.academic_status || '').toLowerCase() === 'good_standing').length;
    const riskCount = Math.max(activeStudents.length - goodStanding, 0);
    const riskRate = activeStudents.length > 0 ? Math.round((riskCount / activeStudents.length) * 100) : 0;

    const attendanceSeries = attendance
      .map((record: any) => {
        const status = String(record?.status || '').toLowerCase();
        return status === 'present' || status === 'late' ? 1 : 0;
      });

    const attendanceTrend =
      attendanceSeries.length >= 3
        ? MLService.analyzePerformanceTrend(attendanceSeries.map((value) => value * 100))
        : null;

    const gradeSeries = enrollments
      .map((entry: any) => Number(entry?.points ?? entry?.final_grade ?? 0))
      .filter((score: number) => Number.isFinite(score) && score > 0);

    const gradeTrend = gradeSeries.length >= 3 ? MLService.analyzePerformanceTrend(gradeSeries) : null;

    return {
      activeStudents: activeStudents.length,
      riskCount,
      riskRate,
      attendanceTrend,
      gradeTrend,
      averageAttendance: attendanceSeries.length > 0 ? Math.round((attendanceSeries.reduce((sum, value) => sum + value, 0) / attendanceSeries.length) * 100) : null,
      averageGrade: gradeSeries.length > 0 ? Math.round(gradeSeries.reduce((sum, value) => sum + value, 0) / gradeSeries.length) : null
    };
  }, [attendance, enrollments, students]);

  const trust = summary?.trust ?? (summary?.sampleCount && summary.sampleCount >= 100 ? 0.78 : summary?.sampleCount ? 0.62 : 0.5);
  const readinessLabel = summary?.sampleCount
    ? summary.sampleCount >= 300
      ? 'Ready'
      : summary.sampleCount >= 100
        ? 'Warming up'
        : 'Limited'
    : 'No model data';

  const updatedLabel = summary?.trainedAt ? new Date(summary.trainedAt).toLocaleString() : 'Not trained yet';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-[2rem] border border-stone-200 shadow-sm p-6"
    >
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-black uppercase tracking-[0.2em]">
            <Brain size={14} />
            ML Insights
          </div>
          <h3 className="text-2xl font-black text-stone-900 mt-3">Predictive Risk Panel</h3>
          <p className="text-stone-500 mt-1">
            Model readiness, cohort risk, and the latest signal from live school data.
          </p>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-stone-900 text-white flex items-center justify-center shrink-0">
          <Sparkles size={20} />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10 text-stone-500">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          Loading model summary...
        </div>
      ) : (
        <>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="rounded-[1.5rem] bg-stone-50 border border-stone-100 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-stone-400 font-black mb-2">Model Status</p>
              <p className="text-2xl font-black text-stone-900">{readinessLabel}</p>
              <p className="text-sm text-stone-500 mt-2">Confidence trust: {(trust * 100).toFixed(0)}%</p>
            </div>

            <div className="rounded-[1.5rem] bg-stone-50 border border-stone-100 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-stone-400 font-black mb-2">Risk Pressure</p>
              <p className="text-2xl font-black text-stone-900">{insight.riskRate}%</p>
              <p className="text-sm text-stone-500 mt-2">{insight.riskCount} students need attention</p>
            </div>

            <div className="rounded-[1.5rem] bg-stone-50 border border-stone-100 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-stone-400 font-black mb-2">Last Training</p>
              <p className="text-lg font-black text-stone-900">{updatedLabel}</p>
              <p className="text-sm text-stone-500 mt-2">{summary?.sampleCount || 0} labeled samples</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-4 mt-5">
            <div className="rounded-[1.5rem] bg-stone-50 border border-stone-100 p-5">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="text-emerald-600" size={18} />
                <h4 className="font-black text-stone-900">Signal Summary</h4>
              </div>
              <div className="space-y-3 text-sm text-stone-600">
                <p className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-emerald-600" />
                  {insight.averageAttendance !== null
                    ? `Average attendance signal is ${insight.averageAttendance}%.`
                    : 'Attendance signal is not available yet.'}
                </p>
                <p className="flex items-center gap-2">
                  <AlertTriangle size={16} className="text-amber-600" />
                  {insight.averageGrade !== null
                    ? `Average grade signal is ${insight.averageGrade} / 100.`
                    : 'Grade trend data is not available yet.'}
                </p>
                <p className="flex items-center gap-2">
                  <BadgeInfo size={16} className="text-blue-600" />
                  {user?.role === 'student'
                    ? 'Student view uses attendance and academic history only.'
                    : 'Faculty and admin views combine cohort status with trained model signals.'}
                </p>
              </div>
            </div>

            <div className="rounded-[1.5rem] bg-stone-900 text-white p-5">
              <div className="flex items-center gap-2 mb-3">
                <Clock3 size={18} className="text-emerald-300" />
                <h4 className="font-black">Next Best Action</h4>
              </div>
              <p className="text-sm text-stone-300 leading-relaxed">
                {insight.riskRate >= 40
                  ? 'Review high-risk students first and trigger advisor follow-up before the next grading cycle.'
                  : insight.gradeTrend?.trend === 'improving'
                    ? 'Performance is trending up. Keep the current intervention plan and monitor attendance.'
                    : 'Model signals are stable. Refresh training after more graded records are collected.'}
              </p>
              <div className="mt-4 flex items-center gap-3 text-xs text-stone-400">
                <span className="px-2.5 py-1 rounded-full bg-white/10">Attendance-aware</span>
                <span className="px-2.5 py-1 rounded-full bg-white/10">Risk-ranked</span>
                <span className="px-2.5 py-1 rounded-full bg-white/10">Live cohort data</span>
              </div>
            </div>
          </div>

          {insight.gradeTrend && (
            <div className="mt-5 rounded-[1.5rem] border border-stone-100 bg-gradient-to-r from-emerald-50 to-white p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-stone-400 font-black mb-2">Grade Trajectory</p>
              <div className="flex items-end gap-4">
                <p className="text-3xl font-black text-stone-900 capitalize">{insight.gradeTrend.trend}</p>
                <p className="text-sm text-stone-500 pb-1">
                  Confidence {Math.round(insight.gradeTrend.confidence * 100)}% and slope {insight.gradeTrend.slope.toFixed(2)}.
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}
