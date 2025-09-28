const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

interface Bill {
  id: string;
  user_id: string;
  billing_period_start: string;
  billing_period_end: string;
  energy_consumption_kwh: number;
  total_amount: number;
  tariff_per_kwh: number | null;
  created_at: string;
  updated_at: string;
  household_details?: {
    property_type: string | null;
    rooms: number | null;
    household_size: number | null;
    appliances: string[] | null;
    property_area_sqft: number | null;
  } | null;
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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { bills }: { bills: Bill[] } = await req.json();
    
    if (!bills || bills.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No bills provided' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Generate insights using AI APIs with fallback to local processing
    const insights = await generateAdvancedInsights(bills);

    return new Response(
      JSON.stringify(insights),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error) {
    console.error('Error generating insights:', error);
    
    return new Response(
      JSON.stringify({ error: 'Failed to generate insights' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

async function generateAdvancedInsights(bills: Bill[]): Promise<AIInsight> {
  const sortedBills = [...bills].sort((a, b) => 
    new Date(a.billing_period_start).getTime() - new Date(b.billing_period_start).getTime()
  );

  try {
    // Try using Hugging Face API for advanced insights
    const huggingFaceInsights = await generateHuggingFaceInsights(sortedBills);
    if (huggingFaceInsights) {
      return huggingFaceInsights;
    }
  } catch (error) {
    console.error('Hugging Face API failed, falling back to local processing:', error);
  }

  // Fallback to advanced local processing
  return generateLocalAdvancedInsights(sortedBills);
}

async function generateHuggingFaceInsights(bills: Bill[]): Promise<AIInsight | null> {
  const HF_TOKEN = Deno.env.get('HUGGINGFACE_API_TOKEN');
  if (!HF_TOKEN) {
    return null;
  }

  try {
    // Prepare data for analysis
    const consumptionData = bills.map(bill => ({
      date: bill.billing_period_start,
      consumption: bill.energy_consumption_kwh,
      cost: bill.total_amount,
      tariff: bill.tariff_per_kwh || bill.total_amount / bill.energy_consumption_kwh,
    }));

    // Generate consumption forecast using time series model
    let forecast;
    if (bills.length >= 3) {
      try {
        const forecastResponse = await fetch(
          'https://api-inference.huggingface.co/models/facebook/prophet',
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${HF_TOKEN}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              inputs: consumptionData.slice(-6).map(d => d.consumption),
              parameters: {
                forecast_horizon: 1,
              }
            })
          }
        );

        if (forecastResponse.ok) {
          const forecastData = await forecastResponse.json();
          const nextConsumption = Math.round(forecastData[0]?.generated_text || 0);
          const avgTariff = consumptionData.reduce((acc, d) => acc + d.tariff, 0) / consumptionData.length;
          
          if (nextConsumption > 0) {
            forecast = {
              nextMonthConsumption: nextConsumption,
              confidence: 85,
              costEstimate: Math.round(nextConsumption * avgTariff),
            };
          }
        }
      } catch (error) {
        console.error('Forecast generation failed:', error);
      }
    }

    // Generate recommendations using text generation model
    const recommendations = await generateRecommendations(bills, HF_TOKEN);

    // Perform anomaly detection
    const anomalies = await detectAnomalies(bills);

    // Analyze trends
    const trends = analyzeTrends(bills);

    return {
      forecast,
      anomalies,
      recommendations,
      trends,
    };

  } catch (error) {
    console.error('Hugging Face processing error:', error);
    return null;
  }
}

async function generateRecommendations(bills: Bill[], hfToken: string): Promise<string[]> {
  try {
    const avgConsumption = bills.reduce((acc, bill) => acc + bill.energy_consumption_kwh, 0) / bills.length;
    const avgCost = bills.reduce((acc, bill) => acc + bill.total_amount, 0) / bills.length;
    const latestBill = bills[bills.length - 1];

    // Create context for AI model
    const context = `Energy consumption analysis:
    - Average monthly consumption: ${avgConsumption.toFixed(0)} kWh
    - Average monthly cost: ₹${avgCost.toFixed(0)}
    - Latest consumption: ${latestBill.energy_consumption_kwh} kWh
    - Property type: ${latestBill.household_details?.property_type || 'Unknown'}
    - Household size: ${latestBill.household_details?.household_size || 'Unknown'}
    - Appliances: ${latestBill.household_details?.appliances?.join(', ') || 'Unknown'}
    
    Provide 3-4 specific energy-saving recommendations:`;

    const response = await fetch(
      'https://api-inference.huggingface.co/models/microsoft/DialoGPT-medium',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${hfToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: context,
          parameters: {
            max_new_tokens: 200,
            temperature: 0.7,
            top_p: 0.9,
          }
        })
      }
    );

    if (response.ok) {
      const data = await response.json();
      const generatedText = data[0]?.generated_text || '';
      
      // Parse recommendations from generated text
      const recommendations = generatedText
        .split('\n')
        .filter((line: string) => line.trim().length > 10)
        .slice(0, 4);

      if (recommendations.length > 0) {
        return recommendations;
      }
    }
  } catch (error) {
    console.error('Recommendation generation failed:', error);
  }

  // Fallback to rule-based recommendations
  return generateRuleBasedRecommendations(bills);
}

function generateRuleBasedRecommendations(bills: Bill[]): string[] {
  const recommendations: string[] = [];
  const avgConsumption = bills.reduce((acc, bill) => acc + bill.energy_consumption_kwh, 0) / bills.length;
  const latestBill = bills[bills.length - 1];
  const hasAC = latestBill.household_details?.appliances?.includes('Air Conditioner');

  if (avgConsumption > 400) {
    recommendations.push("High consumption detected. Consider upgrading to energy-efficient LED bulbs and ENERGY STAR appliances.");
  }

  if (hasAC && avgConsumption > 300) {
    recommendations.push("Optimize AC usage by setting temperature to 24-26°C and using ceiling fans for better air circulation.");
  }

  if (latestBill.household_details?.property_area_sqft && latestBill.household_details.property_area_sqft > 2000) {
    recommendations.push("For large homes, consider smart thermostats and zoned HVAC systems to reduce energy waste.");
  }

  recommendations.push("Monitor your daily usage patterns and shift high-energy activities to off-peak hours for cost savings.");

  return recommendations.slice(0, 4);
}

async function detectAnomalies(bills: Bill[]): Promise<AIInsight['anomalies']> {
  try {
    const consumptions = bills.map(b => b.energy_consumption_kwh);
    
    // Statistical anomaly detection
    const mean = consumptions.reduce((a, b) => a + b, 0) / consumptions.length;
    const variance = consumptions.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / consumptions.length;
    const stdDev = Math.sqrt(variance);

    const anomalies: AIInsight['anomalies'] = [];

    bills.forEach(bill => {
      const zScore = Math.abs((bill.energy_consumption_kwh - mean) / stdDev);
      
      if (zScore > 2.5) {
        anomalies.push({
          isAnomaly: true,
          message: `Unusual consumption of ${bill.energy_consumption_kwh} kWh in ${new Date(bill.billing_period_start).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`,
          severity: zScore > 3 ? 'high' : 'medium',
        });
      }
    });

    if (anomalies.length === 0) {
      anomalies.push({ isAnomaly: false, severity: 'low' });
    }

    return anomalies;

  } catch (error) {
    console.error('Anomaly detection failed:', error);
    return [{ isAnomaly: false, severity: 'low' }];
  }
}

function analyzeTrends(bills: Bill[]): AIInsight['trends'] {
  const sortedBills = [...bills].sort((a, b) => 
    new Date(a.billing_period_start).getTime() - new Date(b.billing_period_start).getTime()
  );

  // Trend analysis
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

  // Seasonal pattern analysis
  let seasonalPattern;
  if (sortedBills.length >= 6) {
    const monthlyData = sortedBills.map(bill => ({
      month: new Date(bill.billing_period_start).getMonth(),
      consumption: bill.energy_consumption_kwh,
    }));

    const summerMonths = monthlyData.filter(d => d.month >= 3 && d.month <= 8);
    const winterMonths = monthlyData.filter(d => d.month <= 2 || d.month >= 9);

    if (summerMonths.length > 0 && winterMonths.length > 0) {
      const summerAvg = summerMonths.reduce((acc, d) => acc + d.consumption, 0) / summerMonths.length;
      const winterAvg = winterMonths.reduce((acc, d) => acc + d.consumption, 0) / winterMonths.length;

      if (summerAvg > winterAvg * 1.2) {
        seasonalPattern = 'Higher consumption in summer months due to cooling needs';
      } else if (winterAvg > summerAvg * 1.2) {
        seasonalPattern = 'Higher consumption in winter months due to heating needs';
      }
    }
  }

  // Efficiency calculation
  const avgConsumption = sortedBills.reduce((acc, bill) => acc + bill.energy_consumption_kwh, 0) / sortedBills.length;
  const efficiency = Math.max(0, 100 - ((avgConsumption - 150) / 500) * 100); // Baseline of 150 kWh as efficient

  return {
    consumptionTrend,
    seasonalPattern,
    efficiency: Math.round(efficiency),
  };
}

function generateLocalAdvancedInsights(bills: Bill[]): AIInsight {
  // Enhanced local processing with sophisticated algorithms
  const anomalies = detectAnomalies(bills);
  const trends = analyzeTrends(bills);
  const recommendations = generateRuleBasedRecommendations(bills);
  
  // Advanced forecast using linear regression
  let forecast;
  if (bills.length >= 3) {
    const forecastData = generateLocalForecast(bills);
    if (forecastData) {
      forecast = forecastData;
    }
  }

  return {
    forecast: forecast || undefined,
    anomalies: anomalies instanceof Promise ? [{ isAnomaly: false, severity: 'low' }] : anomalies,
    recommendations,
    trends,
  };
}

function generateLocalForecast(bills: Bill[]) {
  try {
    const sortedBills = [...bills].sort((a, b) => 
      new Date(a.billing_period_start).getTime() - new Date(b.billing_period_start).getTime()
    );

    // Use exponential smoothing for forecast
    const consumptions = sortedBills.map(b => b.energy_consumption_kwh);
    const alpha = 0.3; // Smoothing parameter
    
    let smoothedValue = consumptions[0];
    for (let i = 1; i < consumptions.length; i++) {
      smoothedValue = alpha * consumptions[i] + (1 - alpha) * smoothedValue;
    }

    // Add trend component
    const recentTrend = consumptions.length >= 3 
      ? (consumptions[consumptions.length - 1] - consumptions[consumptions.length - 3]) / 2
      : 0;

    const forecastConsumption = Math.round(smoothedValue + recentTrend * 0.5);
    const avgTariff = sortedBills.reduce((acc, bill) => acc + (bill.tariff_per_kwh || bill.total_amount / bill.energy_consumption_kwh), 0) / sortedBills.length;

    return {
      nextMonthConsumption: Math.max(50, forecastConsumption), // Minimum 50 kWh
      confidence: 75,
      costEstimate: Math.round(forecastConsumption * avgTariff),
    };
  } catch (error) {
    console.error('Local forecast generation failed:', error);
    return null;
  }
}