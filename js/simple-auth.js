// Simple, unified authentication system
class SimpleAuth {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    async init() {
        console.log('SimpleAuth: Initializing...');
        
        // Check current auth state
        await this.checkAuthState();
        
        // Set up auth state listener
        supabase.auth.onAuthStateChange(async (event, session) => {
            console.log('SimpleAuth: Auth state changed:', event);
            this.currentUser = session?.user || null;
            
            if (event === 'SIGNED_IN' && this.currentUser) {
                // Ensure user has a profile when they sign in
                await this.ensureUserProfile();
            }
            
            this.updateUI();
            
            if (event === 'SIGNED_OUT') {
                this.handleSignOut();
            }
        });
        
        // Set up sign out button
        this.setupSignOutButton();
        
        console.log('SimpleAuth: Initialization complete');
    }

    async checkAuthState() {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            this.currentUser = user;
            
            // If user is signed in, ensure they have a profile in the users table
            if (this.currentUser) {
                await this.ensureUserProfile();
            }
            
            this.updateUI();
        } catch (error) {
            console.error('SimpleAuth: Error checking auth state:', error);
        }
    }

    async ensureUserProfile() {
        if (!this.currentUser) return;
        
        try {
            console.log('SimpleAuth: Checking if user profile exists for:', this.currentUser.id);
            
            // Check if user profile already exists
            const { data: existingProfile } = await supabase
                .from('users')
                .select('id')
                .eq('id', this.currentUser.id)
                .single();

            if (!existingProfile) {
                console.log('SimpleAuth: User profile does not exist, creating one...');
                
                // Create user profile
                const username = this.currentUser.user_metadata.username || 
                                this.currentUser.email.split('@')[0];
                
                const { error } = await supabase
                    .from('users')
                    .insert({
                        id: this.currentUser.id,
                        email: this.currentUser.email,
                        username: username,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString()
                    });

                if (error) {
                    console.error('SimpleAuth: Error creating user profile:', error);
                } else {
                    console.log('SimpleAuth: User profile created successfully');
                }
            } else {
                console.log('SimpleAuth: User profile already exists');
            }
        } catch (error) {
            // Don't throw error if profile creation fails
            console.warn('SimpleAuth: Could not ensure user profile:', error);
        }
    }

    setupSignOutButton() {
        // Find the auth button and set up the click handler
        const authBtn = document.getElementById('auth-btn');
        console.log('SimpleAuth: Looking for auth button, found:', authBtn);
        
        if (authBtn) {
            console.log('SimpleAuth: Setting up auth button, current user:', this.currentUser);
            
            // Remove any existing event listeners by cloning
            const newBtn = authBtn.cloneNode(true);
            authBtn.parentNode.replaceChild(newBtn, authBtn);
            
            newBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('SimpleAuth: Auth button clicked, current user:', this.currentUser);
                
                if (this.currentUser) {
                    console.log('SimpleAuth: User is signed in, signing out...');
                    this.signOut();
                } else {
                    console.log('SimpleAuth: User not signed in, showing auth modal');
                    this.showAuthModal();
                }
            });
            
            console.log('SimpleAuth: Event listener added to auth button');
        } else {
            console.log('SimpleAuth: Auth button not found, retrying in 1 second...');
            setTimeout(() => {
                this.setupSignOutButton();
            }, 1000);
        }
    }

    updateUI() {
        console.log('SimpleAuth: Updating UI, current user:', this.currentUser);
        const authBtn = document.getElementById('auth-btn');
        
        if (authBtn) {
            if (this.currentUser) {
                authBtn.textContent = 'Sign Out';
                authBtn.style.backgroundColor = '#e74c3c';
                console.log('SimpleAuth: UI updated - showing Sign Out');
            } else {
                authBtn.textContent = 'Sign In';
                authBtn.style.backgroundColor = '#3498db';
                console.log('SimpleAuth: UI updated - showing Sign In');
            }
            
            // Re-setup the button to ensure click handler is attached
            this.setupSignOutButton();
        } else {
            console.log('SimpleAuth: Auth button not found during UI update');
        }
    }

    async signOut() {
        console.log('SimpleAuth: Sign out started');
        
        try {
            // Show loading immediately
            this.showLoading('Signing out...');
            
            // Sign out from Supabase
            console.log('SimpleAuth: Calling supabase.auth.signOut()');
            await supabase.auth.signOut();
            
            // Clear user data
            this.currentUser = null;
            
            // Hide loading
            this.hideLoading();
            
            // Show success message
            this.showNotification('Signed out successfully!', 'success');
            
            // Update UI
            this.updateUI();
            
            // Redirect if needed
            if (this.requiresAuth()) {
                console.log('SimpleAuth: Redirecting to home page');
                window.location.href = 'index.html';
            }
            
            console.log('SimpleAuth: Sign out completed');
            
        } catch (error) {
            console.error('SimpleAuth: Sign out error:', error);
            this.hideLoading();
            this.showNotification('Error signing out', 'error');
        }
    }

    handleSignOut() {
        console.log('SimpleAuth: Handling sign out from auth state change');
        this.currentUser = null;
        this.updateUI();
        this.hideLoading();
    }

    requiresAuth() {
        const authRequiredPages = [
            'account.html',
            'favorites.html', 
            'meal-planner.html'
        ];
        return authRequiredPages.some(page => 
            window.location.pathname.includes(page)
        );
    }

    showAuthModal() {
        // Instead of showing modal, redirect to login page
        console.log('SimpleAuth: Redirecting to login page');
        window.location.href = 'login.html';
    }

    showLoading(message = 'Loading...') {
        // Remove any existing loading overlays
        this.hideLoading();
        
        // Create new loading overlay
        const overlay = document.createElement('div');
        overlay.id = 'simple-auth-loading';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.8);
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            z-index: 10000;
            color: white;
            font-family: Arial, sans-serif;
        `;
        
        overlay.innerHTML = `
            <div style="
                border: 4px solid #f3f3f3;
                border-top: 4px solid #3498db;
                border-radius: 50%;
                width: 40px;
                height: 40px;
                animation: spin 1s linear infinite;
                margin-bottom: 20px;
            "></div>
            <p style="margin: 0; font-size: 16px;">${message}</p>
        `;
        
        // Add spin animation
        if (!document.querySelector('#simple-auth-styles')) {
            const style = document.createElement('style');
            style.id = 'simple-auth-styles';
            style.textContent = `
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `;
            document.head.appendChild(style);
        }
        
        document.body.appendChild(overlay);
        
        // Auto-hide after 5 seconds as failsafe
        setTimeout(() => {
            this.hideLoading();
        }, 5000);
    }

    hideLoading() {
        // Remove all possible loading overlays
        const overlays = document.querySelectorAll('#simple-auth-loading, #loading-overlay, #signout-loading-overlay, .loading-overlay');
        overlays.forEach(overlay => {
            overlay.remove();
        });
    }

    showNotification(message, type = 'info') {
        if (typeof showNotification === 'function') {
            showNotification(message, type);
        } else {
            console.log(`SimpleAuth: ${type.toUpperCase()}: ${message}`);
        }
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('SimpleAuth: DOM ready, creating SimpleAuth instance');
    window.simpleAuth = new SimpleAuth();
});

// Make it globally available
window.SimpleAuth = SimpleAuth;