class AuthManager {
    constructor() {
        this.initializeAuth();
        this.bindEvents();
    }

    async initializeAuth() {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            currentUser = user;
            this.updateAuthUI();
        } catch (error) {
            console.error('Auth initialization error:', error);
        }
    }

    bindEvents() {
        const loginForm = document.getElementById('login');
        const signupForm = document.getElementById('signup');
        const resetForm = document.getElementById('reset');
        
        if (loginForm) {
            loginForm.addEventListener('submit', this.handleLogin.bind(this));
        }
        
        if (signupForm) {
            signupForm.addEventListener('submit', this.handleSignup.bind(this));
        }
        
        if (resetForm) {
            resetForm.addEventListener('submit', this.handlePasswordReset.bind(this));
        }

        const showSignupBtn = document.getElementById('show-signup');
        const showLoginBtn = document.getElementById('show-login');
        const showResetBtn = document.getElementById('show-reset');
        const backToLoginBtn = document.getElementById('back-to-login');

        if (showSignupBtn) {
            showSignupBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.showForm('signup');
            });
        }

        if (showLoginBtn) {
            showLoginBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.showForm('login');
            });
        }

        if (showResetBtn) {
            showResetBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.showForm('reset');
            });
        }

        if (backToLoginBtn) {
            backToLoginBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.showForm('login');
            });
        }

        supabase.auth.onAuthStateChange((event, session) => {
            currentUser = session?.user || null;
            this.updateAuthUI();
            
            if (event === 'SIGNED_IN') {
                // Hide any sign out loading overlay that might be showing
                this.showSignOutLoading(false);
                
                // Only handle successful auth if user's email is confirmed
                if (session?.user?.email_confirmed_at) {
                    this.handleSuccessfulAuth();
                }
                // For unconfirmed users, just close the modal
                else {
                    this.closeAuthModal();
                }
            } else if (event === 'SIGNED_OUT') {
                this.handleSignOut();
            }
        });
    }

    showForm(formType) {
        const forms = ['login-form', 'signup-form', 'reset-form'];
        forms.forEach(formId => {
            const form = document.getElementById(formId);
            if (form) {
                form.classList.add('hidden');
            }
        });

        const targetForm = document.getElementById(`${formType}-form`);
        if (targetForm) {
            targetForm.classList.remove('hidden');
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        
        if (!email || !password) {
            showNotification('Please fill in all fields', 'error');
            return;
        }

        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) throw error;

            showNotification('Signed in successfully!', 'success');
            this.closeAuthModal();
        } catch (error) {
            console.error('Login error:', error);
            showNotification(error.message, 'error');
        }
    }

    async handleSignup(e) {
        e.preventDefault();
        
        const username = document.getElementById('signup-username').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;
        
        if (!username || !email || !password) {
            showNotification('Please fill in all fields', 'error');
            return;
        }

        if (password.length < 6) {
            showNotification('Password must be at least 6 characters', 'error');
            return;
        }

        try {
            // Get the current origin for the redirect URL
            const redirectTo = `${window.location.origin}/dashboard.html`;
            
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        username: username
                    },
                    emailRedirectTo: redirectTo
                }
            });

            if (error) throw error;

            if (data.user && !data.user.email_confirmed_at) {
                showNotification('Account created! Please check your email and click the verification link to complete your registration.', 'info');
                this.closeAuthModal();
            } else {
                showNotification('Account created successfully!', 'success');
                this.closeAuthModal();
            }
        } catch (error) {
            console.error('Signup error:', error);
            showNotification(error.message, 'error');
        }
    }

    async handlePasswordReset(e) {
        e.preventDefault();
        
        const email = document.getElementById('reset-email').value;
        
        if (!email) {
            showNotification('Please enter your email address', 'error');
            return;
        }

        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/reset-password.html`
            });

            if (error) throw error;

            showNotification('Password reset email sent!', 'success');
            this.closeAuthModal();
        } catch (error) {
            console.error('Password reset error:', error);
            showNotification(error.message, 'error');
        }
    }

    async handleSuccessfulAuth() {
        await this.ensureUserProfile();
        await this.checkQuestionnaireStatus();
        this.closeAuthModal();
        
        if (window.location.pathname.includes('index.html') || window.location.pathname === '/') {
            if (typeof loadDashboard === 'function') {
                loadDashboard();
            }
        }
    }

    async ensureUserProfile() {
        if (!currentUser) return;

        try {
            const { data: existingProfile } = await supabase
                .from('users')
                .select('id')
                .eq('id', currentUser.id)
                .single();

            if (!existingProfile) {
                const username = currentUser.user_metadata.username || 
                                currentUser.email.split('@')[0];
                
                const { error } = await supabase
                    .from('users')
                    .insert({
                        id: currentUser.id,
                        email: currentUser.email,
                        username: username
                    });

                if (error) {
                    console.error('Error creating user profile:', error);
                }
            }
        } catch (error) {
            console.error('Error checking user profile:', error);
        }
    }

    async checkQuestionnaireStatus() {
        if (!currentUser) return;

        try {
            const { data, error } = await supabase
                .from('questionnaire_responses')
                .select('id')
                .eq('user_id', currentUser.id)
                .single();

            if (error && error.code === 'PGRST116') {
                setTimeout(() => {
                    this.showQuestionnaireModal();
                }, 1000);
            }
        } catch (error) {
            console.error('Error checking questionnaire status:', error);
        }
    }

    showQuestionnaireModal() {
        const modal = document.getElementById('questionnaire-modal');
        if (modal && window.location.pathname.includes('index.html')) {
            modal.classList.remove('hidden');
            modal.classList.add('active');
        }
    }

    handleSignOut() {
        currentUser = null;
        
        // Hide loading overlay
        this.showSignOutLoading(false);
        
        showNotification('Signed out successfully', 'success');
        
        if (this.requiresAuth()) {
            window.location.href = 'index.html';
        }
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

    closeAuthModal() {
        const modal = document.getElementById('auth-modal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('active');
        }
    }

    updateAuthUI() {
        console.log('AUTH: updateAuthUI called');
        const authBtn = document.getElementById('auth-btn');
        if (!authBtn) return;
        
        if (currentUser) {
            authBtn.textContent = 'Sign Out';
            console.log('AUTH: Setting up sign out button');
            authBtn.onclick = () => {
                console.log('AUTH: Sign out button clicked');
                this.signOut();
            };
        } else {
            authBtn.textContent = 'Sign In';
            authBtn.onclick = this.showAuthModal.bind(this);
        }
    }

    showAuthModal() {
        const modal = document.getElementById('auth-modal');
        if (modal) {
            modal.classList.remove('hidden');
            modal.classList.add('active');
        }
    }

    showSignOutLoading(show) {
        // Always try to remove any existing loading overlays first
        const existingOverlays = document.querySelectorAll('#signout-loading-overlay, #loading-overlay, .loading-overlay');
        existingOverlays.forEach(overlay => overlay.remove());
        
        if (show) {
            // Create loading overlay
            const overlay = document.createElement('div');
            overlay.id = 'signout-loading-overlay';
            overlay.className = 'loading-overlay';
            overlay.innerHTML = `
                <div class="loading-spinner"></div>
                <p class="loading-message">Signing out...</p>
            `;
            
            // Add CSS styles if not already present
            if (!document.querySelector('#signout-loading-styles')) {
                const style = document.createElement('style');
                style.id = 'signout-loading-styles';
                style.textContent = `
                    .loading-overlay {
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
                        z-index: 10001;
                        color: white;
                    }
                    .loading-spinner {
                        border: 4px solid #f3f3f3;
                        border-top: 4px solid #3498db;
                        border-radius: 50%;
                        width: 50px;
                        height: 50px;
                        animation: spin 1s linear infinite;
                        margin-bottom: 20px;
                    }
                    .loading-message {
                        font-size: 18px;
                        margin: 0;
                    }
                    @keyframes spin {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                `;
                document.head.appendChild(style);
            }
            
            document.body.appendChild(overlay);
        }
    }

    async signOut() {
        console.log('Sign out started');
        
        try {
            // Force remove ALL loading overlays immediately
            this.removeAllLoadingOverlays();
            
            console.log('Calling supabase.auth.signOut()');
            await supabase.auth.signOut();
            console.log('Supabase sign out completed');
            
            // Directly handle sign out completion
            currentUser = null;
            console.log('Set currentUser to null');
            
            // Force remove any loading overlays again
            this.removeAllLoadingOverlays();
            
            showNotification('Signed out successfully', 'success');
            this.updateAuthUI();
            
            // Redirect if on a protected page
            if (this.requiresAuth()) {
                console.log('Redirecting to index.html');
                window.location.href = 'index.html';
            }
            
            console.log('Sign out completed successfully');
            
        } catch (error) {
            console.error('Sign out error:', error);
            this.removeAllLoadingOverlays();
            showNotification('Error signing out', 'error');
        }
    }

    removeAllLoadingOverlays() {
        // Remove all possible loading overlays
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
                console.log('Removing loading element:', element);
                element.remove();
            });
        });
        
        // Also try to hide any that might have hidden class
        const hiddenOverlays = document.querySelectorAll('.loading-overlay.hidden');
        hiddenOverlays.forEach(overlay => {
            console.log('Force removing hidden loading overlay:', overlay);
            overlay.remove();
        });
    }

    async getCurrentUser() {
        if (currentUser) return currentUser;
        
        try {
            const { data: { user } } = await supabase.auth.getUser();
            currentUser = user;
            return user;
        } catch (error) {
            console.error('Error getting current user:', error);
            return null;
        }
    }

    async requireAuth() {
        const user = await this.getCurrentUser();
        if (!user) {
            this.showAuthModal();
            return false;
        }
        return true;
    }
}

class QuestionnaireManager {
    constructor() {
        this.currentStep = 1;
        this.totalSteps = 6;
        this.responses = {};
        this.bindEvents();
    }

    bindEvents() {
        const form = document.getElementById('questionnaire-form');
        const nextBtn = document.getElementById('next-step');
        const prevBtn = document.getElementById('prev-step');
        const submitBtn = document.getElementById('submit-questionnaire');

        if (form) {
            form.addEventListener('submit', this.handleSubmit.bind(this));
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', this.nextStep.bind(this));
        }

        if (prevBtn) {
            prevBtn.addEventListener('click', this.prevStep.bind(this));
        }

        const ingredientInput = document.getElementById('ingredient-input');
        if (ingredientInput) {
            ingredientInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.addIngredient(e.target.value.trim());
                    e.target.value = '';
                }
            });
        }

        const suggestions = document.querySelectorAll('.suggestion');
        suggestions.forEach(suggestion => {
            suggestion.addEventListener('click', () => {
                this.addIngredient(suggestion.dataset.ingredient);
            });
        });
    }

    nextStep() {
        if (this.currentStep < this.totalSteps) {
            this.saveCurrentStep();
            this.currentStep++;
            this.showStep(this.currentStep);
            this.updateProgress();
        }
    }

    prevStep() {
        if (this.currentStep > 1) {
            this.currentStep--;
            this.showStep(this.currentStep);
            this.updateProgress();
        }
    }

    showStep(step) {
        const steps = document.querySelectorAll('.question-step');
        steps.forEach((stepEl, index) => {
            if (index + 1 === step) {
                stepEl.classList.add('active');
            } else {
                stepEl.classList.remove('active');
            }
        });

        const prevBtn = document.getElementById('prev-step');
        const nextBtn = document.getElementById('next-step');
        const submitBtn = document.getElementById('submit-questionnaire');

        if (prevBtn) {
            prevBtn.disabled = step === 1;
        }

        if (step === this.totalSteps) {
            nextBtn.style.display = 'none';
            submitBtn.style.display = 'block';
        } else {
            nextBtn.style.display = 'block';
            submitBtn.style.display = 'none';
        }
    }

    updateProgress() {
        const progressFill = document.getElementById('progress-fill');
        const progressText = document.getElementById('progress-text');
        
        const percentage = (this.currentStep / this.totalSteps) * 100;
        
        if (progressFill) {
            progressFill.style.width = `${percentage}%`;
        }
        
        if (progressText) {
            progressText.textContent = `Step ${this.currentStep} of ${this.totalSteps}`;
        }
    }

    saveCurrentStep() {
        const currentStepEl = document.getElementById(`step-${this.currentStep}`);
        if (!currentStepEl) return;

        switch (this.currentStep) {
            case 1:
                const cuisines = [];
                currentStepEl.querySelectorAll('input[name="cuisines"]:checked').forEach(input => {
                    cuisines.push(input.value);
                });
                this.responses.cuisines = cuisines;
                break;

            case 2:
                const dietary = [];
                currentStepEl.querySelectorAll('input[name="dietary"]:checked').forEach(input => {
                    dietary.push(input.value);
                });
                this.responses.dietary = dietary;
                break;

            case 3:
                const experience = currentStepEl.querySelector('input[name="experience"]:checked');
                this.responses.experience = experience ? experience.value : '';
                break;

            case 4:
                const cookingTime = currentStepEl.querySelector('input[name="cooking_time"]:checked');
                this.responses.cooking_time = cookingTime ? cookingTime.value : '';
                break;

            case 5:
                const allergies = currentStepEl.querySelector('textarea[name="allergies"]');
                this.responses.allergies = allergies ? allergies.value : '';
                break;

            case 6:
                const ingredients = this.getIngredientTags();
                this.responses.ingredients = ingredients;
                break;
        }
    }

    addIngredient(ingredient) {
        if (!ingredient) return;

        const tagsContainer = document.getElementById('ingredient-tags');
        if (!tagsContainer) return;

        const existingTags = Array.from(tagsContainer.querySelectorAll('.ingredient-tag'));
        if (existingTags.some(tag => tag.textContent.includes(ingredient))) {
            return;
        }

        const tag = document.createElement('div');
        tag.className = 'ingredient-tag';
        tag.innerHTML = `
            ${ingredient}
            <span class="remove" onclick="this.parentElement.remove()">&times;</span>
        `;
        
        tagsContainer.appendChild(tag);
    }

    getIngredientTags() {
        const tagsContainer = document.getElementById('ingredient-tags');
        if (!tagsContainer) return [];

        return Array.from(tagsContainer.querySelectorAll('.ingredient-tag'))
            .map(tag => tag.textContent.replace('×', '').trim());
    }

    async handleSubmit(e) {
        e.preventDefault();
        
        if (!currentUser) {
            showNotification('Please sign in first', 'error');
            return;
        }

        this.saveCurrentStep();

        try {
            const allergiesArray = this.responses.allergies 
                ? this.responses.allergies.split(',').map(a => a.trim())
                : [];

            const { error } = await supabase
                .from('questionnaire_responses')
                .insert({
                    user_id: currentUser.id,
                    cuisine_preferences: this.responses.cuisines || [],
                    dietary_preferences: this.responses.dietary || [],
                    cooking_experience: this.responses.experience,
                    max_cooking_time: this.responses.cooking_time === 'unlimited' ? null : parseInt(this.responses.cooking_time),
                    allergies: allergiesArray,
                    available_ingredients: this.responses.ingredients || []
                });

            if (error) throw error;

            await this.saveUserPreferences();

            showNotification('Preferences saved! Enjoy personalized recommendations.', 'success');
            this.closeModal();
            
            if (typeof loadDashboard === 'function') {
                loadDashboard();
            }
        } catch (error) {
            console.error('Error saving questionnaire:', error);
            showNotification('Error saving preferences', 'error');
        }
    }

    async saveUserPreferences() {
        if (!currentUser) return;

        try {
            // Clear existing preferences first
            await Promise.all([
                supabase.from('user_cuisine_preferences').delete().eq('user_id', currentUser.id),
                supabase.from('user_dietary_preferences').delete().eq('user_id', currentUser.id),
                supabase.from('allergies').delete().eq('user_id', currentUser.id),
                supabase.from('available_ingredients').delete().eq('user_id', currentUser.id)
            ]);

            // Save cuisine preferences
            if (this.responses.cuisines && this.responses.cuisines.length > 0) {
                const cuisineInserts = this.responses.cuisines.map(cuisine => ({
                    user_id: currentUser.id,
                    cuisine: cuisine
                }));

                const { error: cuisineError } = await supabase
                    .from('user_cuisine_preferences')
                    .insert(cuisineInserts);
                
                if (cuisineError) {
                    console.error('Error saving cuisine preferences:', cuisineError);
                }
            }

            // Save dietary preferences
            if (this.responses.dietary && this.responses.dietary.length > 0) {
                const dietaryInserts = this.responses.dietary.map(pref => ({
                    user_id: currentUser.id,
                    preference: pref
                }));

                const { error: dietaryError } = await supabase
                    .from('user_dietary_preferences')
                    .insert(dietaryInserts);
                
                if (dietaryError) {
                    console.error('Error saving dietary preferences:', dietaryError);
                }
            }

            // Save allergies
            if (this.responses.allergies && this.responses.allergies.trim()) {
                const allergenArray = this.responses.allergies.split(',')
                    .map(a => a.trim())
                    .filter(a => a.length > 0);
                
                if (allergenArray.length > 0) {
                    const allergyInserts = allergenArray.map(allergen => ({
                        user_id: currentUser.id,
                        allergen: allergen
                    }));

                    const { error: allergyError } = await supabase
                        .from('allergies')
                        .insert(allergyInserts);
                    
                    if (allergyError) {
                        console.error('Error saving allergies:', allergyError);
                    }
                }
            }

            // Save available ingredients
            if (this.responses.ingredients && this.responses.ingredients.length > 0) {
                // First, get ingredient IDs for the ingredient names
                const { data: ingredients, error: ingredientLookupError } = await supabase
                    .from('ingredients')
                    .select('id, name')
                    .in('name', this.responses.ingredients);

                if (ingredientLookupError) {
                    console.error('Error looking up ingredients:', ingredientLookupError);
                } else if (ingredients && ingredients.length > 0) {
                    const availableIngredientInserts = ingredients.map(ingredient => ({
                        user_id: currentUser.id,
                        ingredient_id: ingredient.id
                    }));

                    const { error: availableIngredientsError } = await supabase
                        .from('available_ingredients')
                        .insert(availableIngredientInserts);
                    
                    if (availableIngredientsError) {
                        console.error('Error saving available ingredients:', availableIngredientsError);
                    }
                }
            }
        } catch (error) {
            console.error('Error saving user preferences:', error);
            throw error;
        }
    }

    closeModal() {
        const modal = document.getElementById('questionnaire-modal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('active');
        }
    }
}

let authManager;
let questionnaireManager;

document.addEventListener('DOMContentLoaded', () => {
    authManager = new AuthManager();
    window.authManager = authManager; // Make globally available
    
    if (document.getElementById('questionnaire-form')) {
        questionnaireManager = new QuestionnaireManager();
    }
});

// Make functions globally available
window.showQuestionnaireModal = () => {
    if (questionnaireManager) {
        questionnaireManager.showQuestionnaireModal();
    }
};

// Password visibility toggle function
window.togglePasswordVisibility = (inputId) => {
    const input = document.getElementById(inputId);
    const button = input.nextElementSibling;
    
    if (input.type === 'password') {
        input.type = 'text';
        button.textContent = '🙈';
        button.title = 'Hide password';
    } else {
        input.type = 'password';
        button.textContent = '👁️';
        button.title = 'Show password';
    }
};