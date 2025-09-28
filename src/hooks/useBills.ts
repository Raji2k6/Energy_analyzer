import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';

type Bill = Database['public']['Tables']['bills']['Row'];
type BillInsert = Database['public']['Tables']['bills']['Insert'];

export function useBills() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const fetchBills = async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('bills')
      .select('*')
      .eq('user_id', user.id)
      .order('billing_start_date', { ascending: false });
    setBills(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchBills();
  }, [user]);

  const addBill = async (bill: Omit<BillInsert, 'user_id'>) => {
    if (!user) throw new Error('User not authenticated');
    const { error } = await supabase
      .from('bills')
      .insert([{ ...bill, user_id: user.id }]);
    if (error) throw error;
    await fetchBills();
  };

  const updateBill = async (billId: string, bill: Partial<BillInsert>) => {
    if (!user) throw new Error('User not authenticated');
    const { error } = await supabase
      .from('bills')
      .update(bill)
      .eq('id', billId)
      .eq('user_id', user.id);
    if (error) throw error;
    await fetchBills();
  };

  const deleteBill = async (billId: string) => {
    if (!user) throw new Error('User not authenticated');
    const { error } = await supabase
      .from('bills')
      .delete()
      .eq('id', billId)
      .eq('user_id', user.id);
    if (error) throw error;
    await fetchBills();
  };

  return { bills, loading, addBill, updateBill, deleteBill, refetch: fetchBills };
}