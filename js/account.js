class AccountPage {
    constructor() {
        this.currentUser = null;
        this.userProfile = null;
        this.availableIngredients = [];
        this.allIngredients = []; // All ingredients from database
        this.userAllergies = [];
        this.commonAllergens = [
            'Milk', 'Eggs', 'Fish', 'Shellfish', 'Tree Nuts', 'Peanuts',
            'Wheat', 'Soybeans', 'Sesame', 'Gluten', 'Lactose', 'Corn',
            'Sulfites', 'Celery', 'Mustard', 'Lupin', 'Mollusks'
        ];
        this.init();
    }

    async init() {
        await this.checkAuth();
        if (!this.currentUser) {
            this.showAuthRequired();
            return;
        }

        this.bindEvents();
        await this.loadUserData();
    }

    async checkAuth() {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            this.currentUser = user;
        } catch (error) {
            console.error('Auth check error:', error);
        }
    }

    showAuthRequired() {
        const container = document.querySelector('.container');
        if (container) {
            container.innerHTML = `
                <div class="auth-required text-center">
                    <h2>Sign in Required</h2>
                    <p>Please sign in to access account settings.</p>
                    <button onclick="showAuthModal()" class="primary-btn">Sign In</button>
                </div>
            `;
        }
    }

    bindEvents() {
        const profileForm = document.getElementById('profile-form');
        const passwordForm = document.getElementById('password-form');
        const preferencesForm = document.getElementById('preferences-form');
        const allergiesForm = document.getElementById('allergies-form');
        const ingredientsForm = document.getElementById('ingredients-form');
        const addIngredientBtn = document.getElementById('add-ingredient');
        const addAllergyBtn = document.getElementById('add-allergy');
        const retakeQuizBtn = document.getElementById('retake-questionnaire');
        const exportDataBtn = document.getElementById('export-data');

        if (profileForm) {
            profileForm.addEventListener('submit', this.updateProfile.bind(this));
        }

        if (passwordForm) {
            passwordForm.addEventListener('submit', this.updatePassword.bind(this));
        }

        if (preferencesForm) {
            preferencesForm.addEventListener('submit', this.updatePreferences.bind(this));
        }

        if (allergiesForm) {
            allergiesForm.addEventListener('submit', this.updateAllergies.bind(this));
        }

        if (ingredientsForm) {
            ingredientsForm.addEventListener('submit', this.updateIngredients.bind(this));
        }

        if (addIngredientBtn) {
            addIngredientBtn.addEventListener('click', this.addIngredient.bind(this));
        }

        if (addAllergyBtn) {
            addAllergyBtn.addEventListener('click', this.addAllergy.bind(this));
        }

        if (retakeQuizBtn) {
            retakeQuizBtn.addEventListener('click', this.retakeQuestionnaire.bind(this));
        }

        if (exportDataBtn) {
            exportDataBtn.addEventListener('click', this.exportUserData.bind(this));
        }



        // No need for keypress handler with dropdown

        supabase.auth.onAuthStateChange(async (event, session) => {
            this.currentUser = session?.user || null;
            if (event === 'SIGNED_OUT') {
                this.showAuthRequired();
            }
        });
    }

    async loadUserData() {
        try {
            await Promise.all([
                this.loadUserProfile(),
                this.loadPreferences(),
                this.loadAllergies(),
                this.loadAvailableIngredients(),
                this.loadAllIngredients()
            ]);

            this.populateFormData();
            this.populateIngredientsDropdown();
            this.populateAllergiesDropdown();
            this.renderUserAllergies();
        } catch (error) {
            console.error('Error loading user data:', error);
            showNotification('Error loading account data', 'error');
        }
    }

    async loadUserProfile() {
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', this.currentUser.id)
            .single();

        if (error && error.code !== 'PGRST116') {
            throw error;
        }

        this.userProfile = data || {};
    }

    async loadPreferences() {
        const [cuisinePrefs, dietaryPrefs] = await Promise.all([
            supabase.from('user_cuisine_preferences')
                .select('cuisine')
                .eq('user_id', this.currentUser.id),
            supabase.from('user_dietary_preferences')
                .select('preference')
                .eq('user_id', this.currentUser.id)
        ]);

        // Ensure userProfile exists before setting properties
        if (!this.userProfile) {
            this.userProfile = {};
        }

        this.userProfile.cuisinePreferences = cuisinePrefs.data?.map(p => p.cuisine) || [];
        this.userProfile.dietaryPreferences = dietaryPrefs.data?.map(p => p.preference) || [];
    }

    async loadAllergies() {
        const { data, error } = await supabase
            .from('allergies')
            .select('allergen')
            .eq('user_id', this.currentUser.id);

        if (error) throw error;

        // Ensure userProfile exists before setting properties
        if (!this.userProfile) {
            this.userProfile = {};
        }

        this.userProfile.allergies = data?.map(a => a.allergen) || [];
        this.userAllergies = data?.map(a => a.allergen) || [];
    }

    async loadAvailableIngredients() {
        const { data, error } = await supabase
            .from('available_ingredients')
            .select('ingredients(name)')
            .eq('user_id', this.currentUser.id);

        if (error) throw error;

        this.availableIngredients = data?.map(ai => ai.ingredients.name) || [];
    }

    async loadAllIngredients() {
        const { data, error } = await supabase
            .from('ingredients')
            .select('id, name, category, common')
            .order('name');

        if (error) throw error;

        this.allIngredients = data || [];
    }

    populateFormData() {
        // Profile form
        const usernameInput = document.getElementById('username');
        const emailInput = document.getElementById('email');
        const experienceSelect = document.getElementById('cooking-experience');

        if (usernameInput) usernameInput.value = this.userProfile.username || '';
        if (emailInput) emailInput.value = this.currentUser.email || '';
        if (experienceSelect) experienceSelect.value = this.userProfile.cooking_experience || '';

        // Preferences
        this.populatePreferences();

        // Allergies are now handled by the dropdown system

        // Available ingredients
        this.renderAvailableIngredients();
    }

    populatePreferences() {
        // Ensure userProfile exists
        if (!this.userProfile) {
            this.userProfile = {};
        }

        // Cuisine preferences
        const cuisineContainer = document.getElementById('cuisine-preferences');
        if (cuisineContainer && typeof CUISINES !== 'undefined') {
            cuisineContainer.innerHTML = CUISINES.map(cuisine => `
                <label>
                    <input type="checkbox" value="${cuisine}" name="cuisine"
                           ${this.userProfile.cuisinePreferences?.includes(cuisine) ? 'checked' : ''}>
                    <span>${cuisine.charAt(0).toUpperCase() + cuisine.slice(1)}</span>
                </label>
            `).join('');
        }

        // Dietary preferences
        const dietaryContainer = document.getElementById('dietary-restrictions');
        if (dietaryContainer && typeof DIETARY_PREFERENCES !== 'undefined') {
            dietaryContainer.innerHTML = DIETARY_PREFERENCES.map(pref => `
                <label>
                    <input type="checkbox" value="${pref}" name="dietary"
                           ${this.userProfile.dietaryPreferences?.includes(pref) ? 'checked' : ''}>
                    <span>${pref.charAt(0).toUpperCase() + pref.slice(1)}</span>
                </label>
            `).join('');
        }
    }

    populateIngredientsDropdown() {
        const dropdown = document.getElementById('ingredients-dropdown');
        if (!dropdown || !this.allIngredients) return;

        // Sort ingredients: common ones first, then alphabetically
        const sortedIngredients = this.allIngredients.sort((a, b) => {
            // Common ingredients first
            if (a.common && !b.common) return -1;
            if (!a.common && b.common) return 1;
            // Then alphabetically
            return a.name.localeCompare(b.name);
        });

        // Group by category for better UX
        const groupedIngredients = {};
        sortedIngredients.forEach(ingredient => {
            const category = ingredient.category || 'other';
            if (!groupedIngredients[category]) {
                groupedIngredients[category] = [];
            }
            groupedIngredients[category].push(ingredient);
        });

        let optionsHTML = '<option value="">Select an ingredient...</option>';
        
        // Add common ingredients first (if any)
        const commonIngredients = sortedIngredients.filter(i => i.common);
        if (commonIngredients.length > 0) {
            optionsHTML += '<optgroup label="🌟 Common Ingredients">';
            commonIngredients.forEach(ingredient => {
                const isAlreadyAdded = this.availableIngredients.includes(ingredient.name);
                if (!isAlreadyAdded) {
                    optionsHTML += `<option value="${ingredient.name}">${ingredient.name}</option>`;
                }
            });
            optionsHTML += '</optgroup>';
        }

        // Add other ingredients by category
        const categories = ['protein', 'vegetable', 'fruit', 'dairy', 'grain', 'herb', 'spice', 'pantry', 'condiment'];
        const categoryLabels = {
            'protein': '🥩 Proteins',
            'vegetable': '🥕 Vegetables', 
            'fruit': '🍎 Fruits',
            'dairy': '🧀 Dairy',
            'grain': '🌾 Grains',
            'herb': '🌿 Herbs',
            'spice': '🌶️ Spices',
            'pantry': '🏪 Pantry',
            'condiment': '🍯 Condiments'
        };

        categories.forEach(category => {
            const categoryIngredients = groupedIngredients[category]?.filter(i => !i.common) || [];
            if (categoryIngredients.length > 0) {
                optionsHTML += `<optgroup label="${categoryLabels[category] || category}">`;
                categoryIngredients.forEach(ingredient => {
                    const isAlreadyAdded = this.availableIngredients.includes(ingredient.name);
                    if (!isAlreadyAdded) {
                        optionsHTML += `<option value="${ingredient.name}">${ingredient.name}</option>`;
                    }
                });
                optionsHTML += '</optgroup>';
            }
        });

        dropdown.innerHTML = optionsHTML;
    }

    renderAvailableIngredients() {
        const container = document.getElementById('available-ingredients');
        if (!container) return;

        container.innerHTML = this.availableIngredients.map(ingredient => `
            <div class="ingredient-tag">
                ${ingredient}
                <span class="remove" onclick="removeIngredient('${ingredient}')">&times;</span>
            </div>
        `).join('');

        // Refresh dropdown to hide already added ingredients
        this.populateIngredientsDropdown();
    }

    async updateProfile(e) {
        e.preventDefault();

        const formData = new FormData(e.target);
        const username = formData.get('username');
        const cookingExperience = formData.get('cooking_experience');

        try {
            const { error } = await supabase
                .from('users')
                .upsert({
                    id: this.currentUser.id,
                    username,
                    cooking_experience: cookingExperience,
                    email: this.currentUser.email
                });

            if (error) throw error;

            showNotification('Profile updated successfully!', 'success');
        } catch (error) {
            console.error('Error updating profile:', error);
            showNotification('Error updating profile', 'error');
        }
    }

    async updatePassword(e) {
        e.preventDefault();

        const formData = new FormData(e.target);
        const newPassword = formData.get('new_password');
        const confirmPassword = formData.get('confirm_password');

        if (newPassword !== confirmPassword) {
            showNotification('Passwords do not match', 'error');
            return;
        }

        if (newPassword.length < 6) {
            showNotification('Password must be at least 6 characters', 'error');
            return;
        }

        try {
            const { error } = await supabase.auth.updateUser({
                password: newPassword
            });

            if (error) throw error;

            showNotification('Password updated successfully!', 'success');
            e.target.reset();
        } catch (error) {
            console.error('Error updating password:', error);
            showNotification('Error updating password', 'error');
        }
    }

    async updatePreferences(e) {
        e.preventDefault();

        const formData = new FormData(e.target);
        const cuisines = formData.getAll('cuisine');
        const dietary = formData.getAll('dietary');

        try {
            // Delete existing preferences
            await Promise.all([
                supabase.from('user_cuisine_preferences').delete().eq('user_id', this.currentUser.id),
                supabase.from('user_dietary_preferences').delete().eq('user_id', this.currentUser.id)
            ]);

            // Insert new preferences
            if (cuisines.length > 0) {
                await supabase.from('user_cuisine_preferences')
                    .insert(cuisines.map(cuisine => ({ user_id: this.currentUser.id, cuisine })));
            }

            if (dietary.length > 0) {
                await supabase.from('user_dietary_preferences')
                    .insert(dietary.map(pref => ({ user_id: this.currentUser.id, preference: pref })));
            }

            showNotification('Preferences updated successfully!', 'success');
        } catch (error) {
            console.error('Error updating preferences:', error);
            showNotification('Error updating preferences', 'error');
        }
    }

    async updateAllergies(e) {
        e.preventDefault();
        showNotification('Allergies saved!', 'success');
    }

    async addIngredient() {
        const dropdown = document.getElementById('ingredients-dropdown');
        if (!dropdown) return;

        const ingredient = dropdown.value.trim();
        if (!ingredient) {
            showNotification('Please select an ingredient', 'warning');
            return;
        }

        if (this.availableIngredients.includes(ingredient)) {
            showNotification('Ingredient already added', 'warning');
            dropdown.value = '';
            return;
        }

        try {
            // Get ingredient from our loaded data
            const ingredientData = this.allIngredients.find(i => i.name === ingredient);
            if (!ingredientData) {
                showNotification('Ingredient not found', 'error');
                return;
            }

            // Add to user's available ingredients
            const { error: addError } = await supabase
                .from('available_ingredients')
                .insert({
                    user_id: this.currentUser.id,
                    ingredient_id: ingredientData.id
                });

            if (addError) throw addError;

            this.availableIngredients.push(ingredient);
            this.renderAvailableIngredients();
            dropdown.value = '';
            showNotification('Ingredient added!', 'success');
        } catch (error) {
            console.error('Error adding ingredient:', error);
            showNotification('Error adding ingredient', 'error');
        }
    }

    async removeIngredient(ingredient) {
        try {
            // First get the ingredient ID
            const { data: ingredientData, error: ingredientError } = await supabase
                .from('ingredients')
                .select('id')
                .eq('name', ingredient)
                .single();

            if (ingredientError) throw ingredientError;

            // Then delete the available ingredient record
            const { error } = await supabase
                .from('available_ingredients')
                .delete()
                .eq('user_id', this.currentUser.id)
                .eq('ingredient_id', ingredientData.id);

            if (error) throw error;

            this.availableIngredients = this.availableIngredients.filter(i => i !== ingredient);
            this.renderAvailableIngredients();
            showNotification('Ingredient removed', 'info');
        } catch (error) {
            console.error('Error removing ingredient:', error);
            showNotification('Error removing ingredient', 'error');
        }
    }

    async updateIngredients(e) {
        e.preventDefault();
        showNotification('Ingredients saved!', 'success');
    }

    // Allergies methods
    populateAllergiesDropdown() {
        const dropdown = document.getElementById('allergies-dropdown');
        if (!dropdown) return;

        let optionsHTML = '<option value="">Select an allergen...</option>';
        
        // Add common allergens
        this.commonAllergens.forEach(allergen => {
            const isAlreadyAdded = this.userAllergies.includes(allergen);
            if (!isAlreadyAdded) {
                optionsHTML += `<option value="${allergen}">${allergen}</option>`;
            }
        });

        dropdown.innerHTML = optionsHTML;
    }

    renderUserAllergies() {
        const container = document.getElementById('user-allergies');
        if (!container) return;

        if (!this.userAllergies || this.userAllergies.length === 0) {
            container.innerHTML = '<p class="no-items">No allergies added yet</p>';
            return;
        }

        container.innerHTML = this.userAllergies.map(allergy => `
            <div class="ingredient-tag">
                ${allergy}
                <span class="remove" onclick="accountPage.removeAllergy('${allergy}')">&times;</span>
            </div>
        `).join('');
    }

    async addAllergy() {
        const dropdown = document.getElementById('allergies-dropdown');
        const allergy = dropdown.value;

        if (!allergy || this.userAllergies.includes(allergy)) {
            showNotification('Allergy already added or invalid selection', 'info');
            return;
        }

        try {
            // Add to database
            const { error } = await supabase
                .from('allergies')
                .upsert({
                    user_id: this.currentUser.id,
                    allergen: allergy
                });

            if (error) throw error;

            // Update local state
            this.userAllergies.push(allergy);
            this.renderUserAllergies();
            this.populateAllergiesDropdown();
            dropdown.value = '';
            showNotification('Allergy added!', 'success');
        } catch (error) {
            console.error('Error adding allergy:', error);
            showNotification('Error adding allergy', 'error');
        }
    }

    async removeAllergy(allergy) {
        try {
            const { error } = await supabase
                .from('allergies')
                .delete()
                .eq('user_id', this.currentUser.id)
                .eq('allergen', allergy);

            if (error) throw error;

            this.userAllergies = this.userAllergies.filter(a => a !== allergy);
            this.renderUserAllergies();
            this.populateAllergiesDropdown();
            showNotification('Allergy removed', 'info');
        } catch (error) {
            console.error('Error removing allergy:', error);
            showNotification('Error removing allergy', 'error');
        }
    }

    async retakeQuestionnaire() {
        if (confirm('This will reset your preferences and redirect you to the questionnaire. Continue?')) {
            try {
                await supabase
                    .from('questionnaire_responses')
                    .delete()
                    .eq('user_id', this.currentUser.id);

                window.location.href = 'questionnaire.html';
            } catch (error) {
                console.error('Error resetting questionnaire:', error);
                showNotification('Error resetting preferences', 'error');
            }
        }
    }

    async exportUserData() {
        try {
            const userData = {
                profile: this.userProfile,
                ingredients: this.availableIngredients,
                exportDate: new Date().toISOString()
            };

            const blob = new Blob([JSON.stringify(userData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'meal-mate-data.json';
            a.click();
            URL.revokeObjectURL(url);

            showNotification('Data exported successfully!', 'success');
        } catch (error) {
            console.error('Error exporting data:', error);
            showNotification('Error exporting data', 'error');
        }
    }


}

let accountPage;

document.addEventListener('DOMContentLoaded', () => {
    accountPage = new AccountPage();
});

// Global functions for HTML
window.removeIngredient = (ingredient) => accountPage?.removeIngredient(ingredient);