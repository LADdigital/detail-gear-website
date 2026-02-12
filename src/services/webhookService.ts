import { supabase } from '../lib/supabase';

export interface WebhookRetryResult {
  success: boolean;
  error?: string;
  detail?: string;
}

export async function sendApplicationWebhook(
  applicationId: string,
  pdfBase64?: string | null,
  pdfFileName?: string | null
): Promise<WebhookRetryResult> {
  try {
    const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-business-application-webhook`;

    const body: Record<string, unknown> = { application_id: applicationId };
    if (pdfBase64) {
      body.pdf_base64 = pdfBase64;
      body.pdf_file_name = pdfFileName;
    }

    const response = await fetch(functionUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error || 'Webhook delivery failed',
        detail: data.detail,
      };
    }

    return {
      success: true,
    };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to send webhook',
      detail: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export async function retryWebhook(applicationId: string): Promise<WebhookRetryResult> {
  return sendApplicationWebhook(applicationId);
}

export async function getWebhookStatus(applicationId: string) {
  const { data, error } = await supabase
    .from('business_applications')
    .select('webhook_sent_at, webhook_last_response, webhook_last_error')
    .eq('id', applicationId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    sent: !!data.webhook_sent_at,
    sentAt: data.webhook_sent_at,
    lastResponse: data.webhook_last_response,
    lastError: data.webhook_last_error,
    hasFailed: !!data.webhook_last_error && !data.webhook_sent_at,
  };
}
