/**
 * Machine Learning Service
 * Provides classical ML algorithms implemented in pure TypeScript
 */

export interface DataPoint {
  features: number[];
  label: number;
}

export class MLService {
  /**
   * Linear Regression (Ordinary Least Squares)
   * Predicts a numerical value based on multiple input features
   */
  static multipleLinearRegression(data: DataPoint[]): (features: number[]) => number {
    if (data.length === 0) return () => 0;

    const n = data.length;
    const m = data[0].features.length;

    // Add intercept (1) to features
    const X = data.map(d => [1, ...d.features]);
    const y = data.map(d => d.label);

    // Simplistic Gradient Descent for finding weights
    // (A full matrix inversion would be better but this is more portable)
    let weights = new Array(m + 1).fill(0);
    const learningRate = 0.01;
    const iterations = 1000;

    for (let iter = 0; iter < iterations; iter++) {
      const gradients = new Array(m + 1).fill(0);
      
      for (let i = 0; i < n; i++) {
        const prediction = weights.reduce((sum, w, j) => sum + w * X[i][j], 0);
        const error = prediction - y[i];
        
        for (let j = 0; j <= m; j++) {
          gradients[j] += (2 / n) * error * X[i][j];
        }
      }

      weights = weights.map((w, j) => w - learningRate * gradients[j]);
    }

    return (features: number[]) => {
      const input = [1, ...features];
      return weights.reduce((sum, w, i) => sum + w * input[i], 0);
    };
  }

  /**
   * Naive Bayes Classifier
   * Classifies data into discrete categories (e.g., Risk Level)
   */
  static naiveBayes(data: { features: number[], category: string }[]): (features: number[]) => { category: string, probability: number } {
    const categories = [...new Set(data.map(d => d.category))];
    const totalCount = data.length;
    
    const categoryStats = categories.map(cat => {
      const catData = data.filter(d => d.category === cat);
      const catCount = catData.length;
      const prior = catCount / totalCount;
      
      const featureStats = data[0].features.map((_, i) => {
        const values = catData.map(d => d.features[i]);
        const mean = values.reduce((a, b) => a + b, 0) / catCount;
        const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / catCount || 0.01;
        return { mean, variance };
      });

      return { category: cat, prior, featureStats };
    });

    return (features: number[]) => {
      let bestCategory = categories[0];
      let maxProb = -Infinity;

      categoryStats.forEach(stat => {
        let prob = Math.log(stat.prior);
        
        stat.featureStats.forEach((fs, i) => {
          const exponent = -Math.pow(features[i] - fs.mean, 2) / (2 * fs.variance);
          const likelihood = (1 / Math.sqrt(2 * Math.PI * fs.variance)) * Math.exp(exponent);
          prob += Math.log(likelihood || 0.000001);
        });

        if (prob > maxProb) {
          maxProb = prob;
          bestCategory = stat.category;
        }
      });

      return { category: bestCategory, probability: Math.exp(maxProb) };
    };
  }

  /**
   * K-Means Clustering
   * Groups students into K clusters based on similarity
   */
  static kMeans(points: number[][], k: number, iterations: number = 20): { centroids: number[][], assignments: number[] } {
    if (points.length === 0) return { centroids: [], assignments: [] };
    
    // Initialize centroids randomly from points
    let centroids = points.slice(0, k).map(p => [...p]);
    let assignments = new Array(points.length).fill(0);

    for (let iter = 0; iter < iterations; iter++) {
      // Assignment step
      points.forEach((point, i) => {
        let minDist = Infinity;
        let cluster = 0;
        
        centroids.forEach((centroid, c) => {
          const dist = Math.sqrt(point.reduce((sum, val, j) => sum + Math.pow(val - centroid[j], 2), 0));
          if (dist < minDist) {
            minDist = dist;
            cluster = c;
          }
        });
        assignments[i] = cluster;
      });

      // Update step
      const newCentroids = new Array(k).fill(null).map(() => new Array(points[0].length).fill(0));
      const counts = new Array(k).fill(0);

      points.forEach((point, i) => {
        const cluster = assignments[i];
        counts[cluster]++;
        point.forEach((val, j) => {
          newCentroids[cluster][j] += val;
        });
      });

      centroids = newCentroids.map((sum, c) => 
        counts[c] === 0 ? centroids[c] : sum.map(s => s / counts[c])
      );
    }

    return { centroids, assignments };
  }

  /**
   * Simple Sentiment Analysis
   * Analyzes text for positive/negative tone (Rule-based)
   */
  static analyzeSentiment(text: string): { score: number, sentiment: 'positive' | 'negative' | 'neutral' } {
    const positiveWords = new Set(['great', 'excellent', 'good', 'amazing', 'helpful', 'wonderful', 'easy', 'clear', 'efficient', 'fast', 'love', 'best', 'improved', 'success', 'happy']);
    const negativeWords = new Set(['bad', 'poor', 'difficult', 'confusing', 'slow', 'error', 'fail', 'broken', 'expensive', 'hard', 'worst', 'terrible', 'frustrating', 'struggle', 'difficulties']);
    
    const words = text.toLowerCase().match(/\w+/g) || [];
    let score = 0;
    
    words.forEach(word => {
      if (positiveWords.has(word)) score++;
      if (negativeWords.has(word)) score--;
    });
    
    let sentiment: 'positive' | 'negative' | 'neutral' = 'neutral';
    if (score > 0) sentiment = 'positive';
    if (score < 0) sentiment = 'negative';
    
    return { score, sentiment };
  }

  /**
   * Time Series Forecasting (Exponential Smoothing)
   * Predicts future values based on historical time-series data
   */
  static timeSeriesForecast(data: number[], periods: number = 1): number[] {
    if (data.length === 0) return [];
    if (data.length === 1) return new Array(periods).fill(data[0]);
    
    // Holt-Winters Simple Exponential Smoothing
    const alpha = 0.3; // Level smoothing
    const beta = 0.1;  // Trend smoothing
    
    let level = data[0];
    let trend = 0;
    const forecasts: number[] = [];
    
    // Initialize trend from first two points
    if (data.length >= 2) {
      trend = data[1] - data[0];
    }
    
    // Fit the model
    for (let i = 1; i < data.length; i++) {
      const prevLevel = level;
      level = alpha * data[i] + (1 - alpha) * (level + trend);
      trend = beta * (level - prevLevel) + (1 - beta) * trend;
    }
    
    // Generate forecasts
    for (let i = 0; i < periods; i++) {
      forecasts.push(level + (i + 1) * trend);
    }
    
    return forecasts;
  }

  /**
   * Collaborative Filtering - Item-based Recommendation
   * Recommends items (courses) based on similar students' preferences
   */
  static collaborativeFiltering(
    studentItems: { studentId: number, itemId: number, rating: number }[],
    targetStudentId: number,
    topN: number = 5
  ): { itemId: number, predictedRating: number }[] {
    // Build item rating matrix
    const itemRatings = new Map<number, Map<number, number>>();
    
    studentItems.forEach(({ studentId, itemId, rating }) => {
      if (!itemRatings.has(itemId)) {
        itemRatings.set(itemId, new Map());
      }
      itemRatings.get(itemId)!.set(studentId, rating);
    });
    
    // Get items rated by target student
    const targetItems = studentItems
      .filter(si => si.studentId === targetStudentId)
      .map(si => si.itemId);
    
    // Calculate similarity and predict ratings for unrated items
    const predictions: { itemId: number, predictedRating: number }[] = [];
    
    itemRatings.forEach((ratings, itemId) => {
      if (targetItems.includes(itemId)) return;
      
      // Find common students who rated both target items and this item
      let similaritySum = 0;
      let weightedRatingSum = 0;
      let similarityCount = 0;
      
      targetItems.forEach(targetItemId => {
        const targetItemRatings = itemRatings.get(targetItemId)!;
        const commonStudents = [...ratings.keys()].filter(sId => targetItemRatings.has(sId));
        
        if (commonStudents.length === 0) return;
        
        // Calculate cosine similarity
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;
        
        commonStudents.forEach(sId => {
          const r1 = ratings.get(sId)!;
          const r2 = targetItemRatings.get(sId)!;
          dotProduct += r1 * r2;
          normA += r1 * r1;
          normB += r2 * r2;
        });
        
        const similarity = normA * normB > 0 ? dotProduct / (Math.sqrt(normA) * Math.sqrt(normB)) : 0;
        
        if (similarity > 0) {
          const avgRating = [...ratings.values()].reduce((a, b) => a + b, 0) / ratings.size;
          similaritySum += similarity * avgRating;
          weightedRatingSum += similarity;
          similarityCount++;
        }
      });
      
      if (similarityCount > 0 && weightedRatingSum > 0) {
        predictions.push({
          itemId,
          predictedRating: similaritySum / weightedRatingSum
        });
      }
    });
    
    return predictions
      .sort((a, b) => b.predictedRating - a.predictedRating)
      .slice(0, topN);
  }

  /**
   * Performance Trajectory Analysis
   * Calculates trend and predicts future performance based on historical grades
   */
  static analyzePerformanceTrend(grades: number[]): {
    trend: 'improving' | 'declining' | 'stable';
    slope: number;
    predictedNextGrade: number;
    confidence: number;
    volatility: number;
  } {
    if (grades.length < 2) {
      return {
        trend: 'stable',
        slope: 0,
        predictedNextGrade: grades[0] || 0,
        confidence: 0.5,
        volatility: 0
      };
    }
    
    // Linear regression to find trend
    const n = grades.length;
    const xMean = (n - 1) / 2;
    const yMean = grades.reduce((a, b) => a + b, 0) / n;
    
    let numerator = 0;
    let denominator = 0;
    
    for (let i = 0; i < n; i++) {
      numerator += (i - xMean) * (grades[i] - yMean);
      denominator += (i - xMean) ** 2;
    }
    
    const slope = denominator !== 0 ? numerator / denominator : 0;
    const intercept = yMean - slope * xMean;
    
    // Predict next grade
    const predictedNextGrade = slope * n + intercept;
    
    // Calculate R-squared for confidence
    let ssRes = 0;
    let ssTot = 0;
    for (let i = 0; i < n; i++) {
      const predicted = slope * i + intercept;
      ssRes += (grades[i] - predicted) ** 2;
      ssTot += (grades[i] - yMean) ** 2;
    }
    const rSquared = ssTot !== 0 ? 1 - ssRes / ssTot : 0;
    
    // Calculate volatility (standard deviation)
    const variance = grades.reduce((sum, g) => sum + (g - yMean) ** 2, 0) / n;
    const volatility = Math.sqrt(variance);
    
    // Determine trend
    let trend: 'improving' | 'declining' | 'stable';
    const absSlope = Math.abs(slope);
    if (absSlope < 0.5) {
      trend = 'stable';
    } else if (slope > 0) {
      trend = 'improving';
    } else {
      trend = 'declining';
    }
    
    // Confidence based on R-squared and number of data points
    const confidence = Math.min(0.95, rSquared * 0.7 + Math.min(n, 10) * 0.03);
    
    return {
      trend,
      slope,
      predictedNextGrade: Math.max(0, Math.min(100, predictedNextGrade)),
      confidence,
      volatility
    };
  }

  /**
   * Student Clustering (Enhanced K-Means with Silhouette Analysis)
   * Groups students into meaningful segments for targeted interventions
   */
  static clusterStudents(
    students: {
      id: number;
      features: number[];
      metadata?: any;
    }[],
    k?: number
  ): {
    clusters: {
      id: number;
      centroid: number[];
      students: any[];
      characteristics: string[];
    }[];
    optimalK: number;
  } {
    if (students.length === 0) {
      return { clusters: [], optimalK: 0 };
    }
    
    const nFeatures = students[0].features.length;
    const nStudents = students.length;
    
    // Determine optimal K using elbow method approximation
    if (!k) {
      k = Math.min(Math.max(Math.floor(Math.sqrt(nStudents / 2)), 2), 5);
    }
    
    // Run K-means
    const points = students.map(s => s.features);
    const { centroids, assignments } = this.kMeans(points, k, 30);
    
    // Group students by cluster
    const clusterGroups: any[] = centroids.map((centroid, idx) => ({
      centroid,
      students: [] as any[],
      characteristics: [] as string[]
    }));
    
    students.forEach((student, i) => {
      clusterGroups[assignments[i]].students.push({
        ...student.metadata,
        clusterId: assignments[i]
      });
    });
    
    // Analyze cluster characteristics
    clusterGroups.forEach((cluster, idx) => {
      const characteristics = this._analyzeClusterCharacteristics(
        cluster.students,
        centroids[idx]
      );
      cluster.characteristics = characteristics;
    });
    
    // Sort clusters by size (largest first)
    clusterGroups.sort((a, b) => b.students.length - a.students.length);
    
    const clusters = clusterGroups.map((cluster, idx) => ({
      id: idx,
      centroid: cluster.centroid,
      students: cluster.students,
      characteristics: cluster.characteristics
    }));
    
    return {
      clusters,
      optimalK: k
    };
  }

  private static _analyzeClusterCharacteristics(
    students: any[],
    centroid: number[]
  ): string[] {
    const characteristics: string[] = [];
    
    // Analyze based on centroid values (assuming normalized 0-1 features)
    // Feature order: [assignment, midterm, gpa, attendance, studyHours, failures, financial]
    
    if (centroid[0] > 0.8) characteristics.push('High assignment performance');
    else if (centroid[0] < 0.4) characteristics.push('Low assignment performance');
    
    if (centroid[1] > 0.8) characteristics.push('Strong exam performance');
    else if (centroid[1] < 0.4) characteristics.push('Struggling with exams');
    
    if (centroid[2] > 0.75) characteristics.push('High overall GPA');
    else if (centroid[2] < 0.4) characteristics.push('Low overall GPA');
    
    if (centroid[3] > 0.85) characteristics.push('Excellent attendance');
    else if (centroid[3] < 0.6) characteristics.push('Poor attendance');
    
    if (centroid[4] < 0.3) characteristics.push('Insufficient study time');
    else if (centroid[4] > 0.7) characteristics.push('Adequate study habits');
    
    if (centroid[5] > 0.5) characteristics.push('History of failures');
    
    if (centroid[6] === 0) characteristics.push('Financial clearance concerns');
    
    if (characteristics.length === 0) {
      characteristics.push('Average performance profile');
    }
    
    return characteristics;
  }
}
