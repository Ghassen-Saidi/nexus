'use client';

import { useState } from 'react';
import AppLayout from '@/components/layout/app-layout';

export default function TestHfApiPage() {
  const [results, setResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const addResult = (test: string, success: boolean, data: any) => {
    setResults(prev => [...prev, {
      test,
      success,
      data,
      timestamp: new Date().toISOString(),
    }]);
  };

  const testHealthCheck = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('https://anu-bis-nexus_updated_backend.hf.space/health');
      const data = await response.json();
      addResult('Health Check', response.ok, { status: response.status, data });
    } catch (error) {
      addResult('Health Check', false, { error: error instanceof Error ? error.message : 'Unknown error' });
    }
    setIsLoading(false);
  };

  const testRootEndpoint = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('https://anu-bis-nexus_updated_backend.hf.space/');
      const data = await response.json();
      addResult('Root Endpoint', response.ok, { status: response.status, data });
    } catch (error) {
      addResult('Root Endpoint', false, { error: error instanceof Error ? error.message : 'Unknown error' });
    }
    setIsLoading(false);
  };

  const testChatAPI = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('https://anu-bis-nexus_updated_backend.hf.space/api/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'hello' }),
      });
      const data = await response.json();
      addResult('Chat API', response.ok, { status: response.status, data });
    } catch (error) {
      addResult('Chat API', false, { error: error instanceof Error ? error.message : 'Unknown error' });
    }
    setIsLoading(false);
  };

  const testProxyRoute = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/proxy/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'hello' }),
      });
      const data = await response.json();
      addResult('Proxy Route', response.ok, { status: response.status, data });
    } catch (error) {
      addResult('Proxy Route', false, { error: error instanceof Error ? error.message : 'Unknown error' });
    }
    setIsLoading(false);
  };

  const runAllTests = async () => {
    setResults([]);
    await testHealthCheck();
    await new Promise(r => setTimeout(r, 500));
    await testRootEndpoint();
    await new Promise(r => setTimeout(r, 500));
    await testChatAPI();
    await new Promise(r => setTimeout(r, 500));
    await testProxyRoute();
  };

  const clearResults = () => {
    setResults([]);
  };

  return (
    <AppLayout title="Hugging Face API Test" subtitle="DIAGNOSTIC_TOOLS">
      <div className="flex flex-col h-full overflow-hidden p-8 space-y-6">
        {/* Controls */}
        <div className="card p-6">
          <div className="flex items-center gap-4 flex-wrap">
            <button
              onClick={runAllTests}
              disabled={isLoading}
              className="bg-[#00f5ff] hover:bg-[#00f5ff]/80 text-black font-mono px-6 py-3 rounded-lg font-medium disabled:opacity-50"
            >
              {isLoading ? 'Running Tests...' : 'Run All Tests'}
            </button>
            <button
              onClick={testHealthCheck}
              disabled={isLoading}
              className="bg-[#135bec] hover:bg-[#135bec]/80 text-white font-mono px-4 py-2 rounded-lg font-medium disabled:opacity-50"
            >
              Health Check
            </button>
            <button
              onClick={testRootEndpoint}
              disabled={isLoading}
              className="bg-[#135bec] hover:bg-[#135bec]/80 text-white font-mono px-4 py-2 rounded-lg font-medium disabled:opacity-50"
            >
              Root Endpoint
            </button>
            <button
              onClick={testChatAPI}
              disabled={isLoading}
              className="bg-[#135bec] hover:bg-[#135bec]/80 text-white font-mono px-4 py-2 rounded-lg font-medium disabled:opacity-50"
            >
              Chat API
            </button>
            <button
              onClick={testProxyRoute}
              disabled={isLoading}
              className="bg-[#135bec] hover:bg-[#135bec]/80 text-white font-mono px-4 py-2 rounded-lg font-medium disabled:opacity-50"
            >
              Proxy Route
            </button>
            <button
              onClick={clearResults}
              disabled={isLoading}
              className="bg-[#ff00ff] hover:bg-[#ff00ff]/80 text-white font-mono px-4 py-2 rounded-lg font-medium disabled:opacity-50"
            >
              Clear Results
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="card flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-white/10 bg-black/40">
            <h3 className="font-bold text-white">Test Results</h3>
            <span className="text-sm font-mono text-slate-400">{results.length} test(s) completed</span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {results.length === 0 ? (
              <div className="text-center text-slate-500 py-12">
                <span className="material-symbols-outlined text-4xl mb-2">science</span>
                <p>Click "Run All Tests" to start diagnostics</p>
              </div>
            ) : (
              results.map((result, index) => (
                <div
                  key={index}
                  className={`p-4 rounded-lg border ${
                    result.success
                      ? 'bg-green-500/10 border-green-500/20'
                      : 'bg-red-500/10 border-red-500/20'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`material-symbols-outlined ${
                          result.success ? 'text-green-500' : 'text-red-500'
                        }`}
                      >
                        {result.success ? 'check_circle' : 'error'}
                      </span>
                      <span className="font-bold text-white">{result.test}</span>
                    </div>
                    <span className="text-xs font-mono text-slate-500">
                      {new Date(result.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <pre className="font-mono text-xs text-slate-300 whitespace-pre-wrap overflow-auto bg-black/30 p-3 rounded">
                    {JSON.stringify(result.data, null, 2)}
                  </pre>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Info */}
        <div className="card p-4">
          <div className="flex items-start gap-3 text-xs font-mono text-slate-500">
            <span className="material-symbols-outlined text-[#10b981] text-lg">info</span>
            <div classNam-e="flex-1 space-y-1">
              <p>• This page helps diagnose issues with the Hugging Face Space connection.</p>
              <p>• "Health Check" and "Root Endpoint" test the Space directly.</p>
              <p>• "Chat API" tests the AI chat endpoint directly.</p>
              <p>• "Proxy Route" tests the Next.js proxy that forwards requests.</p>
              <p>• First connection to Hugging Face Space may take 20-30 seconds if sleeping.</p>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
