const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export interface SquareCustomerData {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  userId: string;
}

export async function syncSquareCustomer(data: SquareCustomerData): Promise<string | null> {
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/create-square-customer`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        given_name: data.firstName,
        family_name: data.lastName,
        email_address: data.email,
        phone_number: data.phone,
        user_id: data.userId,
      }),
    });

    if (!response.ok) {
      console.warn('Square customer sync failed:', await response.text());
      return null;
    }

    const result = await response.json();
    return result.square_customer_id || null;
  } catch (err) {
    console.warn('Error syncing Square customer:', err);
    return null;
  }
}
