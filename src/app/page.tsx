'use client';

import { useState, useEffect } from 'react';

interface Workflow {
  workflowId: string;
  status: string;
  startTime: string;
  closeTime?: string;
}

export default function Home() {
  const [url, setUrl] = useState('https://temporal.io');
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedWorkflow, setSelectedWorkflow] = useState<any>(null);

  const fetchWorkflows = async () => {
    try {
      const res = await fetch('/api/workflow/list');
      const data = await res.json();
      if (data.workflows) {
        setWorkflows(data.workflows);
      }
    } catch (err) {
      console.error('Failed to fetch workflows', err);
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      fetchWorkflows();
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!selectedWorkflow || !['RUNNING'].includes(selectedWorkflow.status.toUpperCase())) {
      return;
    }

    const interval = setInterval(() => {
      viewDetails(selectedWorkflow.workflowId);
    }, 2000);
    return () => clearInterval(interval);
  }, [selectedWorkflow?.workflowId, selectedWorkflow?.status]);

  const startWorkflow = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/workflow/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (data.workflowId) {
        await fetchWorkflows();
      }
    } catch (err) {
      console.error('Failed to start workflow', err);
    } finally {
      setLoading(false);
    }
  };

  const viewDetails = async (workflowId: string) => {
    try {
      const res = await fetch(`/api/workflow/status?workflowId=${workflowId}`);
      const data = await res.json();
      setSelectedWorkflow(data);
    } catch (err) {
      console.error('Failed to fetch status', err);
    }
  };

  const approveWorkflow = async (workflowId: string) => {
    try {
      await fetch('/api/workflow/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflowId }),
      });
      await viewDetails(workflowId);
    } catch (err) {
      console.error('Failed to approve workflow', err);
    }
  };

  return (
    <main className="min-h-screen p-8 bg-gray-50 font-sans">
      <div className="max-w-4xl mx-auto">
        <header className="mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Temporal Agent Runtime</h1>
          <p className="text-gray-600">Submit a task and watch Temporal orchestrate tool calls.</p>
        </header>

        <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 mb-8">
          <h2 className="text-xl font-semibold mb-4 text-gray-800">Trigger New Task</h2>
          <div className="flex gap-4">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-black"
              placeholder="Enter URL to analyze..."
            />
            <button
              onClick={startWorkflow}
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Starting...' : 'Run Agent'}
            </button>
          </div>
          <p className="mt-2 text-sm text-gray-500">Try "error" in URL to test retry/failure handling.</p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <section>
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Recent Executions</h2>
            <div className="space-y-3">
              {workflows.length === 0 && <p className="text-gray-500 italic">No executions yet.</p>}
              {workflows.map((wf) => (
                <div
                  key={wf.workflowId}
                  onClick={() => viewDetails(wf.workflowId)}
                  className={`p-4 rounded-lg border cursor-pointer transition-all ${
                    selectedWorkflow?.workflowId === wf.workflowId
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-mono text-sm text-gray-600 truncate mr-4">
                      {wf.workflowId}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
                        wf.status.toUpperCase() === 'RUNNING'
                          ? 'bg-blue-100 text-blue-700'
                          : wf.status.toUpperCase() === 'COMPLETED'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {wf.status}
                    </span>
                  </div>
                  <div className="text-xs text-gray-400">
                    {new Date(wf.startTime).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Execution Details</h2>
            {selectedWorkflow ? (
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 min-h-[300px]">
                <div className="mb-4 pb-4 border-b border-gray-100">
                  <div className="text-sm font-medium text-gray-500 mb-1">Status</div>
                  <div className="text-lg font-bold text-gray-900">{selectedWorkflow.status}</div>
                </div>

                {selectedWorkflow.result ? (
                  <div className="space-y-4">
                    {selectedWorkflow.result.stepsTaken && (
                      <div>
                        <div className="text-sm font-medium text-gray-500 mb-2">Dynamic Plan Executed</div>
                        <div className="space-y-1">
                          {selectedWorkflow.result.stepsTaken.map((step: string, i: number) => (
                            <div key={i} className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded border border-blue-100">
                              {step}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="text-sm font-medium text-gray-500 mb-1">Sentiment Score</div>
                      <div className="text-2xl font-bold text-blue-600">
                        {(selectedWorkflow.result.sentimentScore * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-500 mb-1">Summary</div>
                      <div className="text-gray-700 leading-relaxed bg-gray-50 p-4 rounded-lg italic">
                        "{selectedWorkflow.result.summary}"
                      </div>
                    </div>
                  </div>
                ) : ['FAILED', 'TERMINATED', 'TIMED_OUT', 'CANCELED'].includes(selectedWorkflow.status.toUpperCase()) ? (
                  <div className="flex flex-col items-center justify-center py-12 text-red-500">
                    <svg className="w-12 h-12 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="font-bold">Workflow {selectedWorkflow.status}</p>
                    <p className="text-sm text-red-400 mt-1 text-center max-w-xs">{selectedWorkflow.error || 'The execution encountered an error and could not complete.'}</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-400 mb-4"></div>
                    <p className="mb-4">Workflow in progress...</p>
                    <button
                      onClick={() => approveWorkflow(selectedWorkflow.workflowId)}
                      className="px-4 py-2 bg-green-600 text-white text-sm font-bold rounded shadow-lg hover:bg-green-700 transition-colors"
                    >
                      Approve Final Summary
                    </button>
                    <p className="text-[10px] mt-2 text-gray-400">Human-in-the-loop: approval required to proceed.</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-gray-100 border-2 border-dashed border-gray-200 rounded-xl p-12 text-center text-gray-400">
                Select an execution to view its output
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
