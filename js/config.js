const SUPABASE_URL = 'https://aiqbsrtjsogxmvwyymgv.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFpcWJzcnRqc29neG12d3l5bWd2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTY0ODkwMzgsImV4cCI6MjA3MjA2NTAzOH0.uqs-KkKRaq05u6laI9pr_-VgZyfQTAnS5H5e52PC3ok';

const { createClient } = supabase;
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Make it globally available
window.supabase = supabaseClient;

let currentUser = null;

const CUISINES = [
    'italian', 'chinese', 'mexican', 'indian', 'french', 'japanese', 
    'thai', 'greek', 'american', 'mediterranean', 'korean', 'spanish'
];

const DIETARY_PREFERENCES = [
    'vegetarian', 'vegan', 'gluten-free', 'keto', 'paleo', 'low-carb', 
    'dairy-free', 'nut-free', 'low-sodium', 'high-protein'
];

const COMMON_ALLERGIES = [
    'nuts', 'peanuts', 'shellfish', 'fish', 'eggs', 'dairy', 'soy', 'wheat', 'sesame'
];

const COMMON_INGREDIENTS = [
    'salt', 'black pepper', 'olive oil', 'butter', 'garlic', 'onion', 'eggs', 
    'flour', 'sugar', 'rice', 'pasta', 'cheese', 'milk', 'bread', 'chicken',
    'beef', 'fish', 'potatoes', 'carrots', 'celery', 'bell peppers',
    'tomatoes', 'lettuce', 'spinach', 'broccoli', 'mushrooms', 'herbs', 'spices'
];

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">&times;</button>
    `;
    
    const style = document.createElement('style');
    if (!document.querySelector('#notification-styles')) {
        style.id = 'notification-styles';
        style.textContent = `
            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 1rem 1.5rem;
                border-radius: 8px;
                color: white;
                font-weight: 500;
                z-index: 10000;
                display: flex;
                align-items: center;
                gap: 1rem;
                box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                animation: slideIn 0.3s ease;
            }
            .notification.info { background: #3498db; }
            .notification.success { background: #27ae60; }
            .notification.error { background: #e74c3c; }
            .notification.warning { background: #f39c12; }
            .notification button {
                background: transparent;
                border: none;
                color: white;
                font-size: 1.2rem;
                cursor: pointer;
                padding: 0;
                margin: 0;
            }
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

function formatCookTime(minutes) {
    if (minutes < 60) {
        return `${minutes} min`;
    } else {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
}

// Global Search Functionality
function performGlobalSearch() {
    const searchInput = document.getElementById('global-search');
    const query = searchInput?.value?.trim();
    
    if (!query) {
        showNotification('Please enter a search term', 'warning');
        return;
    }
    
    // Redirect to cuisines page with search query
    const currentPage = window.location.pathname.split('/').pop();
    if (currentPage === 'cuisines.html') {
        // If already on cuisines page, trigger search directly
        if (window.cuisinePage && typeof window.cuisinePage.performGlobalSearch === 'function') {
            window.cuisinePage.performGlobalSearch(query);
            // Clear the global search input after successful search
            searchInput.value = '';
        }
    } else {
        // Redirect to cuisines page with search parameter
        window.location.href = `cuisines.html?search=${encodeURIComponent(query)}`;
    }
}

// Initialize global search on page load
document.addEventListener('DOMContentLoaded', function() {
    const globalSearchInput = document.getElementById('global-search');
    if (globalSearchInput) {
        // Handle Enter key
        globalSearchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                performGlobalSearch();
            }
        });
        
        // Check for search parameter in URL
        const urlParams = new URLSearchParams(window.location.search);
        const searchQuery = urlParams.get('search');
        if (searchQuery) {
            globalSearchInput.value = searchQuery;
            // Trigger search if on appropriate page
            setTimeout(() => {
                if (window.cuisinePage && typeof window.cuisinePage.performGlobalSearch === 'function') {
                    window.cuisinePage.performGlobalSearch(searchQuery);
                }
            }, 1000);
        }
    }
});

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function navigateToHome() {
    window.location.href = 'dashboard.html';
}

function getUrlParameter(name) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(name);
}

function setUrlParameter(name, value) {
    const urlParams = new URLSearchParams(window.location.search);
    urlParams.set(name, value);
    const newUrl = `${window.location.pathname}?${urlParams.toString()}`;
    window.history.pushState({}, '', newUrl);
}

async function checkAuthState() {
    try {
        const { data: { user } } = await supabaseClient.auth.getUser();
        currentUser = user;
        updateAuthUI();
        return user;
    } catch (error) {
        console.error('Error checking auth state:', error);
        return null;
    }
}

function updateAuthUI() {
    // DISABLED - Using SimpleAuth instead
    console.log('CONFIG: updateAuthUI called but DISABLED - using SimpleAuth');
    return;
}

async function fallbackSignOut() {
    console.log('Fallback sign out started');
    
    try {
        // Remove all loading overlays immediately
        removeAllLoadingOverlays();
        
        await supabaseClient.auth.signOut();
        currentUser = null;
        updateAuthUI();
        
        // Remove loading overlays again after sign out
        removeAllLoadingOverlays();
        
        showNotification('Signed out successfully', 'success');
        if (!window.location.pathname.includes('login.html')) {
            window.location.href = 'login.html';
        }
    } catch (error) {
        removeAllLoadingOverlays();
        showNotification('Error signing out', 'error');
    }
}

function removeAllLoadingOverlays() {
    const selectors = [
        '#loading-overlay',
        '#signout-loading-overlay', 
        '.loading-overlay',
        '[class*="loading"]',
        '[id*="loading"]'
    ];
    
    selectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
            console.log('Config: Removing loading element:', element);
            element.remove();
        });
    });
}

function showAuthModal() {
    // Redirect to login page instead of showing modal
    console.log('CONFIG: Redirecting to login page');
    window.location.href = 'login.html';
}

// DISABLED - Using SimpleAuth instead
console.log('CONFIG: Auth state listener DISABLED - using SimpleAuth');

async function checkIfNeedsQuestionnaire() {
    if (!currentUser) return;
    
    try {
        const { data, error } = await supabaseClient
            .from('questionnaire_responses')
            .select('id')
            .eq('user_id', currentUser.id)
            .single();
        
        if (error && error.code === 'PGRST116') {
            const modal = document.getElementById('questionnaire-modal');
            if (modal && window.location.pathname.includes('dashboard.html')) {
                setTimeout(() => {
                    modal.classList.remove('hidden');
                    modal.classList.add('active');
                }, 1000);
            }
        }
    } catch (error) {
        console.error('Error checking questionnaire status:', error);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    checkAuthState();
    
    // Remove hamburger menu functionality since we want horizontal navigation
    // const hamburger = document.querySelector('.hamburger');
    // const navMenu = document.querySelector('.nav-menu');
    
    // if (hamburger && navMenu) {
    //     hamburger.addEventListener('click', () => {
    //         hamburger.classList.toggle('active');
    //         navMenu.classList.toggle('active');
    //     });
        
    //     document.querySelectorAll('.nav-link').forEach(link => {
    //         link.addEventListener('click', () => {
    //             hamburger.classList.remove('active');
    //             navMenu.classList.remove('active');
    //         });
    //     });
    // }
    
    const closeButtons = document.querySelectorAll('.close');
    closeButtons.forEach(button => {
        button.addEventListener('click', () => {
            const modal = button.closest('.modal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('active');
            }
        });
    });
    
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.add('hidden');
                modal.classList.remove('active');
            }
        });
    });
});

window.addEventListener('load', () => {
    checkAuthState();
});