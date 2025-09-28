import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, LogOut, Zap, BarChart3 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useBills } from '../../hooks/useBills';
import { BillForm } from '../bills/BillForm';
import { BillTimeline } from '../bills/BillTimeline';
import { InsightsPanel } from '../insights/InsightsPanel';
import { SampleDataButton } from './SampleDataButton';

export function Dashboard() {
  const { user, signOut } = useAuth();
  const { bills, loading, deleteBill, refetch } = useBills();
  const [showForm, setShowForm] = useState(false);
  const [editingBill, setEditingBill] = useState(null);
  const [activeTab, setActiveTab] = useState<'bills' | 'insights'>('bills');

  const handleSignOut = async () => {
    await signOut();
  };

  const handleEdit = (bill: any) => {
    setEditingBill(bill);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this bill?')) {
      await deleteBill(id);
    }
  };

  const handleFormSuccess = () => {
    refetch();
  };

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <header className="border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Energy Analytics</h1>
                <p className="text-sm text-gray-400">Welcome back, {user?.email}</p>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 px-4 py-2 text-gray-400 hover:text-white transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Tabs */}
        <div className="flex items-center gap-1 mb-8 bg-gray-900/50 p-1 rounded-lg w-fit">
          <button
            onClick={() => setActiveTab('bills')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'bills'
                ? 'bg-red-600 text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Zap className="inline w-4 h-4 mr-2" />
            Bills & Timeline
          </button>
          <button
            onClick={() => setActiveTab('insights')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'insights'
                ? 'bg-red-600 text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <BarChart3 className="inline w-4 h-4 mr-2" />
            AI Insights
          </button>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'bills' && (
            <motion.div
              key="bills"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-8"
            >
              {/* Action Bar */}
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white">Energy Bills</h2>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowForm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Bill
                </motion.button>
              </div>

              {/* Sample Data (only show if no bills) */}
              {bills.length === 0 && !loading && (
                <SampleDataButton onDataLoaded={refetch} />
              )}

              {/* Bills Timeline */}
              {loading ? (
                <div className="text-center py-12">
                  <div className="animate-spin w-8 h-8 border-2 border-red-600 border-t-transparent rounded-full mx-auto"></div>
                  <p className="text-gray-400 mt-4">Loading bills...</p>
                </div>
              ) : (
                <BillTimeline
                  bills={bills}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              )}
            </motion.div>
          )}

          {activeTab === 'insights' && (
            <motion.div
              key="insights"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <InsightsPanel bills={bills} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bill Form Modal */}
      <AnimatePresence>
        {showForm && (
          <BillForm
            editingBill={editingBill}
            onClose={() => {
              setShowForm(false);
              setEditingBill(null);
            }}
            onSuccess={handleFormSuccess}
          />
        )}
      </AnimatePresence>
    </div>
  );
}