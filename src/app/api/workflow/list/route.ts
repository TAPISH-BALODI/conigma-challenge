import { NextResponse } from 'next/server';
import { getTemporalClient } from '@/temporal/client';

export async function GET() {
  try {
    const client = await getTemporalClient();
    const executions = client.workflow.list({
      query: 'ExecutionStatus="Running" OR ExecutionStatus="Completed" OR ExecutionStatus="Failed" OR ExecutionStatus="Terminated" OR ExecutionStatus="TimedOut"',
      pageSize: 10,
    });

    const workflows = [];
    for await (const execution of executions) {
      workflows.push({
        workflowId: execution.workflowId,
        status: execution.status.name,
        startTime: execution.startTime,
        closeTime: execution.closeTime,
      });
    }

    return NextResponse.json({ workflows });
  } catch (error: any) {
    console.error('Failed to list workflows:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
