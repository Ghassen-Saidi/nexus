'use client';

import { useState } from 'react';

export default function TestConnectionPage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const testConnection = async () => {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch('/api/test-huggingface');
      const data = await response.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Hugging Face Space Connection Test</h1>

        <button
          onClick={testConnection}
          disabled={loading}
          className="bg-[#00f5ff] text-black px-6 py-3 rounded-lg font-bold mb-8 disabled:opacity-50"
        >
          {loading ? 'Testing...' : 'Test Connection'}
        </button>

        {loading && (
          <div className="bg-gray-800 p-4 rounded-lg mb-8">
            <p className="text-yellow-400">⏳ Testing connection... This may take 20-30 seconds for cold start.</p>
          </div>
        )}

        {error && (
          <div className="bg-red-900/50 border border-red-500 p-4 rounded-lg mb-8">
            <h3 className="text-red-400 font-bold mb-2">❌ Error:</h3>
            <pre className="text-red-300">{error}</pre>
          </div>
        )}

        {result && (
          <div className="bg-gray-800 p-4 rounded-lg">
            <h3 className="text-green-400 font-bold mb-4">
              {result.success ? '✅ Connection Successful!' : '❌ Connection Failed'}
            </h3>
            <pre className="text-sm overflow-x-auto">
              {JSON.stringify(result, null, 2)}
            </pre>
          </div>
        )}

        <div className="mt-8 bg-gray-800 p-4 rounded-lg">
          <h3 className="font-bold mb-4">How to use:</h3>
          <ol className="list-decimal list-inside space-y-2 text-gray-300">
            <li>Click "Test Connection" above</li>
            <li>Wait 20-30 seconds for the first test (cold start)</li>
            <li>Check the result - you should see "Connection Successful!"</li>
            <li>Then go to <a href="/knowledge" className="text-[#00f5ff] hover:underline">Knowledge page</a> to chat with AI</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
