const HUGGINGFACE_API_URL = process.env.NEXT_PUBLIC_HF_SPACE_URL || process.env.HUGGINGFACE_API_URL || '';

export async function proxyRequest(
  endpoint: string,
  options: RequestInit = {},
  maxRetries = 3
): Promise<Response> {
  if (!HUGGINGFACE_API_URL) {
    throw new Error('HUGGINGFACE_API_URL is not configured. Please set NEXT_PUBLIC_HF_SPACE_URL or HUGGINGFACE_API_URL in your .env.local file.');
  }

  const url = `${HUGGINGFACE_API_URL}${endpoint}`;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[Proxy] Attempt ${attempt}/${maxRetries}: ${url}`);

      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      console.log(`[Proxy] Response status: ${response.status} ${response.statusText}`);

      // Don't retry client errors (4xx)
      if (response.status >= 400 && response.status < 500) {
        const errorText = await response.text();
        console.error(`[Proxy] Client error (${response.status}):`, errorText);
        return response;
      }

      if (response.ok) {
        return response;
      }

      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText}`);
    } catch (error) {
      lastError = error as Error;
      console.warn(`[Proxy] Attempt ${attempt} failed for ${endpoint}:`, error);

      if (attempt < maxRetries) {
        // Exponential backoff
        const delay = Math.pow(2, attempt) * 1000;
        console.log(`[Proxy] Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError || new Error('Request failed after retries');
}

export async function proxyGet(endpoint: string): Promise<any> {
  const response = await proxyRequest(endpoint, { method: 'GET' });
  return response.json();
}

export async function proxyPost(endpoint: string, data: any): Promise<any> {
  const response = await proxyRequest(endpoint, {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return response.json();
}
