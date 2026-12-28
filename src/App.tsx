import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { ProductionSummaryWidget, LateSuppliersWidget, MonthlySalesChartWidget, OverdueInvoicesWidget, CreateSalesOrderWidget, TimelineWidget, AdminDashboardWidget, FailedLoginsWidget, MasterDataHealthWidget, CreateQuotationWidget, SalesExecutiveDashboardWidget, PurchaseExecutiveDashboardWidget, SupplierPerformanceWidget, InventoryDashboardWidget, WarehouseDashboardWidget, ProductionDashboardWidget, DigitalTwinWidget, QualityDashboardWidget, SpcChartWidget, CfoDashboardWidget, FinancialAnomaliesWidget, HrDashboardWidget, EmployeeProfileWidget, PayrollDashboardWidget, CostingDashboardWidget, MaintenanceDashboardWidget, AssetDashboardWidget, EccDashboardWidget, AutomotiveDashboardWidget, IndustryCockpitWidget, GalaxyBrainWidget, ExplainablePipelineWidget, PromptCockpitWidget, ClarificationWidget, RagDocumentWidget, ForecastingDashboardWidget, RecommendationDashboardWidget, WorkflowDashboardWidget, BiDashboardWidget, AlertDashboardWidget, MobileAssistantWidget, BackendArchitectureWidget, DatabaseIntelligenceWidget, ApiSdkIntegrationWidget, FrontendUxWidget, DevOpsDeploymentWidget, ImplementationRoadmapWidget, TestingQaWidget, AiGovernanceWidget, GalaxyBrainOsWidget, ZeroTrustSecurityWidget, SmartFactoryIotWidget, LlmopsModelManagementWidget, EnterpriseKnowledgeRagWidget, DecisionIntelligenceWidget, ManufacturingIntelligenceWidget, SustainabilityEsgWidget, MultiTenantSaaSWidget, PlatformMarketplaceWidget, Vision2035Widget } from './Widgets';
import type { TimelineStep } from './Widgets';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  widget?: 'ProductionSummary' | 'LateSuppliers' | 'MonthlySalesChart' | 'OverdueInvoices' | 'CreateSalesOrder' | 'AdminDashboard' | 'FailedLogins' | 'MasterDataHealth' | 'CreateQuotation' | 'SalesExecutiveDashboard' | 'PurchaseExecutiveDashboard' | 'SupplierPerformance' | 'InventoryDashboard' | 'WarehouseDashboard' | 'ProductionDashboard' | 'DigitalTwin' | 'QualityDashboard' | 'SpcChart' | 'CfoDashboard' | 'FinancialAnomalies' | 'HrDashboard' | 'EmployeeProfile' | 'PayrollDashboard' | 'CostingDashboard' | 'MaintenanceDashboard' | 'AssetDashboard' | 'EccDashboard' | 'AutomotiveDashboard' | 'IndustryCockpit' | 'GalaxyBrain' | 'ExplainablePipeline' | 'PromptCockpit' | 'Clarification' | 'RagDocument' | 'ForecastingDashboard' | 'RecommendationDashboard' | 'WorkflowDashboard' | 'BiDashboard' | 'AlertDashboard' | 'MobileAssistant' | 'BackendArchitecture' | 'DatabaseIntelligence' | 'ApiSdkIntegration' | 'FrontendUx' | 'DevOpsDeployment' | 'ImplementationRoadmap' | 'TestingQa' | 'AiGovernance' | 'GalaxyBrainOs' | 'ZeroTrustSecurity' | 'SmartFactoryIot' | 'LlmopsModelManagement' | 'EnterpriseKnowledgeRag' | 'DecisionIntelligence' | 'ManufacturingIntelligence' | 'SustainabilityEsg' | 'MultiTenantSaaS' | 'PlatformMarketplace' | 'Vision2035';
  timeline?: TimelineStep[];
  metrics?: { label: string; value: string; trend?: string }[];
  insights?: string[];
  recommendations?: string[];
  followUpActions?: string[];
  isClarification?: boolean;
  clarificationOptions?: string[];
  data?: any;
  facts?: string[];
  analysis?: string[];
  prediction?: string;
  confidence?: { score: number; reason: string };
  evidence?: { items: string[]; score: number };
}

interface AuditRecord {
  timestamp: string;
  userRole: string;
  message: string;
  intent: string;
  module: string;
  status: 'Success' | 'Denied';
  responseTime: number;
}

function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'governance'>('chat');
  const [userRole, setUserRole] = useState<'Guest' | 'Supervisor' | 'Manager' | 'Admin'>('Admin');
  const [userDept, setUserDept] = useState<'Sales' | 'HR' | 'Production' | 'Finance' | 'Inventory' | 'Administration'>('Administration');
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Welcome to Galaxy Business Analytics. Ask me about sales, inventory, finance, production, or business performance' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  
  useEffect(() => {
    document.body.className = theme === 'light' ? 'light-theme' : '';
  }, [theme]);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeTab === 'chat') {
      scrollToBottom();
    }
  }, [messages, isTyping, activeTab]);

  // Fetch audit logs for governance dashboard
  const fetchAuditLogs = () => {
    fetch('/api/audit-logs')
      .then(res => res.json())
      .then(data => setAuditLogs(data))
      .catch(err => console.error("Error fetching audit logs:", err));
  };

  useEffect(() => {
    if (activeTab === 'governance') {
      fetchAuditLogs();
    }
  }, [activeTab]);

  const sendMessage = (userMsg: string) => {
    if (!userMsg.trim()) return;
    
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setInput('');
    setIsTyping(true);
    
    // Call Backend Orchestration Layer API, sending active role & department
    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: userMsg, userRole: userRole, userDepartment: userDept })
    })
    .then(res => res.json())
    .then(data => {
      setIsTyping(false);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: data.text,
        widget: data.widget as any,
        metrics: data.metrics,
        insights: data.insights,
        recommendations: data.recommendations,
        followUpActions: data.followUpActions,
        isClarification: data.isClarification,
        clarificationOptions: data.clarificationOptions,
        timeline: data.timeline,
        data: data.data
      }]);
    })
    .catch(() => {
      setIsTyping(false);
      setMessages(prev => [...prev, { role: 'assistant', content: 'Error connecting to Galaxy AI Orchestration Layer.' }]);
    });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  // Dashboard Stats Calculations
  const totalRequests = auditLogs.length;
  const deniedRequests = auditLogs.filter(l => l.status === 'Denied').length;
  const successRate = totalRequests > 0 ? Math.round(((totalRequests - deniedRequests) / totalRequests) * 100) : 100;
  const avgResponse = totalRequests > 0 ? Math.round(auditLogs.reduce((acc, curr) => acc + curr.responseTime, 0) / totalRequests) : 0;

  // Filtered Logs for search
  const filteredLogs = auditLogs.filter(log => 
    log.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.userRole.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.module.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.intent.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="logo-container animate-fade-in">
          <div className="logo-icon glass-panel">G3</div>
          <h2 className="text-gradient">Galaxy Business Analytics</h2>
        </div>
        
        <nav className="nav-menu animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <p className="nav-section-title">AI ASSISTANT</p>
          <ul className="nav-list" style={{ marginBottom: '2rem' }}>
            <li 
              className={`nav-item ${activeTab === 'chat' ? 'active' : ''}`}
              onClick={() => setActiveTab('chat')}
            >
              Dashboard (Chat)
            </li>
          </ul>

          <p className="nav-section-title">BUSINESS ANALYTICS</p>
<ul className="nav-list">
  <li className="nav-item" onClick={() => { setActiveTab('chat'); sendMessage("show ecc dashboard"); }}>Executive Dashboard</li>

  <li className="nav-item" onClick={() => { setActiveTab('chat'); sendMessage("show sales dashboard"); }}>Sales</li>

  <li className="nav-item" onClick={() => { setActiveTab('chat'); sendMessage("show purchase dashboard"); }}>Purchase</li>

  <li className="nav-item" onClick={() => { setActiveTab('chat'); sendMessage("show inventory dashboard"); }}>Inventory</li>

  <li className="nav-item" onClick={() => { setActiveTab('chat'); sendMessage("show production dashboard"); }}>Production</li>

  <li className="nav-item" onClick={() => { setActiveTab('chat'); sendMessage("show cfo dashboard"); }}>Finance</li>

  <li className="nav-item" onClick={() => { setActiveTab('chat'); sendMessage("show prediction dashboard"); }}>Forecasting</li>

  <li className="nav-item" onClick={() => { setActiveTab('chat'); sendMessage("show bi dashboard"); }}>Reporting</li>
</ul>
        </nav>
      </aside>
      
      <main className="main-content">
        <header className="top-header glass-panel animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <h3>{activeTab === 'chat' ? 'Interactive Assistant' : 'AI Security & Governance'}</h3>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <button 
              onClick={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')}
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--glass-border)',
                borderRadius: '8px',
                padding: '0.4rem 0.8rem',
                color: 'var(--text-main)',
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                transition: 'all 0.2s'
              }}
              className="theme-toggle-btn"
            >
              {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
            </button>

            {/* GAI-SEC-002 Role Switcher Dropdown */}
            <div className="role-switcher">
              <label htmlFor="role-select">Role: </label>
              <select 
                id="role-select" 
                value={userRole} 
                onChange={(e) => setUserRole(e.target.value as any)}
                className="role-select-dropdown"
              >
                <option value="Admin">Admin (Director)</option>
                <option value="Manager">Manager</option>
                <option value="Supervisor">Supervisor</option>
                <option value="Guest">Guest User</option>
              </select>
            </div>

            {/* Department Switcher */}
            <div className="role-switcher" style={{ marginLeft: '0.4rem' }}>
              <label htmlFor="dept-select">Dept: </label>
              <select 
                id="dept-select" 
                value={userDept} 
                onChange={(e) => setUserDept(e.target.value as any)}
                className="role-select-dropdown"
              >
                <option value="Administration">Administration</option>
                <option value="Sales">Sales</option>
                <option value="HR">HR</option>
                <option value="Finance">Finance</option>
                <option value="Production">Production</option>
                <option value="Inventory">Inventory</option>
              </select>
            </div>
            
            <div className="user-profile">
              <div className="avatar">AD</div>
            </div>
          </div>
        </header>
        
        {activeTab === 'chat' ? (
          <div className="chat-container">
            <div className="messages-area">
              {messages.map((msg, idx) => (
                <div key={idx} className={`message-wrapper ${msg.role} animate-fade-in`}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
                    <div className={`message-bubble ${msg.role === 'assistant' ? 'glass-panel' : 'user-panel'}`} style={{ maxWidth: '100%' }}>
                      {msg.content}
                    </div>
                    
                    {/* Rich Structural Responses */}
                    {msg.metrics && msg.metrics.length > 0 && (
                      <div className="metrics-container animate-fade-in" style={{ animationDelay: '0.1s' }}>
                        {msg.metrics.map((m, i) => (
                          <div key={i} className="metric-card glass-panel">
                            <span className="metric-label">{m.label}</span>
                            <span className="metric-value">{m.value}</span>
                            {m.trend && <span className={`metric-trend ${m.trend.startsWith('+') ? 'positive' : 'negative'}`}>{m.trend}</span>}
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.widget === 'ProductionSummary' && <ProductionSummaryWidget />}
                    {msg.widget === 'LateSuppliers' && <LateSuppliersWidget />}
                    {msg.widget === 'MonthlySalesChart' && <MonthlySalesChartWidget />}
                    {msg.widget === 'OverdueInvoices' && <OverdueInvoicesWidget />}
                    {msg.widget === 'CreateSalesOrder' && <CreateSalesOrderWidget />}
                    {msg.widget === 'AdminDashboard' && <AdminDashboardWidget />}
                    {msg.widget === 'FailedLogins' && <FailedLoginsWidget />}
                    {msg.widget === 'MasterDataHealth' && <MasterDataHealthWidget />}
                    {msg.widget === 'CreateQuotation' && <CreateQuotationWidget data={msg.data} />}
                    {msg.widget === 'SalesExecutiveDashboard' && <SalesExecutiveDashboardWidget />}
                    {msg.widget === 'PurchaseExecutiveDashboard' && <PurchaseExecutiveDashboardWidget />}
                    {msg.widget === 'SupplierPerformance' && <SupplierPerformanceWidget />}
                    {msg.widget === 'InventoryDashboard' && <InventoryDashboardWidget />}
                    {msg.widget === 'WarehouseDashboard' && <WarehouseDashboardWidget />}
                    {msg.widget === 'ProductionDashboard' && <ProductionDashboardWidget />}
                    {msg.widget === 'DigitalTwin' && <DigitalTwinWidget />}
                    {msg.widget === 'QualityDashboard' && <QualityDashboardWidget />}
                    {msg.widget === 'SpcChart' && <SpcChartWidget />}
                    {msg.widget === 'CfoDashboard' && <CfoDashboardWidget />}
                    {msg.widget === 'FinancialAnomalies' && <FinancialAnomaliesWidget />}
                    {msg.widget === 'HrDashboard' && <HrDashboardWidget />}
                    {msg.widget === 'EmployeeProfile' && <EmployeeProfileWidget />}
                    {msg.widget === 'PayrollDashboard' && <PayrollDashboardWidget />}
                    {msg.widget === 'CostingDashboard' && <CostingDashboardWidget />}
                    {msg.widget === 'MaintenanceDashboard' && <MaintenanceDashboardWidget />}
                    {msg.widget === 'AssetDashboard' && <AssetDashboardWidget />}
                    {msg.widget === 'EccDashboard' && <EccDashboardWidget />}
                    {msg.widget === 'AutomotiveDashboard' && <AutomotiveDashboardWidget />}
                    {msg.widget === 'IndustryCockpit' && <IndustryCockpitWidget />}
                    {msg.widget === 'GalaxyBrain' && <GalaxyBrainWidget />}
                    {msg.widget === 'ExplainablePipeline' && <ExplainablePipelineWidget />}
                    {msg.widget === 'PromptCockpit' && <PromptCockpitWidget />}
                    {msg.widget === 'Clarification' && <ClarificationWidget data={msg.insights} sendMessage={sendMessage} />}
                    {msg.widget === 'RagDocument' && <RagDocumentWidget />}
                    {msg.widget === 'ForecastingDashboard' && <ForecastingDashboardWidget />}
                    {msg.widget === 'RecommendationDashboard' && <RecommendationDashboardWidget />}
                    {msg.widget === 'WorkflowDashboard' && <WorkflowDashboardWidget />}
                    {msg.widget === 'BiDashboard' && <BiDashboardWidget />}
                    {msg.widget === 'AlertDashboard' && <AlertDashboardWidget />}
                    {msg.widget === 'MobileAssistant' && <MobileAssistantWidget />}
                    {msg.widget === 'BackendArchitecture' && <BackendArchitectureWidget />}
                    {msg.widget === 'DatabaseIntelligence' && <DatabaseIntelligenceWidget />}
                    {msg.widget === 'ApiSdkIntegration' && <ApiSdkIntegrationWidget />}
                    {msg.widget === 'FrontendUx' && <FrontendUxWidget />}
                    {msg.widget === 'DevOpsDeployment' && <DevOpsDeploymentWidget />}
                    {msg.widget === 'ImplementationRoadmap' && <ImplementationRoadmapWidget />}
                    {msg.widget === 'TestingQa' && <TestingQaWidget />}
                    {msg.widget === 'AiGovernance' && <AiGovernanceWidget />}
                    {msg.widget === 'GalaxyBrainOs' && <GalaxyBrainOsWidget />}
                    {msg.widget === 'ZeroTrustSecurity' && <ZeroTrustSecurityWidget />}
                    {msg.widget === 'SmartFactoryIot' && <SmartFactoryIotWidget />}
                    {msg.widget === 'LlmopsModelManagement' && <LlmopsModelManagementWidget />}
                    {msg.widget === 'EnterpriseKnowledgeRag' && <EnterpriseKnowledgeRagWidget />}
                    {msg.widget === 'DecisionIntelligence' && <DecisionIntelligenceWidget />}
                    {msg.widget === 'ManufacturingIntelligence' && <ManufacturingIntelligenceWidget />}
                    {msg.widget === 'SustainabilityEsg' && <SustainabilityEsgWidget />}
                    {msg.widget === 'MultiTenantSaaS' && <MultiTenantSaaSWidget />}
                    {msg.widget === 'PlatformMarketplace' && <PlatformMarketplaceWidget />}
                    {msg.widget === 'Vision2035' && <Vision2035Widget />}
                    {msg.timeline && <TimelineWidget steps={msg.timeline} />}
                    
                    {msg.facts && msg.facts.length > 0 && (
                      <div className="xai-facts-box glass-panel animate-fade-in" style={{ marginTop: '0.75rem', padding: '0.75rem', borderLeft: '3px solid var(--primary-accent)', background: 'rgba(255,255,255,0.02)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.35rem' }}>
                          <span style={{ fontSize: '0.85rem' }}>📋</span>
                          <h5 style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Facts (Verified ERP Data)</h5>
                        </div>
                        <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.8rem', color: 'var(--text-main)' }}>
                          {msg.facts.map((fact, i) => <li key={i}>{fact}</li>)}
                        </ul>
                      </div>
                    )}

                    {msg.analysis && msg.analysis.length > 0 && (
                      <div className="xai-analysis-box glass-panel animate-fade-in" style={{ marginTop: '0.75rem', padding: '0.75rem', borderLeft: '3px solid var(--warning)', background: 'rgba(255,255,255,0.02)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.35rem' }}>
                          <span style={{ fontSize: '0.85rem' }}>🔍</span>
                          <h5 style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>AI Analysis</h5>
                        </div>
                        <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.8rem', color: 'var(--text-main)' }}>
                          {msg.analysis.map((item, i) => <li key={i}>{item}</li>)}
                        </ul>
                      </div>
                    )}

                    {msg.prediction && (
                      <div className="xai-prediction-box glass-panel animate-fade-in" style={{ marginTop: '0.75rem', padding: '0.75rem', borderLeft: '3px solid #3b82f6', background: 'rgba(255,255,255,0.02)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.35rem' }}>
                          <span style={{ fontSize: '0.85rem' }}>📈</span>
                          <h5 style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>AI Prediction / Forecast</h5>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-main)' }}>{msg.prediction}</p>
                      </div>
                    )}

                    {(msg.confidence || msg.evidence) && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
                        {msg.confidence && (
                          <div className="xai-confidence-box glass-panel animate-fade-in" style={{ padding: '0.75rem', border: '1px solid var(--glass-border)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>AI Confidence</span>
                              <strong style={{ fontSize: '0.85rem', color: msg.confidence.score >= 90 ? 'var(--success-color)' : 'var(--warning)' }}>{msg.confidence.score}%</strong>
                            </div>
                            <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-muted)' }}>{msg.confidence.reason}</p>
                          </div>
                        )}
                        {msg.evidence && (
                          <div className="xai-evidence-box glass-panel animate-fade-in" style={{ padding: '0.75rem', border: '1px solid var(--glass-border)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Evidence Score</span>
                              <strong style={{ fontSize: '0.85rem', color: 'var(--primary-accent)' }}>{msg.evidence.score}%</strong>
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                              {msg.evidence.items.map((item, i) => (
                                <span key={i} style={{ fontSize: '0.65rem', padding: '0.1rem 0.35rem', borderRadius: '4px', background: 'rgba(255,255,255,0.05)', color: 'var(--text-main)', border: '1px solid var(--glass-border)' }}>{item}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {msg.insights && msg.insights.length > 0 && (
                      <div className="insight-box glass-panel animate-fade-in" style={{ animationDelay: '0.2s' }}>
                        <h4>AI Insights</h4>
                        <ul>
                          {msg.insights.map((insight, i) => <li key={i}>{insight}</li>)}
                        </ul>
                      </div>
                    )}
                    
                    {msg.recommendations && msg.recommendations.length > 0 && (
                      <div className="recommendation-box glass-panel animate-fade-in" style={{ animationDelay: '0.3s' }}>
                        <h4>Recommendations</h4>
                        <ul>
                          {msg.recommendations.map((rec, i) => <li key={i}>{rec}</li>)}
                        </ul>
                      </div>
                    )}

                    {msg.isClarification && msg.clarificationOptions && (
                      <div className="clarification-options animate-fade-in" style={{ animationDelay: '0.1s' }}>
                        {msg.clarificationOptions.map((opt, i) => (
                          <button key={i} className="action-btn glass-panel" onClick={() => sendMessage(opt)}>
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}

                    {!msg.isClarification && msg.followUpActions && msg.followUpActions.length > 0 && (
                      <div className="follow-up-actions animate-fade-in" style={{ animationDelay: '0.4s' }}>
                        {msg.followUpActions.map((action, i) => (
                          <button key={i} className="action-btn glass-panel" onClick={() => sendMessage(action)}>
                            {action}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="message-wrapper assistant animate-fade-in">
                  <div className="message-bubble glass-panel">
                    <span className="animate-pulse">Typing...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
            
            <div className="input-area glass-panel animate-fade-in" style={{ animationDelay: '0.3s' }}>
              <form onSubmit={handleSend} className="input-form">
                <input 
                  type="text" 
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="Ask about your business... (e.g., Show sales dashboard)"
                  className="chat-input"
                />
                <button type="submit" className="send-btn" disabled={isTyping}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22 2L11 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </form>
            </div>
          </div>
        ) : (
          // GAI-SEC-009 AI Governance Dashboard View
          <div className="dashboard-view animate-fade-in">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
              <div className="metric-card glass-panel">
                <span className="metric-label">Total AI Requests</span>
                <span className="metric-value">{totalRequests}</span>
              </div>
              <div className="metric-card glass-panel" style={{ borderLeft: '4px solid var(--danger-color)' }}>
                <span className="metric-label">Denied Access Blocks</span>
                <span className="metric-value" style={{ color: 'var(--danger-color)' }}>{deniedRequests}</span>
              </div>
              <div className="metric-card glass-panel" style={{ borderLeft: '4px solid var(--success-color)' }}>
                <span className="metric-label">Policy Success Rate</span>
                <span className="metric-value" style={{ color: 'var(--success-color)' }}>{successRate}%</span>
              </div>
              <div className="metric-card glass-panel">
                <span className="metric-label">Avg Latency</span>
                <span className="metric-value">{avgResponse} ms</span>
              </div>
            </div>

            <div className="audit-log-section glass-panel" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <h4 style={{ color: 'var(--text-main)' }}>AI Audit Trail Logs</h4>
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search logs by role, intent or message..."
                  className="search-input glass-panel"
                  style={{ padding: '0.4rem 1rem', fontSize: '0.85rem', color: 'var(--text-main)', width: '300px' }}
                />
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--glass-border)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      <th style={{ padding: '0.75rem 0.5rem' }}>Time</th>
                      <th style={{ padding: '0.75rem 0.5rem' }}>Role</th>
                      <th style={{ padding: '0.75rem 0.5rem' }}>Query</th>
                      <th style={{ padding: '0.75rem 0.5rem' }}>Intent</th>
                      <th style={{ padding: '0.75rem 0.5rem' }}>Module</th>
                      <th style={{ padding: '0.75rem 0.5rem' }}>Status</th>
                      <th style={{ padding: '0.75rem 0.5rem' }}>Latency</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.length > 0 ? (
                      filteredLogs.map((log, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem' }}>
                          <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-muted)' }}>{log.timestamp}</td>
                          <td style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>{log.userRole}</td>
                          <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-main)' }}>"{log.message}"</td>
                          <td style={{ padding: '0.75rem 0.5rem' }}>{log.intent}</td>
                          <td style={{ padding: '0.75rem 0.5rem' }}>{log.module}</td>
                          <td style={{ padding: '0.75rem 0.5rem' }}>
                            <span style={{ 
                              padding: '0.2rem 0.5rem', 
                              borderRadius: '12px', 
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              background: log.status === 'Success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                              color: log.status === 'Success' ? 'var(--success-color)' : 'var(--danger-color)'
                            }}>
                              {log.status}
                            </span>
                          </td>
                          <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-muted)' }}>{log.responseTime} ms</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} style={{ padding: '2rem 0.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                          No audit logs match your search.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
