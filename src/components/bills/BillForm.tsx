import React, { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'

interface BillFormProps {
  onClose?: () => void
  onSuccess?: () => void
}

export function BillForm({ onClose, onSuccess }: BillFormProps) {
  const [formData, setFormData] = useState({
    billing_start_date: '',
    billing_end_date: '',
    total_kwh: '',
    total_amount: '',
    property_type: 'house',
    rooms: '3',
    household_size: '3',
    property_area: '1199',
    appliances: [] as string[]
  })

  const [autoCalculations, setAutoCalculations] = useState({
    billingPeriod: 0,
    tariffRate: 0,
    dailyAverage: 0
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [debugInfo, setDebugInfo] = useState<any>(null)

  const applianceOptions = [
    'Air Conditioner',
    'Refrigerator', 
    'Washing Machine',
    'Microwave',
    'Water Heater',
    'Dishwasher',
    'Television',
    'Computer',
    'Oven'
  ]

  useEffect(() => {
    calculateAutoFields()
  }, [formData.billing_start_date, formData.billing_end_date, formData.total_kwh, formData.total_amount])

  const calculateAutoFields = () => {
    if (formData.billing_start_date && formData.billing_end_date && formData.total_kwh && formData.total_amount) {
      const startDate = new Date(formData.billing_start_date)
      const endDate = new Date(formData.billing_end_date)
      const diffTime = Math.abs(endDate.getTime() - startDate.getTime())
      const billingDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
      
      const totalKwh = parseFloat(formData.total_kwh)
      const totalAmount = parseFloat(formData.total_amount)
      
      if (!isNaN(totalKwh) && !isNaN(totalAmount) && billingDays > 0) {
        setAutoCalculations({
          billingPeriod: billingDays,
          tariffRate: totalAmount / totalKwh,
          dailyAverage: totalKwh / billingDays
        })
      }
    }
  }

  const toggleAppliance = (appliance: string) => {
    setFormData(prev => ({
      ...prev,
      appliances: prev.appliances.includes(appliance)
        ? prev.appliances.filter(a => a !== appliance)
        : [...prev.appliances, appliance]
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setDebugInfo(null)

    console.log('=== FORM SUBMISSION DEBUG ===')
    console.log('Form data:', formData)
    console.log('Auto calculations:', autoCalculations)

    try {
      // Step 1: Check user authentication with detailed logging
      console.log('Step 1: Checking authentication...')
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      
      if (authError) {
        console.error('Auth error:', authError)
        setError(`Authentication error: ${authError.message}`)
        return
      }

      if (!user) {
        console.error('No user found')
        setError('User not authenticated. Please sign in again.')
        return
      }

      console.log('✓ User authenticated:', { id: user.id, email: user.email })

      // Step 2: Validate form data
      console.log('Step 2: Validating form data...')
      if (!formData.billing_start_date || !formData.billing_end_date || !formData.total_kwh || !formData.total_amount) {
        setError('Please fill in all required fields')
        return
      }

      if (autoCalculations.billingPeriod <= 0) {
        setError('Invalid billing period. Please check your dates.')
        return
      }

      console.log('✓ Form data validated')

      // Step 3: Prepare bill data exactly matching your database schema
      const billData = {
        user_id: user.id,
        billing_start_date: formData.billing_start_date,
        billing_end_date: formData.billing_end_date,
        total_kwh: parseFloat(formData.total_kwh),
        total_amount: parseFloat(formData.total_amount),
        tariff_per_kwh: autoCalculations.tariffRate,
        daily_avg_usage: autoCalculations.dailyAverage,
        billing_period_days: autoCalculations.billingPeriod,
        property_type: formData.property_type,
        rooms: parseInt(formData.rooms) || 3,
        household_size: parseInt(formData.household_size) || 3,
        property_area: parseFloat(formData.property_area) || 1199,
        appliances: formData.appliances.join(', ')
      }

      console.log('Step 3: Prepared bill data:', billData)
      setDebugInfo({ step: 'prepared_data', data: billData })

      // Step 4: Test database connection first
      console.log('Step 4: Testing database connection...')
      const { data: testData, error: testError } = await supabase
        .from('bills')
        .select('id')
        .limit(1)

      if (testError) {
        console.error('Database connection test failed:', testError)
        setError(`Database connection failed: ${testError.message}`)
        return
      }

      console.log('✓ Database connection working')

      // Step 5: Insert bill data with comprehensive error handling
      console.log('Step 5: Inserting bill data...')
      const { data, error } = await supabase
        .from('bills')
        .insert([billData])
        .select()

      // Log the complete response
      console.log('Insert response:', { data, error })
      setDebugInfo({ step: 'insert_response', data, error })

      if (error) {
        console.error('=== INSERT ERROR DETAILS ===')
        console.error('Error message:', error.message)
        console.error('Error details:', error.details)
        console.error('Error hint:', error.hint)
        console.error('Error code:', error.code)

        // Provide specific error messages based on error codes
        let errorMessage = 'Database error: '
        
        switch (error.code) {
          case '42501':
            errorMessage += 'Permission denied. Your account may not have write access to the bills table.'
            break
          case '23505':
            errorMessage += 'Duplicate entry detected.'
            break
          case '23502':
            errorMessage += 'Required field is missing or null.'
            break
          case '23503':
            errorMessage += 'Foreign key constraint violation.'
            break
          case '42P01':
            errorMessage += 'Table "bills" does not exist.'
            break
          default:
            errorMessage += error.message
            if (error.hint) errorMessage += ` (Hint: ${error.hint})`
        }

        setError(errorMessage)
        return
      }

      if (!data || data.length === 0) {
        console.error('No data returned after insert')
        setError('Bill was not saved properly. No data returned.')
        return
      }

      console.log('✓ Bill saved successfully!')
      console.log('Saved bill data:', data[0])
      
      // Clear form
      setFormData({
        billing_start_date: '',
        billing_end_date: '',
        total_kwh: '',
        total_amount: '',
        property_type: 'house',
        rooms: '3',
        household_size: '3',
        property_area: '1199',
        appliances: []
      })

      // Call success callbacks
      if (onSuccess) onSuccess()
      if (onClose) onClose()
      
      // Show success message
      alert('Bill added successfully!')

    } catch (err: any) {
      console.error('=== UNEXPECTED ERROR ===')
      console.error('Error:', err)
      setError(`Unexpected error: ${err.message}`)
      setDebugInfo({ step: 'catch_error', error: err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">Add Energy Bill</h2>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl"
          >
            ×
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-900 border border-red-600 text-red-200 px-4 py-3 rounded">
          <h4 className="font-bold">Error:</h4>
          <p>{error}</p>
        </div>
      )}

      {debugInfo && (
        <div className="bg-blue-900 border border-blue-600 text-blue-200 px-4 py-3 rounded">
          <h4 className="font-bold">Debug Info:</h4>
          <pre className="text-xs mt-2 overflow-x-auto">
            {JSON.stringify(debugInfo, null, 2)}
          </pre>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Date Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-white">
              Start Date
            </label>
            <input
              type="date"
              value={formData.billing_start_date}
              onChange={(e) => setFormData(prev => ({ ...prev, billing_start_date: e.target.value }))}
              required
              className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2 text-white">
              End Date
            </label>
            <input
              type="date"
              value={formData.billing_end_date}
              onChange={(e) => setFormData(prev => ({ ...prev, billing_end_date: e.target.value }))}
              required
              className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
        </div>

        {/* Billing Period Display */}
        {autoCalculations.billingPeriod > 0 && (
          <div className="text-gray-400 text-sm">
            Billing Period: {autoCalculations.billingPeriod} days
          </div>
        )}

        {/* Energy and Amount */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-white">
              Energy Consumption (kWh)
            </label>
            <input
              type="number"
              step="0.1"
              value={formData.total_kwh}
              onChange={(e) => setFormData(prev => ({ ...prev, total_kwh: e.target.value }))}
              required
              className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="e.g., 55"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2 text-white">
              Total Bill Amount (₹)
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.total_amount}
              onChange={(e) => setFormData(prev => ({ ...prev, total_amount: e.target.value }))}
              required
              className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="e.g., 2000"
            />
          </div>
        </div>

        {/* Auto Calculations Display */}
        {autoCalculations.tariffRate > 0 && (
          <div className="bg-gray-800 p-4 rounded-lg">
            <h3 className="font-semibold mb-2 text-white">Auto Calculations</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-400">Tariff Rate:</span>
                <span className="ml-2 font-semibold text-white">₹{autoCalculations.tariffRate.toFixed(2)}/kWh</span>
              </div>
              <div>
                <span className="text-gray-400">Daily Average:</span>
                <span className="ml-2 font-semibold text-white">{autoCalculations.dailyAverage.toFixed(2)} kWh/day</span>
              </div>
            </div>
          </div>
        )}

        {/* Household Details */}
        <div>
          <h3 className="text-lg font-semibold mb-4 text-white">Household Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-white">
                Property Type
              </label>
              <select
                value={formData.property_type}
                onChange={(e) => setFormData(prev => ({ ...prev, property_type: e.target.value }))}
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="house">House</option>
                <option value="apartment">Apartment</option>
                <option value="condo">Condo</option>
                <option value="townhouse">Townhouse</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-white">
                Number of Rooms
              </label>
              <input
                type="number"
                value={formData.rooms}
                onChange={(e) => setFormData(prev => ({ ...prev, rooms: e.target.value }))}
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-white">
                Household Size
              </label>
              <input
                type="number"
                value={formData.household_size}
                onChange={(e) => setFormData(prev => ({ ...prev, household_size: e.target.value }))}
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-white">
                Property Area (sq ft)
              </label>
              <input
                type="number"
                value={formData.property_area}
                onChange={(e) => setFormData(prev => ({ ...prev, property_area: e.target.value }))}
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>
        </div>

        {/* Major Appliances */}
        <div>
          <h3 className="text-lg font-semibold mb-4 text-white">Major Appliances</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {applianceOptions.map((appliance) => (
              <button
                key={appliance}
                type="button"
                onClick={() => toggleAppliance(appliance)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  formData.appliances.includes(appliance)
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                }`}
              >
                {appliance}
              </button>
            ))}
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-4">
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-700 px-4 py-2 rounded-md font-medium disabled:opacity-50 text-white"
          >
            {loading ? 'Adding Bill...' : 'Add Bill'}
          </button>
        </div>
      </form>
    </div>
  )
}