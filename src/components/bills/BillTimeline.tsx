import React from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Zap, IndianRupee, TrendingUp, TrendingDown, Calendar, CreditCard as Edit, Trash2 } from 'lucide-react';
import { BillWithDetails } from '../../hooks/useBills';

interface BillTimelineProps {
  bills: BillWithDetails[];
  onEdit: (bill: BillWithDetails) => void;
  onDelete: (id: string) => void;
}

export function BillTimeline({ bills, onEdit, onDelete }: BillTimelineProps) {
  if (bills.length === 0) {
    return (
      <div className="text-center py-12">
        <Zap className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h3 className="text-xl font-medium text-gray-400 mb-2">No Bills Added Yet</h3>
        <p className="text-gray-500">Add your first energy bill to start tracking your consumption.</p>
      </div>
    );
  }

  const getConsumptionChange = (currentBill: BillWithDetails, previousBill: BillWithDetails) => {
    const change = currentBill.energy_consumption_kwh - previousBill.energy_consumption_kwh;
    const percentage = ((change / previousBill.energy_consumption_kwh) * 100);
    return { change, percentage };
  };

  return (
    <div className="space-y-4">
      {bills.map((bill, index) => {
        const previousBill = bills[index + 1];
        const consumptionChange = previousBill ? getConsumptionChange(bill, previousBill) : null;
        const isIncrease = consumptionChange ? consumptionChange.change > 0 : null;

        return (
          <motion.div
            key={bill.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 hover:border-gray-700 transition-colors group"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                {/* Header */}
                <div className="flex items-center gap-2 mb-4">
                  <Calendar className="w-5 h-5 text-red-400" />
                  <span className="text-lg font-medium text-white">
                    {format(new Date(bill.billing_period_start), 'MMM dd')} - {format(new Date(bill.billing_period_end), 'MMM dd, yyyy')}
                  </span>
                  {consumptionChange && (
                    <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs ${
                      isIncrease ? 'bg-red-500/10 text-red-400' : 'bg-green-500/10 text-green-400'
                    }`}>
                      {isIncrease ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {Math.abs(consumptionChange.percentage).toFixed(1)}%
                    </div>
                  )}
                </div>

                {/* Main Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div className="bg-gray-800/30 border border-gray-700 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Zap className="w-4 h-4 text-red-400" />
                      <span className="text-sm text-gray-400">Energy Consumed</span>
                    </div>
                    <span className="text-2xl font-bold text-white">
                      {bill.energy_consumption_kwh} <span className="text-sm text-gray-400">kWh</span>
                    </span>
                  </div>

                  <div className="bg-gray-800/30 border border-gray-700 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <IndianRupee className="w-4 h-4 text-red-400" />
                      <span className="text-sm text-gray-400">Total Amount</span>
                    </div>
                    <span className="text-2xl font-bold text-white">
                      ₹{bill.total_amount}
                    </span>
                  </div>

                  <div className="bg-gray-800/30 border border-gray-700 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm text-gray-400">Tariff Rate</span>
                    </div>
                    <span className="text-2xl font-bold text-white">
                      ₹{bill.tariff_per_kwh?.toFixed(2)} <span className="text-sm text-gray-400">/kWh</span>
                    </span>
                  </div>
                </div>

                {/* Household Details */}
                {bill.household_details && (
                  <div className="text-sm text-gray-400 space-y-1">
                    {bill.household_details.property_type && (
                      <span className="inline-block bg-gray-800 px-2 py-1 rounded mr-2">
                        {bill.household_details.property_type}
                      </span>
                    )}
                    {bill.household_details.rooms && (
                      <span className="inline-block bg-gray-800 px-2 py-1 rounded mr-2">
                        {bill.household_details.rooms} rooms
                      </span>
                    )}
                    {bill.household_details.household_size && (
                      <span className="inline-block bg-gray-800 px-2 py-1 rounded mr-2">
                        {bill.household_details.household_size} people
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => onEdit(bill)}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onDelete(bill.id)}
                  className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}