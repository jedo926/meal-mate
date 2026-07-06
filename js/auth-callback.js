// Handle email verification callback
class AuthCallbackHandler {
    constructor() {
        this.handleCallback();
    }

    // Simple notification function for this context
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : '#3498db'};
            color: white;
            padding: 15px 20px;
            border-radius: 5px;
            z-index: 10000;
            font-family: -apple-system, BlinkMacSystemFont, sans-serif;
            font-size: 14px;
            max-width: 300px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        // Auto remove after 4 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 4000);
    }

    async handleCallback() {
        // Check if there are auth tokens or errors in the URL hash
        const hash = window.location.hash;
        
        // Handle auth errors (like expired tokens)
        if (hash && hash.includes('error=')) {
            const urlParams = new URLSearchParams(hash.substring(1));
            const error = urlParams.get('error');
            const errorDescription = urlParams.get('error_description');
            
            console.error('Auth callback error:', error, errorDescription);
            
            // Clean up URL hash
            history.replaceState(null, null, window.location.pathname);
            
            let message = 'Authentication failed. Please try again.';
            if (error === 'access_denied' && errorDescription?.includes('expired')) {
                message = 'Email verification link has expired. Please request a new verification email.';
            }
            
            this.showNotification(message, 'error');
            
            // Redirect to login after showing error
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 3000);
            
            return; // Exit early for error case
        }
        
        if (hash && hash.includes('access_token')) {
            try {
                // Extract the session from URL hash
                const { data, error } = await supabaseClient.auth.getSession();
                
                if (error) throw error;
                
                if (data.session) {
                    // User is now authenticated via email verification
                    console.log('Email verification successful');
                    
                    // Clean up URL hash
                    history.replaceState(null, null, window.location.pathname);
                    
                    // Show success notification
                    this.showNotification('Email verified successfully! Welcome to Meal Mate.', 'success');
                    
                    // Redirect to dashboard after a brief delay
                    setTimeout(() => {
                        window.location.href = 'dashboard.html';
                    }, 2000);
                } else {
                    // No session found
                    console.log('No session found');
                    history.replaceState(null, null, window.location.pathname);
                    
                    // Redirect to login
                    window.location.href = 'login.html';
                }
            } catch (error) {
                console.error('Email verification error:', error);
                this.showNotification('Email verification failed. Please try again.', 'error');
                
                // Clean up URL hash
                history.replaceState(null, null, window.location.pathname);
                
                // Redirect to login page
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);
            }
        }
    }
}

// Auto-initialize if on any page with auth tokens or errors
document.addEventListener('DOMContentLoaded', () => {
    if (window.location.hash && (window.location.hash.includes('access_token') || window.location.hash.includes('error='))) {
        new AuthCallbackHandler();
    }
});