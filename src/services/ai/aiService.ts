import { GoogleGenAI } from "@google/genai";
import { EnrollmentTrainingRow, StudentMLService } from "../ml/studentMl.js";
import { MLService } from "./mlService.js";

interface StudentData {
  name: string;
  gpa: number;
  attendanceRate: number;
  assignmentGrades: number[];
  midtermGrade: number;
  studyHours?: number;
  previousFailures?: number;
}

interface GradePrediction {
  predictedGrade: string;
  confidence: number;
  riskFactors: string[];
  recommendations: string[];
  predictedScore?: number;
  riskScore?: number;
  riskLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
  model?: {
    sampleCount: number;
    trainedAt: string | null;
  };
}

interface ReportComment {
  comment: string;
  strengths: string[];
  areasForImprovement: string[];
}

export class AIService {
  private ai: GoogleGenAI;
  private apiKey: string;
  private mlModel: StudentMLService;

  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY || "";
    this.ai = new GoogleGenAI({ apiKey: this.apiKey });
    this.mlModel = new StudentMLService();
  }

  bootstrapMlModel(rows: EnrollmentTrainingRow[]) {
    this.mlModel.trainFromEnrollments(rows);
  }

  getMlModelSummary() {
    return this.mlModel.getModelSummary();
  }

  /**
   * Predict student's final grade based on current performance
   */
  async predictGrade(studentData: StudentData): Promise<GradePrediction> {
    const mlPrediction = this.mlModel.predictGrade(studentData);
    return {
      predictedGrade: mlPrediction.predictedGrade,
      confidence: mlPrediction.confidence,
      riskFactors: mlPrediction.riskFactors,
      recommendations: mlPrediction.recommendations,
      predictedScore: mlPrediction.predictedScore,
      riskScore: mlPrediction.riskScore,
      riskLevel: mlPrediction.riskLevel,
      model: mlPrediction.model
    };
  }

  /**
   * Fallback prediction without AI
   */
  private calculateBasicPrediction(studentData: StudentData): GradePrediction {
    const assignmentAvg = studentData.assignmentGrades.length > 0
      ? studentData.assignmentGrades.reduce((a, b) => a + b, 0) / studentData.assignmentGrades.length
      : 0;
    const weightedScore = (assignmentAvg * 0.2) + (studentData.midtermGrade * 0.3) + (studentData.attendanceRate * 0.1);

    let predictedGrade = 'F';
    if (weightedScore >= 90) predictedGrade = 'A';
    else if (weightedScore >= 80) predictedGrade = 'B';
    else if (weightedScore >= 70) predictedGrade = 'C';
    else if (weightedScore >= 60) predictedGrade = 'D';

    const riskFactors: string[] = [];
    const recommendations: string[] = [];

    if (studentData.attendanceRate < 75) {
      riskFactors.push("Low attendance rate");
      recommendations.push("Improve class attendance to at least 85%");
    }

    if (assignmentAvg < 70) {
      riskFactors.push("Below average assignment performance");
      recommendations.push("Seek tutoring or study group support");
    }

    if (studentData.previousFailures && studentData.previousFailures > 0) {
      riskFactors.push("History of course failures");
      recommendations.push("Meet with academic advisor for study strategies");
    }

    if (studentData.gpa < 2.5) {
      riskFactors.push("Low overall GPA");
      recommendations.push("Consider reducing course load next semester");
    }

    return {
      predictedGrade,
      confidence: 0.7,
      riskFactors,
      recommendations,
      predictedScore: Math.round(weightedScore),
      riskScore: Math.max(0, 100 - Math.round(weightedScore)),
      riskLevel: weightedScore >= 75 ? 'LOW' : weightedScore >= 55 ? 'MEDIUM' : 'HIGH',
      model: this.mlModel.getModelSummary()
    };
  }

  /**
   * Generate personalized report card comments
   */
  async generateReportComment(studentData: {
    name: string;
    subject: string;
    grade: string;
    strengths: string[];
    weaknesses: string[];
    attendanceRate: number;
    participationLevel: 'high' | 'medium' | 'low';
  }): Promise<ReportComment> {
    const prompt = `
      Write a personalized report card comment for a student:

      Student Name: ${studentData.name}
      Subject: ${studentData.subject}
      Final Grade: ${studentData.grade}
      Strengths: ${studentData.strengths.join(', ')}
      Areas for Improvement: ${studentData.weaknesses.join(', ')}
      Attendance: ${studentData.attendanceRate}%
      Class Participation: ${studentData.participationLevel}

      Provide a response in this exact JSON format:
      {
        "comment": "A warm, professional 3-4 sentence comment",
        "strengths": ["strength1", "strength2"],
        "areasForImprovement": ["improvement1", "improvement2"]
      }

      Make the comment encouraging but honest. Start with a positive observation,
      mention areas of growth, and end with an encouraging note.
    `;

    try {
      const result = await this.ai.models.generateContent({
        model: "gemini-2.0-flash-exp",
        contents: prompt,
      });

      const responseText = result.text || "";
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);

      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }

      // Fallback
      return this.generateBasicComment(studentData);
    } catch (error) {
      console.error("AI report comment generation failed:", error);
      return this.generateBasicComment(studentData);
    }
  }

  /**
   * Fallback comment generation without AI
   */
  private generateBasicComment(studentData: any): ReportComment {
    const comment = `${studentData.name} has achieved a grade of ${studentData.grade} in ${studentData.subject}. ` +
      `${studentData.strengths.length > 0 ? `They have demonstrated strong skills in ${studentData.strengths.join(' and ')}. ` : ''}` +
      `${studentData.weaknesses.length > 0 ? `Focus areas for improvement include ${studentData.weaknesses.join(' and ')}. ` : ''}` +
      `${studentData.attendanceRate >= 90 ? 'Their excellent attendance has contributed to their success. ' : ''}` +
      `We look forward to seeing their continued growth.`;

    return {
      comment,
      strengths: studentData.strengths,
      areasForImprovement: studentData.weaknesses
    };
  }

  /**
   * Analyze performance trends for a student
   */
  async analyzePerformanceTrend(studentId: number, historicalGrades: number[]): Promise<{
    trend: 'improving' | 'declining' | 'stable';
    predictedNextGrade: number;
    confidence: number;
    volatility: number;
    recommendations: string[];
  }> {
    const trend = MLService.analyzePerformanceTrend(historicalGrades);
    
    const recommendations: string[] = [];
    if (trend.trend === 'declining') {
      recommendations.push('Schedule immediate intervention meeting');
      recommendations.push('Consider pairing with peer tutor');
      recommendations.push('Review study strategies with academic advisor');
    } else if (trend.trend === 'stable' && trend.predictedNextGrade < 70) {
      recommendations.push('Enroll in supplemental instruction program');
      recommendations.push('Increase study time by 2-3 hours per week');
    } else if (trend.trend === 'improving') {
      recommendations.push('Continue current study practices');
      recommendations.push('Consider mentoring peers who are struggling');
    }
    
    return {
      ...trend,
      recommendations
    };
  }

  /**
   * Generate course recommendations for a student
   */
  async recommendCourses(
    studentId: number,
    completedCourses: { courseId: number; grade: number }[],
    availableCourses: { courseId: number; title: string; difficulty: number }[]
  ): Promise<{
    recommended: { courseId: number; title: string; predictedGrade: number; confidence: number }[];
    rationale: string[];
  }> {
    // Build collaborative filtering data
    const studentItems: { studentId: number; itemId: number; rating: number }[] = [];
    
    // Add current student's completed courses
    completedCourses.forEach(c => {
      studentItems.push({
        studentId,
        itemId: c.courseId,
        rating: c.grade / 20 // Normalize to 0-5 scale
      });
    });
    
    // Get recommendations
    const recommendations = MLService.collaborativeFiltering(
      studentItems,
      studentId,
      5
    );
    
    const result = recommendations
      .map(r => {
        const course = availableCourses.find(c => c.courseId === r.itemId);
        if (!course) return null;
        
        const predictedGrade = Math.min(100, Math.max(50, r.predictedRating * 20));
        const confidence = Math.min(0.95, completedCourses.length / 10 + 0.5);
        
        return {
          courseId: course.courseId,
          title: course.title,
          predictedGrade: Math.round(predictedGrade),
          confidence
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)
      .sort((a, b) => b.predictedGrade - a.predictedGrade);
    
    const rationale = result.length > 0
      ? [`Based on your performance in ${completedCourses.length} completed courses, these courses align with your strengths.`]
      : ['Insufficient course history for personalized recommendations.'];
    
    return { recommended: result, rationale };
  }

  /**
   * Forecast enrollment trends
   */
  async forecastEnrollment(historicalData: number[], periods: number = 3): Promise<{
    forecasts: number[];
    growthRate: number;
    trend: 'increasing' | 'decreasing' | 'stable';
    confidence: number;
  }> {
    const forecasts = MLService.timeSeriesForecast(historicalData, periods);
    
    // Calculate growth rate
    const firstHalf = historicalData.slice(0, Math.floor(historicalData.length / 2));
    const secondHalf = historicalData.slice(Math.floor(historicalData.length / 2));
    const avgFirst = firstHalf.reduce((a, b) => a + b, 0) / (firstHalf.length || 1);
    const avgSecond = secondHalf.reduce((a, b) => a + b, 0) / (secondHalf.length || 1);
    const growthRate = ((avgSecond - avgFirst) / avgFirst) * 100;
    
    // Determine trend
    let trend: 'increasing' | 'decreasing' | 'stable';
    if (Math.abs(growthRate) < 2) {
      trend = 'stable';
    } else if (growthRate > 0) {
      trend = 'increasing';
    } else {
      trend = 'decreasing';
    }
    
    // Calculate confidence based on data stability
    const variance = historicalData.reduce((sum, val) => sum + Math.pow(val - (avgFirst + avgSecond) / 2, 2), 0) / historicalData.length;
    const stdDev = Math.sqrt(variance);
    const mean = historicalData.reduce((a, b) => a + b, 0) / historicalData.length;
    const cv = mean !== 0 ? stdDev / mean : 1;
    const confidence = Math.max(0.5, 1 - cv);
    
    return {
      forecasts: forecasts.map(f => Math.max(0, Math.round(f))),
      growthRate: Math.round(growthRate * 100) / 100,
      trend,
      confidence: Math.round(confidence * 100) / 100
    };
  }

  /**
   * Identify at-risk students based on academic indicators
   */
  async identifyAtRiskStudents(students: any[]): Promise<any[]> {
    const atRiskStudents: any[] = [];

    for (const student of students) {
      const riskScore = this.calculateRiskScore(student);

      if (riskScore >= 50) {
        atRiskStudents.push({
          ...student,
          riskScore,
          riskLevel: riskScore >= 80 ? 'HIGH' : 'MEDIUM',
          interventions: this.suggestInterventions(student, riskScore)
        });
      }
    }

    return atRiskStudents.sort((a, b) => b.riskScore - a.riskScore);
  }

  /**
   * Cluster students for targeted interventions
   */
  async segmentStudents(students: any[]): Promise<{
    segments: {
      id: number;
      name: string;
      size: number;
      characteristics: string[];
      riskProfile: string;
      recommendedActions: string[];
      students: any[];
    }[];
  }> {
    const studentData = students.map(s => ({
      id: s.id || Math.random(),
      features: [
        (s.gpa ?? 0) / 4,
        (s.attendanceRate ?? 85) / 100,
        (s.midtermGrade ?? 70) / 100,
        (s.studyHours ?? 10) / 20,
        Math.min((s.failedCourses ?? 0) / 5, 1),
        s.financialClearance === false ? 0 : 1
      ],
      metadata: s
    }));
    
    const result = MLService.clusterStudents(studentData);
    
    const segments = result.clusters.map(cluster => {
      const avgGpa = cluster.students.reduce((sum, s) => sum + (s?.gpa || 0), 0) / (cluster.students.length || 1);
      const avgAttendance = cluster.students.reduce((sum, s) => sum + (s?.attendanceRate || 0), 0) / (cluster.students.length || 1);
      
      let name = '';
      let riskProfile = '';
      let recommendedActions: string[] = [];
      
      const hasLowGpa = avgGpa < 2.5;
      const hasLowAttendance = avgAttendance < 75;
      const hasCharacteristics = cluster.characteristics.join(' ').toLowerCase();
      
      if (hasLowGpa && hasLowAttendance) {
        name = 'High-Risk Students';
        riskProfile = 'HIGH';
        recommendedActions = [
          'Immediate academic intervention required',
          'Mandatory weekly check-ins',
          'Assign academic mentor',
          'Financial aid review'
        ];
      } else if (hasCharacteristics.includes('Low') || hasCharacteristics.includes('Poor')) {
        name = 'At-Risk Students';
        riskProfile = 'MEDIUM';
        recommendedActions = [
          'Schedule tutoring sessions',
          'Attendance improvement plan',
          'Regular progress monitoring'
        ];
      } else if (hasCharacteristics.includes('High') || hasCharacteristics.includes('Excellent')) {
        name = 'High Performers';
        riskProfile = 'LOW';
        recommendedActions = [
          'Consider advanced course placement',
          'Peer mentoring program',
          'Leadership opportunities'
        ];
      } else if (avgGpa >= 3.0) {
        name = 'Good Standing Students';
        riskProfile = 'LOW';
        recommendedActions = [
          'Maintain current support level',
          'Periodic progress checks'
        ];
      } else {
        name = 'Moderate Support Needed';
        riskProfile = 'MEDIUM';
        recommendedActions = [
          'Regular advising sessions',
          'Study skills workshop recommendation'
        ];
      }
      
      return {
        id: cluster.id,
        name,
        size: cluster.students.length,
        characteristics: cluster.characteristics,
        riskProfile,
        recommendedActions,
        students: cluster.students
      };
    });
    
    return { segments };
  }

  /**
   * Calculate risk score (0-100)
   */
  private calculateRiskScore(student: any): number {
    let score = 0;

    // Attendance factor (max 30 points)
    if (student.attendanceRate < 75) score += 30;
    else if (student.attendanceRate < 85) score += 15;

    // GPA factor (max 25 points)
    if (student.gpa < 2.0) score += 25;
    else if (student.gpa < 2.5) score += 12;

    // Grade factor (max 25 points)
    if (student.recentGrades?.some((g: string) => g === 'F')) score += 25;
    else if (student.recentGrades?.some((g: string) => g === 'D')) score += 12;

    // Financial factor (max 20 points)
    if (!student.financialClearance) score += 20;

    return Math.min(score, 100);
  }

  /**
   * Suggest interventions based on risk factors
   */
  private suggestInterventions(student: any, riskScore: number): string[] {
    const interventions: string[] = [];

    if (student.attendanceRate < 75) {
      interventions.push("Schedule attendance counseling session");
      interventions.push("Assign academic mentor for daily check-ins");
    }

    if (student.gpa < 2.5) {
      interventions.push("Refer to tutoring center");
      interventions.push("Consider course load reduction");
    }

    if (!student.financialClearance) {
      interventions.push("Connect with financial aid office");
      interventions.push("Explore payment plan options");
    }

    if (riskScore >= 80) {
      interventions.push("Immediate academic advisor intervention required");
      interventions.push("Schedule parent/guardian meeting");
    }

    return interventions;
  }

  /**
   * Chatbot response for student queries
   */
  async chatbotResponse(query: string, context?: {
    role?: string;
    studentInfo?: any;
    faqDatabase?: any[];
  }): Promise<string> {
    const prompt = `
      You are a helpful assistant for Dreamland College Management System.

      User Query: ${query}
      User Role: ${context?.role || 'student'}

      Provide helpful, accurate information about:
      - Checking grades and transcripts
      - Course registration process
      - Payment and fees
      - Attendance policies
      - Academic calendar and deadlines
      - Contact information for departments

      Keep responses concise (2-4 sentences), friendly, and professional.
      If you don't know the answer, suggest contacting the registrar office.
    `;

    try {
      const result = await this.ai.models.generateContent({
        model: "gemini-2.0-flash-exp",
        contents: prompt,
      });

      return result.text || "I'm unable to process your request. Please contact the registrar office for assistance.";
    } catch (error) {
      console.error("AI chatbot failed:", error);
      return "I'm experiencing technical difficulties. Please contact the registrar office at support@dreamland.edu for assistance.";
    }
  }

  /**
   * Generate study tips based on learning patterns
   */
  async generateStudyTips(studentData: {
    learningStyle?: 'visual' | 'auditory' | 'kinesthetic';
    weakSubjects: string[];
    availableHours: number;
  }): Promise<string[]> {
    const prompt = `
      Generate personalized study tips for a student:

      Learning Style: ${studentData.learningStyle || 'not specified'}
      Challenging Subjects: ${studentData.weakSubjects.join(', ')}
      Available Study Hours per Week: ${studentData.availableHours}

      Provide 5-7 specific, actionable study tips tailored to their learning style and challenges.
      Return as a JSON array of strings.
    `;

    try {
      const result = await this.ai.models.generateContent({
        model: "gemini-2.0-flash-exp",
        contents: prompt,
      });

      const responseText = result.text || "";
      const jsonMatch = responseText.match(/\[[\s\S]*\]/);

      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }

      return this.getGenericStudyTips();
    } catch (error) {
      console.error("AI study tips failed:", error);
      return this.getGenericStudyTips();
    }
  }

  private getGenericStudyTips(): string[] {
    return [
      "Create a consistent study schedule and stick to it",
      "Break study sessions into 25-30 minute focused blocks (Pomodoro technique)",
      "Review lecture notes within 24 hours of class",
      "Form or join a study group for collaborative learning",
      "Practice active recall instead of passive re-reading",
      "Use flashcards for memorization-heavy subjects",
      "Teach concepts to others to reinforce understanding"
    ];
  }
}
