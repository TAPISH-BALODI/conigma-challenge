import { proxyActivities, defineSignal, setHandler, condition } from '@temporalio/workflow';
import type * as activities from './activities';

const { scrapeWebsite, analyzeSentiment, generateSummary, planner } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
  retry: {
    initialInterval: '1s',
    backoffCoefficient: 2,
    maximumInterval: '10s',
    maximumAttempts: 3,
  },
});

export const approvalSignal = defineSignal<[boolean]>('approvalSignal');

export interface AgentInput {
  url: string;
}

export interface AgentOutput {
  summary: string;
  sentimentScore: number;
  status: 'completed' | 'failed' | 'waiting_for_approval';
  stepsTaken: string[];
}

export async function agentWorkflow(input: AgentInput): Promise<AgentOutput> {
  let isApproved = false;
  setHandler(approvalSignal, (approved) => {
    isApproved = approved;
  });

  const stepsTaken: string[] = [];
  
  const plan = await planner(input.url);
  
  let content = '';
  let sentiment = { score: 0, sentiment: '' };
  let summary = '';

  for (const step of plan) {
    stepsTaken.push(`${step.tool}: ${step.reason}`);
    
    if (step.tool === 'scrapeWebsite') {
      content = await scrapeWebsite(input.url);
    } else if (step.tool === 'analyzeSentiment') {
      sentiment = await analyzeSentiment(content);
    } else if (step.tool === 'generateSummary') {
      await condition(() => isApproved, '1 hour');
      if (!isApproved) throw new Error('Task was not approved in time');
      
      summary = await generateSummary(content, sentiment);
    }
  }

  return {
    summary,
    sentimentScore: sentiment.score,
    status: 'completed',
    stepsTaken,
  };
}
