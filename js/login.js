class LoginPageManager {
    constructor() {
        this.currentForm = 'signin';
        this.init();
    }

    async init() {
        // Check if user is already logged in
        await this.checkExistingAuth();
        
        this.bindEvents();
        this.showForm('signin');
    }

    async checkExistingAuth() {
        try {
            const { data: { user } } = await supabaseClient.auth.getUser();
            if (user) {
                // User is already logged in, redirect to dashboard
                this.redirectToDashboard();
                return;
            }
        } catch (error) {
            console.error('Auth check error:', error);
        }
    }

    bindEvents() {
        // Form switching
        document.getElementById('show-signup')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showForm('signup');
        });

        document.getElementById('show-signin')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showForm('signin');
        });

        document.getElementById('show-forgot-password')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showForm('forgot-password');
        });

        document.getElementById('back-to-signin')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showForm('signin');
        });

        // Form submissions
        document.getElementById('signin-form-element')?.addEventListener('submit', this.handleSignIn.bind(this));
        document.getElementById('signup-form-element')?.addEventListener('submit', this.handleSignUp.bind(this));
        document.getElementById('forgot-password-form-element')?.addEventListener('submit', this.handleForgotPassword.bind(this));

        // Auth state listener
        supabaseClient.auth.onAuthStateChange((event, session) => {
            if (event === 'SIGNED_IN' && session) {
                this.redirectToDashboard();
            }
        });

        // Real-time validation
        this.setupFormValidation();
    }

    showForm(formType) {
        // Hide all forms
        document.querySelectorAll('.auth-form').forEach(form => {
            form.classList.remove('active');
        });

        // Show selected form
        const targetForm = document.getElementById(`${formType}-form`);
        if (targetForm) {
            targetForm.classList.add('active');
            this.currentForm = formType;
        }

        // Clear any previous messages
        this.clearMessages();
    }

    async handleSignIn(e) {
        e.preventDefault();
        
        const email = document.getElementById('signin-email').value.trim();
        const password = document.getElementById('signin-password').value;

        // Validation
        if (!this.validateEmail(email)) {
            this.showError('signin', 'Please enter a valid email address');
            return;
        }

        if (!password) {
            this.showError('signin', 'Please enter your password');
            return;
        }

        try {
            this.showLoading(true, 'Signing you in...');
            
            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;

            this.showSuccess('signin', 'Welcome back! Redirecting...');
            
            // Small delay for better UX
            setTimeout(() => {
                this.redirectToDashboard();
            }, 1500);

        } catch (error) {
            this.showLoading(false);
            console.error('Sign in error:', error);
            
            let errorMessage = 'Sign in failed. Please try again.';
            if (error.message.includes('Invalid login credentials')) {
                errorMessage = 'Invalid email or password. Please check your credentials.';
            } else if (error.message.includes('Email not confirmed')) {
                errorMessage = 'Please check your email and confirm your account first.';
            }
            
            this.showError('signin', errorMessage);
        }
    }

    async handleSignUp(e) {
        e.preventDefault();
        
        const username = document.getElementById('signup-username').value.trim();
        const email = document.getElementById('signup-email').value.trim();
        const password = document.getElementById('signup-password').value;
        const confirmPassword = document.getElementById('signup-confirm-password').value;

        // Validation
        if (!username || username.length < 2) {
            this.showError('signup', 'Username must be at least 2 characters long');
            return;
        }

        if (!this.validateEmail(email)) {
            this.showError('signup', 'Please enter a valid email address');
            return;
        }

        if (password.length < 6) {
            this.showError('signup', 'Password must be at least 6 characters long');
            return;
        }

        if (password !== confirmPassword) {
            this.showError('signup', 'Passwords do not match');
            return;
        }

        try {
            this.showLoading(true, 'Creating your account...');
            
            const { data, error } = await supabaseClient.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        username: username
                    },
                    emailRedirectTo: `${window.location.origin}/index.html`
                }
            });

            if (error) throw error;

            // Hide loading overlay immediately for signup
            this.showLoading(false);

            if (data.user && !data.user.email_confirmed_at) {
                this.showSuccess('signup', 'Account created! Please check your email to confirm your account.');
                setTimeout(() => {
                    this.showForm('signin');
                }, 3000);
            } else {
                this.showSuccess('signup', 'Account created successfully! Redirecting...');
                setTimeout(() => {
                    this.redirectToDashboard();
                }, 1500);
            }

        } catch (error) {
            this.showLoading(false);
            console.error('Sign up error:', error);
            
            let errorMessage = 'Account creation failed. Please try again.';
            if (error.message.includes('User already registered')) {
                errorMessage = 'An account with this email already exists. Try signing in instead.';
            } else if (error.message.includes('Password should be')) {
                errorMessage = 'Password is too weak. Please choose a stronger password.';
            }
            
            this.showError('signup', errorMessage);
        }
    }

    async handleForgotPassword(e) {
        e.preventDefault();
        
        const email = document.getElementById('reset-email').value.trim();

        if (!this.validateEmail(email)) {
            this.showError('forgot-password', 'Please enter a valid email address');
            return;
        }

        try {
            this.showLoading(true, 'Sending reset email...');
            
            const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/reset-password.html`
            });

            if (error) throw error;

            this.showSuccess('forgot-password', 'Password reset link sent! Check your email.');
            
            setTimeout(() => {
                this.showForm('signin');
            }, 3000);

        } catch (error) {
            this.showLoading(false);
            console.error('Password reset error:', error);
            this.showError('forgot-password', 'Failed to send reset email. Please try again.');
        }
    }

    setupFormValidation() {
        // Real-time email validation
        document.getElementById('signin-email')?.addEventListener('blur', (e) => {
            this.validateEmailField(e.target, 'signin');
        });

        document.getElementById('signup-email')?.addEventListener('blur', (e) => {
            this.validateEmailField(e.target, 'signup');
        });

        document.getElementById('reset-email')?.addEventListener('blur', (e) => {
            this.validateEmailField(e.target, 'forgot-password');
        });

        // Password confirmation validation
        document.getElementById('signup-confirm-password')?.addEventListener('blur', (e) => {
            const password = document.getElementById('signup-password').value;
            const confirmPassword = e.target.value;
            
            if (confirmPassword && password !== confirmPassword) {
                this.showFieldError(e.target, 'Passwords do not match');
            } else {
                this.clearFieldError(e.target);
            }
        });

        // Password strength indicator
        document.getElementById('signup-password')?.addEventListener('input', (e) => {
            this.updatePasswordStrength(e.target);
        });
    }

    validateEmailField(field, formType) {
        if (field.value && !this.validateEmail(field.value)) {
            this.showFieldError(field, 'Please enter a valid email address');
        } else {
            this.clearFieldError(field);
        }
    }

    validateEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    showFieldError(field, message) {
        field.classList.add('error');
        field.classList.remove('success');
        
        // Remove existing error message
        const existingError = field.parentNode.querySelector('.error-message');
        if (existingError) {
            existingError.remove();
        }
        
        // Add error message
        const errorEl = document.createElement('span');
        errorEl.className = 'error-message';
        errorEl.textContent = message;
        field.parentNode.appendChild(errorEl);
    }

    clearFieldError(field) {
        field.classList.remove('error');
        field.classList.add('success');
        
        const existingError = field.parentNode.querySelector('.error-message');
        if (existingError) {
            existingError.remove();
        }
    }

    updatePasswordStrength(field) {
        const password = field.value;
        // Add password strength indicator if desired
        // This is a placeholder for future enhancement
    }

    showError(formType, message) {
        this.showMessage(formType, message, 'error');
    }

    showSuccess(formType, message) {
        this.showMessage(formType, message, 'success');
    }

    showMessage(formType, message, type) {
        const form = document.getElementById(`${formType}-form`);
        if (!form) return;

        // Remove existing messages
        const existingMessage = form.querySelector('.form-success, .form-error');
        if (existingMessage) {
            existingMessage.remove();
        }

        // Create new message
        const messageEl = document.createElement('div');
        messageEl.className = type === 'success' ? 'form-success' : 'form-error';
        messageEl.textContent = message;

        // Insert at the top of the form
        const formElement = form.querySelector('form');
        if (formElement) {
            formElement.insertBefore(messageEl, formElement.firstChild);
        }

        // Auto-remove error messages after 5 seconds
        if (type === 'error') {
            setTimeout(() => {
                if (messageEl.parentNode) {
                    messageEl.remove();
                }
            }, 5000);
        }
    }

    clearMessages() {
        document.querySelectorAll('.form-success, .form-error').forEach(msg => {
            msg.remove();
        });
    }

    showLoading(show, message = 'Processing...') {
        const overlay = document.getElementById('loading-overlay');
        const messageEl = document.getElementById('loading-message');
        
        if (overlay) {
            if (show) {
                if (messageEl) {
                    messageEl.textContent = message;
                }
                overlay.classList.remove('hidden');
            } else {
                overlay.classList.add('hidden');
            }
        }
    }

    redirectToDashboard() {
        // Smooth transition to dashboard
        this.showLoading(true, 'Redirecting to dashboard...');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 500);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new LoginPageManager();
});

// Handle browser back/forward navigation
window.addEventListener('popstate', () => {
    // If user navigates back to login, ensure they're logged out
    supabaseClient.auth.getUser().then(({ data: { user } }) => {
        if (user) {
            window.location.href = 'index.html';
        }
    });
});