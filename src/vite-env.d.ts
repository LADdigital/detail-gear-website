/// <reference types="vite/client" />

interface Window {
  Square?: {
    payments: (applicationId: string, locationId: string) => Promise<{
      card: () => Promise<{
        attach: (elementId: string) => Promise<void>;
        tokenize: () => Promise<{ status: string; token?: string; errors?: Array<{ message: string }> }>;
      }>;
      applePay: (paymentRequest: unknown) => Promise<{
        attach: (elementId: string) => Promise<void>;
        tokenize: () => Promise<{ status: string; token?: string; errors?: Array<{ message: string }> }>;
      }>;
      googlePay: (paymentRequest: unknown) => Promise<{
        attach: (elementId: string, options: unknown) => Promise<void>;
        tokenize: () => Promise<{ status: string; token?: string; errors?: Array<{ message: string }> }>;
      }>;
    }>;
  };
}
