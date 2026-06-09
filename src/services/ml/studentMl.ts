export interface StudentPerformanceInput {
  name?: string;
  gpa?: number;
  attendanceRate?: number;
  assignmentGrades?: number[];
  assignmentGrade?: number;
  midtermGrade?: number;
  studyHours?: number;
  previousFailures?: number;
  financialClearance?: boolean;
}

export interface EnrollmentTrainingRow {
  assignment_grade?: number | null;
  midterm_grade?: number | null;
  final_grade?: number | null;
  points?: number | null;
  grade?: string | null;
}

export interface GradePredictionResult {
  predictedGrade: 'A' | 'B' | 'C' | 'D' | 'F';
  predictedScore: number;
  confidence: number;
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  riskFactors: string[];
  recommendations: string[];
  model: {
    sampleCount: number;
    trainedAt: string | null;
  };
}

interface RegressionWeights {
  bias: number;
  assignment: number;
  midterm: number;
  gpa: number;
  attendance: number;
  studyHours: number;
  previousFailures: number;
  financialClearance: number;
}

interface NormalizedSample {
  features: number[];
  target: number;
}

const DEFAULT_WEIGHTS: RegressionWeights = {
  bias: 0.05,
  assignment: 0.42,
  midterm: 0.48,
  gpa: 0.06,
  attendance: 0.04,
  studyHours: 0.03,
  previousFailures: -0.05,
  financialClearance: 0.02
};

export class StudentMLService {
  private weights: RegressionWeights = { ...DEFAULT_WEIGHTS };
  private sampleCount = 0;
  private trainedAt: string | null = null;

  trainFromEnrollments(rows: EnrollmentTrainingRow[]): { sampleCount: number; rmse: number } {
    const samples = rows
      .map((row) => this.toSample(row))
      .filter((sample): sample is NormalizedSample => sample !== null);

    if (samples.length === 0) {
      this.sampleCount = 0;
      this.trainedAt = null;
      this.weights = { ...DEFAULT_WEIGHTS };
      return { sampleCount: 0, rmse: 0 };
    }

    let weights = { ...DEFAULT_WEIGHTS };
    const learningRate = 0.15;
    const epochs = 180;

    for (let epoch = 0; epoch < epochs; epoch += 1) {
      const gradients = {
        bias: 0,
        assignment: 0,
        midterm: 0,
        gpa: 0,
        attendance: 0,
        studyHours: 0,
        previousFailures: 0,
        financialClearance: 0
      };

      for (const sample of samples) {
        const prediction = this.predictNormalizedScore(sample.features, weights);
        const error = prediction - sample.target;

        gradients.bias += error;
        gradients.assignment += error * sample.features[0];
        gradients.midterm += error * sample.features[1];
        gradients.gpa += error * sample.features[2];
        gradients.attendance += error * sample.features[3];
        gradients.studyHours += error * sample.features[4];
        gradients.previousFailures += error * sample.features[5];
        gradients.financialClearance += error * sample.features[6];
      }

      const scale = learningRate / samples.length;
      weights = {
        bias: weights.bias - scale * gradients.bias,
        assignment: weights.assignment - scale * gradients.assignment,
        midterm: weights.midterm - scale * gradients.midterm,
        gpa: weights.gpa - scale * gradients.gpa,
        attendance: weights.attendance - scale * gradients.attendance,
        studyHours: weights.studyHours - scale * gradients.studyHours,
        previousFailures: weights.previousFailures - scale * gradients.previousFailures,
        financialClearance: weights.financialClearance - scale * gradients.financialClearance
      };
    }

    this.weights = weights;
    this.sampleCount = samples.length;
    this.trainedAt = new Date().toISOString();

    const rmse = Math.sqrt(
      samples.reduce((sum, sample) => {
        const prediction = this.predictNormalizedScore(sample.features, weights);
        return sum + Math.pow(prediction - sample.target, 2);
      }, 0) / samples.length
    );

    return { sampleCount: samples.length, rmse };
  }

  predictGrade(input: StudentPerformanceInput): GradePredictionResult {
    const features = this.buildFeatures(input);
    const baseline = this.calculateBaselineScore(input);
    const trainedScore = this.predictNormalizedScore(features, this.weights) * 100;
    const trust = this.getModelTrust();
    const predictedScore = this.clamp((trainedScore * trust) + (baseline * (1 - trust)), 0, 100);
    const predictedGrade = this.scoreToLetter(predictedScore);
    const riskFactors = this.getRiskFactors(input, predictedScore);
    const recommendations = this.getRecommendations(riskFactors, input);
    const riskScore = this.calculateRiskScore(input, predictedScore);
    const confidence = this.calculateConfidence(predictedScore, riskFactors.length, trust);

    return {
      predictedGrade,
      predictedScore: Math.round(predictedScore),
      confidence,
      riskScore,
      riskLevel: riskScore >= 75 ? 'HIGH' : riskScore >= 45 ? 'MEDIUM' : 'LOW',
      riskFactors,
      recommendations,
      model: {
        sampleCount: this.sampleCount,
        trainedAt: this.trainedAt
      }
    };
  }

  getModelSummary() {
    return {
      sampleCount: this.sampleCount,
      trainedAt: this.trainedAt,
      weights: { ...this.weights }
    };
  }

  private toSample(row: EnrollmentTrainingRow): NormalizedSample | null {
    const assignment = this.toNumber(row.assignment_grade);
    const midterm = this.toNumber(row.midterm_grade);
    const target = this.toNumber(row.points ?? row.final_grade);

    if (assignment === null || midterm === null || target === null) {
      return null;
    }

    return {
      features: [
        assignment / 100,
        midterm / 100,
        0,
        0,
        0,
        0,
        0
      ],
      target: target / 100
    };
  }

  private buildFeatures(input: StudentPerformanceInput): number[] {
    const assignmentGrade = this.average(input.assignmentGrades) ?? this.toNumber(input.assignmentGrade) ?? 0;
    const midtermGrade = this.clamp(input.midtermGrade ?? 0, 0, 100);
    const gpaFeature = this.clamp((input.gpa ?? 0) / 4, 0, 1);
    const attendanceFeature = this.clamp((input.attendanceRate ?? 85) / 100, 0, 1);
    const studyHoursFeature = this.clamp((input.studyHours ?? 10) / 20, 0, 1);
    const failuresFeature = this.clamp((input.previousFailures ?? 0) / 5, 0, 1);
    const financialFeature = input.financialClearance === false ? 0 : 1;

    return [
      assignmentGrade / 100,
      midtermGrade / 100,
      gpaFeature,
      attendanceFeature,
      studyHoursFeature,
      failuresFeature,
      financialFeature
    ];
  }

  private calculateBaselineScore(input: StudentPerformanceInput): number {
    const assignmentAvg = this.average(input.assignmentGrades) ?? this.toNumber(input.assignmentGrade) ?? 0;
    const midterm = input.midtermGrade ?? 0;
    const gpaComponent = this.clamp(((input.gpa ?? 0) / 4) * 100, 0, 100) * 0.08;
    const attendanceComponent = this.clamp(input.attendanceRate ?? 85, 0, 100) * 0.12;
    const studyComponent = this.clamp((input.studyHours ?? 10) * 4, 0, 100) * 0.04;
    const failurePenalty = (input.previousFailures ?? 0) * 6;
    const financialPenalty = input.financialClearance === false ? 8 : 0;

    return this.clamp(
      (assignmentAvg * 0.36) +
      (midterm * 0.44) +
      gpaComponent +
      attendanceComponent +
      studyComponent -
      failurePenalty -
      financialPenalty,
      0,
      100
    );
  }

  private predictNormalizedScore(features: number[], weights: RegressionWeights): number {
    const rawScore =
      weights.bias +
      (features[0] * weights.assignment) +
      (features[1] * weights.midterm) +
      (features[2] * weights.gpa) +
      (features[3] * weights.attendance) +
      (features[4] * weights.studyHours) +
      (features[5] * weights.previousFailures) +
      (features[6] * weights.financialClearance);

    return this.clamp(rawScore, 0, 1);
  }

  private calculateRiskScore(input: StudentPerformanceInput, predictedScore: number): number {
    let score = 100 - predictedScore;

    if ((input.attendanceRate ?? 100) < 75) score += 14;
    else if ((input.attendanceRate ?? 100) < 85) score += 7;

    if ((input.gpa ?? 4) < 2.5) score += 10;
    if ((input.studyHours ?? 10) < 8) score += 8;
    if ((input.previousFailures ?? 0) > 0) score += Math.min((input.previousFailures ?? 0) * 7, 21);
    if (input.financialClearance === false) score += 8;

    return Math.round(this.clamp(score, 0, 100));
  }

  private getRiskFactors(input: StudentPerformanceInput, predictedScore: number): string[] {
    const riskFactors: string[] = [];

    if ((input.attendanceRate ?? 100) < 75) riskFactors.push('Attendance below 75%');
    if ((input.gpa ?? 4) < 2.5) riskFactors.push('GPA below 2.5');
    if ((input.studyHours ?? 10) < 8) riskFactors.push('Study time below 8 hours/week');
    if ((input.previousFailures ?? 0) > 0) riskFactors.push('Previous course failures');
    if (predictedScore < 60) riskFactors.push('Predicted score below passing threshold');
    if (input.financialClearance === false) riskFactors.push('Financial clearance not confirmed');

    return riskFactors;
  }

  private getRecommendations(riskFactors: string[], input: StudentPerformanceInput): string[] {
    const recommendations = new Set<string>();

    if (riskFactors.includes('Attendance below 75%')) {
      recommendations.add('Create a weekly attendance recovery plan');
    }

    if (riskFactors.includes('GPA below 2.5')) {
      recommendations.add('Schedule an academic advising session');
    }

    if (riskFactors.includes('Study time below 8 hours/week')) {
      recommendations.add('Increase study time to at least 10 hours per week');
    }

    if (riskFactors.includes('Previous course failures')) {
      recommendations.add('Assign a mentor or tutoring support');
    }

    if (riskFactors.includes('Financial clearance not confirmed')) {
      recommendations.add('Resolve fees or payment plan issues early');
    }

    if (input.midtermGrade !== undefined && input.midtermGrade < 70) {
      recommendations.add('Review midterm mistakes before the final exam');
    }

    if (recommendations.size === 0) {
      recommendations.add('Maintain current study habits and monitor progress');
    }

    return [...recommendations];
  }

  private calculateConfidence(predictedScore: number, riskFactorCount: number, trust: number): number {
    const distanceFromThreshold = Math.min(
      Math.abs(predictedScore - 50),
      Math.abs(predictedScore - 65),
      Math.abs(predictedScore - 75),
      Math.abs(predictedScore - 85)
    );

    const confidence = 0.58 + (trust * 0.22) + Math.min(distanceFromThreshold / 200, 0.12) - (riskFactorCount * 0.03);
    return Math.round(this.clamp(confidence, 0.45, 0.96) * 100) / 100;
  }

  private getModelTrust(): number {
    if (this.sampleCount >= 1000) return 0.85;
    if (this.sampleCount >= 300) return 0.78;
    if (this.sampleCount >= 100) return 0.7;
    if (this.sampleCount >= 30) return 0.62;
    return 0.5;
  }

  private scoreToLetter(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
    if (score >= 85) return 'A';
    if (score >= 75) return 'B';
    if (score >= 65) return 'C';
    if (score >= 50) return 'D';
    return 'F';
  }

  private average(values?: number[]): number | null {
    if (!values || values.length === 0) return null;
    const cleanValues = values.filter((value) => Number.isFinite(value));
    if (cleanValues.length === 0) return null;
    return cleanValues.reduce((sum, value) => sum + value, 0) / cleanValues.length;
  }

  private toNumber(value: number | string | null | undefined): number | null {
    if (value === null || value === undefined || value === '') return null;
    const numeric = Number(value);
    return Number.isFinite(numeric) ? this.clamp(numeric, 0, 100) : null;
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
  }
}
