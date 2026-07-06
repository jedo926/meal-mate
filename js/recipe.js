class RecipeDetailPage {
    constructor() {
        this.recipeId = null;
        this.recipe = null;
        this.currentUser = null;
        this.userAllergies = [];
        this.isFavorited = false;
        this.init();
        this.setupEnhancedInteractions();
    }

    async init() {
        this.recipeId = this.getRecipeIdFromURL();
        if (!this.recipeId) {
            this.showError('Recipe not found');
            return;
        }

        await this.checkAuth();
        await this.loadUserAllergies();
        await this.loadRecipe();
    }

    getRecipeIdFromURL() {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('id');
    }

    async checkAuth() {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            this.currentUser = user;
        } catch (error) {
            console.error('Auth check error:', error);
        }
    }

    async loadUserAllergies() {
        try {
            if (!this.currentUser) {
                this.userAllergies = [];
                this.userAvailableIngredients = [];
                return;
            }

            const { data, error } = await supabase
                .from('allergies')
                .select('allergen')
                .eq('user_id', this.currentUser.id);

            if (error) throw error;
            this.userAllergies = data?.map(a => a.allergen) || [];

            // Load available ingredients
            const { data: availableData, error: availableError } = await supabase
                .from('available_ingredients')
                .select('ingredients(name)')
                .eq('user_id', this.currentUser.id);

            if (availableError) throw availableError;
            this.userAvailableIngredients = availableData?.map(ai => ai.ingredients.name) || [];
        } catch (error) {
            console.error('Error loading user allergies:', error);
            this.userAllergies = [];
            this.userAvailableIngredients = [];
        }
    }

    isIngredientAllergen(ingredientName) {
        if (!this.userAllergies.length) return false;

        const ingredientLower = ingredientName.toLowerCase();
        
        return this.userAllergies.some(allergy => {
            const allergyLower = allergy.toLowerCase();
            
            // Direct ingredient match
            if (ingredientLower.includes(allergyLower) || allergyLower.includes(ingredientLower)) {
                return true;
            }
            
            // Common allergen mappings
            const allergenMappings = {
                'milk': ['milk', 'dairy', 'cheese', 'butter', 'cream', 'yogurt'],
                'eggs': ['egg', 'eggs'],
                'wheat': ['wheat', 'flour', 'bread'],
                'tree nuts': ['almond', 'walnut', 'pecan', 'cashew', 'hazelnut', 'pistachio'],
                'peanuts': ['peanut'],
                'shellfish': ['shrimp', 'crab', 'lobster', 'scallop'],
                'fish': ['salmon', 'tuna', 'cod', 'fish'],
                'soybeans': ['soy', 'tofu', 'tempeh'],
                'sesame': ['sesame', 'tahini']
            };

            const mappings = allergenMappings[allergyLower] || [allergyLower];
            return mappings.some(mapping => ingredientLower.includes(mapping));
        });
    }

    isIngredientAvailable(ingredientName) {
        if (!this.userAvailableIngredients || !this.userAvailableIngredients.length) return false;

        const ingredientLower = ingredientName.toLowerCase();
        
        return this.userAvailableIngredients.some(availableIngredient => {
            const availableLower = availableIngredient.toLowerCase();
            
            // Direct ingredient match
            if (ingredientLower.includes(availableLower) || availableLower.includes(ingredientLower)) {
                return true;
            }
            
            // Common ingredient mappings for better matching
            const ingredientMappings = {
                'salt': ['salt', 'sea salt', 'kosher salt', 'table salt'],
                'black pepper': ['black pepper', 'pepper', 'ground pepper'],
                'olive oil': ['olive oil', 'extra virgin olive oil', 'evoo'],
                'garlic': ['garlic', 'garlic cloves', 'minced garlic'],
                'onion': ['onion', 'yellow onion', 'white onion', 'red onion'],
                'eggs': ['egg', 'eggs', 'large eggs'],
                'flour': ['flour', 'all-purpose flour', 'plain flour'],
                'rice': ['rice', 'white rice', 'brown rice', 'jasmine rice'],
                'pasta': ['pasta', 'spaghetti', 'penne', 'linguine'],
                'cheese': ['cheese', 'cheddar', 'mozzarella', 'parmesan']
            };

            const mappings = ingredientMappings[availableLower] || [availableLower];
            return mappings.some(mapping => ingredientLower.includes(mapping));
        });
    }

    async loadRecipe() {
        try {
            this.showLoading();

            const { data: recipe, error } = await supabase
                .from('recipes')
                .select(`
                    *,
                    recipe_nutrition:recipe_nutrition!left (
                        calories,
                        protein,
                        carbs,
                        fat,
                        fiber,
                        sugar,
                        sodium
                    ),
                    recipe_ingredients:recipe_ingredients!left (
                        quantity,
                        optional,
                        ingredients:ingredients!left (
                            id,
                            name,
                            category
                        )
                    )
                `)
                .eq('id', this.recipeId)
                .single();

            if (error) {
                console.error('Supabase error:', error);
                throw error;
            }
            if (!recipe) throw new Error('Recipe not found');

            this.recipe = recipe;

            if (this.currentUser) {
                await this.checkIfFavorited();
                await this.trackView();
            }

            this.renderRecipe();
        } catch (error) {
            console.error('Error loading recipe:', error);
            this.showError('Failed to load recipe. Please try again.');
        }
    }

    async checkIfFavorited() {
        if (!this.currentUser) return;

        try {
            const { data, error } = await supabase
                .from('favorites')
                .select('id')
                .eq('user_id', this.currentUser.id)
                .eq('recipe_id', this.recipeId)
                .maybeSingle();

            if (error) {
                console.error('Error checking favorite status:', error);
                this.isFavorited = false;
                return;
            }

            this.isFavorited = !!data;
        } catch (error) {
            console.error('Error checking favorite status:', error);
            this.isFavorited = false;
        }
    }

    async trackView() {
        if (!this.currentUser) return;

        try {
            await supabase
                .from('recipe_interactions')
                .insert({
                    user_id: this.currentUser.id,
                    recipe_id: this.recipeId,
                    interaction_type: 'view'
                });
        } catch (error) {
            console.error('Error tracking view:', error);
        }
    }

    showLoading() {
        const container = document.getElementById('recipe-detail');
        if (container) {
            container.innerHTML = '<div class="loading">Loading recipe...</div>';
        }
    }

    showError(message) {
        const container = document.getElementById('recipe-detail');
        if (container) {
            container.innerHTML = `
                <div class="error-state">
                    <h2>Oops!</h2>
                    <p>${message}</p>
                    <a href="cuisines.html" class="primary-btn">Browse Recipes</a>
                </div>
            `;
        }
    }

    renderRecipe() {
        const container = document.getElementById('recipe-detail');
        if (!container || !this.recipe) return;

        let instructions = [];
        
        if (Array.isArray(this.recipe.instructions)) {
            instructions = this.recipe.instructions;
        } else if (this.recipe.instructions) {
            try {
                if (typeof this.recipe.instructions === 'string') {
                    instructions = JSON.parse(this.recipe.instructions);
                } else if (typeof this.recipe.instructions === 'object') {
                    instructions = this.recipe.instructions;
                } else {
                    instructions = [];
                }
            } catch (e) {
                console.warn('Failed to parse instructions for recipe', this.recipe.id, ':', e);
                // If JSON parsing fails, treat it as a single instruction string
                instructions = [{ instruction: this.recipe.instructions }];
            }
        }
        
        console.log('Instructions data:', instructions);
        console.log('Recipe data:', this.recipe);

        let dietaryInfo = [];
        
        if (Array.isArray(this.recipe.dietary_info)) {
            dietaryInfo = this.recipe.dietary_info;
        } else if (this.recipe.dietary_info && typeof this.recipe.dietary_info === 'object') {
            dietaryInfo = Object.keys(this.recipe.dietary_info).filter(key => this.recipe.dietary_info[key]);
        } else if (this.recipe.dietary_info && typeof this.recipe.dietary_info === 'string') {
            try {
                const parsed = JSON.parse(this.recipe.dietary_info);
                dietaryInfo = Array.isArray(parsed) ? parsed : Object.keys(parsed).filter(key => parsed[key]);
            } catch (e) {
                console.warn('Failed to parse dietary_info for recipe', this.recipe.id, ':', e);
                dietaryInfo = [];
            }
        }

        container.innerHTML = `
            <div class="recipe-header">
                <h1 class="recipe-title">${this.recipe.title}</h1>
                <p class="recipe-description">${this.recipe.description || ''}</p>
                
                <div class="recipe-meta-bar">
                    <div class="meta-item">
                        <span class="meta-value">${this.recipe.prep_time || 0}</span>
                        <span class="meta-label">Prep Time</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-value">${this.recipe.cook_time || 0}</span>
                        <span class="meta-label">Cook Time</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-value">${formatCookTime(this.recipe.total_time)}</span>
                        <span class="meta-label">Total Time</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-value">${this.recipe.servings}</span>
                        <span class="meta-label">Servings</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-value">${this.recipe.difficulty}</span>
                        <span class="meta-label">Difficulty</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-value">⭐ ${this.recipe.rating?.toFixed(1) || 'N/A'}</span>
                        <span class="meta-label">(${this.recipe.rating_count || 0} reviews)</span>
                    </div>
                </div>

                <div class="recipe-tags">
                    <span class="tag cuisine-tag">${this.recipe.cuisine}</span>
                    ${Array.isArray(dietaryInfo) ? dietaryInfo.map(tag => `<span class="tag">${tag}</span>`).join('') : ''}
                </div>

                <div class="recipe-actions-bar">
                    ${this.currentUser ? `
                        <button id="favorite-btn" class="btn ${this.isFavorited ? 'success-btn' : 'secondary-btn'}" 
                                onclick="recipeDetail.toggleFavorite()">
                            ${this.isFavorited ? '❤️ Favorited' : '🤍 Add to Favorites'}
                        </button>
                        <button class="btn primary-btn" onclick="recipeDetail.addToMealPlan()">
                            📅 Add to Meal Plan
                        </button>
                        <button class="btn secondary-btn" onclick="recipeDetail.addToShoppingList()">
                            🛒 Add to Shopping List
                        </button>
                    ` : `
                        <button class="btn secondary-btn" onclick="showAuthModal()">
                            Sign in to save recipes
                        </button>
                    `}
                </div>
            </div>

            <div class="recipe-content">
                <div class="ingredients-section">
                    <h3>Ingredients</h3>
                    <ul class="ingredients-list-detail">
                        ${this.recipe.recipe_ingredients && this.recipe.recipe_ingredients.length > 0 ? 
                            this.recipe.recipe_ingredients.map(item => {
                                const isAllergen = this.isIngredientAllergen(item.ingredients.name);
                                const isAvailable = this.isIngredientAvailable(item.ingredients.name);
                                const classes = [
                                    item.optional ? 'optional-ingredient' : '',
                                    isAllergen ? 'allergen-ingredient' : '',
                                    isAvailable ? 'available-ingredient' : ''
                                ].filter(c => c).join(' ');
                                
                                return `
                                    <li ${classes ? `class="${classes}"` : ''}>
                                        <span class="ingredient-quantity">${item.quantity}</span>
                                        <span class="ingredient-name">
                                            ${item.ingredients.name}
                                            ${isAllergen ? '<span class="allergen-indicator">⚠️</span>' : ''}
                                            ${isAvailable ? '<span class="available-indicator">✅</span>' : ''}
                                        </span>
                                        ${item.optional ? '<span class="optional-label">(optional)</span>' : ''}
                                        ${isAllergen ? '<span class="allergen-label">Contains allergen</span>' : ''}
                                        ${isAvailable ? '<span class="available-label">Available</span>' : ''}
                                    </li>
                                `;
                            }).join('') 
                            : '<li class="no-ingredients">Ingredients not available. Please check back later.</li>'
                        }
                    </ul>
                </div>

                <div class="instructions-section">
                    <h3>Instructions</h3>
                    ${Array.isArray(instructions) && instructions.length > 0 ? 
                        instructions.map((instruction, index) => {
                            const stepNumber = index + 1;
                            const digits = stepNumber.toString().length;
                            return `
                                <div class="instruction-step">
                                    <div class="step-number" data-digits="${digits}">${stepNumber}</div>
                                    <p>${instruction.instruction || instruction}</p>
                                </div>
                            `;
                        }).join('') 
                        : '<p class="no-instructions">Instructions not available. Please check back later.</p>'
                    }
                </div>
            </div>

            ${this.recipe.recipe_nutrition ? this.renderNutritionInfo() : ''}

            <div class="recipe-actions-bar">
                <button class="btn secondary-btn" onclick="window.history.back()">← Back</button>
                <button class="btn secondary-btn" onclick="window.print()">🖨️ Print Recipe</button>
                <button class="btn secondary-btn" onclick="recipeDetail.shareRecipe()">📤 Share</button>
            </div>
        `;
    }

    renderNutritionInfo() {
        const nutrition = this.recipe.recipe_nutrition;
        if (!nutrition) return '';

        return `
            <div class="nutrition-info">
                <h3>Nutrition Information (per serving)</h3>
                <div class="nutrition-grid">
                    <div class="nutrition-item">
                        <strong>${nutrition.calories || 0}</strong>
                        <span>Calories</span>
                    </div>
                    <div class="nutrition-item">
                        <strong>${nutrition.protein || 0}g</strong>
                        <span>Protein</span>
                    </div>
                    <div class="nutrition-item">
                        <strong>${nutrition.carbs || 0}g</strong>
                        <span>Carbs</span>
                    </div>
                    <div class="nutrition-item">
                        <strong>${nutrition.fat || 0}g</strong>
                        <span>Fat</span>
                    </div>
                    <div class="nutrition-item">
                        <strong>${nutrition.fiber || 0}g</strong>
                        <span>Fiber</span>
                    </div>
                    <div class="nutrition-item">
                        <strong>${nutrition.sodium || 0}mg</strong>
                        <span>Sodium</span>
                    </div>
                </div>
            </div>
        `;
    }

    async toggleFavorite() {
        if (!this.currentUser) {
            showAuthModal();
            return;
        }

        const favoriteBtn = document.getElementById('favorite-btn');
        if (!favoriteBtn) return;

        try {
            if (this.isFavorited) {
                const { error } = await supabase
                    .from('favorites')
                    .delete()
                    .eq('user_id', this.currentUser.id)
                    .eq('recipe_id', this.recipeId);

                if (error) throw error;

                this.isFavorited = false;
                favoriteBtn.textContent = '🤍 Add to Favorites';
                favoriteBtn.className = 'btn secondary-btn';
                showNotification('Removed from favorites', 'info');

                await this.trackInteraction('unfavorite');
            } else {
                const { error } = await supabase
                    .from('favorites')
                    .insert({
                        user_id: this.currentUser.id,
                        recipe_id: this.recipeId
                    });

                if (error) throw error;

                this.isFavorited = true;
                favoriteBtn.textContent = '❤️ Favorited';
                favoriteBtn.className = 'btn success-btn';
                showNotification('Added to favorites!', 'success');

                await this.trackInteraction('favorite');
            }
        } catch (error) {
            console.error('Error toggling favorite:', error);
            showNotification('Error updating favorites', 'error');
        }
    }

    async addToMealPlan() {
        if (!this.currentUser) {
            showAuthModal();
            return;
        }

        // Show the meal plan modal instead of directly adding
        showMealPlanModal(this.recipeId, this.recipe.title);
    }

    async addToShoppingList() {
        if (!this.currentUser) {
            showAuthModal();
            return;
        }

        try {
            if (!this.recipe.recipe_ingredients || this.recipe.recipe_ingredients.length === 0) {
                showNotification('No ingredients available for this recipe', 'warning');
                return;
            }

            const ingredients = this.recipe.recipe_ingredients
                .filter(item => !item.optional)
                .map(item => ({
                    name: item.ingredients.name,
                    quantity: item.quantity,
                    category: item.ingredients.category
                }));

            if (ingredients.length === 0) {
                showNotification('No required ingredients found', 'warning');
                return;
            }

            const ingredientList = ingredients
                .map(item => `• ${item.quantity} ${item.name}`)
                .join('\n');

            const text = `Shopping List for ${this.recipe.title}:\n\n${ingredientList}`;
            
            if (navigator.clipboard) {
                await navigator.clipboard.writeText(text);
                showNotification('Shopping list copied to clipboard!', 'success');
            } else {
                this.showShoppingListModal(ingredients);
            }
        } catch (error) {
            console.error('Error creating shopping list:', error);
            showNotification('Error creating shopping list', 'error');
        }
    }

    showShoppingListModal(ingredients) {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <span class="close" onclick="this.closest('.modal').remove()">&times;</span>
                <h2>Shopping List</h2>
                <h3>${this.recipe.title}</h3>
                <div class="shopping-list">
                    ${ingredients.map(item => `
                        <div class="shopping-item">
                            <span class="quantity">${item.quantity}</span>
                            <span class="name">${item.name}</span>
                        </div>
                    `).join('')}
                </div>
                <div class="modal-actions">
                    <button class="btn primary-btn" onclick="window.print()">Print List</button>
                    <button class="btn secondary-btn" onclick="this.closest('.modal').remove()">Close</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    shareRecipe() {
        const url = window.location.href;
        const title = this.recipe.title;
        const text = `Check out this recipe: ${title}`;

        if (navigator.share) {
            navigator.share({
                title: title,
                text: text,
                url: url
            });
        } else if (navigator.clipboard) {
            navigator.clipboard.writeText(url);
            showNotification('Recipe link copied to clipboard!', 'success');
        } else {
            const textArea = document.createElement('textarea');
            textArea.value = url;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            showNotification('Recipe link copied!', 'success');
        }
    }

    async trackInteraction(type) {
        if (!this.currentUser) return;

        try {
            await supabase
                .from('recipe_interactions')
                .insert({
                    user_id: this.currentUser.id,
                    recipe_id: this.recipeId,
                    interaction_type: type
                });
        } catch (error) {
            console.error('Error tracking interaction:', error);
        }
    }

    setupEnhancedInteractions() {
        // Add intersection observer for scroll animations
        if (typeof IntersectionObserver !== 'undefined') {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.style.opacity = '1';
                        entry.target.style.transform = 'translateY(0)';
                    }
                });
            }, { threshold: 0.1 });

            // Observe elements when they're rendered
            setTimeout(() => {
                const elements = document.querySelectorAll('.instruction-step, .ingredients-list-detail li');
                elements.forEach(el => {
                    el.style.opacity = '0';
                    el.style.transform = 'translateY(20px)';
                    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
                    observer.observe(el);
                });
            }, 500);
        }

        // Add enhanced button interactions
        setTimeout(() => {
            const buttons = document.querySelectorAll('.recipe-actions-bar .btn');
            buttons.forEach(btn => {
                btn.addEventListener('mouseenter', function() {
                    this.style.transform = 'translateY(-3px) scale(1.05)';
                });
                btn.addEventListener('mouseleave', function() {
                    this.style.transform = 'translateY(0) scale(1)';
                });
            });

            // Add ingredient hover effects
            const ingredients = document.querySelectorAll('.ingredients-list-detail li');
            ingredients.forEach(ingredient => {
                ingredient.addEventListener('mouseenter', function() {
                    this.style.transform = 'translateX(10px) scale(1.02)';
                    this.style.zIndex = '10';
                });
                ingredient.addEventListener('mouseleave', function() {
                    this.style.transform = 'translateX(0) scale(1)';
                    this.style.zIndex = 'auto';
                });
            });

            // Add instruction step counter animation
            const steps = document.querySelectorAll('.instruction-step');
            steps.forEach((step, index) => {
                step.classList.add('animate-in');
                setTimeout(() => {
                    step.classList.remove('animate-in');
                }, index * 100);
            });
        }, 100);

        // Add sparkle effect on tag hover
        setTimeout(() => {
            const tags = document.querySelectorAll('.recipe-tags .tag');
            tags.forEach(tag => {
                tag.addEventListener('mouseenter', function() {
                    this.classList.add('sparkle');
                    setTimeout(() => this.classList.remove('sparkle'), 600);
                });
            });
        }, 100);

        // Add kitchen timer-style animation to cooking time
        setTimeout(() => {
            const cookingTimeElement = document.querySelector('.meta-item .meta-value');
            if (cookingTimeElement && cookingTimeElement.textContent.includes('min')) {
                cookingTimeElement.addEventListener('click', () => {
                    cookingTimeElement.style.animation = 'pulse 1s ease-in-out';
                    setTimeout(() => {
                        cookingTimeElement.style.animation = '';
                    }, 1000);
                });
            }
        }, 100);
    }
}

let recipeDetail;

document.addEventListener('DOMContentLoaded', () => {
    recipeDetail = new RecipeDetailPage();
});