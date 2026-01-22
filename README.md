# Temporal-Powered Workflow Agent

A minimal but production-minded agent execution engine built with Next.js and Temporal.

## 🚀 Architecture Overview

This project implements a **Workflow-as-an-Agent** runtime. It treats AI agent tasks not as simple request-response cycles, but as **durable state machines** coordinated by Temporal.

### The Three-Layer System
1.  **Frontend (The Skin):** A Next.js dashboard that triggers tasks, monitors real-time status via polling, and provides human-in-the-loop interfaces.
2.  **Temporal Workflow (The Brain):** A deterministic orchestrator that manages the agent's logic, "thought process" (planning), and state transitions.
3.  **Temporal Activities & Worker (The Muscle):** Side-effectful tools (scraping, processing, planning) executed by a standalone Node.js Worker process.

---

## 🧠 Design Decisions: Workflows vs. Activities

I have structured the system to maintain a strict separation between **Orchestration** and **Execution**:

### Why this structure?
-   **Workflows (Logic/State):** The logic in `src/temporal/workflows.ts` is strictly deterministic. This allows Temporal to "replay" the workflow to recover its state after a server crash. It acts as the "Brain," deciding *what* to do next based on the `planner` results.
-   **Activities (Tools/I/O):** All side-effects (logging, network delays, simulated API calls) are encapsulated in `src/temporal/activities.ts`. These are the "Muscles." This isolation ensures that flakiness in a tool (e.g., a website being down) doesn't crash the orchestrator.

---

## 🛠️ Failure Handling & Retries

A core objective of this project was to move beyond brittle agent scripts to a resilient runtime.

### 1. Exponential Backoff
Activities are configured with an explicit `RetryPolicy`. If the `scrapeWebsite` activity fails (e.g., due to a rate limit or timeout), Temporal automatically retries it with exponential backoff (`initialInterval: '1s'`, `backoffCoefficient: 2`), up to 3 attempts.

### 2. Recursive Error Extraction
Temporal errors are often wrapped in multiple layers (e.g., `WorkflowFailedError` -> `ActivityFailure` -> `ApplicationFailure`). I implemented a **Recursive Extractor** in the status API to drill down and present the **actual root cause** (like "Connection Timeout") to the user in the UI, rather than a generic "Task Failed" message.

### 3. Durable Approvals
By using Temporal **Signals** and `condition()`, the workflow can pause indefinitely for human approval without consuming CPU or memory resources on the server.

---

## 🛠️ Setup & Running

### Prerequisites
- Node.js (v18+)
- [Temporal CLI](https://docs.temporal.io/cli) (for local development)

### 1. Install Dependencies
```bash
npm install
```
*Note: A `memfs` override is included in `package.json` to resolve a dependency conflict common in non-workspace npm environments.*

### 2. Start Services
1.  **Temporal Server:** `temporal server start-dev`
2.  **Worker:** `npm run worker`
3.  **Frontend:** `npm run dev`

---

## 🚀 Transitioning to Production

If this were a production-grade AI SaaS, I would implement the following:

1.  **Dynamic Planner (LLM-Backed):** Replace the mocked `planner` activity with a real LLM call (GPT-4/Claude) to dynamically generate tool sequences based on natural language.
2.  **Observability:** Integrate **OpenTelemetry** interceptors in the Worker to export traces to Jaeger or Honeycomb for deep execution auditing.
3.  **Persistent History:** While Temporal stores the event history, I would sync final results and metadata to a primary database (PostgreSQL) for long-term analytics and user history.
4.  **Model Context Protocol (MCP):** Implement a dynamic activity loader to plug in MCP-compliant tools, allowing the agent to expand its capabilities without code redeployments.
5.  **Child Workflows:** For massive, long-running agent tasks, I would use Child Workflows to keep the event history of the parent workflow under the 50,000 event limit.
