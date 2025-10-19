// Ezy AI Automation Platform - Main JavaScript

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initTypewriter();
    initParticleCanvas();
    initScrollReveal();
    initAutomationBuilder();
    initSmoothScrolling();
    initUserSystem();
    loadUserData();
});

// User System Functions
function initUserSystem() {
    // Check if user is logged in
    const user = getCurrentUser();
    if (user) {
        updateUIForUser(user);
    }
}

function getCurrentUser() {
    const userStr = localStorage.getItem('ezyai_user');
    return userStr ? JSON.parse(userStr) : null;
}

function updateUIForUser(user) {
    // Update navigation or other UI elements for logged-in user
    const navButtons = document.querySelectorAll('button');
    navButtons.forEach(btn => {
        if (btn.textContent.includes('Get Started') || btn.textContent.includes('Sign In')) {
            btn.textContent = `Welcome, ${user.name}`;
            btn.onclick = () => window.location.href = user.role === 'admin' ? 'dashboard.html' : 'portal.html';
        }
    });
}

function logout() {
    localStorage.removeItem('ezyai_user');
    localStorage.removeItem('ezyai_automations');
    localStorage.removeItem('ezyai_templates');
    window.location.href = 'auth.html';
}

// Data Persistence Functions
function saveUserData(data) {
    const user = getCurrentUser();
    if (user) {
        const userDataKey = `ezyai_data_${user.id}`;
        localStorage.setItem(userDataKey, JSON.stringify(data));
    }
}

function loadUserData() {
    const user = getCurrentUser();
    if (user) {
        const userDataKey = `ezyai_data_${user.id}`;
        const data = localStorage.getItem(userDataKey);
        return data ? JSON.parse(data) : getDefaultUserData();
    }
    return getDefaultUserData();
}

function getDefaultUserData() {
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

// Automation Management
function saveAutomation(automation) {
    const userData = loadUserData();
    const existingIndex = userData.automations.findIndex(a => a.id === automation.id);
    
    if (existingIndex >= 0) {
        userData.automations[existingIndex] = automation;
    } else {
        userData.automations.push(automation);
    }
    
    saveUserData(userData);
    return automation;
}

function getAutomations() {
    const userData = loadUserData();
    return userData.automations;
}

function deleteAutomation(automationId) {
    const userData = loadUserData();
    userData.automations = userData.automations.filter(a => a.id !== automationId);
    saveUserData(userData);
}

// Template Management
function importTemplate(templateData) {
    const userData = loadUserData();
    const newAutomation = {
        id: 'auto_' + Date.now(),
        name: templateData.name,
        description: templateData.description,
        steps: templateData.steps || [],
        status: 'paused',
        created: new Date().toISOString(),
        executions: 0,
        successRate: 0
    };
    
    userData.automations.push(newAutomation);
    saveUserData(userData);
    return newAutomation;
}

// Usage Tracking
function trackUsage(action, value = 1) {
    const userData = loadUserData();
    
    switch(action) {
        case 'task_completed':
            userData.usage.tasksCompleted += value;
            break;
        case 'time_saved':
            userData.usage.timeSaved += value;
            break;
        case 'workflow_activated':
            userData.usage.workflowsActive += value;
            break;
    }
    
    saveUserData(userData);
}

// Typewriter effect for hero section
function initTypewriter() {
    const typed = new Typed('#typed-text', {
        strings: [
            'Automate Your Agency',
            'Scale Your Business',
            'Delight Your Clients',
            'Boost Your Revenue'
        ],
        typeSpeed: 80,
        backSpeed: 50,
        backDelay: 2000,
        startDelay: 500,
        loop: true,
        showCursor: true,
        cursorChar: '|',
        autoInsertCss: true
    });
}

// Particle canvas animation for hero background
function initParticleCanvas() {
    const canvas = document.getElementById('particleCanvas');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    let particles = [];
    let animationId;
    
    // Resize canvas
    function resizeCanvas() {
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
    }
    
    // Particle class
    class Particle {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.vx = (Math.random() - 0.5) * 0.5;
            this.vy = (Math.random() - 0.5) * 0.5;
            this.radius = Math.random() * 2 + 1;
            this.opacity = Math.random() * 0.5 + 0.2;
        }
        
        update() {
            this.x += this.vx;
            this.y += this.vy;
            
            if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
            if (this.y < 0 || this.y > canvas.height) this.vy *= -1;
        }
        
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(16, 185, 129, ${this.opacity})`;
            ctx.fill();
        }
    }
    
    // Create particles
    function createParticles() {
        particles = [];
        const particleCount = Math.floor((canvas.width * canvas.height) / 15000);
        for (let i = 0; i < particleCount; i++) {
            particles.push(new Particle());
        }
    }
    
    // Draw connections between particles
    function drawConnections() {
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance < 100) {
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.strokeStyle = `rgba(16, 185, 129, ${0.1 * (1 - distance / 100)})`;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
            }
        }
    }
    
    // Animation loop
    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        particles.forEach(particle => {
            particle.update();
            particle.draw();
        });
        
        drawConnections();
        animationId = requestAnimationFrame(animate);
    }
    
    // Initialize
    resizeCanvas();
    createParticles();
    animate();
    
    // Handle resize
    window.addEventListener('resize', () => {
        resizeCanvas();
        createParticles();
    });
}

// Scroll reveal animations
function initScrollReveal() {
    const revealElements = document.querySelectorAll('.reveal');
    
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });
    
    revealElements.forEach(element => {
        revealObserver.observe(element);
    });
}

// Automation Builder functionality
function initAutomationBuilder() {
    const canvas = document.getElementById('workflowCanvas');
    const integrationIcons = document.querySelectorAll('.integration-icon');
    const configPanel = document.getElementById('configPanel');
    const connectionPath = document.getElementById('connection1');
    
    let draggedElement = null;
    let canvasNodes = [];
    let nodeCounter = 0;
    
    // Integration data
    const integrationData = {
        gmail: {
            name: 'Gmail',
            triggers: ['New Email', 'Email Labeled', 'Email Sent'],
            actions: ['Send Email', 'Create Draft', 'Add Label']
        },
        slack: {
            name: 'Slack',
            triggers: ['New Message', 'Channel Activity'],
            actions: ['Send Message', 'Create Channel', 'Add Reaction']
        },
        drive: {
            name: 'Google Drive',
            triggers: ['New File', 'File Updated', 'Folder Created'],
            actions: ['Create File', 'Create Folder', 'Share File']
        },
        calendar: {
            name: 'Google Calendar',
            triggers: ['New Event', 'Event Started', 'Event Ended'],
            actions: ['Create Event', 'Update Event', 'Delete Event']
        },
        crm: {
            name: 'HubSpot CRM',
            triggers: ['New Contact', 'Deal Updated', 'Task Created'],
            actions: ['Create Contact', 'Update Deal', 'Create Task']
        },
        sheets: {
            name: 'Google Sheets',
            triggers: ['New Row', 'Row Updated', 'New Spreadsheet'],
            actions: ['Add Row', 'Update Row', 'Create Spreadsheet']
        }
    };
    
    // Make integration icons draggable
    integrationIcons.forEach(icon => {
        icon.addEventListener('dragstart', (e) => {
            draggedElement = {
                type: 'integration',
                integration: icon.dataset.integration,
                element: icon
            };
        });
        
        icon.addEventListener('click', () => {
            showIntegrationDetails(icon.dataset.integration);
        });
    });
    
    // Canvas drop functionality
    canvas.addEventListener('dragover', (e) => {
        e.preventDefault();
    });
    
    canvas.addEventListener('drop', (e) => {
        e.preventDefault();
        if (!draggedElement) return;
        
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        createNode(draggedElement.integration, x, y);
        draggedElement = null;
    });
    
    // Create node on canvas
    function createNode(integration, x, y) {
        const node = document.createElement('div');
        node.className = 'automation-node absolute bg-white rounded-lg shadow-lg p-4 cursor-pointer border-2 border-emerald-500';
        node.style.left = `${x - 60}px`;
        node.style.top = `${y - 30}px`;
        node.style.width = '120px';
        node.dataset.integration = integration;
        node.dataset.nodeId = `node-${++nodeCounter}`;
        
        const data = integrationData[integration];
        node.innerHTML = `
            <div class="text-center">
                <div class="text-2xl mb-2">${getIntegrationIcon(integration)}</div>
                <div class="text-sm font-medium text-gray-900">${data.name}</div>
                <div class="text-xs text-gray-500 mt-1">Click to configure</div>
            </div>
        `;
        
        node.addEventListener('click', () => {
            showNodeConfiguration(node, integration);
        });
        
        canvas.appendChild(node);
        canvasNodes.push(node);
        
        // Hide placeholder text
        const placeholder = canvas.querySelector('.text-center');
        if (placeholder) {
            placeholder.style.display = 'none';
        }
        
        // Show connection if there are multiple nodes
        if (canvasNodes.length > 1) {
            connectionPath.style.display = 'block';
        }
        
        // Animate node appearance
        anime({
            targets: node,
            scale: [0, 1],
            opacity: [0, 1],
            duration: 300,
            easing: 'easeOutBack'
        });
    }
    
    // Show integration details
    function showIntegrationDetails(integration) {
        const data = integrationData[integration];
        configPanel.innerHTML = `
            <div class="mb-4">
                <h4 class="font-semibold text-gray-900 mb-2">${data.name}</h4>
                <p class="text-sm text-gray-600 mb-4">Configure your ${data.name} integration</p>
                
                <div class="mb-4">
                    <h5 class="font-medium text-gray-900 mb-2">Available Triggers:</h5>
                    <ul class="text-sm text-gray-600 space-y-1">
                        ${data.triggers.map(trigger => `<li>• ${trigger}</li>`).join('')}
                    </ul>
                </div>
                
                <div class="mb-4">
                    <h5 class="font-medium text-gray-900 mb-2">Available Actions:</h5>
                    <ul class="text-sm text-gray-600 space-y-1">
                        ${data.actions.map(action => `<li>• ${action}</li>`).join('')}
                    </ul>
                </div>
                
                <button class="w-full bg-emerald-500 text-white py-2 px-4 rounded-lg hover:bg-emerald-600 transition-colors text-sm">
                    Connect ${data.name}
                </button>
            </div>
        `;
    }
    
    // Show node configuration
    function showNodeConfiguration(node, integration) {
        const data = integrationData[integration];
        configPanel.innerHTML = `
            <div class="mb-4">
                <h4 class="font-semibold text-gray-900 mb-2">Configure ${data.name}</h4>
                
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Action Type:</label>
                    <select class="w-full p-2 border border-gray-300 rounded-lg text-sm">
                        <option>Select action...</option>
                        ${data.actions.map(action => `<option value="${action}">${action}</option>`).join('')}
                    </select>
                </div>
                
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Account:</label>
                    <select class="w-full p-2 border border-gray-300 rounded-lg text-sm">
                        <option>Select account...</option>
                        <option>john@agency.com</option>
                        <option>team@agency.com</option>
                    </select>
                </div>
                
                <div class="space-y-2">
                    <button class="w-full bg-emerald-500 text-white py-2 px-4 rounded-lg hover:bg-emerald-600 transition-colors text-sm">
                        Save Configuration
                    </button>
                    <button class="w-full bg-red-500 text-white py-2 px-4 rounded-lg hover:bg-red-600 transition-colors text-sm" onclick="removeNode('${node.dataset.nodeId}')">
                        Remove Node
                    </button>
                </div>
            </div>
        `;
    }
    
    // Get integration icon
    function getIntegrationIcon(integration) {
        const icons = {
            gmail: '📧',
            slack: '💬',
            drive: '📁',
            calendar: '📅',
            crm: '🤝',
            sheets: '📊'
        };
        return icons[integration] || '🔧';
    }
    
    // Remove node function (global for onclick)
    window.removeNode = function(nodeId) {
        const node = document.querySelector(`[data-node-id="${nodeId}"]`);
        if (node) {
            anime({
                targets: node,
                scale: 0,
                opacity: 0,
                duration: 300,
                easing: 'easeInBack',
                complete: () => {
                    node.remove();
                    canvasNodes = canvasNodes.filter(n => n !== node);
                    
                    if (canvasNodes.length <= 1) {
                        connectionPath.style.display = 'none';
                    }
                    
                    if (canvasNodes.length === 0) {
                        const placeholder = canvas.querySelector('.text-center');
                        if (placeholder) {
                            placeholder.style.display = 'block';
                        }
                    }
                }
            });
        }
        configPanel.innerHTML = 'Select a node to configure its settings';
    };
}

// Smooth scrolling for navigation links
function initSmoothScrolling() {
    const navLinks = document.querySelectorAll('a[href^="#"]');
    
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href');
            const targetElement = document.querySelector(targetId);
            
            if (targetElement) {
                const offsetTop = targetElement.offsetTop - 80; // Account for fixed nav
                
                window.scrollTo({
                    top: offsetTop,
                    behavior: 'smooth'
                });
            }
        });
    });
}

// Button click handlers
document.addEventListener('click', function(e) {
    // Handle CTA buttons
    if (e.target.textContent.includes('Get Started') || 
        e.target.textContent.includes('Start Free Trial') ||
        e.target.textContent.includes('Watch Demo')) {
        
        e.preventDefault();
        
        // Show coming soon modal
        showModal('Coming Soon!', 'We\'re currently in beta. Join our waitlist to be notified when we launch.');
    }
    
    // Handle template card clicks
    if (e.target.textContent.includes('Use Template')) {
        e.preventDefault();
        showModal('Template Preview', 'This template will be available in the full version. Sign up for early access!');
    }
    
    // Handle integration icon clicks
    if (e.target.closest('.integration-icon')) {
        const icon = e.target.closest('.integration-icon');
        const integration = icon.dataset.integration;
        
        // Add visual feedback
        anime({
            targets: icon,
            scale: [1, 1.1, 1],
            duration: 200,
            easing: 'easeInOutQuad'
        });
    }
});

// Modal functionality
function showModal(title, message) {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.innerHTML = `
        <div class="bg-white rounded-2xl p-8 max-w-md mx-4 transform scale-0">
            <h3 class="text-2xl font-bold text-gray-900 mb-4">${title}</h3>
            <p class="text-gray-600 mb-6">${message}</p>
            <div class="flex space-x-4">
                <button class="flex-1 bg-emerald-500 text-white py-3 px-6 rounded-lg font-semibold hover:bg-emerald-600 transition-colors" onclick="closeModal()">
                    Join Waitlist
                </button>
                <button class="flex-1 bg-gray-200 text-gray-700 py-3 px-6 rounded-lg font-semibold hover:bg-gray-300 transition-colors" onclick="closeModal()">
                    Close
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Animate modal appearance
    anime({
        targets: modal.querySelector('div'),
        scale: [0, 1],
        opacity: [0, 1],
        duration: 300,
        easing: 'easeOutBack'
    });
    
    // Close on backdrop click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });
    
    // Store modal reference
    window.currentModal = modal;
}

function closeModal() {
    if (window.currentModal) {
        anime({
            targets: window.currentModal.querySelector('div'),
            scale: 0,
            opacity: 0,
            duration: 200,
            easing: 'easeInBack',
            complete: () => {
                window.currentModal.remove();
                window.currentModal = null;
            }
        });
    }
}

// Add some interactive hover effects
document.addEventListener('mouseover', function(e) {
    // Feature cards hover effect
    if (e.target.closest('.feature-card')) {
        const card = e.target.closest('.feature-card');
        anime({
            targets: card,
            translateY: -4,
            boxShadow: '0 12px 24px rgba(0,0,0,0.1)',
            duration: 200,
            easing: 'easeOutQuad'
        });
    }
    
    // Template cards hover effect
    if (e.target.closest('.template-card')) {
        const card = e.target.closest('.template-card');
        anime({
            targets: card,
            scale: 1.02,
            boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
            duration: 200,
            easing: 'easeOutQuad'
        });
    }
});

document.addEventListener('mouseout', function(e) {
    // Reset feature cards
    if (e.target.closest('.feature-card')) {
        const card = e.target.closest('.feature-card');
        anime({
            targets: card,
            translateY: 0,
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            duration: 200,
            easing: 'easeOutQuad'
        });
    }
    
    // Reset template cards
    if (e.target.closest('.template-card')) {
        const card = e.target.closest('.template-card');
        anime({
            targets: card,
            scale: 1,
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            duration: 200,
            easing: 'easeOutQuad'
        });
    }
});

// Performance optimization: Debounce scroll events
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Add scroll performance optimization
let ticking = false;

function updateOnScroll() {
    // Update any scroll-based animations here
    ticking = false;
}

window.addEventListener('scroll', function() {
    if (!ticking) {
        requestAnimationFrame(updateOnScroll);
        ticking = true;
    }
});

// Initialize tooltips for integration icons
function initTooltips() {
    const integrationIcons = document.querySelectorAll('.integration-icon');
    
    integrationIcons.forEach(icon => {
        const integration = icon.dataset.integration;
        const data = integrationData[integration];
        
        if (data) {
            icon.title = `${data.name} - ${data.triggers.length} triggers, ${data.actions.length} actions`;
        }
    });
}

// Authentication Functions
function getCurrentUser() {
    const userStr = localStorage.getItem('ezyai_user');
    return userStr ? JSON.parse(userStr) : null;
}

function loadUserData() {
    const user = getCurrentUser();
    if (!user) return getDefaultUserData();
    
    const userDataKey = `ezyai_data_${user.id}`;
    const data = localStorage.getItem(userDataKey);
    return data ? JSON.parse(data) : getDefaultUserData();
}

function getDefaultUserData() {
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

function saveUserData(data) {
    const user = getCurrentUser();
    if (user) {
        const userDataKey = `ezyai_data_${user.id}`;
        localStorage.setItem(userDataKey, JSON.stringify(data));
    }
}

function logout() {
    localStorage.removeItem('ezyai_user');
    localStorage.removeItem('ezyai_automations');
    localStorage.removeItem('ezyai_templates');
    window.location.href = 'auth.html';
}

// Update navigation for logged-in users
function updateNavigationForUser() {
    const user = getCurrentUser();
    if (user) {
        // Update nav buttons
        const navButtons = document.querySelectorAll('a[href="auth.html"], button');
        navButtons.forEach(btn => {
            if (btn.textContent.includes('Get Started') || btn.textContent.includes('Sign In')) {
                btn.textContent = `Welcome, ${user.name}`;
                btn.onclick = (e) => {
                    e.preventDefault();
                    window.location.href = user.role === 'admin' ? 'dashboard.html' : 'portal.html';
                };
            }
        });
        
        // Add logout option
        const nav = document.querySelector('nav');
        if (nav && !nav.querySelector('.logout-btn')) {
            const logoutBtn = document.createElement('button');
            logoutBtn.className = 'logout-btn text-gray-700 hover:text-emerald-600 transition-colors ml-4';
            logoutBtn.textContent = 'Sign Out';
            logoutBtn.onclick = logout;
            nav.querySelector('.hidden.md\\:flex').appendChild(logoutBtn);
        }
    }
}

// Call tooltip initialization after DOM load
document.addEventListener('DOMContentLoaded', initTooltips);

// Add loading states for buttons
document.addEventListener('click', function(e) {
    if (e.target.tagName === 'BUTTON' && !e.target.classList.contains('no-loading')) {
        const button = e.target;
        const originalText = button.textContent;
        
        // Don't show loading for modal buttons
        if (button.textContent.includes('Close') || button.textContent.includes('Join Waitlist')) {
            return;
        }
        
        button.textContent = 'Loading...';
        button.disabled = true;
        
        setTimeout(() => {
            button.textContent = originalText;
            button.disabled = false;
        }, 1000);
    }
});

console.log('🚀 Ezy AI Automation Platform Loaded Successfully!');

// Initialize user system on load
document.addEventListener('DOMContentLoaded', function() {
    updateNavigationForUser();
    initializeAdvancedFeatures();
});

// Initialize advanced features
function initializeAdvancedFeatures() {
    // Initialize automation engine
    initializeAutomationEngine();
    
    // Initialize user manager
    getUserManager();
    
    // Initialize billing manager
    getBillingManager();
    
    // Load user-specific data
    loadUserSpecificFeatures();
}

function loadUserSpecificFeatures() {
    const user = getCurrentUser();
    if (!user) return;
    
    // Load user's automations
    loadUserAutomations();
    
    // Load billing information
    loadUserBilling();
    
    // Initialize notifications
    initializeNotifications();
    
    // Setup real-time updates
    setupRealTimeUpdates();
}

function loadUserAutomations() {
    const userData = loadUserData();
    
    // Initialize automation engine with user's workflows
    const engine = initializeAutomationEngine();
    
    userData.automations.forEach(automation => {
        if (automation.status === 'active') {
            engine.activeWorkflows.set(automation.id, automation);
        }
    });
}

function loadUserBilling() {
    const billingManager = getBillingManager();
    const subscription = billingManager.getUserSubscription(getCurrentUser().id);
    
    if (subscription) {
        updateBillingUI(subscription);
    }
}

function updateBillingUI(subscription) {
    // Update billing information in UI
    const planElement = document.querySelector('[data-billing-plan]');
    if (planElement) {
        planElement.textContent = subscription.planId;
    }
    
    // Update usage limits
    updateUsageLimits(subscription);
}

function updateUsageLimits(subscription) {
    const plan = getBillingManager().getPlan(subscription.planId);
    const userData = loadUserData();
    
    // Calculate usage percentages
    const usage = {
        workflows: (userData.automations.length / plan.limits.workflows) * 100,
        executions: (userData.usage.tasksCompleted / plan.limits.executions) * 100,
        storage: (userData.usage.storage / plan.limits.storage) * 100
    };
    
    // Update progress bars or indicators
    Object.keys(usage).forEach(resource => {
        const indicator = document.querySelector(`[data-usage="${resource}"]`);
        if (indicator) {
            indicator.style.width = `${Math.min(usage[resource], 100)}%`;
        }
    });
}

function initializeNotifications() {
    const user = getCurrentUser();
    const userManager = getUserManager();
    
    // Check for unread notifications
    const notifications = userManager.getUserNotifications(user.id);
    const unreadCount = notifications.filter(n => !n.read).length;
    
    if (unreadCount > 0) {
        showNotificationBadge(unreadCount);
    }
}

function showNotificationBadge(count) {
    const badge = document.createElement('div');
    badge.className = 'notification-badge bg-red-500 text-white text-xs rounded-full px-2 py-1';
    badge.textContent = count;
    
    // Add to navigation or user menu
    const userMenu = document.querySelector('.user-menu');
    if (userMenu) {
        userMenu.appendChild(badge);
    }
}

function setupRealTimeUpdates() {
    // Simulate real-time updates every 30 seconds
    setInterval(() => {
        updateLiveData();
    }, 30000);
}

function updateLiveData() {
    const userData = loadUserData();
    
    // Simulate live data updates
    userData.usage.tasksCompleted += Math.floor(Math.random() * 5);
    userData.usage.timeSaved += Math.random() * 0.1;
    
    saveUserData(userData);
    
    // Update UI if on dashboard
    if (window.location.pathname.includes('dashboard')) {
        updateDashboardStats(userData);
    }
}

function updateDashboardStats(userData) {
    // Update stat cards with live data
    const statCards = document.querySelectorAll('.stat-card');
    
    statCards.forEach((card, index) => {
        const value = card.querySelector('.text-3xl');
        if (value) {
            switch (index) {
                case 0: // Active Workflows
                    value.textContent = userData.automations.filter(a => a.status === 'active').length;
                    break;
                case 1: // Tasks Completed
                    value.textContent = userData.usage.tasksCompleted.toLocaleString();
                    break;
                case 2: // Time Saved
                    value.textContent = Math.round(userData.usage.timeSaved) + 'h';
                    break;
                case 3: // Client Accounts
                    value.textContent = userData.automations.length;
                    break;
            }
        }
    });
}

// Advanced workflow execution
function executeUserWorkflow(workflowId, triggerData = {}) {
    const engine = initializeAutomationEngine();
    const userData = loadUserData();
    const workflow = userData.automations.find(w => w.id === workflowId);
    
    if (!workflow) {
        showNotification('Workflow not found', 'error');
        return;
    }
    
    // Check user permissions and limits
    const userManager = getUserManager();
    const user = getCurrentUser();
    
    if (!userManager.checkUsageLimit(user.id, 'executions')) {
        showNotification('Execution limit reached. Please upgrade your plan.', 'warning');
        return;
    }
    
    // Execute workflow
    engine.executeWorkflow(workflowId, triggerData)
        .then(result => {
            // Track usage
            userManager.incrementUsage(user.id, 'executions');
            
            // Update workflow stats
            updateWorkflowStats(workflowId, result);
            
            // Show success notification
            showNotification('Workflow executed successfully', 'success');
        })
        .catch(error => {
            showNotification(`Workflow execution failed: ${error.message}`, 'error');
        });
}

function updateWorkflowStats(workflowId, result) {
    const userData = loadUserData();
    const workflow = userData.automations.find(w => w.id === workflowId);
    
    if (workflow) {
        workflow.executions = (workflow.executions || 0) + 1;
        
        if (result.status === 'completed') {
            workflow.successRate = ((workflow.successRate || 0) * (workflow.executions - 1) + 100) / workflow.executions;
        } else {
            workflow.successRate = ((workflow.successRate || 0) * (workflow.executions - 1)) / workflow.executions;
        }
        
        workflow.lastExecution = new Date().toISOString();
        
        saveUserData(userData);
    }
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 ${getNotificationClass(type)}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // Animate in
    anime({
        targets: notification,
        translateX: [300, 0],
        opacity: [0, 1],
        duration: 300,
        easing: 'easeOutQuad'
    });
    
    // Remove after 5 seconds
    setTimeout(() => {
        anime({
            targets: notification,
            translateX: 300,
            opacity: 0,
            duration: 300,
            easing: 'easeInQuad',
            complete: () => notification.remove()
        });
    }, 5000);
}

function getNotificationClass(type) {
    const classes = {
        success: 'bg-green-500 text-white',
        error: 'bg-red-500 text-white',
        warning: 'bg-yellow-500 text-black',
        info: 'bg-blue-500 text-white'
    };
    return classes[type] || classes.info;
}

// Export functions for global use
window.executeUserWorkflow = executeUserWorkflow;
window.showNotification = showNotification;
window.updateWorkflowStats = updateWorkflowStats;