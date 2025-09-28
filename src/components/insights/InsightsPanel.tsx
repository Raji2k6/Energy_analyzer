import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, TrendingUp, AlertTriangle, Lightbulb, Zap, IndianRupee } from 'lucide-react';
import { BillWithDetails } from '../../hooks/useBills';

interface InsightsPanelProps {
  bills: BillWithDetails[];
}

interface AIInsight {
  forecast?: {
    nextMonthConsumption: number;
    confidence: number;
    costEstimate: number;
  };
  anomalies: {
    isAnomaly: boolean;
    message?: string;
    severity: 'low' | 'medium' | 'high';
  }[];
  recommendations: string[];
  trends: {
    consumptionTrend: 'increasing' | 'decreasing' | 'stable';
    seasonalPattern?: string;
    efficiency: number;
  };
}

export function InsightsPanel({ bills }: InsightsPanelProps) {
  const [insights, setInsights] = useState<AIInsight | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (bills.length > 0) {
      generateInsights();
    }
  }, [bills]);

  const generateInsights = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-insights`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ bills }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        setInsights(data);
      } else {
        // Fallback to local calculations
        setInsights(generateLocalInsights());
      }
    } catch (error) {
      console.error('Error generating insights:', error);
      // Fallback to local calculations
      setInsights(generateLocalInsights());
    } finally {
      setLoading(false);
    }
  };

  const generateLocalInsights = (): AIInsight => {
    const sortedBills = [...bills].sort((a, b) => 
      new Date(a.billing_period_start).getTime() - new Date(b.billing_period_start).getTime()
    );

    // Basic trend analysis
    let consumptionTrend: 'increasing' | 'decreasing' | 'stable' = 'stable';
    if (sortedBills.length >= 2) {
      const recent = sortedBills.slice(-3).map(b => b.energy_consumption_kwh);
      const older = sortedBills.slice(-6, -3).map(b => b.energy_consumption_kwh);
      
      if (recent.length > 0 && older.length > 0) {
        const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
        const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
        
        if (recentAvg > olderAvg * 1.1) consumptionTrend = 'increasing';
        else if (recentAvg < olderAvg * 0.9) consumptionTrend = 'decreasing';
      }
    }

    // Simple anomaly detection
    const consumptions = bills.map(b => b.energy_consumption_kwh);
    const mean = consumptions.reduce((a, b) => a + b, 0) / consumptions.length;
    const std = Math.sqrt(consumptions.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / consumptions.length);
    
    const anomalies = bills
      .filter(bill => Math.abs(bill.energy_consumption_kwh - mean) > 2 * std)
      .map(bill => ({
        isAnomaly: true,
        message: `Unusual consumption of ${bill.energy_consumption_kwh} kWh detected`,
        severity: 'medium' as const,
      }));

    // Basic forecast
    let forecast;
    if (bills.length >= 3) {
      const recentConsumption = sortedBills.slice(-3).map(b => b.energy_consumption_kwh);
      const avgConsumption = recentConsumption.reduce((a, b) => a + b, 0) / recentConsumption.length;
      const avgTariff = bills.reduce((acc, bill) => acc + (bill.tariff_per_kwh || 0), 0) / bills.length;
      
      forecast = {
        nextMonthConsumption: Math.round(avgConsumption * (consumptionTrend === 'increasing' ? 1.1 : consumptionTrend === 'decreasing' ? 0.9 : 1)),
        confidence: 75,
        costEstimate: Math.round(avgConsumption * avgTariff * (consumptionTrend === 'increasing' ? 1.1 : consumptionTrend === 'decreasing' ? 0.9 : 1)),
      };
    }

    // Generate recommendations
    const recommendations = [];
    if (consumptionTrend === 'increasing') {
      recommendations.push("Your consumption is trending upward. Consider energy-efficient appliances.");
      recommendations.push("Check for air leaks around windows and doors to improve insulation.");
    }
    if (mean > 300) {
      recommendations.push("High consumption detected. Consider LED lighting and smart thermostats.");
    }
    if (anomalies.length > 0) {
      recommendations.push("Irregular usage patterns detected. Monitor high-consumption periods.");
    }

    return {
      forecast,
      anomalies: anomalies.length > 0 ? anomalies : [{ isAnomaly: false, severity: 'low' as const }],
      recommendations: recommendations.length > 0 ? recommendations : ["Keep tracking your usage to unlock more insights!"],
      trends: {
        consumptionTrend,
        efficiency: Math.max(0, 100 - (mean / 400) * 100), // Simple efficiency score
      },
    };
  };

  if (loading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          >
            <Brain className="w-6 h-6 text-red-400" />
          </motion.div>
          <h2 className="text-xl font-semibold text-white">Generating AI Insights...</h2>
        </div>
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-gray-700 rounded w-3/4"></div>
          <div className="h-4 bg-gray-700 rounded w-1/2"></div>
          <div className="h-4 bg-gray-700 rounded w-2/3"></div>
        </div>
      </div>
    );
  }

  if (!insights || bills.length === 0) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 text-center">
        <Brain className="w-12 h-12 text-gray-600 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-400 mb-2">AI Insights Coming Soon</h3>
        <p className="text-gray-500">Add more bills to unlock intelligent analysis and predictions.</p>
      </div>
    );
  }

  const getUnlockLevel = (billCount: number) => {
    if (billCount >= 6) return 4;
    if (billCount >= 3) return 3;
    if (billCount >= 2) return 2;
    return 1;
  };

  const unlockLevel = getUnlockLevel(bills.length);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6"
    >
      <div className="flex items-center gap-3 mb-6">
        <Brain className="w-6 h-6 text-red-400" />
        <h2 className="text-xl font-semibold text-white">AI Insights</h2>
        <span className="px-2 py-1 bg-red-600 text-white text-xs rounded-full">
          Level {unlockLevel}
        </span>
      </div>

      <div className="space-y-6">
        {/* Forecast */}
        {insights.forecast && bills.length >= 3 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-gray-800/30 border border-gray-700 rounded-lg p-4"
          >
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-5 h-5 text-blue-400" />
              <h3 className="text-lg font-medium text-white">Next Month Forecast</h3>
              <span className="text-sm text-gray-400">({insights.forecast.confidence}% confidence)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="text-2xl font-bold text-white">
                  {insights.forecast.nextMonthConsumption} <span className="text-sm text-gray-400">kWh</span>
                </span>
                <p className="text-sm text-gray-400">Predicted consumption</p>
              </div>
              <div>
                <span className="text-2xl font-bold text-white">
                  ₹{insights.forecast.costEstimate}
                </span>
                <p className="text-sm text-gray-400">Estimated cost</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Trends */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-gray-800/30 border border-gray-700 rounded-lg p-4"
        >
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-5 h-5 text-yellow-400" />
            <h3 className="text-lg font-medium text-white">Usage Trends</h3>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Consumption Trend:</span>
              <span className={`capitalize ${
                insights.trends.consumptionTrend === 'increasing' ? 'text-red-400' :
                insights.trends.consumptionTrend === 'decreasing' ? 'text-green-400' :
                'text-gray-300'
              }`}>
                {insights.trends.consumptionTrend}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Efficiency Score:</span>
              <span className="text-white">{Math.round(insights.trends.efficiency)}%</span>
            </div>
          </div>
        </motion.div>

        {/* Anomalies */}
        {insights.anomalies.some(a => a.isAnomaly) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-gray-800/30 border border-orange-700/50 rounded-lg p-4"
          >
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-5 h-5 text-orange-400" />
              <h3 className="text-lg font-medium text-white">Anomalies Detected</h3>
            </div>
            <div className="space-y-2">
              {insights.anomalies.filter(a => a.isAnomaly).map((anomaly, index) => (
                <div key={index} className="flex items-start gap-2 text-sm">
                  <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                    anomaly.severity === 'high' ? 'bg-red-400' :
                    anomaly.severity === 'medium' ? 'bg-orange-400' :
                    'bg-yellow-400'
                  }`} />
                  <span className="text-gray-300">{anomaly.message}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Recommendations */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-gray-800/30 border border-gray-700 rounded-lg p-4"
        >
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="w-5 h-5 text-green-400" />
            <h3 className="text-lg font-medium text-white">Smart Recommendations</h3>
          </div>
          <div className="space-y-2">
            {insights.recommendations.map((recommendation, index) => (
              <div key={index} className="flex items-start gap-2 text-sm">
                <div className="w-1.5 h-1.5 bg-green-400 rounded-full mt-2 flex-shrink-0" />
                <span className="text-gray-300">{recommendation}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Unlock Progress */}
        <div className="bg-gray-800/30 border border-gray-700 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-300 mb-2">Unlock More Insights</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            <div className={`flex items-center gap-2 ${bills.length >= 1 ? 'text-green-400' : 'text-gray-500'}`}>
              <div className={`w-2 h-2 rounded-full ${bills.length >= 1 ? 'bg-green-400' : 'bg-gray-600'}`} />
              1+ bills: Basic analysis
            </div>
            <div className={`flex items-center gap-2 ${bills.length >= 2 ? 'text-green-400' : 'text-gray-500'}`}>
              <div className={`w-2 h-2 rounded-full ${bills.length >= 2 ? 'bg-green-400' : 'bg-gray-600'}`} />
              2+ bills: Usage trends
            </div>
            <div className={`flex items-center gap-2 ${bills.length >= 3 ? 'text-green-400' : 'text-gray-500'}`}>
              <div className={`w-2 h-2 rounded-full ${bills.length >= 3 ? 'bg-green-400' : 'bg-gray-600'}`} />
              3+ bills: Predictions
            </div>
            <div className={`flex items-center gap-2 ${bills.length >= 6 ? 'text-green-400' : 'text-gray-500'}`}>
              <div className={`w-2 h-2 rounded-full ${bills.length >= 6 ? 'bg-green-400' : 'bg-gray-600'}`} />
              6+ bills: Advanced AI
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}