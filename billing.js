// Ezy AI Billing and Subscription Management System

class BillingManager {
    constructor() {
        this.plans = this.initializePlans();
        this.subscriptions = new Map();
        this.invoices = new Map();
        this.payments = new Map();
        this.coupons = new Map();
        this.init();
    }

    init() {
        this.loadBillingData();
        this.initializeCoupons();
    }

    // Plan Management
    initializePlans() {
        return {
            'agency_starter': {
                id: 'agency_starter',
                name: 'Agency Starter',
                price: 29700, // Price in cents ($297.00)
                currency: 'usd',
                interval: 'month',
                trialDays: 14,
                features: [
                    'Up to 50 client accounts',
                    '100+ automation templates',
                    '25+ integrations',
                    'White-label branding',
                    'Email support',
                    'Basic analytics'
                ],
                limits: {
                    workflows: 50,
                    executions: 10000,
                    storage: 1073741824, // 1GB
                    integrations: 10,
                    teamMembers: 5
                },
                metadata: {
                    color: '#10B981',
                    popular: false,
                    description: 'Perfect for small agencies getting started with automation'
                }
            },
            'agency_pro': {
                id: 'agency_pro',
                name: 'Agency Pro',
                price: 99700, // Price in cents ($997.00)
                currency: 'usd',
                interval: 'month',
                trialDays: 14,
                features: [
                    'Up to 500 client accounts',
                    'All 500+ templates',
                    '50+ integrations',
                    'Custom domain branding',
                    'API access',
                    'Priority support',
                    'Advanced analytics',
                    'Team collaboration'
                ],
                limits: {
                    workflows: 500,
                    executions: 100000,
                    storage: 10737418240, // 10GB
                    integrations: 50,
                    teamMembers: 25
                },
                metadata: {
                    color: '#3B82F6',
                    popular: true,
                    description: 'For growing agencies with multiple clients and teams'
                }
            },
            'enterprise': {
                id: 'enterprise',
                name: 'Enterprise',
                price: 299700, // Price in cents ($2,997.00)
                currency: 'usd',
                interval: 'month',
                trialDays: 30,
                features: [
                    'Unlimited client accounts',
                    'All features included',
                    'All integrations + custom',
                    'Dedicated account manager',
                    'Onboarding and training',
                    'Custom feature development',
                    '99.9% SLA guarantee',
                    'Priority support',
                    'White-glove setup'
                ],
                limits: {
                    workflows: -1, // Unlimited
                    executions: -1,
                    storage: -1,
                    integrations: -1,
                    teamMembers: -1
                },
                metadata: {
                    color: '#8B5CF6',
                    popular: false,
                    description: 'For large agencies and enterprises with custom needs'
                }
            }
        };
    }

    getPlan(planId) {
        return this.plans[planId] || null;
    }

    getAllPlans() {
        return Object.values(this.plans);
    }

    // Subscription Management
    async createSubscription(userId, planId, options = {}) {
        const user = this.getUser(userId);
        const plan = this.getPlan(planId);
        
        if (!user || !plan) {
            throw new Error('Invalid user or plan');
        }

        // Check if user already has an active subscription
        const existingSubscription = this.getUserSubscription(userId);
        if (existingSubscription && existingSubscription.status === 'active') {
            throw new Error('User already has an active subscription');
        }

        const subscription = {
            id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            userId: userId,
            planId: planId,
            status: 'trial',
            currentPeriodStart: new Date().toISOString(),
            currentPeriodEnd: this.calculatePeriodEnd(plan.trialDays || 0),
            trialStart: new Date().toISOString(),
            trialEnd: this.calculatePeriodEnd(plan.trialDays || 0),
            created: new Date().toISOString(),
            metadata: {
                coupon: options.coupon || null,
                discount: options.discount || 0
            }
        };

        this.subscriptions.set(subscription.id, subscription);
        this.saveSubscriptions();

        // Create trial invoice
        if (plan.trialDays > 0) {
            await this.createTrialInvoice(subscription);
        }

        // Send welcome email
        this.sendWelcomeEmail(user, subscription);

        return subscription;
    }

    async updateSubscription(subscriptionId, updates) {
        const subscription = this.subscriptions.get(subscriptionId);
        if (!subscription) {
            throw new Error('Subscription not found');
        }

        // Handle plan changes
        if (updates.planId && updates.planId !== subscription.planId) {
            await this.handlePlanChange(subscription, updates.planId);
        }

        Object.assign(subscription, updates);
        subscription.modified = new Date().toISOString();

        this.subscriptions.set(subscriptionId, subscription);
        this.saveSubscriptions();

        return subscription;
    }

    async cancelSubscription(subscriptionId, options = {}) {
        const subscription = this.subscriptions.get(subscriptionId);
        if (!subscription) {
            throw new Error('Subscription not found');
        }

        const cancelAtPeriodEnd = options.atPeriodEnd !== false;

        if (cancelAtPeriodEnd) {
            subscription.status = 'canceled';
            subscription.cancelAtPeriodEnd = true;
            subscription.canceledAt = new Date().toISOString();
        } else {
            subscription.status = 'canceled';
            subscription.endedAt = new Date().toISOString();
        }

        this.subscriptions.set(subscriptionId, subscription);
        this.saveSubscriptions();

        // Send cancellation email
        const user = this.getUser(subscription.userId);
        this.sendCancellationEmail(user, subscription);

        return subscription;
    }

    getUserSubscription(userId) {
        const subscriptions = Array.from(this.subscriptions.values());
        return subscriptions.find(sub => sub.userId === userId) || null;
    }

    // Invoice Management
    async createInvoice(subscriptionId, periodStart, periodEnd) {
        const subscription = this.subscriptions.get(subscriptionId);
        if (!subscription) {
            throw new Error('Subscription not found');
        }

        const plan = this.getPlan(subscription.planId);
        const user = this.getUser(subscription.userId);

        const invoice = {
            id: `inv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            subscriptionId: subscriptionId,
            userId: subscription.userId,
            periodStart: periodStart,
            periodEnd: periodEnd,
            amount: this.calculateInvoiceAmount(plan, subscription),
            currency: plan.currency,
            status: 'draft',
            created: new Date().toISOString(),
            dueDate: new Date(Date.now() + (30 * 24 * 60 * 60 * 1000)).toISOString(), // 30 days
            items: [
                {
                    description: `${plan.name} - ${plan.interval}ly subscription`,
                    amount: plan.price,
                    quantity: 1
                }
            ]
        };

        // Apply discounts/coupons
        if (subscription.metadata.coupon) {
            const discount = await this.applyCoupon(invoice, subscription.metadata.coupon);
            invoice.discount = discount;
            invoice.amount -= discount.amount;
        }

        this.invoices.set(invoice.id, invoice);
        this.saveInvoices();

        return invoice;
    }

    async createTrialInvoice(subscription) {
        const invoice = {
            id: `inv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            subscriptionId: subscription.id,
            userId: subscription.userId,
            periodStart: subscription.trialStart,
            periodEnd: subscription.trialEnd,
            amount: 0,
            currency: 'usd',
            status: 'paid',
            created: new Date().toISOString(),
            dueDate: new Date().toISOString(),
            items: [
                {
                    description: 'Free trial period',
                    amount: 0,
                    quantity: 1
                }
            ],
            isTrial: true
        };

        this.invoices.set(invoice.id, invoice);
        this.saveInvoices();

        return invoice;
    }

    payInvoice(invoiceId, paymentMethod) {
        const invoice = this.invoices.get(invoiceId);
        if (!invoice) {
            throw new Error('Invoice not found');
        }

        if (invoice.status !== 'draft' && invoice.status !== 'open') {
            throw new Error('Invoice cannot be paid');
        }

        // Simulate payment processing
        const payment = {
            id: `pay_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            invoiceId: invoiceId,
            amount: invoice.amount,
            currency: invoice.currency,
            status: 'succeeded',
            paymentMethod: paymentMethod,
            created: new Date().toISOString()
        };

        this.payments.set(payment.id, payment);
        invoice.status = 'paid';
        invoice.paidAt = new Date().toISOString();
        invoice.paymentId = payment.id;

        this.invoices.set(invoiceId, invoice);
        this.saveInvoices();
        this.savePayments();

        return { invoice, payment };
    }

    getUserInvoices(userId) {
        const invoices = Array.from(this.invoices.values());
        return invoices.filter(inv => inv.userId === userId);
    }

    // Payment Processing
    async processPayment(amount, currency, paymentMethod) {
        // Simulate payment processing
        await this.delay(2000);

        const payment = {
            id: `pay_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            amount: amount,
            currency: currency,
            status: Math.random() > 0.05 ? 'succeeded' : 'failed', // 95% success rate
            paymentMethod: paymentMethod,
            created: new Date().toISOString()
        };

        if (payment.status === 'failed') {
            payment.error = 'Payment declined';
        }

        this.payments.set(payment.id, payment);
        this.savePayments();

        return payment;
    }

    // Coupon Management
    initializeCoupons() {
        const demoCoupons = [
            {
                id: 'WELCOME20',
                name: 'Welcome Discount',
                type: 'percentage',
                amount: 20,
                validFor: ['agency_starter', 'agency_pro'],
                maxUses: 100,
                expiresAt: new Date(Date.now() + (30 * 24 * 60 * 60 * 1000)).toISOString()
            },
            {
                id: 'EARLYBIRD50',
                name: 'Early Bird Special',
                type: 'percentage',
                amount: 50,
                validFor: ['agency_pro'],
                maxUses: 50,
                expiresAt: new Date(Date.now() + (7 * 24 * 60 * 60 * 1000)).toISOString()
            },
            {
                id: 'SAVE100',
                name: '$100 Off Enterprise',
                type: 'fixed',
                amount: 10000, // $100 in cents
                validFor: ['enterprise'],
                maxUses: 25,
                expiresAt: new Date(Date.now() + (14 * 24 * 60 * 60 * 1000)).toISOString()
            }
        ];

        demoCoupons.forEach(coupon => {
            this.coupons.set(coupon.id, coupon);
        });

        this.saveCoupons();
    }

    validateCoupon(couponId, planId) {
        const coupon = this.coupons.get(couponId);
        if (!coupon) {
            return { valid: false, error: 'Coupon not found' };
        }

        if (new Date() > new Date(coupon.expiresAt)) {
            return { valid: false, error: 'Coupon expired' };
        }

        if (!coupon.validFor.includes(planId)) {
            return { valid: false, error: 'Coupon not valid for this plan' };
        }

        return { valid: true, coupon };
    }

    async applyCoupon(invoice, couponId) {
        const validation = this.validateCoupon(couponId, invoice.planId);
        if (!validation.valid) {
            throw new Error(validation.error);
        }

        const coupon = validation.coupon;
        let discountAmount = 0;

        if (coupon.type === 'percentage') {
            discountAmount = Math.round(invoice.amount * (coupon.amount / 100));
        } else if (coupon.type === 'fixed') {
            discountAmount = Math.min(coupon.amount, invoice.amount);
        }

        return {
            couponId: couponId,
            type: coupon.type,
            amount: discountAmount,
            name: coupon.name
        };
    }

    // Analytics and Reporting
    getRevenueStats(dateRange) {
        const invoices = Array.from(this.invoices.values());
        const payments = Array.from(this.payments.values());

        const filteredInvoices = this.filterByDateRange(invoices, dateRange);
        const filteredPayments = this.filterByDateRange(payments, dateRange);

        return {
            totalRevenue: filteredPayments.reduce((sum, payment) => sum + payment.amount, 0),
            paidInvoices: filteredInvoices.filter(inv => inv.status === 'paid').length,
            outstandingAmount: filteredInvoices
                .filter(inv => inv.status === 'open')
                .reduce((sum, inv) => sum + inv.amount, 0),
            newSubscriptions: this.getNewSubscriptions(dateRange).length,
            churnedSubscriptions: this.getChurnedSubscriptions(dateRange).length
        };
    }

    getSubscriptionMetrics() {
        const subscriptions = Array.from(this.subscriptions.values());
        const activeSubscriptions = subscriptions.filter(sub => sub.status === 'active');
        const trialSubscriptions = subscriptions.filter(sub => sub.status === 'trial');

        return {
            totalSubscriptions: subscriptions.length,
            activeSubscriptions: activeSubscriptions.length,
            trialSubscriptions: trialSubscriptions.length,
            churnRate: this.calculateChurnRate(subscriptions),
            averageRevenuePerUser: this.calculateARPU(activeSubscriptions),
            lifetimeValue: this.calculateLTV(activeSubscriptions)
        };
    }

    // Utility Functions
    calculatePeriodEnd(trialDays) {
        return new Date(Date.now() + (trialDays * 24 * 60 * 60 * 1000)).toISOString();
    }

    calculateInvoiceAmount(plan, subscription) {
        let amount = plan.price;

        // Apply discounts
        if (subscription.metadata.discount > 0) {
            amount -= Math.round(amount * (subscription.metadata.discount / 100));
        }

        return Math.max(0, amount);
    }

    calculateChurnRate(subscriptions) {
        const now = new Date();
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());

        const churned = subscriptions.filter(sub => 
            sub.status === 'canceled' && new Date(sub.canceledAt) > lastMonth
        ).length;

        const total = subscriptions.filter(sub => 
            new Date(sub.created) < lastMonth
        ).length;

        return total > 0 ? (churned / total) * 100 : 0;
    }

    calculateARPU(subscriptions) {
        if (subscriptions.length === 0) return 0;

        const totalRevenue = subscriptions.reduce((sum, sub) => {
            const plan = this.getPlan(sub.planId);
            return sum + (plan ? plan.price : 0);
        }, 0);

        return totalRevenue / subscriptions.length;
    }

    calculateLTV(subscriptions) {
        const arpu = this.calculateARPU(subscriptions);
        const churnRate = this.calculateChurnRate(subscriptions);
        
        return churnRate > 0 ? arpu / (churnRate / 100) : 0;
    }

    filterByDateRange(items, dateRange) {
        const start = new Date(dateRange.start);
        const end = new Date(dateRange.end);

        return items.filter(item => {
            const itemDate = new Date(item.created || item.paidAt || item.startTime);
            return itemDate >= start && itemDate <= end;
        });
    }

    getNewSubscriptions(dateRange) {
        const subscriptions = Array.from(this.subscriptions.values());
        return this.filterByDateRange(subscriptions, dateRange);
    }

    getChurnedSubscriptions(dateRange) {
        const subscriptions = Array.from(this.subscriptions.values());
        return subscriptions.filter(sub => 
            sub.status === 'canceled' && 
            new Date(sub.canceledAt) >= new Date(dateRange.start) &&
            new Date(sub.canceledAt) <= new Date(dateRange.end)
        );
    }

    // Email Notifications
    sendWelcomeEmail(user, subscription) {
        const plan = this.getPlan(subscription.planId);
        
        const email = {
            to: user.email,
            subject: `Welcome to Ezy AI - ${plan.name} Plan`,
            body: `
                <h1>Welcome to Ezy AI!</h1>
                <p>Hi ${user.name},</p>
                <p>Thank you for subscribing to our ${plan.name} plan. Your trial period starts now!</p>
                <p>You can access your dashboard at: <a href="https://natxnt744z5zw.ok.kimi.link/dashboard.html">Dashboard</a></p>
                <p>If you have any questions, feel free to reach out to our support team.</p>
                <p>Best regards,<br>The Ezy AI Team</p>
            `
        };

        this.sendEmail(email);
    }

    sendCancellationEmail(user, subscription) {
        const plan = this.getPlan(subscription.planId);
        
        const email = {
            to: user.email,
            subject: 'Your Ezy AI subscription has been canceled',
            body: `
                <h1>Subscription Canceled</h1>
                <p>Hi ${user.name},</p>
                <p>We're sorry to see you go. Your ${plan.name} subscription has been canceled.</p>
                <p>Your account will remain active until the end of your current billing period.</p>
                <p>If you change your mind, you can reactivate your subscription anytime.</p>
                <p>Thank you for using Ezy AI!</p>
                <p>Best regards,<br>The Ezy AI Team</p>
            `
        };

        this.sendEmail(email);
    }

    sendEmail(emailData) {
        // In a real implementation, this would send actual emails
        console.log('Sending email:', emailData);
        
        // Simulate email sending
        setTimeout(() => {
            console.log(`Email sent to ${emailData.to}: ${emailData.subject}`);
        }, 1000);
    }

    // Data Persistence
    saveBillingData() {
        const data = {
            subscriptions: Array.from(this.subscriptions.entries()),
            invoices: Array.from(this.invoices.entries()),
            payments: Array.from(this.payments.entries()),
            coupons: Array.from(this.coupons.entries())
        };
        
        localStorage.setItem('ezyai_billing', JSON.stringify(data));
    }

    loadBillingData() {
        const data = localStorage.getItem('ezyai_billing');
        if (data) {
            const parsed = JSON.parse(data);
            
            this.subscriptions = new Map(parsed.subscriptions || []);
            this.invoices = new Map(parsed.invoices || []);
            this.payments = new Map(parsed.payments || []);
            this.coupons = new Map(parsed.coupons || []);
        }
    }

    saveSubscriptions() {
        const subscriptionsData = Array.from(this.subscriptions.entries());
        localStorage.setItem('ezyai_subscriptions', JSON.stringify(subscriptionsData));
    }

    saveInvoices() {
        const invoicesData = Array.from(this.invoices.entries());
        localStorage.setItem('ezyai_invoices', JSON.stringify(invoicesData));
    }

    savePayments() {
        const paymentsData = Array.from(this.payments.entries());
        localStorage.setItem('ezyai_payments', JSON.stringify(paymentsData));
    }

    saveCoupons() {
        const couponsData = Array.from(this.coupons.entries());
        localStorage.setItem('ezyai_coupons', JSON.stringify(couponsData));
    }

    // Utility Functions
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    formatCurrency(amount, currency = 'usd') {
        const currencies = {
            usd: { symbol: '$', divisor: 100 },
            eur: { symbol: '€', divisor: 100 },
            gbp: { symbol: '£', divisor: 100 }
        };

        const currencyInfo = currencies[currency.toLowerCase()] || currencies.usd;
        const value = amount / currencyInfo.divisor;

        return `${currencyInfo.symbol}${value.toFixed(2)}`;
    }

    // Demo Data
    createDemoSubscription(userId, planId) {
        const subscription = {
            id: `demo_sub_${userId}`,
            userId: userId,
            planId: planId,
            status: 'active',
            currentPeriodStart: new Date().toISOString(),
            currentPeriodEnd: new Date(Date.now() + (30 * 24 * 60 * 60 * 1000)).toISOString(),
            trialStart: new Date(Date.now() - (14 * 24 * 60 * 60 * 1000)).toISOString(),
            trialEnd: new Date().toISOString(),
            created: new Date(Date.now() - (14 * 24 * 60 * 60 * 1000)).toISOString()
        };

        this.subscriptions.set(subscription.id, subscription);
        this.saveSubscriptions();

        return subscription;
    }
}

// Initialize Billing Manager
let billingManager;

function getBillingManager() {
    if (!billingManager) {
        billingManager = new BillingManager();
    }
    return billingManager;
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        BillingManager,
        getBillingManager
    };
}