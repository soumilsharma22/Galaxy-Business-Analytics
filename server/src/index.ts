import express from 'express';
import cors from 'cors';
import { NLUAndIntentEngine, PermissionEngine, OrchestratorEngine } from './engines';
import { salesRouter } from './salesRouter';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api', salesRouter);

const nlu = new NLUAndIntentEngine();
const permission = new PermissionEngine();
const orchestrator = new OrchestratorEngine();

// GAI-SEC-005 Audit Record structure
interface AuditRecord {
  timestamp: string;
  userRole: string;
  message: string;
  intent: string;
  module: string;
  status: 'Success' | 'Denied';
  responseTime: number;
}

const auditLogs: AuditRecord[] = [
  // Populate with dummy initial logs to make the dashboard look rich instantly
  { timestamp: "14:40:02", userRole: "Admin", message: "Show today's production summary", intent: "Analytics", module: "Production", status: "Success", responseTime: 820 },
  { timestamp: "14:41:15", userRole: "Guest", message: "Create sales order", intent: "Action", module: "Sales", status: "Denied", responseTime: 120 },
  { timestamp: "14:42:30", userRole: "Supervisor", message: "List overdue invoices", intent: "Search", module: "Finance", status: "Success", responseTime: 780 }
];

app.post('/api/chat', async (req, res) => {
  const { message, userRole = 'Admin', userDepartment = 'Administration', userId } = req.body;
  const startTime = Date.now();
  
  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  console.log(`[AI Request Lifecycle] Started for query: "${message}" [Role: ${userRole}, Dept: ${userDepartment}]`);
  
  // 1. Language Understanding & Intent Detection
  const intentPayload = nlu.parse(message);
  intentPayload.entities = intentPayload.entities || {};
  if (!intentPayload.entities.query) {
    intentPayload.entities.query = message;
  }
  intentPayload.entities.userRole = userRole;
  intentPayload.entities.userDepartment = userDepartment;
  intentPayload.entities.userId = userId;
  console.log(`[AI Request Lifecycle] Intent Detected:`, intentPayload);
  
  // 2. Permission Verification (GAI-SEC-002, GAI-SEC-003)
  const authResult = permission.authorize(userRole, intentPayload);
  console.log(`[AI Request Lifecycle] Authorization Result:`, authResult);
  
  const elapsed = Date.now() - startTime;

  if (!authResult.authorized) {
    // Write Denied Audit Log
    auditLogs.unshift({
      timestamp: new Date().toLocaleTimeString(),
      userRole,
      message,
      intent: intentPayload.intentType,
      module: intentPayload.module,
      status: 'Denied',
      responseTime: elapsed + 800 // offset to match timeout simulation
    });

    return setTimeout(() => {
      res.status(403).json({ 
        text: authResult.explanation || "You do not have permission to perform this action in Galaxy V3." 
      });
    }, 800);
  }
  
  // 3. Business Context & ERP Query Orchestration
  console.log(`[AI Request Lifecycle] Routing to ${intentPayload.module} Orchestrator...`);
  try {
    const finalResponse = await orchestrator.execute(intentPayload);
    
    // 4. Return Final Response & Log Success Audit
    console.log(`[AI Request Lifecycle] Response Generated.`);
    
    auditLogs.unshift({
      timestamp: new Date().toLocaleTimeString(),
      userRole,
      message,
      intent: intentPayload.intentType,
      module: intentPayload.module,
      status: 'Success',
      responseTime: Date.now() - startTime
    });

    // Simulate network/processing latency
    setTimeout(() => {
      res.json(finalResponse);
    }, 800);
  } catch (err: any) {
    console.error("[AI Request Lifecycle] Error in Orchestrator execution:", err);
    res.status(500).json({ text: "Error executing command in Galaxy AI Orchestration Layer: " + err.message });
  }
});

// GAI-SEC-009 API Endpoint to expose Audit Logs
app.get('/api/audit-logs', (req, res) => {
  res.json(auditLogs);
});

const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, '127.0.0.1', () => {
  console.log(`Galaxy AI Orchestration Layer listening on http://127.0.0.1:${PORT}`);
});
