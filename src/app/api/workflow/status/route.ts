import { NextResponse } from 'next/server';
import { getTemporalClient } from '@/temporal/client';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const workflowId = searchParams.get('workflowId');

  if (!workflowId) {
    return NextResponse.json({ error: 'workflowId is required' }, { status: 400 });
  }

  try {
    const client = await getTemporalClient();
    const handle = client.workflow.getHandle(workflowId);
    const description = await handle.describe();
    
    let result = null;
    let error = null;

    const terminalStatuses = ['FAILED', 'TERMINATED', 'TIMED_OUT', 'CANCELED'];

    if (description.status.name === 'COMPLETED') {
      result = await handle.result();
    } else if (terminalStatuses.includes(description.status.name)) {
      try {
        await handle.result();
      } catch (err: any) {
        let currentError = err;
        while (currentError.cause) {
          currentError = currentError.cause;
        }
        error = currentError.message || err.message;
      }
    }

    return NextResponse.json({
      status: description.status.name,
      workflowId: description.workflowId,
      startTime: description.startTime,
      result,
      error,
    });
  } catch (error: any) {
    console.error('Failed to get workflow status:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
