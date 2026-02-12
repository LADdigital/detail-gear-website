import { supabase } from '../lib/supabase';
import type { CartItem } from '../cart/CartContext';

export interface OrderData {
  userId?: string;
  businessAccountId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  notes?: string;
  lineItems: CartItem[];
  subtotal: number;
  discountTotal: number;
  totalAmount: number;
  squareOrderId?: string;
  squarePaymentId?: string;
}

export interface Order extends OrderData {
  id: string;
  status: 'pending' | 'paid' | 'fulfilled';
  createdAt: string;
  updatedAt: string;
}

export async function createOrder(orderData: OrderData): Promise<Order | null> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .insert({
        user_id: orderData.userId || null,
        business_account_id: orderData.businessAccountId || null,
        customer_name: orderData.customerName,
        customer_email: orderData.customerEmail,
        customer_phone: orderData.customerPhone,
        notes: orderData.notes || '',
        line_items: orderData.lineItems,
        subtotal: Math.round(orderData.subtotal * 100),
        discount_total: Math.round(orderData.discountTotal * 100),
        total_amount: Math.round(orderData.totalAmount * 100),
        square_order_id: orderData.squareOrderId || null,
        square_payment_id: orderData.squarePaymentId || null,
        status: 'paid',
      })
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error creating order:', error);
      return null;
    }

    return data ? formatOrder(data) : null;
  } catch (err) {
    console.error('Error in createOrder:', err);
    return null;
  }
}

export async function updateCustomerStats(
  userId: string,
  businessAccountId: string | null,
  totalAmount: number
): Promise<boolean> {
  try {
    if (businessAccountId) {
      const { error } = await supabase
        .from('business_accounts')
        .update({
          updated_at: new Date().toISOString(),
        })
        .eq('id', businessAccountId)
        .select()
        .maybeSingle();

      if (error) {
        console.error('Error updating business account:', error);
      }
    }

    const { data: existingStats } = await supabase
      .from('customer_stats')
      .select('lifetime_spend, total_orders')
      .eq('user_id', userId)
      .maybeSingle();

    if (existingStats) {
      const newSpend = (parseFloat(existingStats.lifetime_spend as string) || 0) + totalAmount;
      const newOrders = (existingStats.total_orders || 0) + 1;

      const { error } = await supabase
        .from('customer_stats')
        .update({
          lifetime_spend: newSpend,
          total_orders: newOrders,
          last_order_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) {
        console.error('Error updating customer stats:', error);
        return false;
      }
    } else {
      const { error } = await supabase
        .from('customer_stats')
        .insert({
          user_id: userId,
          lifetime_spend: totalAmount,
          total_orders: 1,
          last_order_at: new Date().toISOString(),
        });

      if (error) {
        console.error('Error creating customer stats:', error);
        return false;
      }
    }

    return true;
  } catch (err) {
    console.error('Error in updateCustomerStats:', err);
    return false;
  }
}

export async function getUserOrders(userId: string, limit = 50): Promise<Order[]> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching user orders:', error);
      return [];
    }

    return data ? data.map(formatOrder) : [];
  } catch (err) {
    console.error('Error in getUserOrders:', err);
    return [];
  }
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching order:', error);
      return null;
    }

    return data ? formatOrder(data) : null;
  } catch (err) {
    console.error('Error in getOrderById:', err);
    return null;
  }
}

export async function getAllOrders(limit = 100): Promise<Order[]> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching all orders:', error);
      return [];
    }

    return data ? data.map(formatOrder) : [];
  } catch (err) {
    console.error('Error in getAllOrders:', err);
    return [];
  }
}

export async function updateOrderStatus(
  orderId: string,
  status: 'pending' | 'paid' | 'fulfilled'
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', orderId);

    if (error) {
      console.error('Error updating order status:', error);
      return false;
    }

    return true;
  } catch (err) {
    console.error('Error in updateOrderStatus:', err);
    return false;
  }
}

function formatOrder(data: any): Order {
  return {
    id: data.id,
    userId: data.user_id,
    businessAccountId: data.business_account_id,
    customerName: data.customer_name,
    customerEmail: data.customer_email,
    customerPhone: data.customer_phone,
    notes: data.notes,
    lineItems: data.line_items || [],
    subtotal: (data.subtotal || 0) / 100,
    discountTotal: (data.discount_total || 0) / 100,
    totalAmount: (data.total_amount || 0) / 100,
    squareOrderId: data.square_order_id,
    squarePaymentId: data.square_payment_id,
    status: data.status,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}
