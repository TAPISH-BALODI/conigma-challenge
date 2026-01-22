import { NextResponse } from 'next/server';
import { getTemporalClient } from '@/temporal/client';
import { approvalSignal } from '@/temporal/workflows';

export async function POST(request: Request) {
  try {
    const { workflowId } = await request.json();

    if (!workflowId) {
      return NextResponse.json({ error: 'workflowId is required' }, { status: 400 });
    }

    const client = await getTemporalClient();
    const handle = client.workflow.getHandle(workflowId);
    
    await handle.signal(approvalSignal, true);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Failed to signal workflow:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
