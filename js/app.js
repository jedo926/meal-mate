class MealMateApp {
    constructor() {
        this.currentUser = null;
        this.recommendations = [];
        this.popularRecipes = [];
        this.recentRecipes = [];
        this.init();
    }

    async init() {
        await this.checkAuthAndLoadData();
        this.bindEvents();
    }

    async checkAuthAndLoadData() {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            this.currentUser = user;
            
            if (this.currentUser) {
                await this.loadDashboard();
            } else {
                await this.loadGuestDashboard();
            }
        } catch (error) {
            console.error('Error checking auth:', error);
            await this.loadGuestDashboard();
        }
    }

    bindEvents() {
        supabase.auth.onAuthStateChange(async (event, session) => {
            this.currentUser = session?.user || null;
            
            if (event === 'SIGNED_IN') {
                await this.loadDashboard();
            } else if (event === 'SIGNED_OUT') {
                await this.loadGuestDashboard();
            }
        });
    }

    async loadDashboard() {
        if (!this.currentUser) return;

        try {
            await Promise.all([
                this.loadUserPreferences(),
                this.loadUserAvailableIngredients(),
                this.loadRecommendations(),
                this.loadPopularRecipes(),
                this.loadRecentlyViewed()
            ]);

            this.renderDashboard();
        } catch (error) {
            console.error('Error loading dashboard:', error);
            showNotification('Error loading dashboard', 'error');
        }
    }

    async loadGuestDashboard() {
        try {
            await Promise.all([
                this.loadPopularRecipes(),
                this.loadTrendingRecipes()
            ]);

            this.renderGuestDashboard();
        } catch (error) {
            console.error('Error loading guest dashboard:', error);
        }
    }

    async loadRecommendations() {
        if (!this.currentUser) return;

        try {
            // Load a larger set of recipes to choose from
            const { data: recipesData, error: recipesError } = await supabase
                .from('recipes')
                .select(`
                    id, 
                    title, 
                    description, 
                    cuisine, 
                    difficulty, 
                    total_time, 
                    servings, 
                    rating, 
                    rating_count,
                    calories_per_serving,
                    dietary_info
                `)
                .limit(50); // Load more recipes to choose from
            
            if (recipesError) throw recipesError;
            
            // Load ingredients for each recipe
            const recipesWithIngredients = await Promise.all(
                recipesData.map(async (recipe) => {
                    try {
                        const { data: ingredients, error: ingError } = await supabase
                            .from('recipe_ingredients')
                            .select(`
                                quantity,
                                ingredients (
                                    name
                                )
                            `)
                            .eq('recipe_id', recipe.id);
                        
                        if (!ingError && ingredients) {
                            recipe.ingredients = ingredients.map(ing => ({
                                name: ing.ingredients.name,
                                quantity: ing.quantity
                            }));
                        } else {
                            recipe.ingredients = [];
                        }
                        
                        return recipe;
                    } catch (ingError) {
                        console.error('Error loading ingredients for recipe:', recipe.id, ingError);
                        recipe.ingredients = [];
                        return recipe;
                    }
                })
            );
            
            // Calculate scores for each recipe
            const scoredRecipes = recipesWithIngredients.map(recipe => ({
                ...recipe,
                match_score: this.calculateRecipeScore(recipe)
            }));
            
            // Sort by score (highest first) and take top 12
            this.recommendations = scoredRecipes
                .sort((a, b) => b.match_score - a.match_score)
                .slice(0, 12);
                
        } catch (fallbackError) {
            console.error('Fallback error:', fallbackError);
            // Fallback to popular recipes if scoring fails
            try {
                const { data: popularData, error: popularError } = await supabase
                    .from('recipes')
                    .select(`
                        id, 
                        title, 
                        description, 
                        cuisine, 
                        difficulty, 
                        total_time, 
                        servings, 
                        rating, 
                        rating_count,
                        calories_per_serving,
                        dietary_info
                    `)
                    .order('rating', { ascending: false })
                    .limit(12);
                
                if (popularError) throw popularError;
                
                // Load ingredients for fallback recipes
                const fallbackRecipes = await Promise.all(
                    popularData.map(async (recipe) => {
                        try {
                            const { data: ingredients, error: ingError } = await supabase
                                .from('recipe_ingredients')
                                .select(`
                                    quantity,
                                    ingredients (
                                        name
                                    )
                                `)
                                .eq('recipe_id', recipe.id);
                            
                            if (!ingError && ingredients) {
                                recipe.ingredients = ingredients.map(ing => ({
                                    name: ing.ingredients.name,
                                    quantity: ing.quantity
                                }));
                            } else {
                                recipe.ingredients = [];
                            }
                            
                            return recipe;
                        } catch (ingError) {
                            console.error('Error loading ingredients for recipe:', recipe.id, ingError);
                            recipe.ingredients = [];
                            return recipe;
                        }
                    })
                );
                
                this.recommendations = fallbackRecipes;
            } catch (error) {
                console.error('Fallback error:', error);
                this.recommendations = [];
            }
        }
    }

    async loadPopularRecipes() {
        try {
            const { data, error } = await supabase
                .from('recipes')
                .select(`
                    id,
                    title,
                    description,
                    cuisine,
                    difficulty,
                    total_time,
                    servings,
                    rating,
                    rating_count,
                    calories_per_serving,
                    dietary_info
                `)
                .order('popularity_score', { ascending: false })
                .limit(12);

            if (error) throw error;
            
            this.popularRecipes = data || [];
        } catch (error) {
            console.error('Error loading popular recipes:', error);
            this.popularRecipes = [];
        }
    }

    async loadTrendingRecipes() {
        try {
            const { data, error } = await supabase
                .from('recipes')
                .select(`
                    id,
                    title,
                    description,
                    cuisine,
                    difficulty,
                    total_time,
                    servings,
                    rating,
                    rating_count,
                    calories_per_serving,
                    dietary_info
                `)
                .order('rating', { ascending: false })
                .limit(12);

            if (error) throw error;
            
            this.trendingRecipes = data || [];
        } catch (error) {
            console.error('Error loading trending recipes:', error);
        }
    }

    async loadRecentlyViewed() {
        if (!this.currentUser) return;

        try {
            const { data, error } = await supabase
                .from('recipe_interactions')
                .select(`
                    recipe_id,
                    recipes (
                        id,
                        title,
                        description,
                        cuisine,
                        difficulty,
                        total_time,
                        servings,
                        rating,
                        rating_count,
                        calories_per_serving,
                        dietary_info
                    )
                `)
                .eq('user_id', this.currentUser.id)
                .eq('interaction_type', 'view')
                .order('created_at', { ascending: false })
                .limit(50); // Increased limit to ensure we get enough unique recipes

            if (error) throw error;
            
            // Deduplicate recipes by recipe ID, keeping only the most recent interaction
            const uniqueRecipes = new Map();
            data?.forEach(item => {
                if (item.recipes && !uniqueRecipes.has(item.recipes.id)) {
                    uniqueRecipes.set(item.recipes.id, item.recipes);
                }
            });
            
            // Convert to array and limit to 12
            this.recentRecipes = Array.from(uniqueRecipes.values()).slice(0, 12);
        } catch (error) {
            console.error('Error loading recent recipes:', error);
            this.recentRecipes = [];
        }
    }

    async loadUserAvailableIngredients() {
        if (!this.currentUser) return;

        try {
            const { data, error } = await supabase
                .from('available_ingredients')
                .select('ingredients(name)')
                .eq('user_id', this.currentUser.id);

            if (error) throw error;
            this.userAvailableIngredients = data?.map(ai => ai.ingredients.name) || [];
        } catch (error) {
            console.error('Error loading user available ingredients:', error);
            this.userAvailableIngredients = [];
        }
    }

    async loadUserPreferences() {
        try {
            const { data, error } = await supabase
                .from('questionnaire_responses')
                .select(`
                    cuisine_preferences,
                    dietary_preferences,
                    cooking_experience,
                    max_cooking_time,
                    allergies,
                    available_ingredients
                `)
                .eq('user_id', this.currentUser.id)
                .single();

            if (error) throw error;
            
            this.userPreferences = {
                cuisinePreferences: data?.cuisine_preferences || [],
                dietaryPreferences: data?.dietary_preferences || [],
                cookingExperience: data?.cooking_experience || 'beginner',
                maxCookingTime: data?.max_cooking_time || 60,
                allergies: data?.allergies || [],
                availableIngredients: data?.available_ingredients || []
            };
        } catch (error) {
            console.error('Error loading user preferences:', error);
            this.userPreferences = {
                cuisinePreferences: [],
                dietaryPreferences: [],
                cookingExperience: 'beginner',
                maxCookingTime: 60,
                allergies: [],
                availableIngredients: []
            };
        }
    }

    calculateRecipeScore(recipe) {
        let score = 0;
        
        // Base score from rating (0-5 points)
        if (recipe.rating) {
            score += recipe.rating;
        }
        
        // Cuisine preference bonus (0-3 points)
        if (this.userPreferences?.cuisinePreferences?.includes(recipe.cuisine)) {
            score += 3;
        }
        
        // Cooking experience match (0-2 points)
        if (this.userPreferences?.cookingExperience) {
            const difficultyMap = {
                'beginner': ['easy', 'beginner'],
                'intermediate': ['easy', 'medium', 'beginner', 'intermediate'],
                'advanced': ['easy', 'medium', 'hard', 'beginner', 'intermediate', 'advanced']
            };
            
            const allowedDifficulties = difficultyMap[this.userPreferences.cookingExperience] || [];
            if (allowedDifficulties.includes(recipe.difficulty?.toLowerCase())) {
                score += 2;
            }
        }
        
        // Cooking time preference (0-2 points)
        if (this.userPreferences?.maxCookingTime && recipe.total_time) {
            if (recipe.total_time <= this.userPreferences.maxCookingTime) {
                score += 2;
            } else if (recipe.total_time <= this.userPreferences.maxCookingTime * 1.5) {
                score += 1;
            }
        }
        
        // Available ingredients bonus (0-5 points)
        if (recipe.ingredients && this.userAvailableIngredients) {
            const availableCount = recipe.ingredients.filter(ing => 
                this.isIngredientAvailable(ing.name)
            ).length;
            
            if (availableCount > 0) {
                const availabilityRatio = availableCount / recipe.ingredients.length;
                score += Math.round(availabilityRatio * 5);
            }
        }
        
        // Dietary preferences match (0-3 points)
        if (this.userPreferences?.dietaryPreferences && recipe.dietary_info) {
            const dietaryInfo = typeof recipe.dietary_info === 'string' 
                ? JSON.parse(recipe.dietary_info) 
                : recipe.dietary_info;
            
            this.userPreferences.dietaryPreferences.forEach(pref => {
                if (dietaryInfo[pref]) {
                    score += 1;
                }
            });
        }
        
        // Allergy penalty (-5 points if contains allergens)
        if (recipe.ingredients && this.userAllergies) {
            const hasAllergens = recipe.ingredients.some(ing => 
                this.isIngredientAllergen(ing.name)
            );
            if (hasAllergens) {
                score -= 5;
            }
        }
        
        // Normalize score to 0-100 scale
        // Maximum possible score is 20 (5 + 3 + 2 + 2 + 5 + 3)
        const maxPossibleScore = 20;
        const normalizedScore = Math.max(0, Math.min(100, (score / maxPossibleScore) * 100));
        
        return Math.round(normalizedScore); // Return as integer percentage
    }

    checkRecipeAvailableIngredients(recipe) {
        if (!this.userAvailableIngredients || !this.userAvailableIngredients.length || !recipe.ingredients) return [];

        const recipeIngredients = recipe.ingredients.map(ing => ing.name.toLowerCase()) || [];
        const detectedAvailableIngredients = [];

        // Check each user available ingredient against recipe ingredients
        this.userAvailableIngredients.forEach(availableIngredient => {
            const availableLower = availableIngredient.toLowerCase();
            
            // Direct ingredient match
            if (recipeIngredients.some(ingredient => 
                ingredient.includes(availableLower) || availableLower.includes(ingredient)
            )) {
                detectedAvailableIngredients.push(availableIngredient);
                return;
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
            if (mappings.some(mapping => 
                recipeIngredients.some(ingredient => ingredient.includes(mapping))
            )) {
                if (!detectedAvailableIngredients.includes(availableIngredient)) {
                    detectedAvailableIngredients.push(availableIngredient);
                }
            }
        });

        return detectedAvailableIngredients;
    }

    isIngredientAllergen(ingredientName) {
        if (!this.userAllergies || !this.userAllergies.length) return false;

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

    renderDashboard() {
        this.renderRecommendedRecipes();
        this.renderPopularRecipes();
        this.renderRecentRecipes();
    }

    renderGuestDashboard() {
        this.renderTrendingRecipes();
        this.renderPopularRecipes();
        this.hideRecentSection();
    }

    renderRecommendedRecipes() {
        const container = document.getElementById('recommended-recipes');
        if (!container) return;

        if (this.recommendations.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>Complete your preferences to get personalized recommendations!</p>
                    <button onclick="showQuestionnaireModal()" class="primary-btn">
                        Set Preferences
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = this.recommendations
            .map(recipe => this.createRecipeCard(recipe))
            .join('');
    }

    renderTrendingRecipes() {
        const container = document.getElementById('recommended-recipes');
        if (!container) return;

        const sectionHeader = document.querySelector('.section-header h2');
        if (sectionHeader) {
            sectionHeader.textContent = 'Trending Recipes';
            const sectionDescription = sectionHeader.nextElementSibling;
            if (sectionDescription) {
                sectionDescription.textContent = 'Popular recipes everyone is loving';
            }
        }

        container.innerHTML = this.trendingRecipes
            .map(recipe => this.createRecipeCard(recipe))
            .join('');
    }

    renderPopularRecipes() {
        const container = document.getElementById('popular-recipes');
        if (!container) return;

        container.innerHTML = this.popularRecipes
            .map(recipe => this.createRecipeCard(recipe))
            .join('');
    }

    renderRecentRecipes() {
        const container = document.getElementById('recent-recipes');
        if (!container) return;

        if (this.recentRecipes.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>Start exploring recipes to see your recently viewed dishes here!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.recentRecipes
            .map(recipe => this.createRecipeCard(recipe))
            .join('');
    }

    hideRecentSection() {
        const recentSection = document.getElementById('recent-recipes')?.parentElement?.parentElement;
        if (recentSection) {
            recentSection.style.display = 'none';
        }
    }

    createRecipeCard(recipe) {
        let dietaryTags = [];
        
        if (Array.isArray(recipe.dietary_info)) {
            dietaryTags = recipe.dietary_info;
        } else if (recipe.dietary_info && typeof recipe.dietary_info === 'object') {
            dietaryTags = Object.keys(recipe.dietary_info).filter(key => recipe.dietary_info[key]);
        } else if (recipe.dietary_info && typeof recipe.dietary_info === 'string') {
            try {
                const parsed = JSON.parse(recipe.dietary_info);
                dietaryTags = Array.isArray(parsed) ? parsed : Object.keys(parsed).filter(key => parsed[key]);
            } catch (e) {
                console.warn('Failed to parse dietary_info for recipe', recipe.id, ':', e);
                dietaryTags = [];
            }
        }

        const matchScore = recipe.match_score 
            ? `<div class="match-score">Match: ${recipe.match_score}%</div>`
            : '';

        // Check for available ingredients
        const availableIngredients = this.checkRecipeAvailableIngredients(recipe);
        const hasAvailableIngredients = availableIngredients.length > 0;

        return `
            <div class="recipe-card ${hasAvailableIngredients ? 'has-available-ingredients' : ''}" onclick="viewRecipe(${recipe.id || recipe.recipe_id})">
                ${hasAvailableIngredients ? `<div class="available-ingredients-info">
                    <span class="info-icon">✅</span>
                    <span class="info-text">Available: ${availableIngredients.join(', ')}</span>
                </div>` : ''}
                <div class="recipe-card-content">
                    ${matchScore}
                    <h3>${recipe.title}</h3>
                    <p class="recipe-description">${recipe.description || ''}</p>
                    <div class="recipe-meta">
                        <span class="cuisine-tag">${recipe.cuisine}</span>
                        <span class="difficulty">${recipe.difficulty}</span>
                        <span class="time">${formatCookTime(recipe.total_time)}</span>
                    </div>
                    <div class="recipe-stats">
                        <span class="rating">⭐ ${recipe.rating?.toFixed(1) || 'N/A'}</span>
                        <span class="servings">${recipe.servings} servings</span>
                        <span class="calories">${recipe.calories_per_serving} cal</span>
                    </div>
                    <div class="recipe-tags">
                        ${Array.isArray(dietaryTags) ? dietaryTags.map(tag => `<span class="tag">${tag}</span>`).join('') : ''}
                    </div>
                    ${recipe.ingredients && recipe.ingredients.length > 0 ? `
                        <div class="recipe-ingredients">
                            <h4>Ingredients:</h4>
                            <div class="ingredients-list">
                                ${recipe.ingredients.slice(0, 3).map(ing => {
                                    const isAllergen = this.isIngredientAllergen ? this.isIngredientAllergen(ing.name) : false;
                                    const isAvailable = this.isIngredientAvailable ? this.isIngredientAvailable(ing.name) : false;
                                    const classes = [
                                        'ingredient-item',
                                        isAllergen ? 'allergen-ingredient' : '',
                                        isAvailable ? 'available-ingredient' : ''
                                    ].filter(c => c).join(' ');
                                    
                                    return `<span class="${classes}">${ing.quantity} ${ing.name}</span>`;
                                }).join('')}
                                ${recipe.ingredients.length > 3 ? `<span class="more-ingredients">+${recipe.ingredients.length - 3} more</span>` : ''}
                            </div>
                        </div>
                    ` : ''}
                    <div class="recipe-actions">
                        <button class="btn secondary-btn" onclick="event.stopPropagation(); toggleFavorite(${recipe.id || recipe.recipe_id})">
                            ❤️ Save
                        </button>
                        <button class="btn primary-btn" onclick="event.stopPropagation(); addToMealPlan(${recipe.id || recipe.recipe_id})">
                            📅 Plan
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    async viewRecipe(recipeId) {
        if (this.currentUser) {
            await this.trackInteraction(recipeId, 'view');
        }
        
        window.location.href = `recipe.html?id=${recipeId}`;
    }

    async toggleFavorite(recipeId) {
        if (!this.currentUser) {
            showAuthModal();
            return;
        }

        try {
            const { data: existingFavorite } = await supabase
                .from('favorites')
                .select('id')
                .eq('user_id', this.currentUser.id)
                .eq('recipe_id', recipeId)
                .single();

            if (existingFavorite) {
                await supabase
                    .from('favorites')
                    .delete()
                    .eq('id', existingFavorite.id);
                
                await this.trackInteraction(recipeId, 'unfavorite');
                showNotification('Removed from favorites', 'info');
            } else {
                await supabase
                    .from('favorites')
                    .insert({
                        user_id: this.currentUser.id,
                        recipe_id: recipeId
                    });
                
                await this.trackInteraction(recipeId, 'favorite');
                showNotification('Added to favorites!', 'success');
            }
        } catch (error) {
            console.error('Error toggling favorite:', error);
            showNotification('Error updating favorites', 'error');
        }
    }



    async addToMealPlan(recipeId, recipeData = null) {
        if (!this.currentUser) {
            showAuthModal();
            return;
        }

        // If recipeData is provided, use it; otherwise fetch from database
        let recipe = recipeData;
        if (!recipe) {
            try {
                const { data, error } = await supabase
                    .from('recipes')
                    .select('id, title, description, cuisine')
                    .eq('id', recipeId)
                    .single();
                
                if (error) throw error;
                recipe = data;
            } catch (error) {
                console.error('Error fetching recipe data:', error);
                showNotification('Error loading recipe data', 'error');
                return;
            }
        }

        // Open the meal plan modal
        if (window.openMealPlanModal) {
            window.openMealPlanModal(recipe);
        } else {
            // Fallback to old behavior
            this.addToMealPlanLegacy(recipeId);
        }
    }

    async addToMealPlanLegacy(recipeId) {
        if (!this.currentUser) {
            showAuthModal();
            return;
        }

        const today = new Date();
        const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
        const dateString = nextWeek.toISOString().split('T')[0];

        try {
            await supabase
                .from('meal_plans')
                .insert({
                    user_id: this.currentUser.id,
                    recipe_id: recipeId,
                    planned_date: dateString,
                    meal_type: 'dinner',
                    servings: 1
                });

            await this.trackInteraction(recipeId, 'plan');
            showNotification('Added to meal plan!', 'success');
        } catch (error) {
            console.error('Error adding to meal plan:', error);
            if (error.code === '23505') { // Unique constraint violation
                showNotification('Recipe already in your meal plan', 'warning');
            } else {
                showNotification('Error adding to meal plan', 'error');
            }
        }
    }

    async trackInteraction(recipeId, interactionType) {
        if (!this.currentUser) return;

        try {
            await supabase
                .from('recipe_interactions')
                .insert({
                    user_id: this.currentUser.id,
                    recipe_id: recipeId,
                    interaction_type: interactionType
                });
        } catch (error) {
            console.error('Error tracking interaction:', error);
        }
    }
}

// Recipe search functionality
class RecipeSearch {
    constructor() {
        this.searchTerm = '';
        this.filters = {
            cuisine: '',
            dietary: '',
            difficulty: '',
            maxTime: null,
            sort: 'popularity'
        };
        this.currentPage = 1;
        this.pageSize = 12;
        this.totalResults = 0;
    }

    async search(searchTerm = '', filters = {}) {
        this.searchTerm = searchTerm;
        this.filters = { ...this.filters, ...filters };
        this.currentPage = 1;

        try {
            let query = supabase
                .from('recipes')
                .select(`
                    id,
                    title,
                    description,
                    cuisine,
                    difficulty,
                    total_time,
                    servings,
                    rating,
                    rating_count,
                    calories_per_serving,
                    dietary_info
                `, { count: 'exact' });

            if (this.searchTerm) {
                query = query.or(`title.ilike.%${this.searchTerm}%,description.ilike.%${this.searchTerm}%`);
            }

            if (this.filters.cuisine) {
                query = query.eq('cuisine', this.filters.cuisine);
            }

            if (this.filters.difficulty) {
                query = query.eq('difficulty', this.filters.difficulty);
            }

            if (this.filters.maxTime) {
                query = query.lte('total_time', parseInt(this.filters.maxTime));
            }

            if (this.filters.dietary && this.filters.dietary !== '') {
                query = query.contains('dietary_info', [this.filters.dietary]);
            }

            const sortColumn = this.filters.sort === 'popularity' ? 'popularity_score' 
                             : this.filters.sort === 'rating' ? 'rating'
                             : this.filters.sort === 'time' ? 'total_time'
                             : 'title';
            
            const ascending = this.filters.sort === 'time' || this.filters.sort === 'name';
            
            query = query.order(sortColumn, { ascending });

            const start = (this.currentPage - 1) * this.pageSize;
            const end = start + this.pageSize - 1;
            
            query = query.range(start, end);

            const { data, error, count } = await query;

            if (error) throw error;

            this.totalResults = count || 0;
            return data || [];
        } catch (error) {
            console.error('Search error:', error);
            return [];
        }
    }

    async loadPage(page) {
        this.currentPage = page;
        return this.search(this.searchTerm, this.filters);
    }

    getTotalPages() {
        return Math.ceil(this.totalResults / this.pageSize);
    }
}

// Initialize the app
let app;
let recipeSearch;

document.addEventListener('DOMContentLoaded', () => {
    app = new MealMateApp();
    recipeSearch = new RecipeSearch();
});

// Global functions for use in HTML
window.viewRecipe = (recipeId) => app?.viewRecipe(recipeId);
window.toggleFavorite = (recipeId) => app?.toggleFavorite(recipeId);
window.addToMealPlan = (recipeId, recipeData = null) => {
    if (app) {
        app.addToMealPlan(recipeId, recipeData);
    }
};
window.loadDashboard = () => app?.loadDashboard();