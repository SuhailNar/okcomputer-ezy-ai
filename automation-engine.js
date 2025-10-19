// Ezy AI Automation Engine - Workflow Execution System

class AutomationEngine {
    constructor() {
        this.activeWorkflows = new Map();
        this.executionQueue = [];
        this.isRunning = false;
        this.executionHistory = [];
        this.init();
    }

    init() {
        this.startExecutionLoop();
        this.loadActiveWorkflows();
    }

    // Core workflow execution
    async executeWorkflow(workflowId, triggerData = {}) {
        const workflow = this.getWorkflow(workflowId);
        if (!workflow) {
            throw new Error(`Workflow ${workflowId} not found`);
        }

        const execution = {
            id: `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            workflowId: workflowId,
            startTime: new Date().toISOString(),
            status: 'running',
            triggerData: triggerData,
            steps: [],
            results: []
        };

        this.executionHistory.push(execution);

        try {
            for (let i = 0; i < workflow.steps.length; i++) {
                const step = workflow.steps[i];
                const stepResult = await this.executeStep(step, execution, i);
                execution.steps.push(stepResult);
                
                if (stepResult.status === 'failed') {
                    execution.status = 'failed';
                    execution.error = stepResult.error;
                    break;
                }
            }

            if (execution.status === 'running') {
                execution.status = 'completed';
                execution.endTime = new Date().toISOString();
                execution.duration = new Date(execution.endTime) - new Date(execution.startTime);
            }

            // Update workflow statistics
            this.updateWorkflowStats(workflowId, execution.status);
            
            return execution;

        } catch (error) {
            execution.status = 'failed';
            execution.error = error.message;
            execution.endTime = new Date().toISOString();
            throw error;
        }
    }

    async executeStep(step, execution, stepIndex) {
        const stepExecution = {
            id: `step_${execution.id}_${stepIndex}`,
            stepId: step.id,
            type: step.type,
            integration: step.integration,
            action: step.action,
            startTime: new Date().toISOString(),
            status: 'running',
            input: step.config
        };

        try {
            const result = await this.callIntegration(step, execution);
            
            stepExecution.status = 'completed';
            stepExecution.endTime = new Date().toISOString();
            stepExecution.result = result;
            stepExecution.duration = new Date(stepExecution.endTime) - new Date(stepExecution.startTime);

            return stepExecution;

        } catch (error) {
            stepExecution.status = 'failed';
            stepExecution.error = error.message;
            stepExecution.endTime = new Date().toISOString();
            
            // Retry logic for failed steps
            if (step.retry && step.retry.maxAttempts > 0) {
                return this.retryStep(step, execution, stepIndex, stepExecution);
            }
            
            return stepExecution;
        }
    }

    async retryStep(step, execution, stepIndex, stepExecution) {
        const maxAttempts = step.retry.maxAttempts || 3;
        let attempts = 0;
        
        while (attempts < maxAttempts) {
            attempts++;
            
            try {
                await this.delay(step.retry.delay || 1000);
                const result = await this.callIntegration(step, execution);
                
                stepExecution.status = 'completed';
                stepExecution.endTime = new Date().toISOString();
                stepExecution.result = result;
                stepExecution.attempts = attempts;
                
                return stepExecution;
                
            } catch (error) {
                if (attempts === maxAttempts) {
                    stepExecution.error = `Failed after ${maxAttempts} attempts: ${error.message}`;
                    stepExecution.attempts = attempts;
                }
            }
        }
        
        return stepExecution;
    }

    async callIntegration(step, execution) {
        const integration = this.getIntegration(step.integration);
        
        if (!integration) {
            throw new Error(`Integration ${step.integration} not found`);
        }

        // Simulate API calls with realistic delays
        await this.simulateNetworkDelay();

        switch (step.integration) {
            case 'gmail':
                return await this.handleGmailAction(step, execution);
            case 'slack':
                return await this.handleSlackAction(step, execution);
            case 'hubspot':
                return await this.handleHubSpotAction(step, execution);
            case 'sheets':
                return await this.handleSheetsAction(step, execution);
            case 'drive':
                return await this.handleDriveAction(step, execution);
            case 'calendar':
                return await this.handleCalendarAction(step, execution);
            case 'stripe':
                return await this.handleStripeAction(step, execution);
            case 'shopify':
                return await this.handleShopifyAction(step, execution);
            default:
                return { success: true, message: `Action ${step.action} simulated` };
        }
    }

    // Integration Handlers
    async handleGmailAction(step, execution) {
        const { action, config } = step;
        
        switch (action) {
            case 'send_email':
                return {
                    success: true,
                    messageId: `msg_${Date.now()}`,
                    recipient: config.to,
                    subject: config.subject,
                    timestamp: new Date().toISOString()
                };
                
            case 'create_draft':
                return {
                    success: true,
                    draftId: `draft_${Date.now()}`,
                    recipient: config.to,
                    subject: config.subject
                };
                
            case 'add_label':
                return {
                    success: true,
                    messageId: config.messageId,
                    label: config.label
                };
                
            default:
                throw new Error(`Unknown Gmail action: ${action}`);
        }
    }

    async handleSlackAction(step, execution) {
        const { action, config } = step;
        
        switch (action) {
            case 'send_message':
                return {
                    success: true,
                    channel: config.channel,
                    message: config.message,
                    timestamp: new Date().toISOString(),
                    messageId: `slack_${Date.now()}`
                };
                
            case 'create_channel':
                return {
                    success: true,
                    channelId: `C${Date.now()}`,
                    channelName: config.name
                };
                
            case 'add_reaction':
                return {
                    success: true,
                    messageId: config.messageId,
                    reaction: config.reaction
                };
                
            default:
                throw new Error(`Unknown Slack action: ${action}`);
        }
    }

    async handleHubSpotAction(step, execution) {
        const { action, config } = step;
        
        switch (action) {
            case 'create_contact':
                return {
                    success: true,
                    contactId: `contact_${Date.now()}`,
                    email: config.email,
                    name: config.name
                };
                
            case 'update_deal':
                return {
                    success: true,
                    dealId: config.dealId,
                    stage: config.stage,
                    amount: config.amount
                };
                
            case 'create_task':
                return {
                    success: true,
                    taskId: `task_${Date.now()}`,
                    title: config.title,
                    assignedTo: config.assignedTo
                };
                
            default:
                throw new Error(`Unknown HubSpot action: ${action}`);
        }
    }

    async handleSheetsAction(step, execution) {
        const { action, config } = step;
        
        switch (action) {
            case 'add_row':
                return {
                    success: true,
                    spreadsheetId: config.spreadsheetId,
                    rowNumber: Math.floor(Math.random() * 1000) + 1,
                    data: config.data
                };
                
            case 'update_row':
                return {
                    success: true,
                    spreadsheetId: config.spreadsheetId,
                    rowNumber: config.rowNumber,
                    updatedData: config.data
                };
                
            case 'create_spreadsheet':
                return {
                    success: true,
                    spreadsheetId: `sheet_${Date.now()}`,
                    title: config.title
                };
                
            default:
                throw new Error(`Unknown Sheets action: ${action}`);
        }
    }

    async handleDriveAction(step, execution) {
        const { action, config } = step;
        
        switch (action) {
            case 'create_file':
                return {
                    success: true,
                    fileId: `file_${Date.now()}`,
                    name: config.name,
                    mimeType: config.mimeType
                };
                
            case 'create_folder':
                return {
                    success: true,
                    folderId: `folder_${Date.now()}`,
                    name: config.name
                };
                
            case 'share_file':
                return {
                    success: true,
                    fileId: config.fileId,
                    sharedWith: config.sharedWith,
                    permission: config.permission
                };
                
            default:
                throw new Error(`Unknown Drive action: ${action}`);
        }
    }

    async handleCalendarAction(step, execution) {
        const { action, config } = step;
        
        switch (action) {
            case 'create_event':
                return {
                    success: true,
                    eventId: `event_${Date.now()}`,
                    title: config.title,
                    startTime: config.startTime,
                    endTime: config.endTime
                };
                
            case 'update_event':
                return {
                    success: true,
                    eventId: config.eventId,
                    updatedFields: config.updates
                };
                
            default:
                throw new Error(`Unknown Calendar action: ${action}`);
        }
    }

    async handleStripeAction(step, execution) {
        const { action, config } = step;
        
        switch (action) {
            case 'create_customer':
                return {
                    success: true,
                    customerId: `cus_${Date.now()}`,
                    email: config.email,
                    name: config.name
                };
                
            case 'create_invoice':
                return {
                    success: true,
                    invoiceId: `inv_${Date.now()}`,
                    amount: config.amount,
                    customerId: config.customerId
                };
                
            default:
                throw new Error(`Unknown Stripe action: ${action}`);
        }
    }

    async handleShopifyAction(step, execution) {
        const { action, config } = step;
        
        switch (action) {
            case 'create_order':
                return {
                    success: true,
                    orderId: `order_${Date.now()}`,
                    customerEmail: config.customerEmail,
                    total: config.total,
                    products: config.products
                };
                
            case 'update_inventory':
                return {
                    success: true,
                    productId: config.productId,
                    variantId: config.variantId,
                    newQuantity: config.quantity
                };
                
            default:
                throw new Error(`Unknown Shopify action: ${action}`);
        }
    }

    // Workflow Management
    createWorkflow(workflowData) {
        const workflow = {
            id: `wf_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            name: workflowData.name,
            description: workflowData.description,
            status: 'paused',
            steps: workflowData.steps || [],
            triggers: workflowData.triggers || [],
            created: new Date().toISOString(),
            modified: new Date().toISOString(),
            executions: 0,
            successCount: 0,
            failureCount: 0,
            successRate: 0,
            lastExecution: null
        };

        this.activeWorkflows.set(workflow.id, workflow);
        this.saveWorkflow(workflow);
        
        return workflow;
    }

    updateWorkflow(workflowId, updates) {
        const workflow = this.activeWorkflows.get(workflowId);
        if (!workflow) {
            throw new Error(`Workflow ${workflowId} not found`);
        }

        Object.assign(workflow, updates);
        workflow.modified = new Date().toISOString();
        
        this.saveWorkflow(workflow);
        return workflow;
    }

    deleteWorkflow(workflowId) {
        const workflow = this.activeWorkflows.get(workflowId);
        if (!workflow) {
            return false;
        }

        this.activeWorkflows.delete(workflowId);
        this.deleteWorkflowData(workflowId);
        
        return true;
    }

    activateWorkflow(workflowId) {
        return this.updateWorkflow(workflowId, { status: 'active' });
    }

    pauseWorkflow(workflowId) {
        return this.updateWorkflow(workflowId, { status: 'paused' });
    }

    // Statistics and Analytics
    updateWorkflowStats(workflowId, executionStatus) {
        const workflow = this.activeWorkflows.get(workflowId);
        if (!workflow) return;

        workflow.executions++;
        workflow.lastExecution = new Date().toISOString();

        if (executionStatus === 'completed') {
            workflow.successCount++;
        } else {
            workflow.failureCount++;
        }

        workflow.successRate = ((workflow.successCount / workflow.executions) * 100).toFixed(1);
        
        this.saveWorkflow(workflow);
    }

    getWorkflowStats(workflowId) {
        const workflow = this.activeWorkflows.get(workflowId);
        if (!workflow) return null;

        return {
            totalExecutions: workflow.executions,
            successCount: workflow.successCount,
            failureCount: workflow.failureCount,
            successRate: workflow.successRate,
            lastExecution: workflow.lastExecution,
            averageExecutionTime: this.calculateAverageExecutionTime(workflowId)
        };
    }

    // Trigger Management
    setupTriggers(workflow) {
        workflow.triggers.forEach(trigger => {
            this.registerTrigger(trigger, workflow.id);
        });
    }

    registerTrigger(trigger, workflowId) {
        // Simulate trigger registration
        console.log(`Registered trigger ${trigger.type} for workflow ${workflowId}`);
        
        // In a real system, this would set up webhooks, polling, etc.
        switch (trigger.type) {
            case 'webhook':
                this.setupWebhookTrigger(trigger, workflowId);
                break;
            case 'schedule':
                this.setupScheduleTrigger(trigger, workflowId);
                break;
            case 'integration':
                this.setupIntegrationTrigger(trigger, workflowId);
                break;
        }
    }

    // Utility Functions
    async simulateNetworkDelay() {
        const delay = Math.random() * 2000 + 500; // 500-2500ms
        await this.delay(delay);
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    calculateAverageExecutionTime(workflowId) {
        const executions = this.executionHistory.filter(e => e.workflowId === workflowId && e.status === 'completed');
        if (executions.length === 0) return 0;

        const totalTime = executions.reduce((sum, exec) => sum + exec.duration, 0);
        return Math.round(totalTime / executions.length);
    }

    // Data Persistence
    saveWorkflow(workflow) {
        const user = this.getCurrentUser();
        if (user) {
            const userData = this.loadUserData();
            const existingIndex = userData.automations.findIndex(a => a.id === workflow.id);
            
            if (existingIndex >= 0) {
                userData.automations[existingIndex] = workflow;
            } else {
                userData.automations.push(workflow);
            }
            
            this.saveUserData(userData);
        }
    }

    loadWorkflow(workflowId) {
        const userData = this.loadUserData();
        return userData.automations.find(a => a.id === workflowId);
    }

    getCurrentUser() {
        const userStr = localStorage.getItem('ezyai_user');
        return userStr ? JSON.parse(userStr) : null;
    }

    loadUserData() {
        const user = this.getCurrentUser();
        if (!user) return this.getDefaultUserData();
        
        const userDataKey = `ezyai_data_${user.id}`;
        const data = localStorage.getItem(userDataKey);
        return data ? JSON.parse(data) : this.getDefaultUserData();
    }

    saveUserData(data) {
        const user = this.getCurrentUser();
        if (user) {
            const userDataKey = `ezyai_data_${user.id}`;
            localStorage.setItem(userDataKey, JSON.stringify(data));
        }
    }

    getDefaultUserData() {
        return {
            automations: [],
            templates: [],
            integrations: [],
            usage: {
                tasksCompleted: 0,
                timeSaved: 0,
                workflowsActive: 0
            },
            settings: {
                notifications: true,
                theme: 'light'
            }
        };
    }

    // Execution Loop
    startExecutionLoop() {
        this.isRunning = true;
        this.processQueue();
    }

    async processQueue() {
        while (this.isRunning) {
            if (this.executionQueue.length > 0) {
                const { workflowId, triggerData } = this.executionQueue.shift();
                try {
                    await this.executeWorkflow(workflowId, triggerData);
                } catch (error) {
                    console.error(`Failed to execute workflow ${workflowId}:`, error);
                }
            }
            await this.delay(100); // Check queue every 100ms
        }
    }

    stopExecutionLoop() {
        this.isRunning = false;
    }

    // Getters
    getWorkflow(id) {
        return this.activeWorkflows.get(id);
    }

    getAllWorkflows() {
        return Array.from(this.activeWorkflows.values());
    }

    getExecutionHistory(limit = 50) {
        return this.executionHistory.slice(-limit);
    }

    getIntegration(name) {
        return this.integrations[name] || null;
    }
}

// Integration Definitions
const integrationDefinitions = {
    gmail: {
        name: 'Gmail',
        icon: '📧',
        color: '#4285F4',
        triggers: ['new_email', 'email_labeled', 'email_sent'],
        actions: ['send_email', 'create_draft', 'add_label', 'archive_email'],
        auth: {
            type: 'oauth2',
            scopes: ['https://www.googleapis.com/auth/gmail.send']
        }
    },
    slack: {
        name: 'Slack',
        icon: '💬',
        color: '#4A154B',
        triggers: ['new_message', 'channel_activity', 'user_joined'],
        actions: ['send_message', 'create_channel', 'add_reaction', 'invite_user'],
        auth: {
            type: 'oauth2',
            scopes: ['chat:write', 'channels:manage']
        }
    },
    hubspot: {
        name: 'HubSpot',
        icon: '🤝',
        color: '#FF7A59',
        triggers: ['new_contact', 'deal_updated', 'task_created'],
        actions: ['create_contact', 'update_deal', 'create_task', 'send_email'],
        auth: {
            type: 'api_key',
            scopes: ['contacts', 'deals', 'tasks']
        }
    },
    sheets: {
        name: 'Google Sheets',
        icon: '📊',
        color: '#34A853',
        triggers: ['new_row', 'row_updated', 'spreadsheet_created'],
        actions: ['add_row', 'update_row', 'create_spreadsheet', 'get_data'],
        auth: {
            type: 'oauth2',
            scopes: ['https://www.googleapis.com/auth/spreadsheets']
        }
    },
    drive: {
        name: 'Google Drive',
        icon: '📁',
        color: '#FBBC04',
        triggers: ['new_file', 'file_updated', 'folder_created'],
        actions: ['create_file', 'create_folder', 'share_file', 'move_file'],
        auth: {
            type: 'oauth2',
            scopes: ['https://www.googleapis.com/auth/drive']
        }
    },
    calendar: {
        name: 'Google Calendar',
        icon: '📅',
        color: '#4285F4',
        triggers: ['new_event', 'event_started', 'event_ended'],
        actions: ['create_event', 'update_event', 'delete_event', 'add_attendee'],
        auth: {
            type: 'oauth2',
            scopes: ['https://www.googleapis.com/auth/calendar']
        }
    },
    stripe: {
        name: 'Stripe',
        icon: '💳',
        color: '#635BFF',
        triggers: ['payment_received', 'subscription_created', 'invoice_paid'],
        actions: ['create_customer', 'create_invoice', 'process_payment', 'refund_payment'],
        auth: {
            type: 'api_key',
            scopes: ['read_write']
        }
    },
    shopify: {
        name: 'Shopify',
        icon: '🛒',
        color: '#96BF48',
        triggers: ['order_created', 'product_updated', 'customer_signup'],
        actions: ['create_order', 'update_inventory', 'create_customer', 'send_notification'],
        auth: {
            type: 'api_key',
            scopes: ['read_orders', 'write_orders']
        }
    }
};

// Template Library
const automationTemplates = [
    {
        id: 'template_welcome_email',
        name: 'Welcome Email Series',
        category: 'marketing',
        difficulty: 'easy',
        description: 'Automatically send welcome emails to new subscribers',
        integrations: ['gmail', 'hubspot'],
        steps: [
            {
                id: 'step_1',
                type: 'trigger',
                integration: 'hubspot',
                action: 'new_contact',
                config: {
                    listId: 'welcome_list'
                }
            },
            {
                id: 'step_2',
                type: 'action',
                integration: 'gmail',
                action: 'send_email',
                config: {
                    to: '{{trigger.email}}',
                    subject: 'Welcome to our community!',
                    body: 'Hi {{trigger.firstName}}, welcome aboard!'
                }
            }
        ],
        setupTime: '15 minutes',
        tags: ['email', 'onboarding', 'marketing']
    },
    {
        id: 'template_lead_qualification',
        name: 'Lead Qualification System',
        category: 'sales',
        difficulty: 'medium',
        description: 'Score and route leads based on engagement and demographics',
        integrations: ['hubspot', 'slack', 'sheets'],
        steps: [
            {
                id: 'step_1',
                type: 'trigger',
                integration: 'hubspot',
                action: 'new_contact',
                config: {
                    formId: 'lead_form'
                }
            },
            {
                id: 'step_2',
                type: 'action',
                integration: 'sheets',
                action: 'add_row',
                config: {
                    spreadsheetId: 'lead_tracking',
                    data: {
                        email: '{{trigger.email}}',
                        score: '{{trigger.score}}',
                        timestamp: '{{now}}'
                    }
                }
            },
            {
                id: 'step_3',
                type: 'action',
                integration: 'slack',
                action: 'send_message',
                config: {
                    channel: '#sales',
                    message: 'New qualified lead: {{trigger.email}} (Score: {{trigger.score}})'
                }
            }
        ],
        setupTime: '30 minutes',
        tags: ['sales', 'lead_scoring', 'routing']
    },
    {
        id: 'template_weekly_reports',
        name: 'Weekly Performance Reports',
        category: 'analytics',
        difficulty: 'medium',
        description: 'Generate and send weekly performance reports automatically',
        integrations: ['sheets', 'gmail', 'analytics'],
        steps: [
            {
                id: 'step_1',
                type: 'trigger',
                integration: 'schedule',
                action: 'weekly',
                config: {
                    day: 'monday',
                    time: '09:00'
                }
            },
            {
                id: 'step_2',
                type: 'action',
                integration: 'analytics',
                action: 'get_data',
                config: {
                    metrics: ['pageviews', 'conversions', 'revenue'],
                    period: 'last_week'
                }
            },
            {
                id: 'step_3',
                type: 'action',
                integration: 'sheets',
                action: 'update_row',
                config: {
                    spreadsheetId: 'weekly_reports',
                    data: '{{step_2.result}}'
                }
            },
            {
                id: 'step_4',
                type: 'action',
                integration: 'gmail',
                action: 'send_email',
                config: {
                    to: 'team@company.com',
                    subject: 'Weekly Performance Report',
                    body: 'Please find attached the weekly performance report.',
                    attachment: '{{step_3.spreadsheetUrl}}'
                }
            }
        ],
        setupTime: '45 minutes',
        tags: ['reporting', 'analytics', 'scheduled']
    }
];

// Initialize Automation Engine
let automationEngine;

function initializeAutomationEngine() {
    if (!automationEngine) {
        automationEngine = new AutomationEngine();
        
        // Load existing workflows
        const userData = loadUserData();
        userData.automations.forEach(automation => {
            if (automation.status === 'active') {
                automationEngine.activeWorkflows.set(automation.id, automation);
            }
        });
    }
    return automationEngine;
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        AutomationEngine,
        initializeAutomationEngine,
        integrationDefinitions,
        automationTemplates
    };
}