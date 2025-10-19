// Ezy AI User Management System

class UserManager {
    constructor() {
        this.users = new Map();
        this.sessions = new Map();
        this.permissions = this.initializePermissions();
        this.init();
    }

    init() {
        this.loadUsers();
        this.loadSessions();
    }

    // User Authentication
    async createUser(userData) {
        const user = {
            id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            email: userData.email,
            name: userData.name,
            company: userData.company || '',
            role: userData.role || 'client',
            plan: userData.plan || 'Agency Starter',
            status: 'active',
            created: new Date().toISOString(),
            lastLogin: null,
            preferences: {
                notifications: true,
                theme: 'light',
                timezone: 'UTC'
            },
            usage: {
                workflows: 0,
                executions: 0,
                storage: 0
            },
            limits: this.getPlanLimits(userData.plan || 'Agency Starter')
        };

        // Hash password (in real implementation)
        user.passwordHash = await this.hashPassword(userData.password);

        this.users.set(user.id, user);
        this.saveUsers();
        
        // Create user data structure
        this.initializeUserData(user.id);
        
        return user;
    }

    async authenticateUser(email, password) {
        const user = this.findUserByEmail(email);
        if (!user) {
            return { success: false, error: 'Invalid credentials' };
        }

        if (user.status !== 'active') {
            return { success: false, error: 'Account is disabled' };
        }

        // Verify password (in real implementation)
        const isValidPassword = await this.verifyPassword(password, user.passwordHash);
        if (!isValidPassword) {
            return { success: false, error: 'Invalid credentials' };
        }

        user.lastLogin = new Date().toISOString();
        this.saveUsers();

        const session = this.createSession(user.id);
        
        return {
            success: true,
            user: this.sanitizeUser(user),
            session: session
        };
    }

    createSession(userId) {
        const session = {
            id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            userId: userId,
            created: new Date().toISOString(),
            expires: new Date(Date.now() + (24 * 60 * 60 * 1000)).toISOString(), // 24 hours
            ip: this.getClientIP(),
            userAgent: navigator.userAgent
        };

        this.sessions.set(session.id, session);
        this.saveSessions();
        
        // Store in localStorage for demo
        localStorage.setItem('ezyai_session', JSON.stringify(session));
        
        return session;
    }

    validateSession(sessionId) {
        const session = this.sessions.get(sessionId);
        if (!session) {
            return null;
        }

        if (new Date() > new Date(session.expires)) {
            this.sessions.delete(sessionId);
            this.saveSessions();
            return null;
        }

        return session;
    }

    logout(sessionId) {
        this.sessions.delete(sessionId);
        this.saveSessions();
        localStorage.removeItem('ezyai_session');
        localStorage.removeItem('ezyai_user');
    }

    // User Management
    getUser(userId) {
        const user = this.users.get(userId);
        return user ? this.sanitizeUser(user) : null;
    }

    updateUser(userId, updates) {
        const user = this.users.get(userId);
        if (!user) {
            return null;
        }

        Object.assign(user, updates);
        user.modified = new Date().toISOString();
        
        this.saveUsers();
        return this.sanitizeUser(user);
    }

    deleteUser(userId) {
        const user = this.users.get(userId);
        if (!user) {
            return false;
        }

        // Soft delete for data retention
        user.status = 'deleted';
        user.deletedAt = new Date().toISOString();
        
        this.saveUsers();
        return true;
    }

    getAllUsers(options = {}) {
        const users = Array.from(this.users.values());
        
        // Filter by status
        if (options.status) {
            return users.filter(user => user.status === options.status);
        }
        
        // Filter by role
        if (options.role) {
            return users.filter(user => user.role === options.role);
        }
        
        // Filter by plan
        if (options.plan) {
            return users.filter(user => user.plan === options.plan);
        }
        
        return users.map(user => this.sanitizeUser(user));
    }

    // Team Management
    createTeam(teamData) {
        const team = {
            id: `team_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            name: teamData.name,
            description: teamData.description || '',
            ownerId: teamData.ownerId,
            members: [teamData.ownerId],
            created: new Date().toISOString(),
            settings: {
                allowMemberInvites: true,
                requireApproval: false
            }
        };

        // Save team data
        this.saveTeam(team);
        return team;
    }

    addTeamMember(teamId, userId, role = 'member') {
        const team = this.getTeam(teamId);
        if (!team) {
            return false;
        }

        if (team.members.includes(userId)) {
            return false; // Already a member
        }

        team.members.push(userId);
        this.saveTeam(team);
        
        return true;
    }

    removeTeamMember(teamId, userId) {
        const team = this.getTeam(teamId);
        if (!team) {
            return false;
        }

        const index = team.members.indexOf(userId);
        if (index === -1) {
            return false;
        }

        team.members.splice(index, 1);
        this.saveTeam(team);
        
        return true;
    }

    // Permission Management
    initializePermissions() {
        return {
            admin: {
                users: ['create', 'read', 'update', 'delete'],
                workflows: ['create', 'read', 'update', 'delete', 'execute'],
                integrations: ['create', 'read', 'update', 'delete'],
                analytics: ['read', 'export'],
                billing: ['read', 'update'],
                settings: ['read', 'update']
            },
            manager: {
                users: ['read', 'update'],
                workflows: ['create', 'read', 'update', 'execute'],
                integrations: ['read', 'update'],
                analytics: ['read', 'export'],
                billing: ['read'],
                settings: ['read']
            },
            client: {
                users: ['read'],
                workflows: ['read', 'execute'],
                integrations: ['read'],
                analytics: ['read'],
                billing: ['read'],
                settings: ['read', 'update']
            }
        };
    }

    hasPermission(userId, resource, action) {
        const user = this.users.get(userId);
        if (!user) {
            return false;
        }

        const userPermissions = this.permissions[user.role];
        if (!userPermissions) {
            return false;
        }

        const resourcePermissions = userPermissions[resource];
        if (!resourcePermissions) {
            return false;
        }

        return resourcePermissions.includes(action);
    }

    // Usage Tracking and Limits
    checkUsageLimit(userId, resource, amount = 1) {
        const user = this.users.get(userId);
        if (!user) {
            return false;
        }

        const currentUsage = user.usage[resource] || 0;
        const limit = user.limits[resource] || 0;

        return (currentUsage + amount) <= limit;
    }

    incrementUsage(userId, resource, amount = 1) {
        const user = this.users.get(userId);
        if (!user) {
            return false;
        }

        user.usage[resource] = (user.usage[resource] || 0) + amount;
        this.saveUsers();
        
        return true;
    }

    getUsageStats(userId) {
        const user = this.users.get(userId);
        if (!user) {
            return null;
        }

        return {
            usage: user.usage,
            limits: user.limits,
            utilization: this.calculateUtilization(user.usage, user.limits)
        };
    }

    calculateUtilization(usage, limits) {
        const utilization = {};
        
        Object.keys(limits).forEach(resource => {
            const used = usage[resource] || 0;
            const limit = limits[resource] || 0;
            utilization[resource] = limit > 0 ? (used / limit) * 100 : 0;
        });
        
        return utilization;
    }

    // Plan Management
    getPlanLimits(plan) {
        const plans = {
            'Agency Starter': {
                workflows: 50,
                executions: 10000,
                storage: 1073741824, // 1GB
                integrations: 10,
                teamMembers: 5
            },
            'Agency Pro': {
                workflows: 500,
                executions: 100000,
                storage: 10737418240, // 10GB
                integrations: 50,
                teamMembers: 25
            },
            'Enterprise': {
                workflows: -1, // Unlimited
                executions: -1,
                storage: -1,
                integrations: -1,
                teamMembers: -1
            }
        };

        return plans[plan] || plans['Agency Starter'];
    }

    // Notification System
    sendNotification(userId, notification) {
        const user = this.users.get(userId);
        if (!user || !user.preferences.notifications) {
            return false;
        }

        const notificationData = {
            id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            userId: userId,
            type: notification.type,
            title: notification.title,
            message: notification.message,
            data: notification.data || {},
            created: new Date().toISOString(),
            read: false
        };

        this.saveNotification(notificationData);
        
        // In a real system, this would send emails, push notifications, etc.
        console.log(`Notification sent to ${user.email}: ${notification.title}`);
        
        return true;
    }

    // Security Functions
    async hashPassword(password) {
        // In a real implementation, use bcrypt or similar
        return btoa(password); // Simple base64 encoding for demo
    }

    async verifyPassword(password, hash) {
        // In a real implementation, use bcrypt or similar
        return btoa(password) === hash;
    }

    sanitizeUser(user) {
        const sanitized = { ...user };
        delete sanitized.passwordHash;
        return sanitized;
    }

    getClientIP() {
        // In a real implementation, get from request
        return '127.0.0.1';
    }

    // Data Persistence
    saveUsers() {
        const usersData = Array.from(this.users.entries());
        localStorage.setItem('ezyai_users', JSON.stringify(usersData));
    }

    loadUsers() {
        const usersData = localStorage.getItem('ezyai_users');
        if (usersData) {
            const usersArray = JSON.parse(usersData);
            this.users = new Map(usersArray);
        } else {
            // Create demo users
            this.createDemoUsers();
        }
    }

    saveSessions() {
        const sessionsData = Array.from(this.sessions.entries());
        localStorage.setItem('ezyai_sessions', JSON.stringify(sessionsData));
    }

    loadSessions() {
        const sessionsData = localStorage.getItem('ezyai_sessions');
        if (sessionsData) {
            const sessionsArray = JSON.parse(sessionsData);
            this.sessions = new Map(sessionsArray);
        }
    }

    saveTeam(team) {
        const teams = this.getAllTeams();
        const existingIndex = teams.findIndex(t => t.id === team.id);
        
        if (existingIndex >= 0) {
            teams[existingIndex] = team;
        } else {
            teams.push(team);
        }
        
        localStorage.setItem('ezyai_teams', JSON.stringify(teams));
    }

    getTeam(teamId) {
        const teams = this.getAllTeams();
        return teams.find(t => t.id === teamId) || null;
    }

    getAllTeams() {
        const teamsData = localStorage.getItem('ezyai_teams');
        return teamsData ? JSON.parse(teamsData) : [];
    }

    saveNotification(notification) {
        const notifications = this.getUserNotifications(notification.userId);
        notifications.push(notification);
        
        // Keep only last 100 notifications
        if (notifications.length > 100) {
            notifications.splice(0, notifications.length - 100);
        }
        
        localStorage.setItem(`ezyai_notifications_${notification.userId}`, JSON.stringify(notifications));
    }

    getUserNotifications(userId) {
        const notificationsData = localStorage.getItem(`ezyai_notifications_${userId}`);
        return notificationsData ? JSON.parse(notificationsData) : [];
    }

    markNotificationAsRead(userId, notificationId) {
        const notifications = this.getUserNotifications(userId);
        const notification = notifications.find(n => n.id === notificationId);
        
        if (notification) {
            notification.read = true;
            localStorage.setItem(`ezyai_notifications_${userId}`, JSON.stringify(notifications));
            return true;
        }
        
        return false;
    }

    // Demo Data
    createDemoUsers() {
        const demoUsers = [
            {
                id: 'demo_admin',
                email: 'admin@demo.com',
                name: 'Admin User',
                company: 'Demo Agency',
                role: 'admin',
                plan: 'Agency Pro',
                status: 'active',
                created: new Date().toISOString(),
                passwordHash: btoa('password123')
            },
            {
                id: 'demo_client',
                email: 'client@demo.com',
                name: 'John Demo',
                company: 'Demo Company',
                role: 'client',
                plan: 'Agency Starter',
                status: 'active',
                created: new Date().toISOString(),
                passwordHash: btoa('password123')
            }
        ];

        demoUsers.forEach(userData => {
            this.users.set(userData.id, userData);
        });
        
        this.saveUsers();
    }

    // Initialize User Data
    initializeUserData(userId) {
        const defaultData = {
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
        
        const userDataKey = `ezyai_data_${userId}`;
        localStorage.setItem(userDataKey, JSON.stringify(defaultData));
    }
}

// Initialize User Manager
let userManager;

function getUserManager() {
    if (!userManager) {
        userManager = new UserManager();
    }
    return userManager;
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        UserManager,
        getUserManager
    };
}