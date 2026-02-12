export interface PaymentDebugLog {
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  message: string;
  data?: unknown;
}

class PaymentDebugger {
  private logs: PaymentDebugLog[] = [];
  private enabled: boolean = true;

  enable() {
    this.enabled = true;
  }

  disable() {
    this.enabled = false;
  }

  log(message: string, data?: unknown) {
    if (!this.enabled) return;
    const entry: PaymentDebugLog = {
      timestamp: new Date().toISOString(),
      level: 'info',
      message,
      data,
    };
    this.logs.push(entry);
    console.log(`[PAYMENT] ${message}`, data || '');
  }

  warn(message: string, data?: unknown) {
    if (!this.enabled) return;
    const entry: PaymentDebugLog = {
      timestamp: new Date().toISOString(),
      level: 'warn',
      message,
      data,
    };
    this.logs.push(entry);
    console.warn(`[PAYMENT] ${message}`, data || '');
  }

  error(message: string, data?: unknown) {
    if (!this.enabled) return;
    const entry: PaymentDebugLog = {
      timestamp: new Date().toISOString(),
      level: 'error',
      message,
      data,
    };
    this.logs.push(entry);
    console.error(`[PAYMENT] ${message}`, data || '');
  }

  getLogs(): PaymentDebugLog[] {
    return this.logs;
  }

  clearLogs() {
    this.logs = [];
  }

  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }

  downloadLogs() {
    const logs = this.exportLogs();
    const blob = new Blob([logs], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payment-debug-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  checkEnvironment(): {
    supabaseUrl: boolean;
    supabaseKey: boolean;
  } {
    return {
      supabaseUrl: !!import.meta.env.VITE_SUPABASE_URL,
      supabaseKey: !!import.meta.env.VITE_SUPABASE_ANON_KEY,
    };
  }

  validateCartData(items: unknown[]): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!Array.isArray(items)) {
      errors.push('Items is not an array');
      return { valid: false, errors };
    }

    if (items.length === 0) {
      errors.push('Cart is empty');
      return { valid: false, errors };
    }

    items.forEach((item, index) => {
      if (typeof item !== 'object' || item === null) {
        errors.push(`Item ${index} is not an object`);
      } else {
        const obj = item as Record<string, unknown>;
        if (!obj.name) errors.push(`Item ${index} missing name`);
        if (typeof obj.quantity !== 'number') errors.push(`Item ${index} invalid quantity`);
        if (typeof obj.unitPrice !== 'number') errors.push(`Item ${index} invalid price`);
      }
    });

    return { valid: errors.length === 0, errors };
  }

  validateCustomerData(data: {
    name?: string;
    email?: string;
    phone?: string;
  }): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!data.name || data.name.trim() === '') {
      errors.push('Customer name is required');
    }

    if (!data.email || data.email.trim() === '') {
      errors.push('Customer email is required');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errors.push('Invalid email format');
    }

    if (!data.phone || data.phone.trim() === '') {
      errors.push('Customer phone is required');
    }

    return { valid: errors.length === 0, errors };
  }

  async testEdgeFunction(): Promise<{
    success: boolean;
    statusCode?: number;
    error?: string;
  }> {
    try {
      this.log('Testing edge function connection...');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-square-payment-link`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            customerName: 'Test User',
            customerEmail: 'test@example.com',
            customerPhone: '(555) 123-4567',
            pickupTime: 'ASAP',
            notes: '',
            couponCode: null,
            couponDiscountCents: 0,
            items: [{ name: 'Test Item', quantity: 1, priceCents: 1000 }],
          }),
        }
      );

      if (response.ok) {
        this.log('✅ Edge function is reachable and returned 200');
        return { success: true, statusCode: response.status };
      } else {
        const error = await response.text();
        this.error(
          `Edge function returned ${response.status}`,
          error
        );
        return {
          success: false,
          statusCode: response.status,
          error,
        };
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      this.error('Failed to connect to edge function', message);
      return { success: false, error: message };
    }
  }
}

export const paymentDebugger = new PaymentDebugger();

if (typeof window !== 'undefined' && import.meta.env.DEV) {
  (window as any).paymentDebugger = paymentDebugger;
}
