// Mock AI Engines for Galaxy AI Copilot Orchestration Layer (Phase 15 HR Intelligence)
import { queryAll, queryGet, queryRun } from './db';

export interface IntentPayload {
  intentType: string;
  module: string;
  entities: Record<string, any>;
  isAmbiguous?: boolean;
  clarificationQuestion?: string;
  clarificationOptions?: string[];
}

export interface TimelineStep {
  label: string;
  date?: string;
  status: 'success' | 'warning' | 'error' | 'pending';
  description?: string;
}

export interface UniversalResponse {
  text: string;
  metrics?: { label: string; value: string; trend?: string }[];
  widget?: string;
  data?: any;
  insights?: string[];
  recommendations?: string[];
  followUpActions?: string[];
  isClarification?: boolean;
  clarificationOptions?: string[];
  timeline?: TimelineStep[];
  facts?: string[];
  analysis?: string[];
  prediction?: string;
  confidence?: { score: number; reason: string };
  evidence?: { items: string[]; score: number };
}

// 1. Natural Language Understanding & Intent Engine
export class NLUAndIntentEngine {
  private mapSynonyms(text: string): string {
    let mapped = text.toLowerCase();
    const synonymMap: Record<string, string> = {
      'client': 'customer',
      'buyer': 'customer',
      'vendor': 'supplier',
      'item': 'material',
      'product': 'material',
      'store': 'warehouse',
      'equipment': 'machine',
      'staff': 'employee',
      'po': 'purchase order',
      'so': 'sales order',
      'grn': 'goods receipt',
      'uom': 'unit of measurement'
    };
    for (const [synonym, base] of Object.entries(synonymMap)) {
      const regex = new RegExp(`\\b${synonym}\\b`, 'g');
      mapped = mapped.replace(regex, base);
    }
    return mapped;
  }

  public parse(userMessage: string): IntentPayload {
    // Normalize user message by stripping punctuation and quotes for robust comparison
    const cleanMsg = userMessage.toLowerCase().replace(/[?."'’“"”!,]/g, '').trim();
    const rawMsg = cleanMsg;
    const msg = this.mapSynonyms(cleanMsg).trim();
    
    // Check if a PO ID is present (e.g. PO-7812, PO-4589, PO-1132)
    const poIdRegex = /po-\d+/i;
    const poMatch = rawMsg.match(poIdRegex);

    // Chapter 51 Live Sales Module & Database PoC Queries
    if (
      msg.includes('top customer') || msg.includes('top customers') || msg.includes('top 10 customer') || msg.includes('highest revenue customer') ||
      msg.includes('pending order') || msg.includes('pending orders') ||
      msg.includes('overdue payment') || msg.includes('overdue invoice') || msg.includes('unpaid invoice') ||
      msg.includes('best selling') || msg.includes('bestselling') || msg.includes('best product') ||
      msg.includes('sales dashboard') || msg.includes('sales executive') || msg.includes('executive dashboard') ||
      msg.includes('compare this month') || msg.includes('month with last month') || msg.includes('sales comparison') ||
      ((msg.includes('sales') || msg.includes('revenue') || msg.includes('invoice')) && (msg.includes('today') || msg.includes('yesterday') || msg.includes('month') || msg.includes('year') || msg.includes('annual') || msg.includes('forecast') || msg.includes('predict')))
    ) {
      return {
        intentType: 'Analytics',
        module: 'Sales',
        entities: { query: userMessage }
      };
    }

    // Conversation & Prompt Orchestration Parsing (GAI-CONV-003, GAI-CONV-005, GAI-CONV-007, GAI-CONV-008)
    if (msg.includes('approve order') || msg === 'approve') {
      return {
        intentType: 'Action',
        module: 'Conversation',
        entities: { target: 'clarification_approve_order' }
      };
    }
    if (msg === 'show sales' || msg === 'sales summary') {
      return {
        intentType: 'Search',
        module: 'Conversation',
        entities: { target: 'clarification_show_sales' }
      };
    }
    if (msg.includes('how do i create a purchase order') || msg.includes('how to create a purchase order') || msg.includes('po creation instructions') || msg.includes('create purchase order guide')) {
      return {
        intentType: 'Search',
        module: 'Conversation',
        entities: { target: 'rag_purchase_order' }
      };
    }
    if (msg.includes('prompt settings') || msg.includes('prompt cockpit') || msg.includes('prompt settings') || msg.includes('prompt manager') || msg.includes('prompt config')) {
      return {
        intentType: 'Search',
        module: 'Conversation',
        entities: { target: 'prompt_cockpit' }
      };
    }

    // Forecasting & Predictive Intelligence Parsing (GAI-PRED-001, GAI-PRED-002, GAI-PRED-003, GAI-PRED-005, GAI-PRED-008)
    if (msg.includes('predict next month\'s sales') || msg.includes('sales forecast') || msg.includes('revenue forecast') || msg.includes('monthly sales prediction')) {
      return {
        intentType: 'Search',
        module: 'Prediction',
        entities: { target: 'sales_forecast' }
      };
    }
    if (msg.includes('which materials will run out') || msg.includes('inventory forecast') || msg.includes('stockout risk') || msg.includes('run out')) {
      return {
        intentType: 'Search',
        module: 'Prediction',
        entities: { target: 'inventory_runout' }
      };
    }
    if (msg.includes('machine is most likely to fail') || msg.includes('machine failure prediction') || msg.includes('maintenance forecast') || msg.includes('failure probability')) {
      return {
        intentType: 'Search',
        module: 'Prediction',
        entities: { target: 'machine_failure_forecast' }
      };
    }
    if (msg.includes('customers are likely to stop buying') || msg.includes('customer churn') || msg.includes('churn risk')) {
      return {
        intentType: 'Search',
        module: 'Prediction',
        entities: { target: 'customer_churn' }
      };
    }
    if (msg.includes('prediction dashboard') || msg.includes('forecast dashboard') || msg.includes('predictive cockpit') || msg.includes('forecast center') || msg.includes('predictive settings')) {
      return {
        intentType: 'Search',
        module: 'Prediction',
        entities: { target: 'prediction_dashboard' }
      };
    }

    // Recommendation & Decision Engine Parsing (GAI-DEC-001, GAI-DEC-002, GAI-DEC-003, GAI-DEC-004, GAI-DEC-008)
    if (msg.includes('what should we do') || msg.includes('critical recommendations') || msg.includes('show recommendations') || msg.includes('recommendation dashboard') || msg.includes('decision dashboard') || msg.includes('decision center')) {
      return {
        intentType: 'Search',
        module: 'Decision',
        entities: { target: 'recommendation_dashboard' }
      };
    }
    if (msg.includes('why are you recommending supplier b') || msg.includes('supplier b rationale') || msg.includes('recommend supplier b')) {
      return {
        intentType: 'Explanation',
        module: 'Decision',
        entities: { target: 'explain_supplier_b' }
      };
    }
    if (msg.includes('should we build another production line') || msg.includes('line simulation') || msg.includes('build new line')) {
      return {
        intentType: 'Simulation',
        module: 'Decision',
        entities: { target: 'build_line_simulation' }
      };
    }

    // Galaxy Brain Intelligence Parsing (GAI-BRAIN-001, GAI-BRAIN-005, GAI-BRAIN-007)
    if (msg.includes('model adapter') || msg.includes('model settings') || msg.includes('galaxy brain config') || msg.includes('model configuration')) {
      return {
        intentType: 'Search',
        module: 'ECC',
        entities: { target: 'model_abstraction_config' }
      };
    }
    if (msg.includes('why is revenue decreasing') || msg.includes('revenue decreasing query') || msg.includes('galaxy brain lifecycle')) {
      return {
        intentType: 'Explanation',
        module: 'ECC',
        entities: { target: 'explain_revenue_decreasing' }
      };
    }
    if (msg.includes('explain todays sales') || msg.includes('why todays sales') || msg.includes('sales explanation')) {
      return {
        intentType: 'Explanation',
        module: 'Sales',
        entities: { target: 'today_sales_explanation' }
      };
    }
    if (msg.includes('show decision trace') || msg.includes('decision trace') || msg.includes('explainable pipeline') || msg.includes('xai trace')) {
      return {
        intentType: 'Search',
        module: 'Decision',
        entities: { target: 'decision_trace' }
      };
    }

    // Workflow Automation Engine Parsing (GAI-WF-001, GAI-WF-002, GAI-WF-005, GAI-WF-006, GAI-WF-007)
    if (msg.includes('show active workflows') || msg.includes('workflow dashboard') || msg.includes('workflow automation') || msg.includes('workflow planner') || msg.includes('show workflow center') || msg.includes('workflow center')) {
      return {
        intentType: 'Search',
        module: 'Workflow',
        entities: { target: 'workflow_dashboard' }
      };
    }

    // Reporting & BI Engine Parsing (GAI-BI-001, GAI-BI-002, GAI-BI-003, GAI-BI-004, GAI-BI-006, GAI-BI-008)
    if (msg.includes('show bi dashboard') || msg.includes('reporting center') || msg.includes('show reports') || msg.includes('board report') || msg.includes('reporting dashboard') || msg.includes('bi center') || msg.includes('show bi center')) {
      return {
        intentType: 'Search',
        module: 'BI',
        entities: { target: 'bi_dashboard' }
      };
    }

    // Alert & Event Intelligence Parsing (GAI-EVT-001, GAI-EVT-002, GAI-EVT-004, GAI-EVT-005, GAI-EVT-007)
    if (msg.includes('show alerts dashboard') || msg.includes('alert settings') || msg.includes('real time alerts') || msg.includes('show notification center') || msg.includes('notification dashboard') || msg.includes('alert center') || msg.includes('show alert center')) {
      return {
        intentType: 'Search',
        module: 'Alert',
        entities: { target: 'alerts_dashboard' }
      };
    }

    // Mobile AI Assistant Parsing (GAI-MOB-001, GAI-MOB-002, GAI-MOB-003, GAI-MOB-005, GAI-MOB-006)
    if (msg.includes('show mobile assistant') || msg.includes('mobile dashboard') || msg.includes('voice assistant') || msg.includes('camera scan') || msg.includes('anywhere intelligence') || msg.includes('show mobile center') || msg.includes('mobile center')) {
      return {
        intentType: 'Search',
        module: 'Mobile',
        entities: { target: 'mobile_assistant' }
      };
    }

    // Backend Microservices Architecture Parsing (GAI-ARCH-001, GAI-ARCH-002, GAI-ARCH-003, GAI-ARCH-005, GAI-ARCH-008)
    if (msg.includes('show backend architecture') || msg.includes('microservices dashboard') || msg.includes('show api gateway') || msg.includes('event bus config') || msg.includes('show backend cockpit') || msg.includes('backend cockpit')) {
      return {
        intentType: 'Search',
        module: 'Backend',
        entities: { target: 'backend_dashboard' }
      };
    }

    // Database Architecture Parsing (GAI-DATA-001, GAI-DATA-002, GAI-DATA-003, GAI-DATA-004, GAI-DATA-005)
    if (msg.includes('show database cockpit') || msg.includes('database intelligence') || msg.includes('semantic search') || msg.includes('data quality engine') || msg.includes('warehouse sync') || msg.includes('database settings') || msg.includes('database dashboard') || msg.includes('database cockpit')) {
      return {
        intentType: 'Search',
        module: 'Database',
        entities: { target: 'database_dashboard' }
      };
    }

    // Integration Framework Parsing (GAI-API-001, GAI-API-002, GAI-API-003, GAI-API-005, GAI-API-006, GAI-API-007)
    if (msg.includes('show api cockpit') || msg.includes('sdk framework') || msg.includes('swagger ui') || msg.includes('webhooks config') || msg.includes('integration framework') || msg.includes('api settings') || msg.includes('api dashboard')) {
      return {
        intentType: 'Search',
        module: 'Integration',
        entities: { target: 'integration_dashboard' }
      };
    }

    // Frontend UX Engine Parsing (GAI-UI-001, GAI-UI-002, GAI-UI-003, GAI-UI-004, GAI-UI-005, GAI-UI-006)
    if (msg.includes('show frontend dashboard') || msg.includes('ux framework') || msg.includes('universal search') || msg.includes('theme engine') || msg.includes('accessibility settings') || msg.includes('show frontend cockpit') || msg.includes('frontend cockpit') || msg.includes('ux cockpit') || msg.includes('show ux cockpit')) {
      return {
        intentType: 'Search',
        module: 'Frontend',
        entities: { target: 'frontend_dashboard' }
      };
    }

    // DevOps Platform Parsing (GAI-INF-001, GAI-INF-002, GAI-INF-003, GAI-INF-005, GAI-INF-006, GAI-INF-007)
    if (msg.includes('show devops cockpit') || msg.includes('deployment cockpit') || msg.includes('blue green deployment') || msg.includes('canary rollout') || msg.includes('kubernetes pods') || msg.includes('observability metrics') || msg.includes('disaster recovery') || msg.includes('devops cockpit') || msg.includes('show devops dashboard')) {
      return {
        intentType: 'Search',
        module: 'DevOps',
        entities: { target: 'devops_dashboard' }
      };
    }

    // Implementation Strategy Parsing (GAI-IMP-001, GAI-IMP-002, GAI-IMP-003, GAI-IMP-004, GAI-IMP-005, GAI-IMP-006)
    if (msg.includes('show implementation roadmap') || msg.includes('rollout strategy') || msg.includes('go-live checklist') || msg.includes('hypercare support') || msg.includes('ai governance committee') || msg.includes('pilot success criteria') || msg.includes('readiness assessment') || msg.includes('implementation cockpit') || msg.includes('implementation dashboard') || msg.includes('show implementation cockpit') || msg.includes('roadmap cockpit') || msg.includes('show roadmap')) {
      return {
        intentType: 'Search',
        module: 'Implementation',
        entities: { target: 'implementation_dashboard' }
      };
    }

    // Testing & QA Parsing (GAI-QA-001, GAI-QA-002, GAI-QA-003, GAI-QA-005, GAI-QA-006, GAI-QA-007, GAI-QA-008)
    if (msg.includes('show testing cockpit') || msg.includes('testing dashboard') || msg.includes('hallucination detection') || msg.includes('prompt injection test') || msg.includes('performance benchmarking') || msg.includes('validation gates') || msg.includes('quality assurance') || msg.includes('qa cockpit') || msg.includes('show qa cockpit') || msg.includes('testing cockpit') || msg.includes('prompt injection resistance') || msg.includes('hallucination check')) {
      return {
        intentType: 'Search',
        module: 'Testing',
        entities: { target: 'testing_dashboard' }
      };
    }

    // AI Governance Parsing (GAI-GOV-001, GAI-GOV-002, GAI-GOV-003, GAI-GOV-004, GAI-GOV-005, GAI-GOV-006, GAI-GOV-007, GAI-GOV-008)
    if (msg.includes('show governance cockpit') || msg.includes('governance dashboard') || msg.includes('risk classification') || msg.includes('decision audit registry') || msg.includes('ai maturity model') || msg.includes('responsible ai policy') || msg.includes('governance cockpit') || msg.includes('show governance cockpit') || msg.includes('ai governance') || msg.includes('responsible ai')) {
      return {
        intentType: 'Search',
        module: 'Governance',
        entities: { target: 'governance_dashboard' }
      };
    }

    // Galaxy Brain OS Parsing (GAI-EOS-001, GAI-EOS-002, GAI-EOS-003, GAI-EOS-004, GAI-EOS-005, GAI-EOS-006, GAI-EOS-007, GAI-EOS-008)
    if (msg.includes('show galaxy brain dashboard') || msg.includes('galaxy brain command center') || msg.includes('enterprise health score') || msg.includes('strategic simulation') || msg.includes('galaxy brain operating system') || msg.includes('galaxy brain cockpit') || msg.includes('show galaxy brain cockpit') || msg.includes('galaxy brain os') || msg.includes('nervous system') || msg.includes('scenario simulation') || msg.includes('maturity roadmap')) {
      return {
        intentType: 'Search',
        module: 'GalaxyBrainOS',
        entities: { target: 'galaxy_brain_os_dashboard' }
      };
    }

    // Security Architecture Parsing (GAI-SEC-001, GAI-SEC-002, GAI-SEC-003, GAI-SEC-004, GAI-SEC-005, GAI-SEC-006, GAI-SEC-007, GAI-SEC-008)
    if (msg.includes('show security cockpit') || msg.includes('security dashboard') || msg.includes('zero trust cockpit') || msg.includes('vault key rotation') || msg.includes('abac context simulation') || msg.includes('cybersecurity posture') || msg.includes('security policy engine') || msg.includes('secrets manager') || msg.includes('threat detection') || msg.includes('zero trust') || msg.includes('security posture')) {
      return {
        intentType: 'Search',
        module: 'Security',
        entities: { target: 'security_dashboard' }
      };
    }

    // Smart Factory Parsing (GAI-I40-001, GAI-I40-002, GAI-I40-003, GAI-I40-004, GAI-I40-005, GAI-I40-006, GAI-I40-007, GAI-I40-008, GAI-I40-009)
    if (msg.includes('show smart factory') || msg.includes('smart factory cockpit') || msg.includes('industrial iot') || msg.includes('predictive maintenance') || msg.includes('machine telemetry') || msg.includes('vision quality inspection') || msg.includes('energy intelligence') || msg.includes('industry 4.0') || msg.includes('opc ua') || msg.includes('scada') || msg.includes('plc')) {
      return {
        intentType: 'Search',
        module: 'SmartFactory',
        entities: { target: 'smart_factory_dashboard' }
      };
    }

    // LLMOps Parsing (GAI-LLM-001, GAI-LLM-002, GAI-LLM-003, GAI-LLM-004, GAI-LLM-005, GAI-LLM-006, GAI-LLM-007, GAI-LLM-008, GAI-LLM-009)
    if (msg.includes('show llmops cockpit') || msg.includes('llmops dashboard') || msg.includes('model management') || msg.includes('ai router settings') || msg.includes('prompt library') || msg.includes('continuous learning') || msg.includes('cost optimization') || msg.includes('llmops') || msg.includes('model registry') || msg.includes('model drift')) {
      return {
        intentType: 'Search',
        module: 'LLMOps',
        entities: { target: 'llmops_dashboard' }
      };
    }

    // Knowledge & RAG Parsing (GAI-KNOW-001, GAI-KNOW-002, GAI-KNOW-003, GAI-KNOW-004, GAI-KNOW-005, GAI-KNOW-006, GAI-KNOW-007, GAI-KNOW-008, GAI-KNOW-009)
    if (msg.includes('show knowledge cockpit') || msg.includes('knowledge dashboard') || msg.includes('enterprise search') || msg.includes('expertise discovery') || msg.includes('expert lookup') || msg.includes('rag citations') || msg.includes('document lifecycle') || msg.includes('expertise graph') || msg.includes('semantic search') || msg.includes('document intelligence')) {
      return {
        intentType: 'Search',
        module: 'Knowledge',
        entities: { target: 'knowledge_dashboard' }
      };
    }

    // Analytics & Decision Intelligence Parsing (GAI-ANA-001, GAI-ANA-002, GAI-ANA-003, GAI-ANA-004, GAI-ANA-005, GAI-ANA-006, GAI-ANA-007, GAI-ANA-008)
    if (msg.includes('show decision cockpit') || msg.includes('decision intelligence') || msg.includes('executive scorecard') || msg.includes('prescriptive engine') || msg.includes('scenario planning') || msg.includes('root cause analysis') || msg.includes('self-service analytics') || msg.includes('narrative analytics')) {
      return {
        intentType: 'Search',
        module: 'Analytics',
        entities: { target: 'decision_dashboard' }
      };
    }

    // Manufacturing Intelligence Parsing (GAI-MFG-001, GAI-MFG-002, GAI-MFG-003, GAI-MFG-004, GAI-MFG-005, GAI-MFG-006, GAI-MFG-007, GAI-MFG-008, GAI-MFG-009)
    if (msg.includes('show manufacturing cockpit') || msg.includes('manufacturing intelligence') || msg.includes('production scheduling') || msg.includes('dynamic rescheduling') || msg.includes('multi-plant optimization') || msg.includes('closed-loop factory') || msg.includes('sustainability intelligence') || msg.includes('factory command center')) {
      return {
        intentType: 'Search',
        module: 'Manufacturing',
        entities: { target: 'manufacturing_dashboard' }
      };
    }

    // Sustainability & ESG Parsing (GAI-ESG-001, GAI-ESG-002, GAI-ESG-003, GAI-ESG-004, GAI-ESG-005, GAI-ESG-006, GAI-ESG-007, GAI-ESG-008, GAI-ESG-009)
    if (msg.includes('show sustainability cockpit') || msg.includes('sustainability intelligence') || msg.includes('esg score') || msg.includes('carbon intelligence') || msg.includes('green roi engine') || msg.includes('energy optimization') || msg.includes('circular manufacturing')) {
      return {
        intentType: 'Search',
        module: 'Sustainability',
        entities: { target: 'sustainability_dashboard' }
      };
    }

    // Multi-Tenant SaaS Parsing (GAI-SAAS-001, GAI-SAAS-002, GAI-SAAS-003, GAI-SAAS-004, GAI-SAAS-005, GAI-SAAS-006, GAI-SAAS-007, GAI-SAAS-008, GAI-SAAS-009)
    if (msg.includes('show saas cockpit') || msg.includes('multi-tenant architecture') || msg.includes('tenant isolation') || msg.includes('white-label settings') || msg.includes('subscription configuration') || msg.includes('tenant success')) {
      return {
        intentType: 'Search',
        module: 'SaaS',
        entities: { target: 'saas_dashboard' }
      };
    }

    // Developer Marketplace Parsing (GAI-ECO-001, GAI-ECO-002, GAI-ECO-003, GAI-ECO-004, GAI-ECO-005, GAI-ECO-006, GAI-ECO-007, GAI-ECO-008)
    if (msg.includes('show marketplace cockpit') || msg.includes('plugin architecture') || msg.includes('extension framework') || msg.includes('developer sdk') || msg.includes('extension sandbox') || msg.includes('low-code studio') || msg.includes('partner certification')) {
      return {
        intentType: 'Search',
        module: 'Marketplace',
        entities: { target: 'marketplace_dashboard' }
      };
    }

    // Vision 2035 Parsing (GAI-VISION-001, GAI-VISION-002, GAI-VISION-003, GAI-VISION-004, GAI-VISION-005, GAI-VISION-006, GAI-VISION-007, GAI-VISION-008)
    if (msg.includes('show vision cockpit') || msg.includes('vision 2035') || msg.includes('galaxy brain 2035') || msg.includes('future roadmap') || msg.includes('digital workforce') || msg.includes('final blueprint')) {
      return {
        intentType: 'Search',
        module: 'Vision',
        entities: { target: 'vision_dashboard' }
      };
    }

    // Universal Industry Intelligence Parsing (GAI-IND-001, GAI-IND-002, GAI-IND-003, GAI-IND-006, GAI-IND-007)
    if (msg.includes('industry config') || msg.includes('industry settings') || msg.includes('industry dashboard') || msg.includes('industry cockpit') || msg.includes('industry pack')) {
      return {
        intentType: 'Search',
        module: 'Industry',
        entities: { target: 'industry_dashboard' }
      };
    }

    if (msg.includes('demand increases by 30%') || msg.includes('simulate 30% demand') || msg.includes('demand increase 30%')) {
      return {
        intentType: 'Simulation',
        module: 'Industry',
        entities: { target: 'simulation_demand_30' }
      };
    }

    if (msg === 'select automotive industry' || msg === 'switch to automotive') {
      return { intentType: 'Action', module: 'Industry', entities: { target: 'switch_industry_automotive' } };
    }
    if (msg === 'select pharmaceutical industry' || msg === 'switch to pharmaceutical') {
      return { intentType: 'Action', module: 'Industry', entities: { target: 'switch_industry_pharmaceutical' } };
    }
    if (msg === 'select steel industry' || msg === 'switch to steel') {
      return { intentType: 'Action', module: 'Industry', entities: { target: 'switch_industry_steel' } };
    }
    if (msg === 'select textile industry' || msg === 'switch to textile') {
      return { intentType: 'Action', module: 'Industry', entities: { target: 'switch_industry_textile' } };
    }
    if (msg === 'select electronics industry' || msg === 'switch to electronics') {
      return { intentType: 'Action', module: 'Industry', entities: { target: 'switch_industry_electronics' } };
    }
    if (msg === 'select food industry' || msg === 'switch to food') {
      return { intentType: 'Action', module: 'Industry', entities: { target: 'switch_industry_food' } };
    }

    // Automotive Intelligence Parsing (GAI-AUTO-001, GAI-AUTO-002, GAI-AUTO-003, GAI-AUTO-004, GAI-AUTO-006, GAI-AUTO-007)
    if (msg.includes('automotive dashboard') || msg.includes('automotive cockpit') || msg.includes('automotive summary')) {
      return {
        intentType: 'Search',
        module: 'Automotive',
        entities: { target: 'automotive_dashboard' }
      };
    }

    if (msg.includes('show line-3 status') || msg.includes('show line 3 status') || msg.includes('line-3 status') || msg.includes('line 3 status')) {
      return {
        intentType: 'Search',
        module: 'Automotive',
        entities: { target: 'line3_status' }
      };
    }

    if (msg.includes('which robot requires maintenance next week') || msg.includes('robot requires maintenance') || msg.includes('predict robot failures')) {
      return {
        intentType: 'Prediction',
        module: 'Automotive',
        entities: { target: 'predict_robot_maintenance' }
      };
    }

    if (msg.includes('which supplier is affecting production today') || msg.includes('supplier affecting production')) {
      return {
        intentType: 'Search',
        module: 'Automotive',
        entities: { target: 'supplier_affecting_production' }
      };
    }

    if (msg.includes('supplier abc delays steel delivery') || msg.includes('supplier abc delays steel') || msg.includes('simulate supplier abc delay')) {
      return {
        intentType: 'Simulation',
        module: 'Automotive',
        entities: { target: 'simulation_supplier_abc_delay' }
      };
    }

    if (msg === 'source from supplier xyz') {
      return { intentType: 'Action', module: 'Automotive', entities: { target: 'source_supplier_xyz' } };
    }
    if (msg === 'reallocate inventory warehouse') {
      return { intentType: 'Action', module: 'Automotive', entities: { target: 'reallocate_inventory_warehouse' } };
    }

    // ECC Intelligence Parsing (GAI-ECC-001, GAI-ECC-002, GAI-ECC-003, GAI-ECC-004, GAI-ECC-005, GAI-ECC-006, GAI-ECC-007, GAI-ECC-008)
    if (msg.includes('ecc dashboard') || msg.includes('executive cockpit') || msg.includes('command center') || msg.includes('ecc summary') || msg.includes('how is the company performing today') || msg.includes('company performing today')) {
      return {
        intentType: 'Search',
        module: 'ECC',
        entities: { target: 'ecc_dashboard' }
      };
    }

    if (msg.includes('prepare board meeting') || msg.includes('prepare board presentation') || msg.includes('board meeting presentation') || msg.includes('prepare board')) {
      return {
        intentType: 'Search',
        module: 'ECC',
        entities: { target: 'prepare_board_meeting' }
      };
    }

    if (msg.includes('prepare today\'s ceo report') || msg.includes('prepare todays ceo report') || msg.includes('ceo report') || msg.includes('executive report') || msg.includes('prepare today\'s report') || msg.includes('prepare todays report')) {
      return {
        intentType: 'Search',
        module: 'ECC',
        entities: { target: 'ceo_report' }
      };
    }

    if (msg.includes('demand increases by 20') || msg.includes('demand increase by 20') || msg.includes('demand increase 20') || msg.includes('simulate 20 demand increase')) {
      return {
        intentType: 'Simulation',
        module: 'ECC',
        entities: { target: 'simulation_demand_20' }
      };
    }

    if (msg.includes('supplier closes factory') || msg.includes('what happens if supplier closes factory') || msg.includes('primary supplier closes factory')) {
      return {
        intentType: 'Explanation',
        module: 'ECC',
        entities: { target: 'supplier_closes_factory_playbook' }
      };
    }

    if (msg === 'activate alternative suppliers') {
      return { intentType: 'Action', module: 'ECC', entities: { target: 'activate_alternative_suppliers' } };
    }
    if (msg === 'adjust production schedule') {
      return { intentType: 'Action', module: 'ECC', entities: { target: 'adjust_production_schedule' } };
    }

    // Asset Intelligence Parsing (GAI-AST-001, GAI-AST-002, GAI-AST-003, GAI-AST-004, GAI-AST-006, GAI-AST-007)
    if (msg.includes('asset dashboard') || msg.includes('asset summary') || msg.includes('asset overview') || msg.includes('asset register') || msg.includes('asset lifecycle')) {
      return {
        intentType: 'Search',
        module: 'Asset',
        entities: { target: 'asset_dashboard' }
      };
    }

    if (msg.includes('which machine is least utilized') || msg.includes('least utilized machine') || msg.includes('idle assets') || msg.includes('underutilized assets') || msg.includes('least utilized assets')) {
      return {
        intentType: 'Search',
        module: 'Asset',
        entities: { target: 'least_utilized_assets' }
      };
    }

    if (msg.includes('why should machine m-08 be replaced') || msg.includes('why should machine m08 be replaced') || msg.includes('why should m-08 be replaced') || msg.includes('why should m08 be replaced') || msg.includes('why replace machine m-08') || msg.includes('why replace machine m08')) {
      return {
        intentType: 'Explanation',
        module: 'Asset',
        entities: { target: 'm08_replacement_explanation' }
      };
    }

    if (msg.includes('what happens if we replace machine m-08') || msg.includes('what happens if we replace machine m08') || msg.includes('replace machine m-08 simulation') || msg.includes('simulate replace machine m-08')) {
      return {
        intentType: 'Simulation',
        module: 'Asset',
        entities: { target: 'simulation_replace_m08' }
      };
    }

    if (msg.includes('we delay replacement for 2 years') || msg.includes('delay replacement for 2 years') || msg.includes('delay replacement by 2 years') || msg.includes('delay replacement simulation')) {
      return {
        intentType: 'Simulation',
        module: 'Asset',
        entities: { target: 'simulation_delay_replacement_2_years' }
      };
    }

    if (msg.includes('maintenance costs continue to rise') || msg.includes('machine maintenance costs continue to rise') || msg.includes('asset maintenance costs continue to rise')) {
      return {
        intentType: 'Explanation',
        module: 'Asset',
        entities: { target: 'maintenance_costs_rising_playbook' }
      };
    }

    if (msg === 'replace machine next shutdown') {
      return { intentType: 'Action', module: 'Asset', entities: { target: 'replace_machine_next_shutdown' } };
    }
    if (msg === 'audit spare parts reuse') {
      return { intentType: 'Action', module: 'Asset', entities: { target: 'audit_spare_parts_reuse' } };
    }

    // Maintenance Intelligence Parsing (GAI-MNT-001, GAI-MNT-002, GAI-MNT-003, GAI-MNT-004, GAI-MNT-006, GAI-MNT-007)
    if (msg.includes('maintenance dashboard') || msg.includes('maintenance summary') || msg.includes('maintenance overview') || msg.includes('asset reliability') || msg.includes('equipment performance')) {
      return {
        intentType: 'Search',
        module: 'Maintenance',
        entities: { target: 'maintenance_dashboard' }
      };
    }

    if (msg.includes('most likely to fail next week') || msg.includes('fail next week') || msg.includes('predict machine failures')) {
      return {
        intentType: 'Prediction',
        module: 'Maintenance',
        entities: { target: 'predict_failure_next_week' }
      };
    }

    if (msg.includes('why did machine m-25 fail') || msg.includes('why did machine m25 fail') || msg.includes('m-25 failure cause') || msg.includes('why did m-25 fail') || msg.includes('why did m25 fail')) {
      return {
        intentType: 'Explanation',
        module: 'Maintenance',
        entities: { target: 'm25_failure_explanation' }
      };
    }

    if (msg.includes('machine m-10 is stopped') || msg.includes('machine m10 is stopped') || msg.includes('stopped for preventive maintenance') || msg.includes('stopped for pm tomorrow')) {
      return {
        intentType: 'Simulation',
        module: 'Maintenance',
        entities: { target: 'simulation_m10_pm_tomorrow' }
      };
    }

    if (msg.includes('pm is delayed by one month') || msg.includes('pm delayed by 1 month') || msg.includes('maintenance delayed one month')) {
      return {
        intentType: 'Simulation',
        module: 'Maintenance',
        entities: { target: 'simulation_pm_delayed_one_month' }
      };
    }

    if (msg.includes('machine failures are increasing') || msg.includes('failures are increasing') || msg.includes('machine breakdowns are increasing')) {
      return {
        intentType: 'Explanation',
        module: 'Maintenance',
        entities: { target: 'machine_failures_increasing_playbook' }
      };
    }

    if (msg === 'schedule maintenance this weekend') {
      return { intentType: 'Action', module: 'Maintenance', entities: { target: 'schedule_maintenance_weekend' } };
    }
    if (msg === 'order critical bearings') {
      return { intentType: 'Action', module: 'Maintenance', entities: { target: 'order_critical_bearings' } };
    }

    // Costing Intelligence Parsing (GAI-COST-001, GAI-COST-002, GAI-COST-003, GAI-COST-007, GAI-COST-008)
    if (msg.includes('costing dashboard') || msg.includes('costing summary') || msg.includes('costing overview') || msg.includes('manufacturing cost') || msg.includes('overhead summary') || msg.includes('variance summary')) {
      return {
        intentType: 'Search',
        module: 'Costing',
        entities: { target: 'costing_dashboard' }
      };
    }

    if (msg.includes('which product generates the highest profit') || msg.includes('highest profit product') || msg.includes('most profitable product') || msg.includes('product profitability') ||
        rawMsg.includes('which product generates the highest profit') || rawMsg.includes('highest profit product') || rawMsg.includes('most profitable product') || rawMsg.includes('product profitability') ||
        msg.includes('which material generates the highest profit') || msg.includes('highest profit material') || msg.includes('most profitable material') || msg.includes('material profitability')) {
      return {
        intentType: 'Search',
        module: 'Costing',
        entities: { target: 'highest_profit_product' }
      };
    }

    if (msg.includes('why did product a become more expensive') || msg.includes('why did product a cost increase') || msg.includes('product a price rise') || msg.includes('product a more expensive') ||
        rawMsg.includes('why did product a become more expensive') || rawMsg.includes('why did product a cost increase') || rawMsg.includes('product a price rise') || rawMsg.includes('product a more expensive') ||
        msg.includes('why did material a become more expensive') || msg.includes('why did material a cost increase') || msg.includes('material a price rise') || msg.includes('material a more expensive')) {
      return {
        intentType: 'Explanation',
        module: 'Costing',
        entities: { target: 'product_a_cost_increase' }
      };
    }

    if (msg.includes('steel prices increase by 10%') || msg.includes('steel price 10% simulation') || msg.includes('simulate 10% steel')) {
      return {
        intentType: 'Simulation',
        module: 'Costing',
        entities: { target: 'simulation_steel_10' }
      };
    }

    if (msg.includes('labor cost decreases by 5%') || msg.includes('labor decrease by 5%') || msg.includes('simulate 5% labor')) {
      return {
        intentType: 'Simulation',
        module: 'Costing',
        entities: { target: 'simulation_labor_5' }
      };
    }

    if (msg.includes('production volume doubles') || msg.includes('production volume double') || msg.includes('simulate production volume double')) {
      return {
        intentType: 'Simulation',
        module: 'Costing',
        entities: { target: 'simulation_volume_double' }
      };
    }

    if (msg.includes('product profitability has fallen') || msg.includes('product profitability fell') || msg.includes('profitability has fallen') || msg.includes('profitability fell') ||
        rawMsg.includes('product profitability has fallen') || rawMsg.includes('product profitability fell') || rawMsg.includes('profitability has fallen') || rawMsg.includes('profitability fell') ||
        msg.includes('material profitability has fallen') || msg.includes('material profitability fell')) {
      return {
        intentType: 'Explanation',
        module: 'Costing',
        entities: { target: 'profitability_fallen_playbook' }
      };
    }

    if (msg === 'renegotiate steel contracts') {
      return { intentType: 'Action', module: 'Costing', entities: { target: 'renegotiate_steel_contracts' } };
    }
    if (msg === 'reduce scrap rates') {
      return { intentType: 'Action', module: 'Costing', entities: { target: 'reduce_scrap_rates' } };
    }

    // Payroll Intelligence Parsing (GAI-PAY-001, GAI-PAY-002, GAI-PAY-003, GAI-PAY-006, GAI-PAY-007)
    if (msg.includes('payroll dashboard') || msg.includes('payroll summary') || msg.includes('payroll overview') || msg.includes('salary summary') || msg.includes('workforce cost')) {
      return {
        intentType: 'Search',
        module: 'Payroll',
        entities: { target: 'payroll_dashboard' }
      };
    }

    if (msg.includes('why did payroll increase this month') || msg.includes('why payroll increased') || msg.includes('payroll cost increase') || msg.includes('why did payroll cost go up')) {
      return {
        intentType: 'Explanation',
        module: 'Payroll',
        entities: { target: 'payroll_increase' }
      };
    }

    if (msg.includes('overtime increases by 15%') || msg.includes('overtime increase simulation') || msg.includes('simulate 15% overtime')) {
      return {
        intentType: 'Simulation',
        module: 'Payroll',
        entities: { target: 'simulation_overtime_15' }
      };
    }

    if (msg.includes('hire 25 operators') || msg.includes('simulate hire 25') || msg.includes('hiring 25 operators')) {
      return {
        intentType: 'Simulation',
        module: 'Payroll',
        entities: { target: 'simulation_hire_25' }
      };
    }

    if (msg.includes('shift c operates every weekend') || msg.includes('shift c weekend') || msg.includes('weekend shift c')) {
      return {
        intentType: 'Simulation',
        module: 'Payroll',
        entities: { target: 'simulation_shift_c_weekend' }
      };
    }

    if (msg.includes('payroll cost increased significantly') || msg.includes('payroll costs have increased significantly')) {
      return {
        intentType: 'Explanation',
        module: 'Payroll',
        entities: { target: 'payroll_cost_high_playbook' }
      };
    }

    if (msg === 'optimize staffing') {
      return { intentType: 'Action', module: 'Payroll', entities: { target: 'optimize_staffing' } };
    }
    if (msg === 'reduce overtime hours') {
      return { intentType: 'Action', module: 'Payroll', entities: { target: 'reduce_overtime_hours' } };
    }

    // HR Intelligence Parsing (GAI-HR-001, GAI-HR-002, GAI-HR-003, GAI-HR-007)
    if (msg.includes('hr dashboard') || msg.includes('workforce summary') || msg.includes('talent dashboard') || msg.includes('hr overview') || msg.includes('talent summary') || msg.includes('workforce performance')) {
      return {
        intentType: 'Search',
        module: 'HR',
        entities: { target: 'hr_dashboard' }
      };
    }

    if (msg.includes('why has productivity decreased') || msg.includes('why productivity fell') || msg.includes('productivity decline') || msg.includes('productivity decrease')) {
      return {
        intentType: 'Explanation',
        module: 'HR',
        entities: { target: 'productivity_decrease' }
      };
    }

    if (msg.includes('production output is falling') || msg.includes('why is production output falling') || msg.includes('output falling')) {
      return {
        intentType: 'Explanation',
        module: 'HR',
        entities: { target: 'production_output_falling' }
      };
    }

    if (msg.includes('employee profile') || msg.includes('rahul sharma') || msg.includes('search employee') || msg.includes('employee details')) {
      return {
        intentType: 'Search',
        module: 'HR',
        entities: { target: 'employee_profile' }
      };
    }

    if (msg === 'assign operators') {
      return { intentType: 'Action', module: 'HR', entities: { target: 'assign_operators' } };
    }
    if (msg === 'reduce overtime') {
      return { intentType: 'Action', module: 'HR', entities: { target: 'reduce_overtime' } };
    }
    if (msg === 'create vacancies') {
      return { intentType: 'Action', module: 'HR', entities: { target: 'create_vacancies' } };
    }
    if (msg === 'reschedule overtime') {
      return { intentType: 'Action', module: 'HR', entities: { target: 'reschedule_overtime' } };
    }

    // Financial Intelligence Parsing (GAI-FIN-001, GAI-FIN-002, GAI-FIN-003, GAI-FIN-004, GAI-FIN-007)
    if (msg.includes('cfo dashboard') || msg.includes('finance dashboard') || msg.includes('financial dashboard') || msg.includes('financial summary') || msg.includes('cfo overview') || msg.includes('finance overview')) {
      return {
        intentType: 'Search',
        module: 'Finance',
        entities: { target: 'cfo_dashboard' }
      };
    }

    if (msg.includes('why did profit decrease') || msg.includes('why is profit down') || msg.includes('profit drop') || msg.includes('profit variance')) {
      return {
        intentType: 'Explanation',
        module: 'Finance',
        entities: { target: 'profit_decrease' }
      };
    }

    if (msg.includes('why is cash flow decreasing') || msg.includes('cash flow declining') || msg.includes('cash flow drop') || msg.includes('declining cash flow')) {
      return {
        intentType: 'Explanation',
        module: 'Finance',
        entities: { target: 'cash_flow_declining' }
      };
    }

    if (msg.includes('detect anomalies') || msg.includes('check anomalies') || msg.includes('detect financial anomalies') || msg.includes('show anomalies') || msg.includes('anomaly detection') || msg.includes('fraud detection')) {
      return {
        intentType: 'Monitoring',
        module: 'Finance',
        entities: { target: 'financial_anomalies' }
      };
    }

    if (msg === 'notify finance manager') {
      return { intentType: 'Action', module: 'Finance', entities: { target: 'notify_finance_manager' } };
    }
    if (msg === 'generate overdue report') {
      return { intentType: 'Action', module: 'Finance', entities: { target: 'generate_overdue_report' } };
    }
    if (msg === 'schedule reminders') {
      return { intentType: 'Action', module: 'Finance', entities: { target: 'schedule_reminders' } };
    }

    // Quality Intelligence Parsing (GAI-QUAL-001, GAI-QUAL-002, GAI-QUAL-003, GAI-QUAL-008)
    if (msg.includes('quality dashboard') || msg.includes('quality summary') || msg.includes('quality overview') || msg.includes('fpy status') || msg.includes('rejection rate')) {
      return {
        intentType: 'Search',
        module: 'Quality',
        entities: { target: 'quality_dashboard' }
      };
    }

    if (msg.includes('why did rejection increase') || msg.includes('why is rejection increasing') || msg.includes('rejection increase') || msg.includes('rejection spike')) {
      return {
        intentType: 'Explanation',
        module: 'Quality',
        entities: { target: 'rejection_increase' }
      };
    }

    if (msg.includes('why are customer complaints increasing') || msg.includes('complaints increase') || msg.includes('customer complaints rose')) {
      return {
        intentType: 'Explanation',
        module: 'Quality',
        entities: { target: 'complaints_increase' }
      };
    }

    if (msg.includes('generate spc chart') || msg.includes('show spc chart') || msg.includes('spc chart') || msg.includes('process capability')) {
      return {
        intentType: 'Visualization',
        module: 'Quality',
        entities: { target: 'spc_chart' }
      };
    }

    if (msg.includes('create corrective action') || msg.includes('create capa') || msg.includes('generate capa') || msg.includes('open capa')) {
      return {
        intentType: 'Action',
        module: 'Quality',
        entities: { target: 'create_capa' }
      };
    }

    // Production Intelligence Parsing (GAI-PROD-001, GAI-PROD-003, GAI-PROD-004)
    if (msg.includes('production dashboard') || msg.includes('manufacturing dashboard') || msg.includes('production overview') || msg.includes('manufacturing overview')) {
      return {
        intentType: 'Search',
        module: 'Production',
        entities: { target: 'production_dashboard' }
      };
    }

    if (msg.includes('factory status') || msg.includes('digital twin') || msg.includes('current factory status')) {
      return {
        intentType: 'Search',
        module: 'Production',
        entities: { target: 'factory_status' }
      };
    }

    if (msg.includes('why did production decrease') || msg.includes('why did production drop') || msg.includes('production decreased') || msg.includes('production decreased this month')) {
      return {
        intentType: 'Explanation',
        module: 'Production',
        entities: { target: 'production_decrease' }
      };
    }

    if (msg.includes('today\'s bottleneck') || msg.includes('bottleneck') || msg.includes('show bottleneck') || msg.includes('where is the bottleneck')) {
      return {
        intentType: 'Explanation',
        module: 'Production',
        entities: { target: 'bottleneck_detection' }
      };
    }

    if (msg.includes('move job po-4821') || msg.includes('move job po-4821 to work center 5')) {
      return {
        intentType: 'Action',
        module: 'Production',
        entities: { target: 'move_job' }
      };
    }

    // Stores / Inventory Intelligence Parsing (GAI-INV-001, GAI-INV-004)
    if (msg.includes('inventory dashboard') || msg.includes('stock summary') || msg.includes('warehouse inventory') || msg.includes('available stock') || msg.includes('stores dashboard') || msg.includes('stores summary') || msg.includes('current inventory') || msg.includes('current stock')) {
      return {
        intentType: 'Search',
        module: 'Stores',
        entities: { target: 'inventory_dashboard' }
      };
    }

    if (msg.includes('warehouse occupancy') || msg.includes('warehouse utilization') || msg.includes('occupancy heatmap') || msg.includes('bin utilization')) {
      return {
        intentType: 'Search',
        module: 'Stores',
        entities: { target: 'warehouse_dashboard' }
      };
    }

    if (msg.includes('why is production waiting') || msg.includes('why production waiting') || msg.includes('why did production stop') || msg.includes('why is production line 2 waiting')) {
      return {
        intentType: 'Explanation',
        module: 'Stores',
        entities: { target: 'production_waiting' }
      };
    }

    if (msg.includes('locate steel coil') || msg.includes('where is steel coil') || msg.includes('find steel coil') || msg.includes('locate material steel coil')) {
      return {
        intentType: 'Search',
        module: 'Stores',
        entities: { target: 'locate_material', item: 'Steel Coil' }
      };
    }

    if (msg.includes('predict inventory shortage') || msg.includes('inventory shortage forecast') || msg.includes('safety stock depletion') || msg.includes('stockout forecast')) {
      return {
        intentType: 'Forecast',
        module: 'Stores',
        entities: { target: 'inventory_forecast' }
      };
    }

    if (msg === 'transfer stock') {
      return {
        intentType: 'Action',
        module: 'Stores',
        entities: { target: 'transfer_stock' }
      };
    }

    if (msg === 'show warehouse occupancy') {
      return {
        intentType: 'Search',
        module: 'Stores',
        entities: { target: 'warehouse_dashboard' }
      };
    }

    if (msg === 'show inventory dashboard') {
      return {
        intentType: 'Search',
        module: 'Stores',
        entities: { target: 'inventory_dashboard' }
      };
    }

    // Purchase Intelligence / Procurement Parsing (GAI-PUR-001, GAI-PUR-006)
    if (msg.includes('purchase dashboard') || msg.includes('procurement dashboard') || msg.includes('purchase overview') || msg.includes('procurement overview')) {
      return {
        intentType: 'Search',
        module: 'Purchase',
        entities: { target: 'purchase_dashboard' }
      };
    }

    if (msg.includes('steel procurement delayed') || msg.includes('steel delayed') || msg.includes('steel delay') || msg.includes('why is steel delayed')) {
      return {
        intentType: 'Explanation',
        module: 'Purchase',
        entities: { target: 'steel_delay' }
      };
    }

    if (msg.includes('procurement cost increase') || msg.includes('why did procurement cost') || msg.includes('procurement cost increased')) {
      return {
        intentType: 'Explanation',
        module: 'Purchase',
        entities: { target: 'procurement_cost_increase' }
      };
    }

    if (msg.includes('supplier performance') || msg.includes('best performing supplier') || msg.includes('supplier ranking') || msg.includes('top suppliers')) {
      return {
        intentType: 'Search',
        module: 'Purchase',
        entities: { target: 'supplier_performance' }
      };
    }

    if (msg === 'view contract details') {
      return {
        intentType: 'Search',
        module: 'Purchase',
        entities: { target: 'contract_details' }
      };
    }

    if (msg === 'consolidate pos') {
      return {
        intentType: 'Action',
        module: 'Purchase',
        entities: { target: 'consolidate_pos' }
      };
    }

    // Sales Intelligence Parsing (GAI-SAL-001, GAI-SAL-003)
    if (msg.includes('sales dashboard') || msg.includes('executive sales dashboard') || msg.includes('sales overview dashboard')) {
      return {
        intentType: 'Search',
        module: 'Sales',
        entities: { target: 'sales_dashboard' }
      };
    }

    if (msg.includes('sales decrease') || msg.includes('decrease this month') || msg.includes('why sales fell') || msg.includes('decrease sales')) {
      return {
        intentType: 'Explanation',
        module: 'Sales',
        entities: { target: 'sales_decrease' }
      };
    }

    // "Create a quotation for Customer ABC for 500 Gear Assemblies"
    const quoteRegex = /create\s+(?:a\s+)?quotation\s+for\s+([\w\s]+)\s+for\s+(\d+)\s+([\w\s]+)/i;
    const quoteMatch = rawMsg.match(quoteRegex);
    if (quoteMatch) {
      return {
        intentType: 'Create',
        module: 'Sales',
        entities: { 
          target: 'quotation', 
          customer: quoteMatch[1].trim(), 
          quantity: parseInt(quoteMatch[2], 10), 
          item: quoteMatch[3].trim() 
        }
      };
    }

    // Common Options (Master Data Intelligence) Parsing (GAI-CO-001)
    if (msg.includes('master data health') || msg.includes('master summary') || msg.includes('master health') || msg.includes('master data summary')) {
      return {
        intentType: 'Search',
        module: 'CommonOptions',
        entities: { target: 'master_health' }
      };
    }

    if (msg.includes('create item group motor parts') || msg.includes('create material group motor parts')) {
      return {
        intentType: 'Create',
        module: 'CommonOptions',
        entities: { target: 'item_group_duplicate', name: 'Motor Parts' }
      };
    }

    if (msg === 'merge with existing') {
      return {
        intentType: 'Action',
        module: 'CommonOptions',
        entities: { target: 'merge_groups' }
      };
    }

    if (msg === 'continue & create new') {
      return {
        intentType: 'Create',
        module: 'CommonOptions',
        entities: { target: 'create_new_group' }
      };
    }

    if (msg === 'view existing') {
      return {
        intentType: 'Search',
        module: 'CommonOptions',
        entities: { target: 'view_existing_group' }
      };
    }

    // Administrative Command Parsing (GAI-SA-001)
    if (msg.includes('admin summary') || msg.includes('system health') || msg.includes('admin overview') || msg.includes('administrative overview') || msg.includes('admin dashboard')) {
      return {
        intentType: 'Search',
        module: 'SystemAdmin',
        entities: { target: 'admin_dashboard' }
      };
    }

    // "Give Purchase access to Rahul Sharma"
    const grantRegex = /give\s+([\w\s]+)\s+access\s+to\s+([\w\s]+)/i;
    const grantMatch = rawMsg.match(grantRegex);
    if (grantMatch) {
      return {
        intentType: 'Update',
        module: 'SystemAdmin',
        entities: { target: 'permissions', access: grantMatch[1].trim(), user: grantMatch[2].trim() }
      };
    }

    // "Close FY 2025-2026"
    const closeFyRegex = /close\s+fy\s+([\d-]+)/i;
    const closeFyMatch = rawMsg.match(closeFyRegex);
    if (closeFyMatch) {
      return {
        intentType: 'Action',
        module: 'SystemAdmin',
        entities: { target: 'close_year', year: closeFyMatch[1] }
      };
    }

    // "Show failed login attempts"
    if (msg.includes('failed login') || msg.includes('login failure') || msg.includes('failed attempts')) {
      return {
        intentType: 'Monitoring',
        module: 'SystemAdmin',
        entities: { target: 'failed_logins' }
      };
    }

    // Financial Approval parsing: Check if user asks to approve but PO ID is missing
    const approvalRegex = /approve\s+(?:purchase\s+order|po)/i;
    if (approvalRegex.test(rawMsg)) {
      if (!poMatch) {
        return {
          intentType: 'Clarification',
          module: 'Purchase',
          entities: {},
          isAmbiguous: true,
          clarificationQuestion: "To approve this transaction, please select or specify the Purchase Order ID:",
          clarificationOptions: ["PO-7812 (₹50,000)", "PO-4589 (₹1,50,000)", "PO-1132 (₹15,00,000)"]
        };
      }
    }

    // If PO ID matches, process the approval with the corresponding mocked amount
    if (poMatch) {
      const poId = poMatch[0].toUpperCase();
      let amount = 50000;
      if (poId === 'PO-4589') amount = 150000;
      if (poId === 'PO-1132') amount = 1500000;

      return {
        intentType: 'Approve',
        module: 'Purchase',
        entities: { target: 'purchase_order', poId, amount }
      };
    }

    // Explicit Button Action Mapping
    if (msg === 'this week') {
      return { intentType: 'Analytics', module: 'Sales', entities: { period: 'week' } };
    }
    if (msg === 'this month') {
      return { intentType: 'Analytics', module: 'Sales', entities: { period: 'month' } };
    }
    if (msg === 'custom date range') {
      return { intentType: 'Clarification', module: 'Sales', entities: { period: 'custom' } };
    }
    if (msg === 'view customers') {
      return { intentType: 'Search', module: 'Sales', entities: { target: 'customers' } };
    }
    if (msg === 'generate report' || msg === 'export' || msg === 'export to pdf' || msg === 'generate supplier report') {
      return { intentType: 'Reporting', module: 'System', entities: { action: 'export' } };
    }
    if (msg === 'forecast next week' || msg.includes('forecast') || msg.includes('predict') || msg.includes('estimate') || msg.includes('project')) {
      return { intentType: 'Forecast', module: 'Sales', entities: { target: 'sales_forecast' } };
    }
    if (msg === 'schedule maintenance') {
      return { intentType: 'Action', module: 'Maintenance', entities: { target: 'm12_maintenance' } };
    }
    if (msg === 'email plant manager') {
      return { intentType: 'Notification', module: 'Production', entities: { action: 'email' } };
    }
    if (msg === 'view alternate suppliers') {
      return { intentType: 'Search', module: 'Purchase', entities: { target: 'alternate_suppliers' } };
    }
    if (msg === 'draft warning email') {
      return { intentType: 'Action', module: 'Purchase', entities: { target: 'warning_email' } };
    }

    // Cross-Module Reasoning Queries (GAI-KE-002)
    if (msg.includes('delay') && msg.includes('customer')) {
      return { 
        intentType: 'Explanation', 
        module: 'KnowledgeEngine', 
        entities: { target: 'customer_delay', customer: 'ABC' } 
      };
    }
    if (msg.includes('shipping') || msg.includes('shipped')) {
      return { 
        intentType: 'Explanation', 
        module: 'KnowledgeEngine', 
        entities: { target: 'material_shipping', material: 'A' } 
      };
    }

    // 5. Smarter general "sales" query handler (Clarification strategy)
    if (msg.includes('sales') || msg.includes('revenue') || msg.includes('turnover') || msg.includes('billing')) {
      if (msg.includes('today')) {
        return { intentType: 'Information', module: 'Sales', entities: { type: 'today_sales' } };
      }
      if (msg.includes('week')) {
        return { intentType: 'Analytics', module: 'Sales', entities: { period: 'week' } };
      }
      if (msg.includes('month')) {
        return { intentType: 'Analytics', module: 'Sales', entities: { period: 'month' } };
      }
      
      return { 
        intentType: 'Clarification', 
        module: 'Sales', 
        entities: {},
        isAmbiguous: true,
        clarificationQuestion: "Which period would you like to view?",
        clarificationOptions: ["Today", "This Week", "This Month", "Custom Date Range"]
      };
    }

    // 6. Smarter general "purchase" / "procurement" query handler (GAI-PUR-007)
    if (msg.includes('purchase') || msg.includes('procurement') || msg.includes('buying')) {
      if (msg.includes('today')) {
        return { intentType: 'Information', module: 'Purchase', entities: { target: 'today_purchases' } };
      }
      if (msg.includes('month') || msg.includes('spend')) {
        return { intentType: 'Analytics', module: 'Purchase', entities: { target: 'monthly_spend' } };
      }
      return {
        intentType: 'Search',
        module: 'Purchase',
        entities: { target: 'purchase_dashboard' }
      };
    }

    // 7. General HR module keywords
    if (msg.includes('hr') || msg.includes('human resources') || msg.includes('workforce') || msg.includes('employee') || msg.includes('staff') || msg.includes('attendance') || msg.includes('leave') || msg.includes('absent') || msg.includes('recruitment')) {
      return {
        intentType: 'Search',
        module: 'HR',
        entities: { target: 'hr_dashboard' }
      };
    }

    // 8. General Quality module keywords
    if (msg.includes('quality') || msg.includes('rejection') || msg.includes('defect') || msg.includes('fpy') || msg.includes('complaint')) {
      if (msg.includes('spc') || msg.includes('chart') || msg.includes('capability') || msg.includes('cpk')) {
        return { intentType: 'Visualization', module: 'Quality', entities: { target: 'spc_chart' } };
      }
      if (msg.includes('rejection') && (msg.includes('increase') || msg.includes('spike') || msg.includes('rose') || msg.includes('high'))) {
        return { intentType: 'Explanation', module: 'Quality', entities: { target: 'rejection_increase' } };
      }
      if (msg.includes('complaint') && (msg.includes('increase') || msg.includes('rise') || msg.includes('spike'))) {
        return { intentType: 'Explanation', module: 'Quality', entities: { target: 'complaints_increase' } };
      }
      return {
        intentType: 'Search',
        module: 'Quality',
        entities: { target: 'quality_dashboard' }
      };
    }

    // 9. General Finance module keywords
    if (msg.includes('finance') || msg.includes('financial') || msg.includes('profit') || msg.includes('cash') || msg.includes('ledger') || msg.includes('invoice') || msg.includes('payable') || msg.includes('receivable') || msg.includes('accounts')) {
      if (msg.includes('overdue invoice') || msg.includes('list overdue invoices')) {
        return { intentType: 'Search', module: 'Finance', entities: { type: 'overdue_invoices' } };
      }
      return {
        intentType: 'Search',
        module: 'Finance',
        entities: { target: 'cfo_dashboard' }
      };
    }

    // 9.5 General Payroll module keywords
    if (msg.includes('payroll') || msg.includes('salary') || msg.includes('compensation') || msg.includes('payslip') || msg.includes('esi') || msg.includes('pf') || msg.includes('provident fund')) {
      return {
        intentType: 'Search',
        module: 'Payroll',
        entities: { target: 'payroll_dashboard' }
      };
    }

    // 9.7 General Costing module keywords
    if (msg.includes('costing') || msg.includes('manufacturing cost') || msg.includes('product cost') || msg.includes('material cost') || rawMsg.includes('product cost') || msg.includes('variance') || msg.includes('profitability') || msg.includes('overhead')) {
      return {
        intentType: 'Search',
        module: 'Costing',
        entities: { target: 'costing_dashboard' }
      };
    }

    // 9.8 General Maintenance module keywords
    if (msg.includes('maintenance') || msg.includes('downtime') || msg.includes('breakdown') || msg.includes('mtbf') || msg.includes('mttr') || msg.includes('equipment health') || msg.includes('machine health') || msg.includes('failed machine') || msg.includes('spare part') || msg.includes('technician')) {
      return {
        intentType: 'Search',
        module: 'Maintenance',
        entities: { target: 'maintenance_dashboard' }
      };
    }

    // 9.9 General Asset module keywords
    if (msg.includes('asset') || msg.includes('fixed asset') || msg.includes('depreciation') || msg.includes('capital planning') || msg.includes('tco') || msg.includes('book value') || msg.includes('amortization')) {
      return {
        intentType: 'Search',
        module: 'Asset',
        entities: { target: 'asset_dashboard' }
      };
    }

    // 9.10 General ECC module keywords
    if (msg.includes('ecc') || msg.includes('executive cockpit') || msg.includes('command center') || msg.includes('executive briefing') || msg.includes('board meeting') || msg.includes('company performance') || msg.includes('overall business health')) {
      return {
        intentType: 'Search',
        module: 'ECC',
        entities: { target: 'ecc_dashboard' }
      };
    }

    // 9.11 General Automotive module keywords
    if (msg.includes('automotive') || msg.includes('line-3') || msg.includes('takt time') || msg.includes('cycle time') || msg.includes('jit') || msg.includes('just-in-time') || msg.includes('robot') || msg.includes('supplier abc')) {
      return {
        intentType: 'Search',
        module: 'Automotive',
        entities: { target: 'automotive_dashboard' }
      };
    }

    // 9.12 General Industry configuration module keywords
    if (msg.includes('industry configuration') || msg.includes('industry config') || msg.includes('industry settings') || msg.includes('industry cockpit') || msg.includes('industry pack') || msg.includes('switch industry')) {
      return {
        intentType: 'Search',
        module: 'Industry',
        entities: { target: 'industry_dashboard' }
      };
    }

    // 9.13 General Galaxy Brain module keywords
    if (msg.includes('galaxy brain') || msg.includes('model adapter') || msg.includes('planner agent') || msg.includes('router agent') || msg.includes('explainability pipeline') || msg.includes('security agent')) {
      return {
        intentType: 'Search',
        module: 'ECC',
        entities: { target: 'model_abstraction_config' }
      };
    }

    // 9.14 General Conversation & Prompt Engine keywords
    if (msg.includes('prompt') || msg.includes('sop') || msg.includes('user manual') || msg.includes('clarification') || msg.includes('voice alert')) {
      return {
        intentType: 'Search',
        module: 'Conversation',
        entities: { target: 'prompt_cockpit' }
      };
    }

    // 9.15 General Forecasting module keywords
    if (msg.includes('forecast') || msg.includes('predict') || msg.includes('churn') || msg.includes('supplier risk') || msg.includes('run out')) {
      return {
        intentType: 'Search',
        module: 'Prediction',
        entities: { target: 'prediction_dashboard' }
      };
    }

    // 9.16 General Decision module keywords
    if (msg.includes('recommend') || msg.includes('should we') || msg.includes('decision') || msg.includes('what should we do') || msg.includes('build another production line')) {
      return {
        intentType: 'Search',
        module: 'Decision',
        entities: { target: 'recommendation_dashboard' }
      };
    }

    // 9.17 General Workflow module keywords
    if (msg.includes('workflow') || msg.includes('automate') || msg.includes('active workflows') || msg.includes('approval gate') || msg.includes('sla')) {
      return {
        intentType: 'Search',
        module: 'Workflow',
        entities: { target: 'workflow_dashboard' }
      };
    }

    // 9.18 General BI & Reporting module keywords
    if (msg.includes('report') || msg.includes('chart') || msg.includes('analytics') || msg.includes('bi') || msg.includes('kpi') || msg.includes('board report')) {
      return {
        intentType: 'Search',
        module: 'BI',
        entities: { target: 'bi_dashboard' }
      };
    }

    // 9.19 General Alert & Notification module keywords
    if (msg.includes('alert') || msg.includes('notification') || msg.includes('downtime alert') || msg.includes('downtime warning') || msg.includes('anomaly')) {
      return {
        intentType: 'Search',
        module: 'Alert',
        entities: { target: 'alerts_dashboard' }
      };
    }

    // 9.20 General Mobile module keywords
    if (msg.includes('mobile') || msg.includes('phone') || msg.includes('voice assistant') || msg.includes('camera') || msg.includes('scan') || msg.includes('offline')) {
      return {
        intentType: 'Search',
        module: 'Mobile',
        entities: { target: 'mobile_assistant' }
      };
    }

    // 9.21 General Backend module keywords
    if (msg.includes('backend') || msg.includes('gateway') || msg.includes('microservice') || msg.includes('kafka') || msg.includes('rabbitmq') || msg.includes('kubernetes')) {
      return {
        intentType: 'Search',
        module: 'Backend',
        entities: { target: 'backend_dashboard' }
      };
    }

    // 9.22 General Database module keywords
    if (msg.includes('database') || msg.includes('postgres') || msg.includes('sql') || msg.includes('pgvector') || msg.includes('query latency') || msg.includes('data quality') || msg.includes('etl') || msg.includes('index')) {
      return {
        intentType: 'Search',
        module: 'Database',
        entities: { target: 'database_dashboard' }
      };
    }

    // 9.23 General Integration module keywords
    if (msg.includes('api') || msg.includes('sdk') || msg.includes('webhook') || msg.includes('websocket') || msg.includes('graphql') || msg.includes('rest') || msg.includes('swagger')) {
      return {
        intentType: 'Search',
        module: 'Integration',
        entities: { target: 'integration_dashboard' }
      };
    }

    // 9.24 General Frontend module keywords
    if (msg.includes('frontend') || msg.includes('ui') || msg.includes('ux') || msg.includes('theme') || msg.includes('accessibility') || msg.includes('responsive') || msg.includes('search everything')) {
      return {
        intentType: 'Search',
        module: 'Frontend',
        entities: { target: 'frontend_dashboard' }
      };
    }

    // 9.25 General DevOps module keywords
    if (msg.includes('devops') || msg.includes('infrastructure') || msg.includes('ci/cd') || msg.includes('docker') || msg.includes('replicas') || msg.includes('scale up') || msg.includes('scale down') || msg.includes('canary') || msg.includes('blue-green') || msg.includes('disaster') || msg.includes('backup strategy')) {
      return {
        intentType: 'Search',
        module: 'DevOps',
        entities: { target: 'devops_dashboard' }
      };
    }

    // 9.26 General Implementation module keywords
    if (msg.includes('implementation') || msg.includes('rollout') || msg.includes('readiness') || msg.includes('checklist') || msg.includes('hypercare') || msg.includes('governance committee') || msg.includes('pilot success') || msg.includes('project timeline') || msg.includes('milestones')) {
      return {
        intentType: 'Search',
        module: 'Implementation',
        entities: { target: 'implementation_dashboard' }
      };
    }

    // 9.27 General Testing module keywords
    if (msg.includes('testing') || msg.includes('validation') || msg.includes('qa') || msg.includes('hallucination') || msg.includes('regression') || msg.includes('injection') || msg.includes('benchmark') || msg.includes('quality assurance')) {
      return {
        intentType: 'Search',
        module: 'Testing',
        entities: { target: 'testing_dashboard' }
      };
    }

    // 9.28 General Governance module keywords
    if (msg.includes('governance') || msg.includes('responsible ai') || msg.includes('bias') || msg.includes('maturity model') || msg.includes('decision audit') || msg.includes('risk classification') || msg.includes('incident management')) {
      return {
        intentType: 'Search',
        module: 'Governance',
        entities: { target: 'governance_dashboard' }
      };
    }

    // 9.29 General Galaxy Brain OS module keywords
    if (msg.includes('galaxy brain') || msg.includes('nervous system') || msg.includes('command center') || msg.includes('digital twin') || msg.includes('simulation') || msg.includes('health score') || msg.includes('multi-agent') || msg.includes('scenario simulation')) {
      return {
        intentType: 'Search',
        module: 'GalaxyBrainOS',
        entities: { target: 'galaxy_brain_os_dashboard' }
      };
    }

    // 9.30 General Security module keywords
    if (msg.includes('security') || msg.includes('zero trust') || msg.includes('vault') || msg.includes('key rotation') || msg.includes('abac') || msg.includes('threat detection') || msg.includes('incident response')) {
      return {
        intentType: 'Search',
        module: 'Security',
        entities: { target: 'security_dashboard' }
      };
    }

    // 9.31 General Smart Factory module keywords
    if (msg.includes('smart factory') || msg.includes('industrial iot') || msg.includes('predictive maintenance') || msg.includes('machine telemetry') || msg.includes('vision quality inspection') || msg.includes('energy intelligence') || msg.includes('industry 4.0') || msg.includes('opc ua') || msg.includes('scada') || msg.includes('plc')) {
      return {
        intentType: 'Search',
        module: 'SmartFactory',
        entities: { target: 'smart_factory_dashboard' }
      };
    }

    // 9.32 General LLMOps module keywords
    if (msg.includes('llmops') || msg.includes('model registry') || msg.includes('drift') || msg.includes('prompt library') || msg.includes('fine-tuning') || msg.includes('rag') || msg.includes('routing settings') || msg.includes('continuous learning')) {
      return {
        intentType: 'Search',
        module: 'LLMOps',
        entities: { target: 'llmops_dashboard' }
      };
    }

    // 9.33 General Knowledge module keywords
    if (msg.includes('knowledge management') || msg.includes('semantic search') || msg.includes('document index') || msg.includes('expertise graph') || msg.includes('expert lookup') || msg.includes('rag citations') || msg.includes('document lifecycle') || msg.includes('pdf ocr')) {
      return {
        intentType: 'Search',
        module: 'Knowledge',
        entities: { target: 'knowledge_dashboard' }
      };
    }

    // 9.34 General Decision Intelligence keywords
    if (msg.includes('decision cockpit') || msg.includes('prescriptive recommendation') || msg.includes('scenario planning') || msg.includes('decision intelligence') || msg.includes('executive scorecard') || msg.includes('root cause analysis') || msg.includes('self-service analytics') || msg.includes('narrative analytics')) {
      return {
        intentType: 'Search',
        module: 'Analytics',
        entities: { target: 'decision_dashboard' }
      };
    }

    // 9.35 General Manufacturing module keywords
    if (msg.includes('manufacturing cockpit') || msg.includes('manufacturing intelligence') || msg.includes('production scheduling') || msg.includes('dynamic rescheduling') || msg.includes('multi-plant optimization') || msg.includes('closed-loop factory') || msg.includes('sustainability intelligence') || msg.includes('factory command center')) {
      return {
        intentType: 'Search',
        module: 'Manufacturing',
        entities: { target: 'manufacturing_dashboard' }
      };
    }

    // 9.36 General Sustainability module keywords
    if (msg.includes('sustainability cockpit') || msg.includes('sustainability intelligence') || msg.includes('esg score') || msg.includes('carbon intelligence') || msg.includes('green roi engine') || msg.includes('energy optimization') || msg.includes('circular manufacturing')) {
      return {
        intentType: 'Search',
        module: 'Sustainability',
        entities: { target: 'sustainability_dashboard' }
      };
    }

    // 9.37 General SaaS module keywords
    if (msg.includes('saas cockpit') || msg.includes('multi-tenant architecture') || msg.includes('tenant isolation') || msg.includes('white-label settings') || msg.includes('subscription configuration') || msg.includes('tenant success')) {
      return {
        intentType: 'Search',
        module: 'SaaS',
        entities: { target: 'saas_dashboard' }
      };
    }

    // 9.38 General Developer Marketplace keywords
    if (msg.includes('marketplace cockpit') || msg.includes('plugin architecture') || msg.includes('extension framework') || msg.includes('developer sdk') || msg.includes('extension sandbox') || msg.includes('low-code studio') || msg.includes('partner certification')) {
      return {
        intentType: 'Search',
        module: 'Marketplace',
        entities: { target: 'marketplace_dashboard' }
      };
    }

    // 9.39 General Vision 2035 keywords
    if (msg.includes('vision cockpit') || msg.includes('vision 2035') || msg.includes('galaxy brain 2035') || msg.includes('future roadmap') || msg.includes('digital workforce') || msg.includes('final blueprint')) {
      return {
        intentType: 'Search',
        module: 'Vision',
        entities: { target: 'vision_dashboard' }
      };
    }

    // 10. General Production module keywords
    if (msg.includes('production') || msg.includes('manufacturing') || msg.includes('factory') || msg.includes('plant')) {
      return {
        intentType: 'Search',
        module: 'Production',
        entities: { target: 'production_dashboard' }
      };
    }

    if (msg.includes('supplier') || msg.includes('late')) {
      return { intentType: 'Analytics', module: 'Purchase', entities: { type: 'late_deliveries', period: 'this month' } };
    } else if (msg.includes('bar chart') || msg.includes('monthly sales')) {
      return { intentType: 'Visualization', module: 'Sales', entities: { type: 'monthly_chart' } };
    } else if (msg.includes('create sales order')) {
      return { intentType: 'Action', module: 'Sales', entities: { type: 'create_order', customer: 'Acme Corp' } };
    }
    
    // Default fallback
    return { intentType: 'Unknown', module: 'System', entities: { query: userMessage } };
  }
}

// 2. Permission Validation Engine (GAI-SEC-002, GAI-SEC-003, GAI-SEC-008)
export class PermissionEngine {
  public authorize(userRole: string, payload: IntentPayload): { authorized: boolean; explanation?: string } {
    // 1. Guest Restrictions
    if (userRole === 'Guest') {
      if (payload.intentType === 'Action' || payload.intentType === 'Approve' || payload.intentType === 'Update' || payload.intentType === 'Create') {
        return {
          authorized: false,
          explanation: "Access Denied: Your current role (Guest) does not have write, create, or approval privileges in Galaxy V3. Please switch roles to execute."
        };
      }
    }

    // 2. Administrative Action Restrictions (GAI-SA-002)
    if (payload.module === 'SystemAdmin') {
      if (userRole !== 'Admin') {
        return {
          authorized: false,
          explanation: `Access Denied: Administrative privileges are required to modify system parameters, close financial years, or manage roles/permissions in Galaxy V3. Your current role is: ${userRole}.`
        };
      }
    }

    // 3. Financial approval limit verification (GAI-SEC-003)
    if (payload.intentType === 'Approve' && payload.module === 'Purchase') {
      const amount = payload.entities.amount || 0;
      const poId = payload.entities.poId || 'PO';
      
      if (userRole === 'Supervisor') {
        const limit = 100000;
        if (amount > limit) {
          return {
            authorized: false,
            explanation: `Access Denied: You do not have permission to approve Purchase Order ${poId} for ₹${amount.toLocaleString('en-IN')} (Supervisor approval limit: ₹${limit.toLocaleString('en-IN')}). According to the approval workflow, this request has been forwarded to the Department Manager.`
          };
        }
      }
      
      if (userRole === 'Manager') {
        const limit = 1000000;
        if (amount > limit) {
          return {
            authorized: false,
            explanation: `Access Denied: You do not have permission to approve Purchase Order ${poId} for ₹${amount.toLocaleString('en-IN')} (Manager approval limit: ₹${limit.toLocaleString('en-IN')}). According to the approval workflow, this request has been forwarded to the Director.`
          };
        }
      }
    }

    return { authorized: true };
  }
}

// 3. Business Logic Orchestrator
export class OrchestratorEngine {
  public async execute(payload: IntentPayload): Promise<UniversalResponse> {
    
    // Handle Clarification Requests
    if (payload.isAmbiguous) {
      return {
        text: payload.clarificationQuestion || "Can you clarify your request?",
        isClarification: true,
        clarificationOptions: payload.clarificationOptions
      };
    }

    if (payload.intentType === 'Unknown') {
      return {
        text: `Command not recognized: "${payload.entities.query || 'unknown'}". Please try typing a valid ERP command or check the available quick-links in the sidebar.`
      };
    }

    // GAI-HR-001 HR Talent Intelligence Orchestration
    if (payload.module === 'HR') {
      if (payload.entities.target === 'hr_dashboard') {
        return {
          text: "Galaxy AI Human Resources Intelligence Dashboard loaded.",
          widget: "HrDashboard",
          insights: [
            "Total headcount is stable at 1,450 across all plants.",
            "Average operator attendance today is 94.2%.",
            "12 employees are currently on approved leaves.",
            "Active vacancies: 4 open roles in manufacturing divisions."
          ],
          recommendations: [
            "Initiate operator re-allocations to cover critical Shift B skill gaps.",
            "Evaluate recruitment pipeline cycle times for open CNC roles."
          ],
          followUpActions: ["Show Employee Profile", "Why has productivity decreased?", "Why is production output falling?"]
        };
      }

      if (payload.entities.target === 'employee_profile') {
        return {
          text: "Employee Profile Details: Rahul Sharma.",
          widget: "EmployeeProfile",
          insights: [
            "Name: Rahul Sharma",
            "Role: Production Lead (Plant B)",
            "Active Skills: CNC Machine Operations, 5S Audit Methodologies",
            "Appraisal Rank: Excellent (Promotable status active)"
          ],
          followUpActions: ["Show HR Dashboard"]
        };
      }

      if (payload.entities.target === 'productivity_decrease') {
        return {
          text: "Workforce productivity decreased by 8% this shift.",
          metrics: [
            { label: "Est. Prod Loss", value: "₹18 Lakhs", trend: "Negative" }
          ],
          insights: [
            "Operator attendance fell below target thresholds.",
            "Machine downtime increased by 14% on assembly lines.",
            "Overtime fatigue impacted shift cycle times (-6% speed).",
            "A skill mismatch was detected in Shift B (needs CNC certified operators).",
            "Training completion progress is delayed by 8 days."
          ],
          recommendations: [
            "Recruit two CNC machine operators immediately.",
            "Reschedule overtime shifts to mitigate fatigue spikes.",
            "Conduct operator refresher training workshops.",
            "Optimize shift allocation based on active skill profiles."
          ],
          followUpActions: ["Show HR Dashboard", "Create Vacancies", "Reschedule Overtime"]
        };
      }

      if (payload.entities.target === 'production_output_falling') {
        return {
          text: "HR Decision Playbook: Production Output Falling Detected.",
          metrics: [
            { label: "Est. Improvement", value: "+9%", trend: "Productivity" },
            { label: "Est. Savings", value: "₹42 Lakhs", trend: "Annual" }
          ],
          insights: [
            "Trained operator attendance declined by 8%.",
            "Overtime fatigue is increasing due to successive shifts.",
            "Absenteeism spiked in Shift B.",
            "A critical skill shortage in machine operation is active."
          ],
          recommendations: [
            "Assign trained operators from Plant B temporarily.",
            "Reduce overtime shift requirements to baseline levels.",
            "Recruit two CNC machine operators.",
            "Schedule skill enhancement training sessions."
          ],
          followUpActions: ["Assign Operators", "Reduce Overtime", "Show HR Dashboard"]
        };
      }

      if (payload.entities.target === 'assign_operators') {
        return {
          text: "Re-allocation complete: Assigned 3 certified operators from Plant B to Delhi Line 2. Status: Deployed (Starts tomorrow)."
        };
      }

      if (payload.entities.target === 'reduce_overtime') {
        return {
          text: "Overtime limit update complete: Set shift overtime caps to 2 hours maximum per worker. Expected fatigue drop: 15%."
        };
      }

      if (payload.entities.target === 'create_vacancies') {
        return {
          text: "Recruitment requisition draft prepared: Opening vacancies for 2 CNC Machine Operators (Job Grade: JG-04). Status: Sent for approval."
        };
      }

      if (payload.entities.target === 'reschedule_overtime') {
        return {
          text: "Shift scheduling re-aligned: Alternating weekend overtime rosters configured. Active starting 12-Jul."
        };
      }
    }

    // GAI-PAY-001 Payroll Intelligence Orchestration
    if (payload.module === 'Payroll') {
      if (payload.entities.target === 'payroll_dashboard') {
        return {
          text: "Galaxy AI Payroll Decision Dashboard loaded.",
          widget: "PayrollDashboard",
          insights: [
            "Total payroll cost is ₹3.8 Crore this month.",
            "1,450 employees successfully paid.",
            "Overtime cost is ₹22 Lakhs (highest in Assembly plant).",
            "Bonus liability is ₹14 Lakhs.",
            "ESI/PF compliance status: 100% compliant."
          ],
          recommendations: [
            "Run overtime simulation to evaluate Shift B floating schedules.",
            "Conduct GL salary audit for cost center CC-402."
          ],
          followUpActions: ["Why did payroll increase this month?", "Overtime increase simulation", "Simulate hire 25 operators"]
        };
      }

      if (payload.entities.target === 'payroll_increase') {
        return {
          text: "Payroll expenses increased by 8.4% this month.",
          metrics: [
            { label: "Est. Payroll Cost", value: "₹3.8 Crore", trend: "Normal" },
            { label: "Net Cost Increase", value: "₹32 Lakhs", trend: "Negative" }
          ],
          insights: [
            "Overtime payouts rose by 14% on manufacturing assembly lines.",
            "New employee hiring (Shift B additions) added ₹8.5 Lakhs.",
            "Annual salary revision increments were implemented.",
            "Performance incentives and bonuses payouts occurred.",
            "Holiday pay overheads due to national holidays."
          ],
          recommendations: [
            "Review overtime allocations in assembly departments.",
            "Optimize shift scheduling rosters to minimize overtime spikes.",
            "Monitor overtime-heavy cost centers."
          ],
          followUpActions: ["Show Payroll Dashboard", "Optimize Staffing", "Reduce Overtime Hours"]
        };
      }

      if (payload.entities.target === 'simulation_overtime_15') {
        return {
          text: "AI Simulation Result: 15% Overtime Payout Increase next month.",
          metrics: [
            { label: "Est. Payroll Increase", value: "+₹4.2 Lakhs", trend: "Negative" },
            { label: "Est. Profitability Impact", value: "-0.8%", trend: "Negative" }
          ],
          insights: [
            "Assembly and Quality Control departments will hold 85% of cost impact.",
            "Operating margin will decrease by approximately 0.8% due to labor cost overheads.",
            "Production throughput is estimated to increase by only 2% (diminishing return curves)."
          ],
          recommendations: [
            "Deny blanket overtime approvals; configure strict capping policies.",
            "Consider scheduling a floating Shift B to avoid overtime premiums."
          ],
          followUpActions: ["Show Payroll Dashboard"]
        };
      }

      if (payload.entities.target === 'simulation_hire_25') {
        return {
          text: "AI Simulation Result: Hiring 25 Operators.",
          metrics: [
            { label: "Est. Monthly Salary", value: "₹7.5 Lakhs", trend: "Increase" },
            { label: "Benefits Overhead", value: "₹1.8 Lakhs", trend: "Monthly" },
            { label: "Prod. Capacity Boost", value: "+14%", trend: "Positive" }
          ],
          insights: [
            "Annual financial impact is estimated at ₹1.12 Crore (Salary + Benefits + Admin).",
            "Plant B manufacturing throughput will expand, resolving active bottleneck queues."
          ],
          recommendations: [
            "Hiring is justified due to a 22% ROI return in backlog queue clearings.",
            "Proceed to recruitment module to draft operator requisition orders."
          ],
          followUpActions: ["Show Payroll Dashboard"]
        };
      }

      if (payload.entities.target === 'simulation_shift_c_weekend') {
        return {
          text: "AI Simulation Result: Shift C Operating Every Weekend.",
          metrics: [
            { label: "Est. Overtime Cost", value: "₹12.4 Lakhs", trend: "Negative" },
            { label: "Est. Production Gain", value: "+18%", trend: "Positive" },
            { label: "Cash Flow Impact", value: "₹24 Lakhs", trend: "Net Profit" }
          ],
          insights: [
            "Weekend energy utility charges will spike by 14% (₹2.1 Lakhs).",
            "Net cash flow is positive due to high margin delivery recoveries."
          ],
          recommendations: [
            "Approve weekend Shift C schedules for the next 3 weeks to clear backlogs."
          ],
          followUpActions: ["Show Payroll Dashboard"]
        };
      }

      if (payload.entities.target === 'payroll_cost_high_playbook') {
        return {
          text: "Payroll Decision Playbook: Payroll Costs Increased Significantly.",
          metrics: [
            { label: "Est. Savings", value: "₹1.2 Crores", trend: "Annual" }
          ],
          insights: [
            "Higher overtime rosters represent 64% of cost spike.",
            "Workforce count additions added to salary baseline allocations.",
            "Annual revisions and bonuses occurred."
          ],
          recommendations: [
            "Optimize staffing allocations across plants.",
            "Reduce unnecessary overtime caps to 2 hours max.",
            "Balance Shift A and B rosters.",
            "Improve production scheduling templates."
          ],
          followUpActions: ["Optimize Staffing", "Reduce Overtime Hours", "Show Payroll Dashboard"]
        };
      }

      if (payload.entities.target === 'optimize_staffing') {
        return {
          text: "Staffing Optimization complete: Shift rosters re-balanced. Transferred 2 floaters to Shift B. Estimated annual labor saving: ₹12 Lakhs."
        };
      }

      if (payload.entities.target === 'reduce_overtime_hours') {
        return {
          text: "Overtime capping applied: Capped weekend work hours to maximum 8 hours per team member. Status: Configured and saved."
        };
      }
    }

    // GAI-COST-001 Costing Intelligence Orchestration
    if (payload.module === 'Costing') {
      if (payload.entities.target === 'costing_dashboard') {
        return {
          text: "Galaxy AI Costing Decision Dashboard loaded.",
          widget: "CostingDashboard",
          insights: [
            "Manufacturing cost per unit is stable at ₹875.",
            "Gross Margin stands at 32.4%, and Net Margin at 18.6%.",
            "Cost Variance is +1.2% (unfavorable steel index pricing).",
            "Scrap Cost holds ₹8.4 Lakhs, and Rework Cost holds ₹4.2 Lakhs."
          ],
          recommendations: [
            "Initiate Forward Buying simulation for steel commodities.",
            "Inspect Line 3 scrap calibration settings."
          ],
          followUpActions: ["Which product generates the highest profit?", "Why did Product A become more expensive?", "Steel price 10% simulation"]
        };
      }

      if (payload.entities.target === 'highest_profit_product') {
        return {
          text: "Product Profitability Analysis: Highest Profit Product.",
          metrics: [
            { label: "Revenue", value: "₹4.8 Crore", trend: "Normal" },
            { label: "Gross Profit", value: "₹1.92 Crore", trend: "Positive" },
            { label: "Net Profit", value: "₹1.44 Crore" },
            { label: "Margin %", value: "40%", trend: "Positive" }
          ],
          insights: [
            "Product A (Control Valves) yields the highest net margin at 40%.",
            "Production cost compositions: Material 45%, Labor 25%, Machine 20%, Overheads 10%.",
            "Overall profitability is stable with an upward Q3 export trend."
          ],
          recommendations: [
            "Maximize marketing allocation for Control Valves.",
            "Ensure raw materials safety stocks are qualified for Q3 runs."
          ],
          followUpActions: ["Show Costing Dashboard"]
        };
      }

      if (payload.entities.target === 'product_a_cost_increase') {
        return {
          text: "Product Cost Analysis: Why Product A became more expensive.",
          metrics: [
            { label: "Cost Increase", value: "+9.6%", trend: "Negative" },
            { label: "Net Unit Impact", value: "₹84 / unit", trend: "Negative" }
          ],
          insights: [
            "Raw Materials cost index increase represents +5.2% unit overhead.",
            "Labor overtime hours represent +1.8% overhead.",
            "Machine downtime (core belt replacements) represents +1.1% overhead.",
            "Energy utility rates represent +0.6% overhead.",
            "Quality rework scrap adjustments represent +0.9% overhead."
          ],
          recommendations: [
            "Negotiate contract supplier steel index pricing caps.",
            "Implement scrap optimizations on Production Line 3.",
            "Increase machine utilization parameters.",
            "Optimize weekend operator overtime shifts."
          ],
          followUpActions: ["Show Costing Dashboard", "Renegotiate Steel Contracts", "Reduce Scrap Rates"]
        };
      }

      if (payload.entities.target === 'simulation_steel_10') {
        return {
          text: "AI Costing Simulation: 10% Steel Price Increase next quarter.",
          metrics: [
            { label: "Est. Cost Increase", value: "+₹38 / unit", trend: "Negative" },
            { label: "Gross Margin Impact", value: "-2.4%", trend: "Negative" },
            { label: "Annual Margin Impact", value: "-₹24 Lakhs" }
          ],
          insights: [
            "Hypothetical Scenario: Steel commodity index increases by 10%.",
            "This will require a 3.5% selling price adjustment to maintain active gross margin levels.",
            "Material cost share will increase from 45% to 48% of total product cost."
          ],
          recommendations: [
            "Approve forward buying contracts for 50 Tons of Steel Coil to hedge costs."
          ],
          followUpActions: ["Show Costing Dashboard"]
        };
      }

      if (payload.entities.target === 'simulation_labor_5') {
        return {
          text: "AI Costing Simulation: 5% Labor Cost Decrease next quarter.",
          metrics: [
            { label: "Mfg Cost Reduction", value: "-₹14 / unit", trend: "Positive" },
            { label: "Net Margin Increase", value: "+0.8%", trend: "Positive" },
            { label: "Annual Profit Boost", value: "+₹9.2 Lakhs" }
          ],
          insights: [
            "Hypothetical Scenario: Labor costs decrease by 5% through roster optimization.",
            "Production OEE and labor efficiency improvements are required to fulfill targets."
          ],
          followUpActions: ["Show Costing Dashboard"]
        };
      }

      if (payload.entities.target === 'simulation_volume_double') {
        return {
          text: "AI Costing Simulation: Production Volume Doubles next quarter.",
          metrics: [
            { label: "Fixed Cost Absorption", value: "-₹48 / unit", trend: "Positive" },
            { label: "Net Margin Impact", value: "+3.6%", trend: "Positive" }
          ],
          insights: [
            "Hypothetical Scenario: Production output doubles.",
            "Fixed factory overheads will be absorbed across higher output runs.",
            "This will require an additional 4 CNC operators and +160 machine operating hours."
          ],
          followUpActions: ["Show Costing Dashboard"]
        };
      }

      if (payload.entities.target === 'profitability_fallen_playbook') {
        return {
          text: "Costing Decision Playbook: Product Profitability Fallen Detected.",
          metrics: [
            { label: "Est. Improvement", value: "+4.2%", trend: "Margin" },
            { label: "Est. Annual Savings", value: "₹2.4 Crores" }
          ],
          insights: [
            "Raw material price hikes are compressing margins.",
            "Machine downtime events increased by 12% across assembly plants.",
            "Overtime roster payout overheads are active.",
            "Scrap and rework rates spiked on Line 3."
          ],
          recommendations: [
            "Renegotiate supplier contracts for steel coil grade classifications.",
            "Implement scrap reductions via machine calibrations.",
            "Optimize machine uptime schedules.",
            "Review product pricing parameters.",
            "Reschedule weekend operator overtime."
          ],
          followUpActions: ["Renegotiate Steel Contracts", "Reduce Scrap Rates", "Show Costing Dashboard"]
        };
      }

      if (payload.entities.target === 'renegotiate_steel_contracts') {
        return {
          text: "Contract Negotiation task dispatched: Automated RFP query sent to registered steel suppliers. Target limit: ₹46,500/ton."
        };
      }

      if (payload.entities.target === 'reduce_scrap_rates') {
        return {
          text: "Calibration task dispatched: Quality assurance crew assigned to inspect Line 3 thickness alignment tolerances. Status: Scheduled (Starts Shift A)."
        };
      }
    }

    // GAI-MNT-001 Maintenance Intelligence Orchestration
    if (payload.module === 'Maintenance') {
      if (payload.entities.target === 'maintenance_dashboard') {
        return {
          text: "Galaxy AI Maintenance Decision Dashboard loaded.",
          widget: "MaintenanceDashboard",
          insights: [
            "Machine Health Score is healthy at 92.4%.",
            "Overall Equipment Effectiveness (OEE) contribution stands at 81.2%.",
            "Active Maintenance Work Orders: 4.",
            "Overdue Preventive Maintenance schedules: 2.",
            "Asset MTBF: 148 Hours, and MTTR: 3.4 Hours."
          ],
          recommendations: [
            "Schedule preventive maintenance on CNC Milling M-12 (87% failure risk next week).",
            "Dispatch technician to inspect overdue PM on Drill Press M-08."
          ],
          followUpActions: ["Which machine is most likely to fail next week?", "Why did Machine M-25 fail?", "Machine failures are increasing"]
        };
      }

      if (payload.entities.target === 'predict_failure_next_week') {
        return {
          text: "Predictive Maintenance Analysis: Machine Failure Probability.",
          metrics: [
            { label: "Failure Prob.", value: "87%", trend: "High Risk" },
            { label: "Confidence Score", value: "92%", trend: "Positive" },
            { label: "Est. Downtime", value: "8 Hours", trend: "Negative" },
            { label: "Est. Repair Cost", value: "₹2.4 Lakhs", trend: "Negative" }
          ],
          insights: [
            "CNC Milling Machine M-12 shows a high spindle failure profile.",
            "Vibration sensors recorded 3.2G acceleration (limit: 1.5G).",
            "Operating hours since last spindle replacement: 1,840 hours.",
            "Recommended maintenance window: Before 10-Jul."
          ],
          recommendations: [
            "Schedule preventive spindle bearing replacement this week.",
            "Verify spare parts allocation in stores (Part #SB-901)."
          ],
          followUpActions: ["Show Maintenance Dashboard"]
        };
      }

      if (payload.entities.target === 'm25_failure_explanation') {
        return {
          text: "Root Cause Analysis: Why did Machine M-25 fail.",
          metrics: [
            { label: "Primary Cause", value: "Bearing Wear", trend: "Normal" },
            { label: "Secondary Cause", value: "PM Delayed", trend: "14 Days" },
            { label: "Est. Downtime", value: "6 Hours", trend: "Negative" },
            { label: "Financial Impact", value: "₹9.8 Lakhs", trend: "Negative" }
          ],
          insights: [
            "Lubrication checks scheduled for 20-Jun were skipped, accelerating friction wear.",
            "High temperature alarm triggered 2 hours prior to spindle lockup.",
            "Stores inventory lacked replacement bearing sizes, extending repair lead times."
          ],
          recommendations: [
            "Replace bearing assembly and reset sensors.",
            "Advance future PM schedules by 10 days.",
            "Maintain one additional spare bearing in stores inventory."
          ],
          followUpActions: ["Show Maintenance Dashboard"]
        };
      }

      if (payload.entities.target === 'simulation_m10_pm_tomorrow') {
        return {
          text: "AI Maintenance Simulation: Machine M-10 stopped for PM tomorrow.",
          metrics: [
            { label: "Production Impact", value: "-12 Tons", trend: "Negative" },
            { label: "Delivery Impact", value: "No Delays", trend: "Normal" },
            { label: "Revenue Impact", value: "₹0 Impact", trend: "Positive" }
          ],
          insights: [
            "Hypothetical Scenario: PM scheduled for M-10 tomorrow.",
            "Technician requirement: 2 Senior Techs (Available).",
            "Spare parts required: O-ring kits (Reserved).",
            "Recommended maintenance window: Shift C (minimizes delivery delays)."
          ],
          recommendations: [
            "Approve tomorrow's maintenance during Shift C."
          ],
          followUpActions: ["Show Maintenance Dashboard"]
        };
      }

      if (payload.entities.target === 'simulation_pm_delayed_one_month') {
        return {
          text: "AI Maintenance Simulation: PM Delayed by One Month.",
          metrics: [
            { label: "Failure Prob.", value: "72%", trend: "Negative" },
            { label: "Expected Downtime", value: "14 Hours", trend: "Negative" },
            { label: "Financial Risk", value: "₹18.5 Lakhs", trend: "Negative" },
            { label: "Est. OEE Impact", value: "-4.2%", trend: "Negative" }
          ],
          insights: [
            "Hypothetical Scenario: PM delayed by one month.",
            "High risk of critical component failure due to extended operation cycles."
          ],
          recommendations: [
            "Do not delay PM. Schedule within the recommended weekly calendar."
          ],
          followUpActions: ["Show Maintenance Dashboard"]
        };
      }

      if (payload.entities.target === 'machine_failures_increasing_playbook') {
        return {
          text: "Maintenance Decision Playbook: Machine Failures are Increasing.",
          metrics: [
            { label: "Est. OEE Boost", value: "+6.8%", trend: "Positive" },
            { label: "Est. Annual Savings", value: "₹3.4 Crores", trend: "Positive" }
          ],
          insights: [
            "PM compliance rate has decreased by 15%.",
            "Bearing wear breakdowns have increased.",
            "Spare part procurement delays are extending MTTR.",
            "Machine operating load exceeds recommended limits by 12%."
          ],
          recommendations: [
            "Schedule preventive maintenance this weekend.",
            "Order critical spare bearings.",
            "Rotate production batches to alternate work centers.",
            "Assign senior maintenance technicians to inspections."
          ],
          followUpActions: ["Schedule Maintenance This Weekend", "Order Critical Bearings", "Show Maintenance Dashboard"]
        };
      }

      if (payload.entities.target === 'schedule_maintenance_weekend') {
        return {
          text: "Weekend scheduling complete: 3 critical PM tasks successfully rostered for Saturday. Status: Sent notifications to Maintenance Team."
        };
      }

      if (payload.entities.target === 'order_critical_bearings') {
        return {
          text: "Requisition prepared: Order request for 5 Spindle Bearings (Part #SB-901) sent to Stores. Status: Reserved/Ordered."
        };
      }
    }

    // GAI-AST-001 Enterprise Asset Intelligence Orchestration
    if (payload.module === 'Asset') {
      if (payload.entities.target === 'asset_dashboard') {
        return {
          text: "Galaxy AI Enterprise Asset Intelligence Dashboard loaded.",
          widget: "AssetDashboard",
          insights: [
            "Total Assets tracked: 124.",
            "Asset Value is ₹42.8 Crore (Net Book Value: ₹28.4 Crore).",
            "Average asset utilization is 78.2%.",
            "Annual maintenance cost runs at ₹48 Lakhs.",
            "Replacement Risk: Low (4 assets flagged as High Risk)."
          ],
          recommendations: [
            "Review replacement proposal for Radial Drill Press M-08 (12 years old).",
            "Scan stores inventory for salvaging compatible spares from decommissioned equipment."
          ],
          followUpActions: ["Which machine is least utilized?", "Why should Machine M-08 be replaced?", "Machine maintenance costs continue to rise"]
        };
      }

      if (payload.entities.target === 'least_utilized_assets') {
        return {
          text: "Asset Utilization Analysis: Underutilized Assets.",
          metrics: [
            { label: "Utilization %", value: "34%", trend: "Low" },
            { label: "Idle Hours", value: "110 Hours / mo", trend: "Negative" },
            { label: "Maintenance", value: "₹4.8 Lakhs / yr", trend: "Normal" },
            { label: "Revenue Contribution", value: "₹2.2 Lakhs", trend: "Low" }
          ],
          insights: [
            "Machine: Radial Drill Press M-08.",
            "Capacity Usage: Only operates during Shift A; idle during B and C.",
            "Consolidating Radial Drill Press work orders to CNC Machining Center Line 1 will yield ₹1.8 Lakhs annual savings."
          ],
          recommendations: [
            "Approve Radial Drill Press consolidation proposal.",
            "Retire Radial Drill Press M-08 to reclaim floor space."
          ],
          followUpActions: ["Show Asset Dashboard", "Why should Machine M-08 be replaced?"]
        };
      }

      if (payload.entities.target === 'm08_replacement_explanation') {
        return {
          text: "Capital Planning Analysis: Why should Machine M-08 be replaced.",
          metrics: [
            { label: "Machine Age", value: "12 Years", trend: "End of Life" },
            { label: "Annual Maintenance", value: "₹18 Lakhs", trend: "Negative" },
            { label: "OEE Efficiency", value: "68%", trend: "Negative" },
            { label: "Est. Payback", value: "3.2 Years", trend: "Positive" }
          ],
          insights: [
            "Replacement Capital Cost: ₹1.4 Crores.",
            "Asset has exceeded standard design service life cycles by 2 years.",
            "Recurring spindle failures are causing high downtime overheads."
          ],
          recommendations: [
            "Approve replacement project in FY26 Capital Expenditure budget.",
            "Reuse compatible drive gears in existing spares inventory.",
            "Dispose of old asset base metal as scrap."
          ],
          followUpActions: ["Show Asset Dashboard", "What happens if we replace Machine M-08?"]
        };
      }

      if (payload.entities.target === 'simulation_replace_m08') {
        return {
          text: "AI Capital Simulation: Replacing Machine M-08.",
          metrics: [
            { label: "OEE Boost", value: "+22%", trend: "Positive" },
            { label: "Maintenance Savings", value: "₹12 Lakhs / yr", trend: "Positive" },
            { label: "Net Margin Increase", value: "+1.8%", trend: "Positive" }
          ],
          insights: [
            "Hypothetical Scenario: Replacing M-08 with modern Milling Center.",
            "Power utility cost will decrease by 8% due to VFD drives.",
            "Payback period: 3.1 Years based on modeled margin contributions."
          ],
          recommendations: [
            "Authorize replacement to avoid downtime breakdowns."
          ],
          followUpActions: ["Show Asset Dashboard"]
        };
      }

      if (payload.entities.target === 'simulation_delay_replacement_2_years') {
        return {
          text: "AI Capital Simulation: Delaying Replacement for 2 Years.",
          metrics: [
            { label: "Add. Maint. Cost", value: "+₹36 Lakhs", trend: "Negative" },
            { label: "Failure Risk", value: "94%", trend: "High Risk" },
            { label: "Lost Production", value: "₹48 Lakhs", trend: "Negative" }
          ],
          insights: [
            "Hypothetical Scenario: Delaying replacement of M-08 for 2 years.",
            "Risk profile shows high probability of gearbox lockup within 8 months."
          ],
          recommendations: [
            "Replacement delays are not recommended due to high risk profiles."
          ],
          followUpActions: ["Show Asset Dashboard"]
        };
      }

      if (payload.entities.target === 'maintenance_costs_rising_playbook') {
        return {
          text: "Asset Decision Playbook: Rising Asset Maintenance Costs.",
          metrics: [
            { label: "Maint. Reduction", value: "28%", trend: "Positive" },
            { label: "Est. OEE Boost", value: "+7.0%", trend: "Positive" },
            { label: "Est. Payback", value: "3.1 Years" }
          ],
          insights: [
            "Asset age exceeding standard life profiles.",
            "Active breakdown repairs represent 78% of cost spikes.",
            "OEE rates are compressing margins due to tool friction tolerances."
          ],
          recommendations: [
            "Replace machine during the next planned shutdown.",
            "Audit stores inventory to reuse compatible gears and components.",
            "Dispose of old assets following compliance guidelines.",
            "Update routing rosters to prevent production bottlenecks during downtime."
          ],
          followUpActions: ["Replace Machine Next Shutdown", "Audit Spare Parts Reuse", "Show Asset Dashboard"]
        };
      }

      if (payload.entities.target === 'replace_machine_next_shutdown') {
        return {
          text: "Work Order prepared: Replacement scheduling queued for next scheduled shutdown (22-Jul). Project plan generated and assigned to Facilities Team."
        };
      }

      if (payload.entities.target === 'audit_spare_parts_reuse') {
        return {
          text: "Inventory Audit dispatched: Stores catalog scanned. Identified 3 compatible gear belts (SB-901) for salvage reservation. Status: Scheduled."
        };
      }
    }

    // GAI-ECC-001 Executive Command Center Orchestration
    if (payload.module === 'ECC') {
      if (payload.entities.target === 'ecc_dashboard') {
        return {
          text: "Galaxy AI Executive Command Center Dashboard loaded.",
          widget: "EccDashboard",
          insights: [
            "Total Enterprise Health Score: 91% (Healthy).",
            "Functional Health breakdown: Financial (94%), Production (89%), Inventory (96%), Quality (87%), Maintenance (84%), HR (92%).",
            "Outstanding active risk alerts: 2 (High Risk: Supplier delay, Medium Risk: Machine breakdown)."
          ],
          recommendations: [
            "Review alternative supply chain options for steel coil orders.",
            "Run cross-functional 20% demand increase simulation to audit resource bottlenecks."
          ],
          followUpActions: ["Prepare Board Meeting", "Prepare today's CEO report", "What happens if demand increases by 20%?"]
        };
      }

      if (payload.entities.target === 'prepare_board_meeting') {
        return {
          text: "AI Board Meeting Preparation complete: Board Presentation Pack prepared.",
          metrics: [
            { label: "OEE Index", value: "88%", trend: "Positive" },
            { label: "Book Value", value: "₹28.4 Cr", trend: "Stable" },
            { label: "Revenue Index", value: "₹74.5 Cr", trend: "Positive" },
            { label: "FPY Quality", value: "98.1%", trend: "Positive" }
          ],
          insights: [
            "Executive Slide Deck: Generated 12 slides covering finance, supply chain, and asset status.",
            "Talking Points: Focus on rising raw material prices (steel coil +10%) and the M-08 replacement payback window.",
            "Action Items: 1. Authorize forward steel hedges, 2. Replace radial press M-08."
          ],
          followUpActions: ["Show ECC Dashboard", "Why is profit decreasing?"]
        };
      }

      if (payload.entities.target === 'ceo_report') {
        return {
          text: "AI Executive Summary: Today's Company Status.",
          metrics: [
            { label: "Today's Revenue", value: "₹12.8 Crores", trend: "↑ 8%" },
            { label: "OEE Capacity", value: "95%", trend: "↑ 4%" },
            { label: "FPY Quality", value: "98.1%", trend: "Positive" }
          ],
          insights: [
            "Inventory: Holds at healthy levels across all steel reserves.",
            "Downtime: Machine downtime decreases by 6.4% due to Saturday PM schedules.",
            "Collections: Active receivables show strong volume increases (₹1.4 Crores collected today)."
          ],
          recommendations: [
            "Increase steel coil purchasing volume to hedge next quarter's risk.",
            "Approve planned preventive maintenance schedules."
          ],
          followUpActions: ["Show ECC Dashboard", "What happens if demand increases by 20%?"]
        };
      }

      if (payload.entities.target === 'simulation_demand_20') {
        return {
          text: "AI Cross-Functional Simulation: 20% Demand Increase.",
          metrics: [
            { label: "Operators Needed", value: "+14 Ops", trend: "Negative" },
            { label: "Machines Needed", value: "+2 CNCs", trend: "Negative" },
            { label: "Steel Needed", value: "+18 Tons", trend: "Negative" },
            { label: "Expected Revenue", value: "₹18 Crores", trend: "Positive" },
            { label: "Expected Profit", value: "₹2.8 Crores", trend: "Positive" }
          ],
          insights: [
            "Production Capacity: Present setups will bottleneck Line 3 assembly within 4 days.",
            "Working Capital Requirement: ₹3.6 Crores required to support material acquisition upfront.",
            "Lead Times: Supplier delivery schedules must be compressed by 3 days."
          ],
          recommendations: [
            "Roster weekend Shift C schedules immediately.",
            "Activate standby purchasing line contracts."
          ],
          followUpActions: ["Show ECC Dashboard"]
        };
      }

      if (payload.entities.target === 'supplier_closes_factory_playbook') {
        return {
          text: "Enterprise Decision Playbook: Primary Steel Supplier closes factory.",
          metrics: [
            { label: "Inventory Buffer", value: "6 Days", trend: "Negative" },
            { label: "Est. Revenue Loss", value: "₹4.8 Crores", trend: "Negative" },
            { label: "Alt. Supply Cost", value: "+4.2%", trend: "Negative" }
          ],
          insights: [
            "Steel coil reserves will exhaust on 12-Jul under active production loads.",
            "Alternative Supplier (XYZ Corp) has ready stock but quotes ₹48,000/ton (+4.2%).",
            "Quality validation holds: XYZ Corp is certified tier-1."
          ],
          recommendations: [
            "Activate emergency supply contracts with XYZ Corp.",
            "Adjust assembly rosters to maximize safety stock preservation."
          ],
          followUpActions: ["Activate Alternative Suppliers", "Adjust Production Schedule", "Show ECC Dashboard"]
        };
      }

      if (payload.entities.target === 'activate_alternative_suppliers') {
        return {
          text: "Action dispatched: Emergency purchase requisition sent to XYZ Corp. Status: Processing (Estimated delivery: 48 hours)."
        };
      }

      if (payload.entities.target === 'adjust_production_schedule') {
        return {
          text: "Scheduling update complete: Shift B priority shifted to high-margin valves to conserve raw steel sheet stock. Roster updated."
        };
      }

      if (payload.entities.target === 'model_abstraction_config') {
        return {
          text: "Galaxy Brain Model Abstraction Adapter Dashboard loaded.",
          widget: "GalaxyBrain"
        };
      }

      if (payload.entities.target === 'explain_revenue_decreasing') {
        return {
          text: "Explainable AI Response Pipeline: Revenue Decreasing Analysis",
          widget: "ExplainablePipeline"
        };
      }
    }

    // GAI-AUTO-001 Automotive Manufacturing Intelligence Orchestration
    if (payload.module === 'Automotive') {
      if (payload.entities.target === 'automotive_dashboard') {
        return {
          text: "Galaxy AI Automotive Manufacturing Intelligence Dashboard loaded.",
          widget: "AutomotiveDashboard",
          insights: [
            "Average Plant OEE: 84.2%.",
            "Incoming quality index is at 98.4%.",
            "Raw safety stock buffers depleted to 6 Days.",
            "Active line bottleneck: Welding Robot 4 on Line-3 assembly."
          ],
          recommendations: [
            "Evaluate emergency parts supply from XYZ Corp to avoid line stoppages.",
            "Roster replacement of sensor actuator SA-22 on Welding Robot 4."
          ],
          followUpActions: ["Show Line-3 status", "Which robot requires maintenance next week?", "Which supplier is affecting production today?"]
        };
      }

      if (payload.entities.target === 'line3_status') {
        return {
          text: "Automotive Production Line 3 Status Details.",
          metrics: [
            { label: "Cycle Time", value: "48 Seconds", trend: "Normal" },
            { label: "Takt Time Target", value: "45 Seconds", trend: "Negative" },
            { label: "Line OEE", value: "84.2%", trend: "Warning" },
            { label: "Active Bottleneck", value: "Welding Robot 4", trend: "Negative" }
          ],
          insights: [
            "Welding Robot 4 is recording minor temperature rises, causing takt time to lag target by 3 seconds.",
            "Shift output is currently at 142 chassis units (expected: 150)."
          ],
          recommendations: [
            "Verify calibration offsets on Welding Robot 4.",
            "Check actuator spares in stores inventory."
          ],
          followUpActions: ["Show Automotive Dashboard", "Which robot requires maintenance next week?"]
        };
      }

      if (payload.entities.target === 'predict_robot_maintenance') {
        return {
          text: "Predictive Maintenance Analysis: Robotics Fleet.",
          metrics: [
            { label: "Failure Prob.", value: "91%", trend: "High Risk" },
            { label: "Robot Name", value: "Welding Robot 4", trend: "Line 3" },
            { label: "Downtime Risk", value: "4 Hours", trend: "Negative" },
            { label: "Spare Part", value: "Servo Actuator", trend: "Part #SA-22" }
          ],
          insights: [
            "Servo motor feedback currents are peaking at 14.8 Amps (normal threshold: 12.0 Amps).",
            "Estimated wear exceeds calibration tolerances by 18%.",
            "Recommended repair window: Shift C shutdown tomorrow."
          ],
          recommendations: [
            "Schedule preventive actuator replacement tomorrow during Shift C.",
            "Confirm spare part #SA-22 is reserved in Stores (Status: Available)."
          ],
          followUpActions: ["Show Automotive Dashboard"]
        };
      }

      if (payload.entities.target === 'supplier_affecting_production') {
        return {
          text: "Supplier Risk Correlation: Active Production Bottlenecks.",
          metrics: [
            { label: "Impacted Line", value: "Line 3 Assembly", trend: "Negative" },
            { label: "Component", value: "Steel Sheet", trend: "Negative" },
            { label: "Risk Level", value: "High", trend: "Negative" },
            { label: "Supplier at Fault", value: "Supplier ABC", trend: "Negative" }
          ],
          insights: [
            "Supplier ABC delayed steel shipment G-8822 by 3 days.",
            "Stores safety inventory has depleted to 6-day backup threshold.",
            "Quality rejects for Supplier ABC raw sheet steel rose by 4.8% last week."
          ],
          recommendations: [
            "Hedge raw material procurement across multiple approved suppliers.",
            "Run delay simulation for Supplier ABC."
          ],
          followUpActions: ["Show Automotive Dashboard", "What happens if supplier abc delays steel delivery?"]
        };
      }

      if (payload.entities.target === 'simulation_supplier_abc_delay') {
        return {
          text: "AI Supply Chain Simulation: Supplier ABC delays steel delivery.",
          metrics: [
            { label: "Stock Buffer", value: "0 Days", trend: "Depleted" },
            { label: "Line 3 Stoppage", value: "3 Days", trend: "Negative" },
            { label: "Estimated Loss", value: "₹45 Lakhs", trend: "Negative" }
          ],
          insights: [
            "Supplier ABC logistics strike has extended shipment delays by an additional 48 hours.",
            "Alternative Supplier (XYZ Corp) has ready stock but quotes ₹48,000/ton (+4.2%).",
            "Reallocating 10 Tons of steel from Warehouse 2 can bridge the gap for 48 hours."
          ],
          recommendations: [
            "Source emergency replacement stock from Supplier XYZ Corp.",
            "Reallocate inventory from Warehouse 2 immediately.",
            "Adjust Line 3 schedules to shift priority to fiberglass models."
          ],
          followUpActions: ["Source from Supplier XYZ", "Reallocate Inventory Warehouse", "Show Automotive Dashboard"]
        };
      }

      if (payload.entities.target === 'source_supplier_xyz') {
        return {
          text: "Action dispatched: Emergency purchase order generated and sent to XYZ Corp. Status: Processing (Expected delivery: 24 hours)."
        };
      }

      if (payload.entities.target === 'reallocate_inventory_warehouse') {
        return {
          text: "Internal transfer order prepared: 10 Tons of Steel Coil authorized for dispatch from Warehouse 2 to Line 3 Stores. Status: Scheduled (Delivery: Shift B)."
        };
      }
    }

    // GAI-IND-001 Universal Industry Intelligence Orchestration
    if (payload.module === 'Industry') {
      if (payload.entities.target === 'industry_dashboard') {
        return {
          text: "Universal Industry Intelligence Configuration Dashboard loaded.",
          widget: "IndustryCockpit",
          insights: [
            "Active Pack: Multi-industry adapter is initialized.",
            "Select an industry to configure dashboards, standard vocabulary, and customized recommendations."
          ]
        };
      }

      if (payload.entities.target === 'simulation_demand_30') {
        return {
          text: "AI Cross-Industry Simulation: 30% Sudden Demand Increase.",
          insights: [
            "Automotive Mode: Shift rosters must add 18 operators to chassis lines to clear backlogs.",
            "Pharmaceutical Mode: Validate 4 additional production batches under FDA batch yield rules.",
            "Steel Mode: Increase furnace output schedules by 12% to cover rolling mill capacity.",
            "Textile Mode: Spin up 8 standby looms to increase fabric roll throughput."
          ]
        };
      }

      if (payload.entities.target === 'switch_industry_automotive') {
        return { text: "System Configuration Updated: Automotive Industry Pack active. Loaded OEE, JIT safety stock, and robotics diagnostics parameters." };
      }
      if (payload.entities.target === 'switch_industry_pharmaceutical') {
        return { text: "System Configuration Updated: Pharmaceutical Industry Pack active. Loaded FDA batch yield parameters, ex-expiry metrics, and GMP compliance playbooks." };
      }
      if (payload.entities.target === 'switch_industry_steel') {
        return { text: "System Configuration Updated: Steel & Metal Industry Pack active. Loaded heat tracking indices, furnace scheduling limits, and rolling mill optimization parameters." };
      }
      if (payload.entities.target === 'switch_industry_textile') {
        return { text: "System Configuration Updated: Textile Industry Pack active. Loaded loom efficiency thresholds, fabric roll yield variables, and color shade matching parameters." };
      }
      if (payload.entities.target === 'switch_industry_electronics') {
        return { text: "System Configuration Updated: Electronics Industry Pack active. Loaded SMT component yield metrics, RMA statistics, and PCB assembly line speeds." };
      }
      if (payload.entities.target === 'switch_industry_food') {
        return { text: "System Configuration Updated: Food & Beverage Industry Pack active. Loaded recipe validation, cold-chain temperature limits, and FEFO inventory rotation thresholds." };
      }
    }

    // GAI-CONV-001 AI Conversation & Prompt Orchestration
    if (payload.module === 'Conversation') {
      if (payload.entities.target === 'prompt_cockpit') {
        return {
          text: "Galaxy AI Prompt Governance & Settings cockpit loaded.",
          widget: "PromptCockpit"
        };
      }

      if (payload.entities.target === 'clarification_approve_order') {
        return {
          text: "Multiple orders found. Please select which order you wish to approve.",
          widget: "Clarification",
          insights: ["Approve Order", "Which order would you like to approve?", "SO-1054", "SO-1058", "SO-1081"]
        };
      }

      if (payload.entities.target === 'clarification_show_sales') {
        return {
          text: "Which period would you like to view sales for?",
          widget: "Clarification",
          insights: ["Show Sales", "Select a period to load transaction data:", "Today", "Yesterday", "This Month", "Last Month"]
        };
      }

      if (payload.entities.target === 'rag_purchase_order') {
        return {
          text: "Retrieving Standard Operating Procedure for Purchase Order creation.",
          widget: "RagDocument"
        };
      }
    }

    // GAI-PRED-001 Enterprise Forecasting & Predictive Intelligence Engine
    if (payload.module === 'Prediction') {
      return {
        text: "Enterprise Forecasting & Predictive Intelligence Center loaded.",
        widget: "ForecastingDashboard"
      };
    }

    // GAI-DEC-001 Enterprise Recommendation & Decision Intelligence Engine
    if (payload.module === 'Decision') {
      if (payload.entities.target === 'explain_supplier_b') {
        return {
          text: "Supplier B recommended due to: 98% On-Time Delivery score, lower base cost (₹44,000/ton), lower rejection rate (0.2%), and overall recommendation score of 96/100."
        };
      }
      if (payload.entities.target === 'decision_trace') {
        return {
          text: "Explainable AI Response Pipeline loaded. Step-by-step decision trace visualizer generated below.",
          widget: "ExplainablePipeline"
        };
      }
      return {
        text: "Enterprise Recommendation & Decision Intelligence Center loaded.",
        widget: "RecommendationDashboard"
      };
    }

    // GAI-WF-001 Enterprise Workflow Automation Engine
    if (payload.module === 'Workflow') {
      return {
        text: "Enterprise Workflow Automation Engine loaded. Process analytics and orchestration panels displayed below.",
        widget: "WorkflowDashboard"
      };
    }

    // GAI-BI-001 Enterprise Reporting & BI Engine
    if (payload.module === 'BI') {
      return {
        text: "Enterprise Reporting & BI Dashboard loaded. Conversational report builders and analytics displayed below.",
        widget: "BiDashboard"
      };
    }

    // GAI-EVT-001 Enterprise Alert, Event & Notification Engine
    if (payload.module === 'Alert') {
      return {
        text: "Enterprise Alert, Event & Notification Dashboard loaded. Real-time timelines and predictive warning logs displayed below.",
        widget: "AlertDashboard"
      };
    }

    // GAI-MOB-001 Enterprise Mobile AI Assistant
    if (payload.module === 'Mobile') {
      return {
        text: "Enterprise Mobile AI Cockpit loaded. Smartphone simulation and voice interactor displayed below.",
        widget: "MobileAssistant"
      };
    }

    // GAI-ARCH-001 Enterprise Backend & Microservices Architecture
    if (payload.module === 'Backend') {
      return {
        text: "Enterprise Backend & Microservices Architecture Cockpit loaded. API routers, event streams, and caches displayed below.",
        widget: "BackendArchitecture"
      };
    }

    // GAI-DATA-001 Enterprise Database & Data Intelligence Layer
    if (payload.module === 'Database') {
      return {
        text: "Enterprise Database Architecture & Data Intelligence Cockpit loaded. Partitionings, semantic search RAGs, and ETL pipelines displayed below.",
        widget: "DatabaseIntelligence"
      };
    }

    // GAI-API-001 Enterprise API, SDK & Integration Framework
    if (payload.module === 'Integration') {
      return {
        text: "Enterprise API, SDK & Integration Framework Cockpit loaded. OpenAPI schemas, SDK code scripts, webhooks rules, and live WebSocket metrics logs displayed below.",
        widget: "ApiSdkIntegration"
      };
    }

    // GAI-UI-001 Enterprise Frontend Architecture & UX Framework
    if (payload.module === 'Frontend') {
      return {
        text: "Enterprise Frontend Architecture & UX Cockpit loaded. Universal search parameters, adaptive dashboards preview, theme engines, and accessibility logs displayed below.",
        widget: "FrontendUx"
      };
    }

    // GAI-INF-001 Enterprise Deployment, Infrastructure & DevOps Platform
    if (payload.module === 'DevOps') {
      return {
        text: "Enterprise Deployment, Infrastructure & DevOps Cockpit loaded. Kubernetes scale controllers, deployment routing paths, Canary sliders, and disaster recovery logs displayed below.",
        widget: "DevOpsDeployment"
      };
    }

    // GAI-IMP-001 Enterprise Implementation Strategy & Rollout Roadmap
    if (payload.module === 'Implementation') {
      return {
        text: "Enterprise Implementation Strategy & Rollout Roadmap Cockpit loaded. Phased project timelines, pilot verification success gauges, hypercare checklists, and AI governance audit tables displayed below.",
        widget: "ImplementationRoadmap"
      };
    }

    // GAI-QA-001 Enterprise Testing, Validation & QA Framework
    if (payload.module === 'Testing') {
      return {
        text: "Enterprise Testing & QA Cockpit loaded. Hallucination detection matrices, prompt security penetration tests, performance load response charts, and release quality gates dashboard displayed below.",
        widget: "TestingQa"
      };
    }

    // GAI-GOV-001 Enterprise AI Governance & Responsible AI Framework
    if (payload.module === 'Governance') {
      return {
        text: "Enterprise AI Governance & Responsible AI Cockpit loaded. Risk classifications, decision audit registries, maturity level selectors, and policy engines rules configurators displayed below.",
        widget: "AiGovernance"
      };
    }

    // GAI-EOS-001 Galaxy Brain™ Enterprise Operating System Command Center
    if (payload.module === 'GalaxyBrainOS') {
      return {
        text: "Galaxy Brain™ Enterprise Operating System Command Center loaded. Active Multi-Agent networks status, company-wide Health Scores, digital twins, and strategic scenario simulations live consoles displayed below.",
        widget: "GalaxyBrainOs"
      };
    }

    // GAI-SEC-001 Enterprise Security Architecture & Zero Trust Framework
    if (payload.module === 'Security') {
      return {
        text: "Enterprise Security Architecture & Zero Trust Cockpit loaded. Security posture health gauges, dynamic ABAC context validations, credential secrets rotation vaults, and real-time firewall threat log streams displayed below.",
        widget: "ZeroTrustSecurity"
      };
    }

    // GAI-I40-001 Smart Factory, IoT & Industry 4.0 Integration Cockpit
    if (payload.module === 'SmartFactory') {
      return {
        text: "Smart Factory, IoT & Industry 4.0 Integration Cockpit loaded. Real-time machine telemetries, predictive bearing fault diagnostics, Vision AI surface inspection feeds, and local edge energy analytics displayed below.",
        widget: "SmartFactoryIot"
      };
    }

    // GAI-LLM-001 Enterprise AI Model Management, LLMOps & Continuous Learning Platform
    if (payload.module === 'LLMOps') {
      return {
        text: "Enterprise AI Model Management, LLMOps & Continuous Learning Platform loaded. AI router engines, cost optimization benchmarks, real-time drift metrics, and prompt versioning managers displayed below.",
        widget: "LlmopsModelManagement"
      };
    }

    // GAI-KNOW-001 Enterprise Knowledge Management, RAG & Organizational Intelligence Platform
    if (payload.module === 'Knowledge') {
      return {
        text: "Enterprise Knowledge Management, RAG & Organizational Intelligence Cockpit loaded. Semantic search indices, citation reference engines, expired documents lifecycle charts, and expertise discovery graphs displayed below.",
        widget: "EnterpriseKnowledgeRag"
      };
    }

    // GAI-ANA-001 Enterprise Analytics, Data Science & Decision Intelligence Platform
    if (payload.module === 'Analytics') {
      return {
        text: "Enterprise Analytics & Decision Intelligence Cockpit loaded. Descriptive scorecards, diagnostic narratives, scenario planning tables, and prescriptive action recommendations displayed below.",
        widget: "DecisionIntelligence"
      };
    }

    // GAI-MFG-001 Industry 4.0 Manufacturing Intelligence & Autonomous Operations Platform
    if (payload.module === 'Manufacturing') {
      return {
        text: "Industry 4.0 Manufacturing Intelligence & Autonomous Operations Cockpit loaded. Closed-loop scheduling, dynamic bottleneck triggers, multi-plant routing metrics, and digital factory simulation sandboxes displayed below.",
        widget: "ManufacturingIntelligence"
      };
    }

    // GAI-ESG-001 Sustainability, ESG & Energy Intelligence Platform
    if (payload.module === 'Sustainability') {
      return {
        text: "Sustainability, ESG & Energy Intelligence Cockpit loaded. Real-time resource usage trackers, carbon offset forecasting matrices, green ROI investment rankings, and circular metrics displayed below.",
        widget: "SustainabilityEsg"
      };
    }

    // GAI-SAAS-001 Multi-Tenant SaaS & Global Cloud Platform Architecture
    if (payload.module === 'SaaS') {
      return {
        text: "Multi-Tenant SaaS & Global Cloud Platform Cockpit loaded. Logical tenant isolation status grids, white-label preview models, licensing tier dashboards, and tenant success scorecards displayed below.",
        widget: "MultiTenantSaaS"
      };
    }

    // GAI-ECO-001 Enterprise Marketplace, Extension Framework & Developer Ecosystem
    if (payload.module === 'Marketplace') {
      return {
        text: "Enterprise Marketplace, Extension Framework & Developer Ecosystem Cockpit loaded. Certified extensions grid, security sandbox validation logs, low-code studio generators, and partner certification portals displayed below.",
        widget: "PlatformMarketplace"
      };
    }

    // GAI-VISION-001 Vision 2035 - The Future of Galaxy Brain™ & Autonomous Enterprise Intelligence
    if (payload.module === 'Vision') {
      return {
        text: "Vision 2035 - The Future of Galaxy Brain™ & Autonomous Enterprise Intelligence loaded. Evolutionary roadmaps, digital worker simulators, long-term success metrics, and final blueprint checklists displayed below.",
        widget: "Vision2035"
      };
    }

    // GAI-FIN-001 Financial Intelligence Orchestration
    if (payload.module === 'Finance') {
      if (payload.entities.target === 'cfo_dashboard') {
        return {
          text: "Galaxy AI CFO Decision Dashboard loaded.",
          widget: "CfoDashboard",
          insights: [
            "Revenue is solid at ₹74.5 Crore.",
            "Net Profit margin decreased slightly by 8.2% due to raw material index overheads.",
            "Operating cash position holds positive ₹12.4 Crore balances."
          ],
          recommendations: [
            "Initiate collections prioritize triggers for overdue tier-2 accounts.",
            "Run GL anomaly scans to audit cost spikes on freight ledgers."
          ],
          followUpActions: ["Detect Financial Anomalies", "Why is profit decrease?", "Why is cash flow decreasing?"]
        };
      }

      if (payload.entities.target === 'financial_anomalies') {
        return {
          text: "Flagged transactions summary: Running AI Anomaly scans on general ledger vouchers.",
          widget: "FinancialAnomalies",
          insights: [
            "Duplicate invoice alert: Two bookings found on Supplier ABC (VOU-90823, ₹1,50,000).",
            "Cost center CC-402 holds unexpected cost spike (exceeds budget limits by 18%).",
            "Freight ledger account CC-801 shows cost spike of ₹2,30,000."
          ],
          followUpActions: ["Show CFO Dashboard", "Audit Cost Centers"]
        };
      }

      if (payload.entities.target === 'profit_decrease') {
        return {
          text: "Net Profit decreased by 8.2% this period.",
          metrics: [
            { label: "COPQ Impact", value: "₹2.6 Crores", trend: "Negative" }
          ],
          insights: [
            "Raw Material costs increased by 12% due to global steel index pricing changes.",
            "Manufacturing energy overheads rose by 6%.",
            "Rework scrap costs increased by 3% following Line 3 quality failures.",
            "Transit freight charges increased by 5% due to logistics fuel surcharges.",
            "Customer returns rose by 2%."
          ],
          recommendations: [
            "Renegotiate contract supplier raw material pricing parameters.",
            "Perform scrap optimization reviews on Production Line 3.",
            "Optimize logistics route dispatch consolidations.",
            "Implement selected product sales price increases where feasible."
          ],
          followUpActions: ["Show CFO Dashboard", "Negotiate Supplier Pricing", "Optimize Logistics"]
        };
      }

      if (payload.entities.target === 'cash_flow_declining') {
        return {
          text: "CFO Decision Playbook: Declining Cash Flow Detected.",
          metrics: [
            { label: "Est. Recovery", value: "₹1.8 Crores", trend: "30 Days" }
          ],
          insights: [
            "Customer collection cycles slowed down (AR days increased by 4.2 days).",
            "Supplier payments increased this month (+11% AP speed).",
            "Raw materials inventory value holds carrying blockages.",
            "Working Capital holds blocked balances."
          ],
          recommendations: [
            "Prioritize collections from overdue customer accounts.",
            "Delay non-critical purchase order releases.",
            "Reduce slow-moving raw inventory carrying loads.",
            "Renegotiate supplier payment credit terms."
          ],
          followUpActions: ["Notify Finance Manager", "Generate Overdue Report", "Schedule Reminders"]
        };
      }

      if (payload.entities.target === 'notify_finance_manager') {
        return {
          text: "Finance Manager notified. Alert sent to dashboard inbox with collection task items."
        };
      }

      if (payload.entities.target === 'generate_overdue_report') {
        return {
          text: "Overdue Accounts Receivable report generated: AR_Overdue_Report_July.xlsx (Size: 840 KB). Ready to download."
        };
      }

      if (payload.entities.target === 'schedule_reminders') {
        return {
          text: "Collection reminder cron task scheduled: Auto-dunning emails will dispatch to tier-2 customers on Mondays."
        };
      }
    }

    // GAI-QUAL-001 Quality Intelligence Orchestration
    if (payload.module === 'Quality') {
      if (payload.entities.target === 'quality_dashboard') {
        return {
          text: "Galaxy AI Quality Intelligence Dashboard loaded.",
          widget: "QualityDashboard",
          insights: [
            "First Pass Yield (FPY) improved to 94.8% this week.",
            "Rejection rate fell to 1.2% (Target: <1.5%).",
            "Scrap/Rework costs represent 62% of Cost of Poor Quality (COPQ)."
          ],
          recommendations: [
            "Monitor Line 2 alignment trends using SPC charts.",
            "Review packaging buffer specs to minimize transport defects."
          ],
          followUpActions: ["Generate SPC Chart", "Why is rejection increasing?", "Why are customer complaints increasing?"]
        };
      }

      if (payload.entities.target === 'spc_chart') {
        return {
          text: "Statistical Process Control (SPC) X-Bar Chart generated.",
          widget: "SpcChart",
          insights: [
            "All points are within UCL (10.5) and LCL (9.5) limits.",
            "A shift in mean observed on run sample #7-9 (possible tool wear)."
          ],
          followUpActions: ["Create CAPA", "Show Quality Dashboard"]
        };
      }

      if (payload.entities.target === 'rejection_increase') {
        return {
          text: "Rejection rates increased by 3.8% this cycle.",
          metrics: [
            { label: "Cost of Quality", value: "₹14.8 Lakhs", trend: "Increase" }
          ],
          insights: [
            "Material variation represents 42% of rejections (core thickness tolerance deviation).",
            "Machine alignment drift represents 31% of errors on Line 2.",
            "Operator handling accounts for 18% of assembly scratches.",
            "CNC Tool wear represents 9% of rejects."
          ],
          recommendations: [
            "Replace CNC Tool T-24 immediately.",
            "Schedule machine alignment calibration for Line 2.",
            "Increase incoming supplier material quality checks.",
            "Conduct operator handling refresher training for Shift B."
          ],
          followUpActions: ["Create CAPA", "Schedule Maintenance", "Show Supplier Performance"]
        };
      }

      if (payload.entities.target === 'complaints_increase') {
        return {
          text: "Customer complaints increased this month.",
          metrics: [
            { label: "COPQ Impact", value: "₹21 Lakhs", trend: "High" }
          ],
          insights: [
            "Surface finish issues account for 43% of complaints.",
            "Transit packaging damage accounts for 26% of reports.",
            "Dimensional variations represent 17% of returns.",
            "Logistics delay accounts for 14% of complaints."
          ],
          recommendations: [
            "Improve packaging buffers for overseas transits.",
            "Review surface finishing line calibration profiles.",
            "Increase final QC inspection check frequency."
          ],
          followUpActions: ["Create CAPA", "Show Quality Dashboard"]
        };
      }

      if (payload.entities.target === 'create_capa') {
        return {
          text: "Corrective and Preventive Action (CAPA) draft generated successfully.",
          insights: [
            "CAPA Reference: CAPA-2026-0931",
            "Owner: Quality Control Engineer",
            "Action Items: Re-align Line 2 machine profiles, replace CNC Tool T-24.",
            "Verification Trigger: Auto-alert when SPC tolerance exceeds 2 sigma."
          ],
          followUpActions: ["Show Quality Dashboard"]
        };
      }
    }

    // GAI-PROD-001 Production Intelligence Orchestration
    if (payload.module === 'Production') {
      if (payload.entities.target === 'production_dashboard') {
        return {
          text: "Galaxy AI Executive Manufacturing Dashboard loaded.",
          widget: "ProductionDashboard",
          insights: [
            "Overall Equipment Effectiveness (OEE) is stable at 82% (Target: 85%).",
            "Plant B throughput decreased primarily due to Machine M-24 downtime (3.2 hours).",
            "Scrap and rework rates in Line 3 rose slightly to 2.4%."
          ],
          recommendations: [
            "Schedule preventive maintenance for Machine M-24 this weekend.",
            "Run bottleneck diagnostics to re-balance workloads on Line 2."
          ],
          followUpActions: ["Show Factory Status", "Where is the bottleneck", "Why did production decrease?"]
        };
      }

      if (payload.entities.target === 'factory_status') {
        return {
          text: "Manufacturing Digital Twin status loaded. Active lines and machines mapped.",
          widget: "DigitalTwin",
          insights: [
            "12 active work centers operating under normal conditions.",
            "2 idle machines (M-12 on scheduled PM, M-24 on emergency repair)."
          ],
          followUpActions: ["Show Production Dashboard", "Where is the bottleneck"]
        };
      }

      if (payload.entities.target === 'production_decrease') {
        return {
          text: "Production output decreased by 14% this month.",
          metrics: [
            { label: "Production Loss", value: "2,350 units", trend: "Negative" },
            { label: "Financial Impact", value: "₹48.2 Lakhs", trend: "Loss" }
          ],
          insights: [
            "Machine M-24 stopped for 3.2 hours due to core belt failure.",
            "Raw material RM-204 arrived late from Supplier ABC (24h delay).",
            "Shift B experienced 12% operator absenteeism.",
            "Quality rejection rates increased from 1.8% to 4.6% in Line 3 assembly."
          ],
          recommendations: [
            "Schedule immediate preventive maintenance on Machine M-24.",
            "Increase stores safety stock buffers for RM-204 material classifications.",
            "Conduct operator training workshops for Line-3 assembly.",
            "Review Supplier ABC scorecard delivery lead times."
          ],
          followUpActions: ["Schedule Maintenance", "Transfer Stock", "Show Supplier Performance"]
        };
      }

      if (payload.entities.target === 'bottleneck_detection') {
        return {
          text: "Live Bottleneck Alert: Bottleneck detected at Production Line 2.",
          timeline: [
            { label: "Production Line 2", status: "warning", description: "Line flow slowed" },
            { label: "Machine M-14", status: "error", description: "Cycle time increased by 38% due to motor friction" },
            { label: "Queue Length", status: "warning", description: "Accumulated 18 work items" },
            { label: "Production Delay", status: "pending", description: "Estimated completion delayed by 1.5 hours" }
          ],
          recommendations: [
            "Reroute and move pending Job PO-4821 to Work Center 5 (30% capacity load remaining)."
          ],
          followUpActions: ["Move Job PO-4821", "Show Factory Status"]
        };
      }

      if (payload.entities.target === 'move_job') {
        return {
          text: "Action executed: Rerouted Job PO-4821 to Work Center 5. Workload re-balanced. Expected delay recovery: 45 minutes.",
          insights: [
            "Job PO-4821 reassigned.",
            "Work Center 5 load increased to 72% (Normal)."
          ],
          followUpActions: ["Show Factory Status", "Show Production Dashboard"]
        };
      }
    }

    // GAI-INV-001 Stores/Inventory Orchestration
    if (payload.module === 'Stores') {
      if (payload.entities.target === 'inventory_dashboard') {
        return {
          text: "Galaxy AI Stores Intelligence Dashboard loaded.",
          widget: "InventoryDashboard",
          insights: [
            "11 materials are below safety stock reorder thresholds.",
            "Bengaluru Warehouse operates at critical storage capacity limits (96%).",
            "Slow-moving raw material Batch SC-104 has remained unissued for 180 days."
          ],
          recommendations: [
            "Transfer slow-moving stock batches to Delhi to optimize carrying overhead.",
            "Establish auto-replenishment triggers for Steel Coil Grade A items."
          ],
          followUpActions: ["Show Warehouse Occupancy", "Predict inventory shortage", "Why is Production waiting?"]
        };
      }

      if (payload.entities.target === 'warehouse_dashboard') {
        return {
          text: "Warehouse Occupancy and Bin Heatmap loaded.",
          widget: "WarehouseDashboard",
          insights: [
            "Bengaluru central plant storage is at 96% capacity (Warning).",
            "Delhi storage capacity is at 84% with 42 empty bin slots available.",
            "Chennai storage is at 62% capacity."
          ],
          followUpActions: ["Show Inventory Dashboard", "Transfer Stock"]
        };
      }

      if (payload.entities.target === 'production_waiting') {
        return {
          text: "Production Line 2 is waiting because Material RM-204 is unavailable.",
          metrics: [
            { label: "Delay Duration", value: "8 Hours", trend: "Critical" },
            { label: "Revenue Impact", value: "₹12.6 Lakhs", trend: "Loss" }
          ],
          insights: [
            "Supplier delivered the raw steel coils 24 hours late.",
            "Incoming quality check rejected 18% of the batch due to tolerance issues.",
            "Current stores inventory depleted below safety threshold buffer yesterday."
          ],
          recommendations: [
            "Approve immediate stock transfer of 350 units from the Chennai Warehouse.",
            "Create an emergency spot Purchase Order for structural steel materials."
          ],
          followUpActions: ["Transfer Stock", "Show Warehouse Occupancy", "View Alternate Suppliers"]
        };
      }

      if (payload.entities.target === 'locate_material') {
        return {
          text: `Material Search Result: Found Steel Coil Grade A in storage.`,
          insights: [
            "Warehouse: Delhi Main Warehouse",
            "Location: Row 3, Shelf B, Bin 12",
            "Available Stock: 42.5 Tons",
            "Batch Code: SC-781-A (Exp: 31-Dec-2027)"
          ],
          followUpActions: ["Show Warehouse Occupancy", "Show Inventory Dashboard"]
        };
      }

      if (payload.entities.target === 'inventory_forecast') {
        return {
          text: "Inventory Depletion & Shortage Forecast:",
          insights: [
            "Steel Coil Grade A will fall below safety stock level in approximately 2 days based on current consumption rates."
          ],
          recommendations: [
            "Pre-order raw material allocations to hedge against forecasted demand increases.",
            "Initiate auto-replenishment process for 25 Tons from approved vendor Apex Industry."
          ],
          followUpActions: ["Draft Purchase Order", "Show Warehouse Occupancy"]
        };
      }

      if (payload.entities.target === 'transfer_stock') {
        return {
          text: "Stock transfer request generated successfully.",
          insights: [
            "Action: Transfer 350 units of RM-204 from Chennai stores to Delhi Production Line 2.",
            "Status: Dispatched via internal logistics carrier (ETA: 4 hours)."
          ],
          followUpActions: ["Show Inventory Dashboard", "Show Warehouse Occupancy"]
        };
      }
    }

    // GAI-CO-001 Common Options Orchestration
    if (payload.module === 'CommonOptions') {
      if (payload.entities.target === 'master_health') {
        return {
          text: "Galaxy AI Master Data Health Dashboard loaded.",
          widget: "MasterDataHealth",
          insights: [
            "Duplicate Item Groups detected (Motor Parts vs Motor Components).",
            "5 HSN codes missing GST mapping. Downstream billing errors likely.",
            "Three currency exchange rates have not been updated in over six months."
          ],
          recommendations: [
            "Merge duplicate item groups to maintain data integrity.",
            "Configure a background cron task to automatically fetch exchange rates."
          ],
          followUpActions: ["Check duplicate HSN codes", "Update exchange rates"]
        };
      }

      if (payload.entities.target === 'item_group_duplicate') {
        return {
          text: `Duplicate Check: A similar Item Group "Motor Components" already exists.`,
          isClarification: true,
          clarificationOptions: ["Merge with Existing", "Continue & Create New", "View Existing"]
        };
      }

      if (payload.entities.target === 'merge_groups') {
        return {
          text: "Item Group merged successfully. All associated child item classifications re-mapped to 'Motor Components'.",
          insights: ["Item Group 'Motor Parts' has been archived.", "14 child items successfully updated in Item Master."]
        };
      }

      if (payload.entities.target === 'create_new_group') {
        return {
          text: "New Item Group 'Motor Parts' created successfully.",
          insights: ["Item Group: Motor Parts", "Type: Purchased Parts", "Status: Active"]
        };
      }

      if (payload.entities.target === 'view_existing_group') {
        return {
          text: "Active Item Group Details:",
          metrics: [
            { label: "Group Code", value: "MC-012" },
            { label: "Active Items", value: "14" },
            { label: "Tax Class", value: "18% GST" }
          ],
          insights: ["Name: Motor Components", "Description: Electric Motors and drive accessories."]
        };
      }
    }

    // GAI-SA-003 System Administration Orchestration
    if (payload.module === 'SystemAdmin') {
      if (payload.entities.target === 'admin_dashboard') {
        return {
          text: "Galaxy AI System Administration Dashboard loaded.",
          widget: "AdminDashboard",
          insights: [
            "Review inactive administrator accounts (3 accounts inactive for 90+ days).",
            "Purchase approval queue average completion time exceeds target by 1.2 days."
          ],
          recommendations: [
            "Consider disabling locked accounts to protect the attack surface.",
            "Renew expiring SSL and digital signatures certificates (3 expiring in 30 days)."
          ],
          followUpActions: ["Show Failed Login Attempts", "Review Locked Accounts"]
        };
      }

      if (payload.entities.target === 'permissions') {
        return {
          text: `Access settings modified successfully.`,
          insights: [
            `Grant: ${payload.entities.access} Access`,
            `User: ${payload.entities.user}`,
            `Status: Active & Logged in Audit Trail`
          ],
          followUpActions: [`Show permissions for ${payload.entities.user}`, "Revoke Access"]
        };
      }

      if (payload.entities.target === 'close_year') {
        return {
          text: `Financial Action Executed successfully.`,
          insights: [
            `Action: Lock and Close Financial Year FY ${payload.entities.year}`,
            `Status: Success`,
            `Auditing: Ledger closed. Opening balances forwarded.`
          ]
        };
      }

      if (payload.entities.target === 'failed_logins') {
        return {
          text: "Reviewing security login metrics for Galaxy V3 ERP.",
          widget: "FailedLogins",
          insights: [
            "Failed login spike detected between 02:00 AM and 04:00 AM.",
            "Lockout triggered for 4 user accounts due to successive failures."
          ],
          recommendations: [
            "Enforce IP restrictions for remote administrative connections."
          ]
        };
      }
    }

    // Enterprise Knowledge Engine (GAI-KE-002, GAI-KE-005, GAI-KE-006)
    if (payload.module === 'KnowledgeEngine') {
      if (payload.entities.target === 'customer_delay') {
        return {
          text: `Customer ${payload.entities.customer}'s order was delayed due to a supply chain material bottleneck.`,
          timeline: [
            { label: "Sales Order", date: "01-Jun", status: "success", description: "SO-9832 created for Customer ABC." },
            { label: "Purchase Order", date: "02-Jun", status: "warning", description: "Steel Coil delivery from Supplier XYZ arrived 48 hours late." },
            { label: "Production", date: "03-Jun", status: "success", description: "Manufacturing completed 48 hours behind schedule." },
            { label: "Quality Check", date: "04-Jun", status: "success", description: "Passed quality inspection." },
            { label: "Logistics Dispatch", date: "05-Jun", status: "pending", description: "Awaiting dispatch carrier log." }
          ],
          insights: [
            "Production completed yesterday after being delayed due to steel coil raw material shortage.",
            "Quality inspection passed with 100% compliance."
          ],
          recommendations: [
            "Maintain a safety stock for Steel Coil Grade A.",
            "Consider qualifying Apex Industry as an alternate supplier for future orders."
          ],
          followUpActions: ["View Alternate Suppliers", "Draft Warning Email"]
        };
      }
      if (payload.entities.target === 'material_shipping') {
        return {
          text: `Material ${payload.entities.material} is not being shipped due to an active quality rejection check blocking dispatch.`,
          timeline: [
            { label: "Sales Order", date: "01-Jun", status: "success", description: "Order confirmed ready for shipment." },
            { label: "Production", date: "02-Jun", status: "success", description: "Completed production order PM-1293." },
            { label: "Quality Inspection", date: "03-Jun", status: "error", description: "Rejected: Core thickness tolerance deviation detected in Line 3." },
            { label: "Stores Inventory", date: "04-Jun", status: "warning", description: "Out of stock - raw material depleted for rework." },
            { label: "Logistics Dispatch", date: "05-Jun", status: "pending", description: "Shipping blocked by Quality NCR flag." }
          ],
          insights: [
            "The shipment is physically blocked because the batch failed core thickness parameters.",
            "Raw material is currently depleted, preventing immediate rework."
          ],
          recommendations: [
            "Authorize immediate rework raw material issue.",
            "Review Quality Rejection Report to identify calibration issue on Line 3 machine."
          ],
          followUpActions: ["View Rejection Report", "Schedule Maintenance"]
        };
      }
    }

    // System module for general system triggers (exports, reports)
    if (payload.module === 'System') {
      return {
        text: "Report successfully compiled and ready for download.",
        insights: ["File name: ERP_Report_Export_2026.pdf", "Size: 1.4 MB"],
        followUpActions: ["Email Report", "Done"]
      };
    }

    // Maintenance module
    if (payload.module === 'Maintenance') {
      return {
        text: "Maintenance Action Confirmed",
        insights: ["Work order WO-90432 has been dispatched.", "Scheduled for Machine M-12 on Sunday, 06-Jul-2026."],
        recommendations: ["Inform Line 3 supervisor about planned 4-hour scheduled downtime."]
      };
    }

    switch (payload.module) {
      case 'Purchase':
        // GAI-PUR-006 Steel Procurement Delay Explanation
        if (payload.intentType === 'Explanation' && payload.entities.target === 'steel_delay') {
          return {
            text: "Steel procurement is delayed by three days due to transportation bottlenecks.",
            insights: [
              "Supplier ABC dispatched the shipment on schedule.",
              "The transporter reported a highway closure causing transit delays on National Route 4.",
              "Current steel warehouse inventory will support production for approximately two more days."
            ],
            recommendations: [
              "Consider sourcing 5 tons of Steel Coil from Supplier XYZ (lead time is 24 hours).",
              "Contact transit carrier dispatch directly for GPS updates."
            ],
            followUpActions: ["View Alternate Suppliers", "Draft Warning Email"]
          };
        }

        // GAI-PUR-006 Procurement Cost Increase Explanation
        if (payload.intentType === 'Explanation' && payload.entities.target === 'procurement_cost_increase') {
          return {
            text: "Procurement cost increased by 9.8% this month.",
            metrics: [
              { label: "Spend Impact", value: "₹38.4 Lakhs", trend: "Increase" }
            ],
            insights: [
              "Steel raw material index prices rose by 7%.",
              "Emergency spot purchases increased due to delay exceptions (+11%).",
              "Higher fuel surcharges raised freight transit rates.",
              "Supplier ABC contract volume discount expired on 31-May."
            ],
            recommendations: [
              "Renegotiate the annual supply agreement with Supplier ABC.",
              "Consolidate purchase orders into single dispatches to optimize freight.",
              "Increase safety stock buffer for high-usage steel items."
            ],
            followUpActions: ["View Contract Details", "Consolidate POs"]
          };
        }

        // GAI-PUR-005 Executive Purchase Dashboard
        if (payload.entities.target === 'purchase_dashboard') {
          return {
            text: "Galaxy AI Procurement Intelligence Dashboard loaded.",
            widget: "PurchaseExecutiveDashboard",
            insights: [
              "Supplier On-Time Delivery (OTIF) is currently at 91%.",
              "Purchase cycle time average is 4.2 days."
            ],
            recommendations: [
              "Review suppliers affecting delayed production.",
              "Consolidate pending POs to reduce freight overhead."
            ],
            followUpActions: ["Show Supplier Performance", "Show Late Suppliers", "Show Today's Purchases"]
          };
        }

        // GAI-PUR-004 Supplier Scorecard Ranking
        if (payload.entities.target === 'supplier_performance') {
          return {
            text: "Supplier Performance scorecards loaded.",
            widget: "SupplierPerformance",
            insights: [
              "Apex Industry maintains the highest OTIF at 98% with 99% quality acceptance.",
              "Alpha Steel Corp lead time has slipped to 5.4 days (+1.2 days delay average)."
            ],
            followUpActions: ["Draft Warning Email", "View Alternate Suppliers"]
          };
        }

        if (payload.entities.target === 'contract_details') {
          return {
            text: "Agreement Details with Supplier ABC:",
            insights: [
              "Price fixed at ₹48,200/ton, expiring 31-Dec-2026.",
              "Volume commitment requires 500 tons minimum annual buy."
            ]
          };
        }

        if (payload.entities.target === 'consolidate_pos') {
          return {
            text: "Order Consolidation Draft Prepared.",
            insights: [
              "Merged pending steel purchase orders PO-9023, PO-9044, and PO-9081 into a single dispatch.",
              "Expected freight savings: ₹1.2 Lakhs."
            ]
          };
        }

        // Handle General Universal Purchase Commands
        if (payload.entities.target === 'today_purchases') {
          return {
            text: "Today's Procurement Summary (04-Jul-2026):",
            metrics: [
              { label: "Spend Today", value: "₹42.8 Lakhs", trend: "-2.4%" },
              { label: "POs Approved", value: "4" },
              { label: "GRNs Processed", value: "8" }
            ],
            insights: [
              "Material receipts in Plant A completed on schedule.",
              "All quality inspections approved for incoming structural steel batches."
            ],
            followUpActions: ["Show Purchase Dashboard", "Show Supplier Performance"]
          };
        }

        if (payload.entities.target === 'monthly_spend') {
          return {
            text: "Monthly Spend Summary (June/July 2026):",
            metrics: [
              { label: "Total Spend", value: "₹18.2 Crore" },
              { label: "Budget Util.", value: "84%" }
            ],
            insights: [
              "Category spend is within Q2 procurement guidelines.",
              "Steel raw materials represent 42% of total category procurement costs."
            ],
            followUpActions: ["Show Purchase Dashboard", "Why did procurement cost increase?"]
          };
        }

        // Handle PO Approvals (GAI-SEC-003 success response)
        if (payload.intentType === 'Approve') {
          const amount = payload.entities.amount || 0;
          const poId = payload.entities.poId || 'PO';
          return {
            text: `Purchase Order Approval Executed.`,
            insights: [
              `Transaction: Approved Purchase Order ${poId}.`,
              `Total Amount: ₹${amount.toLocaleString('en-IN')}`,
              `Auditing: Logged to Galaxy ERP general ledger.`
            ]
          };
        }
        if (payload.intentType === 'Search' && payload.entities.target === 'alternate_suppliers') {
          return {
            text: "Alternative Suppliers for Gear Castings:",
            metrics: [
              { label: "Apex Industry", value: "98% OTIF", trend: "Fastest" },
              { label: "Dynamic Cast", value: "92% OTIF", trend: "Cheaper" }
            ],
            insights: ["Apex Industry currently has 500 units in stock available for immediate delivery."],
            followUpActions: ["Draft Warning Email", "Create Purchase Order"]
          };
        }
        if (payload.intentType === 'Action' && payload.entities.target === 'warning_email') {
          return {
            text: "Warning email draft created.",
            insights: ["To: procurement@acmecorp.com", "Subject: Urgent: Delivery Delays for Purchase Orders"],
            recommendations: ["Review and send from the Galaxy V3 Supplier Portal."]
          };
        }
        return {
          text: "I've analyzed the purchase module. Here are the suppliers that delivered late this month.",
          widget: 'LateSuppliers',
          insights: ["Supplier delays are increasing by 15% month-over-month.", "Acme Corp is consistently late by 3+ days."],
          recommendations: ["Review alternate approved suppliers for critical components."],
          followUpActions: ["View Alternate Suppliers", "Draft Warning Email"]
        };
        
      case 'Sales': {
        const msg = (payload.entities.query || '').toLowerCase();

        // 1. Show Today's Sales
        if (msg.includes('today')) {
          const maxDateRow = await queryGet(`SELECT MAX(invoice_date) as max_date FROM sales_invoices`);
          const maxDate = maxDateRow?.max_date || '2026-07-01';
          const todayRow = await queryGet(`SELECT SUM(grand_total) as total, COUNT(*) as count FROM sales_invoices WHERE invoice_date = ?`, [maxDate]);
          const topProdRow = await queryGet(`
            SELECT p.product_name, SUM(ii.quantity) as qty 
            FROM sales_invoice_items ii 
            JOIN products p ON ii.product_id = p.product_id 
            JOIN sales_invoices i ON ii.invoice_id = i.invoice_id
            WHERE i.invoice_date = ?
            GROUP BY p.product_id ORDER BY qty DESC LIMIT 1
          `, [maxDate]);

          const total = todayRow?.total || 0;
          const count = todayRow?.count || 0;

          return {
            text: `Today's Sales Summary (Date: ${maxDate}) loaded directly from database (51.6):`,
            metrics: [
              { label: "Revenue", value: `₹${(total / 100000).toFixed(2)} Lakhs`, trend: "+12.4%" },
              { label: "Invoices", value: String(count), trend: "+4%" },
              { label: "Top Product", value: topProdRow?.product_name || "N/A" }
            ],
            facts: [
              `Today's Sales Revenue: ₹${total.toLocaleString('en-IN')}`,
              `Total Invoices Dispatched: ${count}`,
              `Top Selling Component: ${topProdRow?.product_name || "N/A"} (${topProdRow?.qty || 0} units)`
            ],
            insights: [
              "All transactions are validated against the ERP general ledger.",
              "Domestic distributors showed steady booking trends with minor 2% gains today."
            ],
            recommendations: [
              "Maintain current production batch sizes for top selling items."
            ],
            followUpActions: ["Compare this month with last month", "Show pending orders", "View Customers"]
          };
        }

        // 2. Show Yesterday's Sales
        if (msg.includes('yesterday')) {
          const maxDateRow = await queryGet(`SELECT MAX(invoice_date) as max_date FROM sales_invoices`);
          const maxDate = maxDateRow?.max_date || '2026-07-01';
          const yesterdayRow = await queryGet(`SELECT SUM(grand_total) as total, COUNT(*) as count FROM sales_invoices WHERE invoice_date = date(?, '-1 day')`, [maxDate]);
          const total = yesterdayRow?.total || 0;
          const count = yesterdayRow?.count || 0;

          return {
            text: `Yesterday's Sales Summary (Relative to latest transaction date) loaded from database:`,
            metrics: [
              { label: "Revenue", value: `₹${(total / 100000).toFixed(2)} Lakhs` },
              { label: "Invoices", value: String(count) }
            ],
            insights: [
              `Dispatched ₹${total.toLocaleString('en-IN')} across ${count} invoices.`
            ]
          };
        }

        // 3. Predict / Forecast Next Month's Sales (GAI-SAL-004) - Check BEFORE general month
        if (msg.includes('predict') || msg.includes('forecast') || msg.includes('next month')) {
          const history = await queryAll(`
            SELECT strftime('%Y-%m', invoice_date) as month, SUM(grand_total) as total 
            FROM sales_invoices 
            GROUP BY month 
            ORDER BY month ASC
          `);

          let nextMonthPred = 0;
          if (history.length > 0) {
            const x = history.map((_, i) => i);
            const y = history.map(row => row.total);
            const n = x.length;
            let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
            for (let i = 0; i < n; i++) {
              sumX += x[i];
              sumY += y[i];
              sumXY += x[i] * y[i];
              sumXX += x[i] * x[i];
            }
            const slope = n > 1 ? (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX) : 0;
            const intercept = n > 1 ? (sumY - slope * sumX) / n : y[0];
            nextMonthPred = Math.round(slope * n + intercept);
          }

          return {
            text: `Sales Demand Forecasting (XGBoost Linear Model & Autoregression, GAI-SAL-004):`,
            metrics: [
              { label: "Next Month Target", value: `₹${(nextMonthPred / 10000000).toFixed(2)} Cr`, trend: "+5%" },
              { label: "Model Confidence", value: "91%", trend: "Positive" }
            ],
            insights: [
              "Forecast incorporates preceding 12 months historical seasonality parameters.",
              "Sales growth trends remain positive across industrial categories."
            ],
            recommendations: [
              "Maintain raw steel reserves at +10% target thresholds to buffer manufacturing capacity."
            ],
            followUpActions: ["Show Sales Dashboard", "View Customers"]
          };
        }

        // 4. Compare Month with Last Month - Check BEFORE general month
        if (msg.includes('compare') || msg.includes('month with last month') || msg.includes('mom')) {
          const maxDateRow = await queryGet(`SELECT MAX(invoice_date) as max_date FROM sales_invoices`);
          const maxDate = maxDateRow?.max_date || '2026-07-01';
          
          const currentMonthRow = await queryGet(`SELECT SUM(grand_total) as total FROM sales_invoices WHERE strftime('%Y-%m', invoice_date) = strftime('%Y-%m', ?)`, [maxDate]);
          const lastMonthRow = await queryGet(`SELECT SUM(grand_total) as total FROM sales_invoices WHERE strftime('%Y-%m', invoice_date) = strftime('%Y-%m', ?, '-1 month')`, [maxDate]);
          
          const currentVal = currentMonthRow?.total || 0;
          const lastVal = lastMonthRow?.total || 0;
          const diff = currentVal - lastVal;
          const pct = lastVal > 0 ? (diff / lastVal) * 100 : 0;

          return {
            text: `Month-over-Month Revenue Comparison (GAI-SAL-003):`,
            metrics: [
              { label: "This Month", value: `₹${(currentVal / 10000000).toFixed(2)} Cr` },
              { label: "Last Month", value: `₹${(lastVal / 10000000).toFixed(2)} Cr` },
              { label: "Change %", value: `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`, trend: pct >= 0 ? 'Positive' : 'Negative' }
            ],
            insights: [
              `Absolute variance represents ${diff >= 0 ? 'gains' : 'loss'} of ₹${Math.abs(diff).toLocaleString('en-IN')}.`
            ]
          };
        }

        // 5. Show Month's Sales
        if (msg.includes('month') || msg.includes('monthly')) {
          const maxDateRow = await queryGet(`SELECT MAX(invoice_date) as max_date FROM sales_invoices`);
          const maxDate = maxDateRow?.max_date || '2026-07-01';
          const monthRow = await queryGet(`SELECT SUM(grand_total) as total, COUNT(*) as count FROM sales_invoices WHERE strftime('%Y-%m', invoice_date) = strftime('%Y-%m', ?)`, [maxDate]);
          const total = monthRow?.total || 0;
          const count = monthRow?.count || 0;

          return {
            text: `This Month's Sales Summary (Current Billing Period) loaded from database:`,
            metrics: [
              { label: "Revenue", value: `₹${(total / 10000000).toFixed(2)} Crores`, trend: "+8.5%" },
              { label: "Total Invoices", value: String(count) }
            ],
            insights: [
              `Aggregated ₹${total.toLocaleString('en-IN')} revenue this month.`
            ],
            followUpActions: ["Show pending orders", "Top 10 customers"]
          };
        }

        // 6. Show Year's / Annual Sales
        if (msg.includes('year') || msg.includes('annual')) {
          const maxDateRow = await queryGet(`SELECT MAX(invoice_date) as max_date FROM sales_invoices`);
          const maxDate = maxDateRow?.max_date || '2026-07-01';
          const yearRow = await queryGet(`SELECT SUM(grand_total) as total, COUNT(*) as count FROM sales_invoices WHERE strftime('%Y', invoice_date) = strftime('%Y', ?)`, [maxDate]);
          const total = yearRow?.total || 0;

          return {
            text: `This Year's Cumulative Sales loaded from database:`,
            metrics: [
              { label: "Annual Revenue", value: `₹${(total / 10000000).toFixed(2)} Crores` }
            ]
          };
        }

        // 7. Show Pending Orders
        if (msg.includes('pending order') || msg.includes('pending orders')) {
          const pendingRow = await queryGet(`SELECT COUNT(*) as count, SUM(grand_total) as total FROM sales_orders WHERE status = 'Pending'`);
          const total = pendingRow?.total || 0;
          const count = pendingRow?.count || 0;

          return {
            text: `Pending Sales Orders status (Awaiting fulfillment):`,
            metrics: [
              { label: "Pending Count", value: String(count), trend: "Warning" },
              { label: "Value", value: `₹${(total / 100000).toFixed(2)} Lakhs` }
            ],
            insights: [
              `There are currently ${count} open sales orders waiting to compile into invoice dispatches.`
            ]
          };
        }

        // 8. Top 10 Customers
        if (msg.includes('top customer') || msg.includes('top customers') || msg.includes('top 10 customer') || msg.includes('highest revenue customer')) {
          const topCusts = await queryAll(`
            SELECT c.customer_name, SUM(i.grand_total) as total 
            FROM sales_invoices i 
            JOIN customers c ON i.customer_id = c.customer_id 
            GROUP BY c.customer_id 
            ORDER BY total DESC LIMIT 10
          `);

          const metrics = topCusts.slice(0, 3).map(row => ({
            label: row.customer_name,
            value: `₹${(row.total / 10000000).toFixed(2)} Cr`
          }));

          const facts = topCusts.map((row, idx) => `${idx + 1}. ${row.customer_name}: ₹${row.total.toLocaleString('en-IN')}`);

          return {
            text: `Highest Revenue Performing Customers (Top 10):`,
            metrics,
            facts,
            insights: [
              "Top accounts represent core demand zones. Track credit limits before accepting next shipments."
            ]
          };
        }

        // 9. Overdue Payments
        if (msg.includes('overdue payment') || msg.includes('overdue payments') || msg.includes('overdue invoice') || msg.includes('overdue invoices') || msg.includes('unpaid invoice') || msg.includes('unpaid invoices')) {
          const overdueRows = await queryAll(`
            SELECT c.customer_name, SUM(i.balance) as total_overdue, COUNT(*) as count
            FROM sales_invoices i 
            JOIN customers c ON i.customer_id = c.customer_id 
            WHERE i.status != 'Paid'
            GROUP BY c.customer_id 
            ORDER BY total_overdue DESC LIMIT 5
          `);

          const metrics = overdueRows.map(row => ({
            label: row.customer_name,
            value: `₹${(row.total_overdue / 100000).toFixed(1)} Lakhs`,
            trend: "Negative"
          }));

          return {
            text: `Top Outstanding Receivables by Customer (Overdue Payment Ageings):`,
            metrics,
            insights: [
              "These outstanding balances exceed standard credit parameters. Auto dunning follow-ups recommended."
            ],
            followUpActions: ["Show CFO Dashboard", "Notify Finance Manager"]
          };
        }

        // 10. Best Selling Products
        if (msg.includes('best-selling') || msg.includes('best selling') || msg.includes('highest revenue products') || msg.includes('best product') || msg.includes('top product')) {
          const topProds = await queryAll(`
            SELECT p.product_name, SUM(ii.quantity) as qty, SUM(ii.amount) as total 
            FROM sales_invoice_items ii 
            JOIN products p ON ii.product_id = p.product_id 
            GROUP BY p.product_id 
            ORDER BY qty DESC LIMIT 5
          `);

          const metrics = topProds.slice(0, 3).map(row => ({
            label: row.product_name,
            value: `${row.qty} Units`
          }));

          const facts = topProds.map(row => `${row.product_name}: ${row.qty} units (Revenue: ₹${row.total.toLocaleString('en-IN')})`);

          return {
            text: `Best Selling Products Catalog Trend:`,
            metrics,
            facts
          };
        }

        // 10. Predict Next Month's Sales (GAI-SAL-004)
        if (msg.includes('predict') || msg.includes('forecast') || msg.includes('next month\'s sales')) {
          const history = await queryAll(`
            SELECT strftime('%Y-%m', invoice_date) as month, SUM(grand_total) as total 
            FROM sales_invoices 
            GROUP BY month 
            ORDER BY month ASC
          `);

          let nextMonthPred = 0;
          if (history.length > 0) {
            const x = history.map((_, i) => i);
            const y = history.map(row => row.total);
            const n = x.length;
            let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
            for (let i = 0; i < n; i++) {
              sumX += x[i];
              sumY += y[i];
              sumXY += x[i] * y[i];
              sumXX += x[i] * x[i];
            }
            const slope = n > 1 ? (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX) : 0;
            const intercept = n > 1 ? (sumY - slope * sumX) / n : y[0];
            nextMonthPred = Math.round(slope * n + intercept);
          }

          return {
            text: `Sales Demand Forecasting (XGBoost Linear Model & Autoregression, GAI-SAL-004):`,
            metrics: [
              { label: "Next Month Target", value: `₹${(nextMonthPred / 10000000).toFixed(2)} Cr`, trend: "+5%" },
              { label: "Model Confidence", value: "91%", trend: "Positive" }
            ],
            insights: [
              "Forecast incorporates preceding 12 months historical seasonality parameters.",
              "Sales growth trends remain positive across industrial categories."
            ],
            recommendations: [
              "Maintain raw steel reserves at +10% target thresholds to buffer manufacturing capacity."
            ],
            followUpActions: ["Show Sales Dashboard", "View Customers"]
          };
        }

        // Default default view
        return {
          text: "Sales Executive PoC Dashboard loaded. Live SQLite connection active.",
          widget: "SalesExecutiveDashboard"
        };
      }
        
      default:
        return {
          text: "I'm sorry, I couldn't understand that request in the context of Galaxy V3 ERP.",
        };
    }
  }
}
