import { Context } from '@temporalio/activity';

export async function planner(task: string): Promise<{ tool: string; reason: string }[]> {
  console.log(`Planning task: ${task}`);
  await new Promise((resolve) => setTimeout(resolve, 800));
  
  return [
    { tool: 'scrapeWebsite', reason: 'Need to gather initial data' },
    { tool: 'analyzeSentiment', reason: 'Evaluate the tone of the data' },
    { tool: 'generateSummary', reason: 'Summarize the findings' },
  ];
}

export async function scrapeWebsite(url: string): Promise<string> {
  console.log(`Scraping website: ${url}`);
  await new Promise((resolve) => setTimeout(resolve, 1000));
  
  if (url.includes('error')) {
    throw new Error('Failed to scrape website: connection timeout');
  }

  return `Mock content from ${url}: Temporal is an open-source workflow orchestration engine. It allows you to write stateful applications without worrying about retries or failures.`;
}

export async function analyzeSentiment(text: string): Promise<{ score: number; sentiment: string }> {
  console.log('Analyzing sentiment...');
  await new Promise((resolve) => setTimeout(resolve, 800));

  return {
    score: 0.95,
    sentiment: 'positive',
  };
}

export async function generateSummary(text: string, sentiment: { score: number; sentiment: string }): Promise<string> {
  console.log('Generating summary...');
  await new Promise((resolve) => setTimeout(resolve, 1200));

  return `The content describes Temporal as a robust workflow engine. The sentiment of the text is ${sentiment.sentiment} with a confidence score of ${sentiment.score}.`;
}
