import { NextResponse } from 'next/server';
import { getTemporalClient } from '@/temporal/client';
import { agentWorkflow } from '@/temporal/workflows';

export async function POST(request: Request) {
  try {
    const { url } = await request.json();

    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    const client = await getTemporalClient();
    const workflowId = `agent-${crypto.randomUUID()}`;

    const handle = await client.workflow.start(agentWorkflow, {
      args: [{ url }],
      taskQueue: 'agent-task-queue',
      workflowId,
    });

    return NextResponse.json({ workflowId: handle.workflowId });
  } catch (error: any) {
    console.error('Failed to start workflow:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
