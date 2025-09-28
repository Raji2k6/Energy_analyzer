import React from 'react';
import { motion } from 'framer-motion';
import { Database, Users, Home, Building2 } from 'lucide-react';
import { useBills } from '../../hooks/useBills';

const SAMPLE_DATA = {
  small: [
    {
      billing_period_start: '2024-10-01',
      billing_period_end: '2024-10-31',
      energy_consumption_kwh: 150,
      total_amount: 1200,
    },
    {
      billing_period_start: '2024-11-01',
      billing_period_end: '2024-11-30',
      energy_consumption_kwh: 165,
      total_amount: 1320,
    },
    {
      billing_period_start: '2024-12-01',
      billing_period_end: '2024-12-31',
      energy_consumption_kwh: 180,
      total_amount: 1440,
    },
  ],
  medium: [
    {
      billing_period_start: '2024-09-01',
      billing_period_end: '2024-09-30',
      energy_consumption_kwh: 285,
      total_amount: 2280,
    },
    {
      billing_period_start: '2024-10-01',
      billing_period_end: '2024-10-31',
      energy_consumption_kwh: 310,
      total_amount: 2480,
    },
    {
      billing_period_start: '2024-11-01',
      billing_period_end: '2024-11-30',
      energy_consumption_kwh: 295,
      total_amount: 2360,
    },
    {
      billing_period_start: '2024-12-01',
      billing_period_end: '2024-12-31',
      energy_consumption_kwh: 320,
      total_amount: 2560,
    },
  ],
  large: [
    {
      billing_period_start: '2024-07-01',
      billing_period_end: '2024-07-31',
      energy_consumption_kwh: 450,
      total_amount: 3600,
    },
    {
      billing_period_start: '2024-08-01',
      billing_period_end: '2024-08-31',
      energy_consumption_kwh: 520,
      total_amount: 4160,
    },
    {
      billing_period_start: '2024-09-01',
      billing_period_end: '2024-09-30',
      energy_consumption_kwh: 480,
      total_amount: 3840,
    },
    {
      billing_period_start: '2024-10-01',
      billing_period_end: '2024-10-31',
      energy_consumption_kwh: 510,
      total_amount: 4080,
    },
    {
      billing_period_start: '2024-11-01',
      billing_period_end: '2024-11-30',
      energy_consumption_kwh: 495,
      total_amount: 3960,
    },
    {
      billing_period_start: '2024-12-01',
      billing_period_end: '2024-12-31',
      energy_consumption_kwh: 540,
      total_amount: 4320,
    },
  ],
};

const HOUSEHOLD_DETAILS = {
  small: {
    property_type: 'Studio',
    rooms: 1,
    household_size: 1,
    property_area_sqft: 500,
    appliances: ['Refrigerator', 'Television', 'Microwave'],
  },
  medium: {
    property_type: 'Apartment',
    rooms: 3,
    household_size: 3,
    property_area_sqft: 1200,
    appliances: ['Air Conditioner', 'Refrigerator', 'Washing Machine', 'Television', 'Microwave'],
  },
  large: {
    property_type: 'House',
    rooms: 5,
    household_size: 5,
    property_area_sqft: 2500,
    appliances: ['Air Conditioner', 'Refrigerator', 'Washing Machine', 'Water Heater', 'Dishwasher', 'Television', 'Computer', 'Microwave', 'Oven'],
  },
};

interface SampleDataButtonProps {
  onDataLoaded: () => void;
}

export function SampleDataButton({ onDataLoaded }: SampleDataButtonProps) {
  const { addBill } = useBills();
  const [loading, setLoading] = React.useState<string | null>(null);

  const loadSampleData = async (type: 'small' | 'medium' | 'large') => {
    setLoading(type);
    try {
      const bills = SAMPLE_DATA[type];
      const householdDetails = HOUSEHOLD_DETAILS[type];

      for (const bill of bills) {
        await addBill(bill, householdDetails);
        // Add a small delay to avoid overwhelming the database
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      onDataLoaded();
    } catch (error) {
      console.error('Error loading sample data:', error);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
      <div className="flex items-center gap-3 mb-4">
        <Database className="w-6 h-6 text-red-400" />
        <h2 className="text-xl font-semibold text-white">Sample Data</h2>
      </div>
      <p className="text-gray-400 mb-6 text-sm">
        Load sample energy bills to explore features and test AI insights.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Small Household */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => loadSampleData('small')}
          disabled={loading !== null}
          className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 text-left hover:border-gray-600 transition-colors disabled:opacity-50"
        >
          <div className="flex items-center gap-2 mb-2">
            <Users className="w-4 h-4 text-blue-400" />
            <span className="font-medium text-white">Small Household</span>
          </div>
          <div className="text-sm text-gray-400 space-y-1">
            <div>• 1 person, 1 room studio</div>
            <div>• 150-180 kWh/month</div>
            <div>• ₹1,200-1,440/month</div>
            <div>• 3 bills (3 months)</div>
          </div>
          {loading === 'small' && (
            <div className="mt-2 text-xs text-red-400">Loading...</div>
          )}
        </motion.button>

        {/* Medium Household */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => loadSampleData('medium')}
          disabled={loading !== null}
          className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 text-left hover:border-gray-600 transition-colors disabled:opacity-50"
        >
          <div className="flex items-center gap-2 mb-2">
            <Home className="w-4 h-4 text-green-400" />
            <span className="font-medium text-white">Medium Household</span>
          </div>
          <div className="text-sm text-gray-400 space-y-1">
            <div>• 3 people, 3-room apartment</div>
            <div>• 285-320 kWh/month</div>
            <div>• ₹2,280-2,560/month</div>
            <div>• 4 bills (4 months)</div>
          </div>
          {loading === 'medium' && (
            <div className="mt-2 text-xs text-red-400">Loading...</div>
          )}
        </motion.button>

        {/* Large Household */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => loadSampleData('large')}
          disabled={loading !== null}
          className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 text-left hover:border-gray-600 transition-colors disabled:opacity-50"
        >
          <div className="flex items-center gap-2 mb-2">
            <Building2 className="w-4 h-4 text-purple-400" />
            <span className="font-medium text-white">Large Household</span>
          </div>
          <div className="text-sm text-gray-400 space-y-1">
            <div>• 5 people, 5-room house</div>
            <div>• 450-540 kWh/month</div>
            <div>• ₹3,600-4,320/month</div>
            <div>• 6 bills (6 months)</div>
          </div>
          {loading === 'large' && (
            <div className="mt-2 text-xs text-red-400">Loading...</div>
          )}
        </motion.button>
      </div>
    </div>
  );
}