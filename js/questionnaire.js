class FullQuestionnaire {
    constructor() {
        this.currentStep = 1;
        this.totalSteps = 4;
        this.responses = {};
        this.currentUser = null;
        this.init();
    }

    async init() {
        await this.checkAuth();
        this.bindEvents();
        this.showStep(1);
        this.updateProgress();
    }

    async checkAuth() {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            this.currentUser = user;
            
            if (!this.currentUser) {
                this.showAuthRequired();
            }
        } catch (error) {
            console.error('Auth check error:', error);
            this.showAuthRequired();
        }
    }

    showAuthRequired() {
        const container = document.querySelector('.questionnaire-container');
        if (container) {
            container.innerHTML = `
                <div class="auth-required text-center">
                    <h2>Sign in Required</h2>
                    <p>Please sign in to complete the preferences questionnaire.</p>
                    <button onclick="showAuthModal()" class="primary-btn">Sign In</button>
                </div>
            `;
        }
    }

    bindEvents() {
        const nextBtn = document.getElementById('next-step');
        const prevBtn = document.getElementById('prev-step');
        const submitBtn = document.getElementById('submit-questionnaire');

        if (nextBtn) {
            nextBtn.addEventListener('click', this.nextStep.bind(this));
        }

        if (prevBtn) {
            prevBtn.addEventListener('click', this.prevStep.bind(this));
        }

        if (submitBtn) {
            submitBtn.addEventListener('click', this.submitQuestionnaire.bind(this));
        }

        // Auth state changes
        supabase.auth.onAuthStateChange(async (event, session) => {
            this.currentUser = session?.user || null;
            if (event === 'SIGNED_IN') {
                window.location.reload();
            } else if (event === 'SIGNED_OUT') {
                this.showAuthRequired();
            }
        });
    }

    nextStep() {
        if (this.validateCurrentStep()) {
            this.saveCurrentStep();
            if (this.currentStep < this.totalSteps) {
                this.currentStep++;
                this.showStep(this.currentStep);
                this.updateProgress();
            }
        }
    }

    prevStep() {
        if (this.currentStep > 1) {
            this.currentStep--;
            this.showStep(this.currentStep);
            this.updateProgress();
        }
    }

    validateCurrentStep() {
        const currentStepEl = document.getElementById(`step-${this.currentStep}`);
        if (!currentStepEl) return true;

        switch (this.currentStep) {
            case 1: // Cuisines - optional
                return true;
            
            case 2: // Dietary preferences - optional
                return true;
            
            case 3: // Experience level - required
                const experience = currentStepEl.querySelector('input[name="experience"]:checked');
                if (!experience) {
                    showNotification('Please select your cooking experience level', 'warning');
                    return false;
                }
                return true;
            
            case 4: // Cooking time - required
                const cookingTime = currentStepEl.querySelector('input[name="cooking_time"]:checked');
                if (!cookingTime) {
                    showNotification('Please select your preferred cooking time', 'warning');
                    return false;
                }
                return true;
            
            default:
                return true;
        }
    }

    showStep(step) {
        // Hide all steps
        const steps = document.querySelectorAll('.question-step');
        steps.forEach(stepEl => stepEl.classList.remove('active'));

        // Show current step
        const currentStepEl = document.getElementById(`step-${step}`);
        if (currentStepEl) {
            currentStepEl.classList.add('active');
        }

        // Update navigation buttons
        const prevBtn = document.getElementById('prev-step');
        const nextBtn = document.getElementById('next-step');
        const submitBtn = document.getElementById('submit-questionnaire');

        if (prevBtn) {
            prevBtn.disabled = step === 1;
        }

        if (step === this.totalSteps) {
            if (nextBtn) nextBtn.style.display = 'none';
            if (submitBtn) submitBtn.style.display = 'block';
        } else {
            if (nextBtn) nextBtn.style.display = 'block';
            if (submitBtn) submitBtn.style.display = 'none';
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
            case 1: // Cuisines
                const cuisines = [];
                currentStepEl.querySelectorAll('input[name="cuisines"]:checked').forEach(input => {
                    cuisines.push(input.value);
                });
                this.responses.cuisines = cuisines;
                break;

            case 2: // Dietary preferences
                const dietary = [];
                currentStepEl.querySelectorAll('input[name="dietary"]:checked').forEach(input => {
                    dietary.push(input.value);
                });
                this.responses.dietary = dietary;
                break;

            case 3: // Experience level
                const experience = currentStepEl.querySelector('input[name="experience"]:checked');
                this.responses.experience = experience ? experience.value : '';
                break;

            case 4: // Cooking time
                const cookingTime = currentStepEl.querySelector('input[name="cooking_time"]:checked');
                this.responses.cooking_time = cookingTime ? cookingTime.value : '';
                break;
        }
    }

    async submitQuestionnaire() {
        if (!this.currentUser) {
            showNotification('Please sign in to save your preferences', 'error');
            return;
        }

        this.saveCurrentStep();

        try {
            const maxCookingTime = this.responses.cooking_time === 'unlimited' 
                ? null 
                : parseInt(this.responses.cooking_time);

            // Save questionnaire response
            const { error: questionnaireError } = await supabase
                .from('questionnaire_responses')
                .upsert({
                    user_id: this.currentUser.id,
                    cuisine_preferences: this.responses.cuisines || [],
                    dietary_preferences: this.responses.dietary || [],
                    cooking_experience: this.responses.experience,
                    max_cooking_time: maxCookingTime,
                    allergies: [],
                    available_ingredients: []
                });

            if (questionnaireError) throw questionnaireError;

            // Save individual preferences
            await this.saveDetailedPreferences();

            showNotification('Preferences saved successfully!', 'success');
            
            // Redirect to home page
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1500);

        } catch (error) {
            console.error('Error saving questionnaire:', error);
            showNotification('Error saving preferences. Please try again.', 'error');
        }
    }

    async saveDetailedPreferences() {
        try {
            // Save cuisine preferences
            if (this.responses.cuisines && this.responses.cuisines.length > 0) {
                // Delete existing preferences
                await supabase
                    .from('user_cuisine_preferences')
                    .delete()
                    .eq('user_id', this.currentUser.id);

                // Insert new preferences
                const cuisineInserts = this.responses.cuisines.map(cuisine => ({
                    user_id: this.currentUser.id,
                    cuisine: cuisine
                }));

                await supabase
                    .from('user_cuisine_preferences')
                    .insert(cuisineInserts);
            }

            // Save dietary preferences
            if (this.responses.dietary && this.responses.dietary.length > 0) {
                // Delete existing preferences
                await supabase
                    .from('user_dietary_preferences')
                    .delete()
                    .eq('user_id', this.currentUser.id);

                // Insert new preferences
                const dietaryInserts = this.responses.dietary.map(pref => ({
                    user_id: this.currentUser.id,
                    preference: pref
                }));

                await supabase
                    .from('user_dietary_preferences')
                    .insert(dietaryInserts);
            }

            // Update user profile with cooking experience
            if (this.responses.experience) {
                await supabase
                    .from('users')
                    .upsert({
                        id: this.currentUser.id,
                        email: this.currentUser.email,
                        username: this.currentUser.user_metadata.username || this.currentUser.email.split('@')[0],
                        cooking_experience: this.responses.experience
                    });
            }

        } catch (error) {
            console.error('Error saving detailed preferences:', error);
            throw error;
        }
    }
}

let fullQuestionnaire;

document.addEventListener('DOMContentLoaded', () => {
    fullQuestionnaire = new FullQuestionnaire();
});