class CuisinePage {
    constructor() {
        this.currentPage = 1;
        this.pageSize = 12;
        this.totalResults = 0;
        this.userAllergies = [];
        this.currentFilters = {
            cuisine: '',
            dietary: '',
            difficulty: '',
            maxTime: null,
            sort: 'popularity',
            search: ''
        };
        
        this.init();
    }

    async init() {
        this.bindEvents();
        this.loadFiltersFromURL();
        await this.loadUserAllergies();
        await this.loadRecipes();
    }

    bindEvents() {
        const cuisineFilter = document.getElementById('cuisine-filter');
        const dietaryFilter = document.getElementById('dietary-filter');
        const difficultyFilter = document.getElementById('difficulty-filter');
        const timeFilter = document.getElementById('time-filter');
        const sortFilter = document.getElementById('sort-filter');
        const searchInput = document.getElementById('recipe-search');
        const searchBtn = document.getElementById('search-btn');
        const clearFiltersBtn = document.getElementById('clear-filters');

        if (cuisineFilter) {
            cuisineFilter.addEventListener('change', this.handleFilterChange.bind(this));
        }

        if (dietaryFilter) {
            dietaryFilter.addEventListener('change', this.handleFilterChange.bind(this));
        }

        if (difficultyFilter) {
            difficultyFilter.addEventListener('change', this.handleFilterChange.bind(this));
        }

        if (timeFilter) {
            timeFilter.addEventListener('change', this.handleFilterChange.bind(this));
        }

        if (sortFilter) {
            sortFilter.addEventListener('change', this.handleFilterChange.bind(this));
        }

        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.handleSearch();
                }
            });
        }

        if (searchBtn) {
            searchBtn.addEventListener('click', this.handleSearch.bind(this));
        }

        if (clearFiltersBtn) {
            clearFiltersBtn.addEventListener('click', this.clearFilters.bind(this));
        }

        supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
                this.loadRecipes();
            }
        });
    }

    loadFiltersFromURL() {
        const urlParams = new URLSearchParams(window.location.search);
        
        Object.keys(this.currentFilters).forEach(key => {
            const value = urlParams.get(key);
            if (value !== null) {
                this.currentFilters[key] = value;
                
                const filterElement = document.getElementById(`${key}-filter`) || 
                                     document.getElementById('recipe-search');
                if (filterElement) {
                    filterElement.value = value;
                }
            }
        });
        
        const page = urlParams.get('page');
        if (page) {
            this.currentPage = parseInt(page);
        }
    }

    updateURL() {
        const params = new URLSearchParams();
        
        Object.entries(this.currentFilters).forEach(([key, value]) => {
            if (value && value !== '') {
                params.set(key, value);
            }
        });
        
        if (this.currentPage > 1) {
            params.set('page', this.currentPage.toString());
        }
        
        const newURL = params.toString() ? 
            `${window.location.pathname}?${params.toString()}` : 
            window.location.pathname;
        
        window.history.replaceState({}, '', newURL);
    }

    async handleFilterChange() {
        this.currentFilters = {
            cuisine: document.getElementById('cuisine-filter')?.value || '',
            dietary: document.getElementById('dietary-filter')?.value || '',
            difficulty: document.getElementById('difficulty-filter')?.value || '',
            maxTime: document.getElementById('time-filter')?.value || null,
            sort: document.getElementById('sort-filter')?.value || 'popularity',
            search: document.getElementById('recipe-search')?.value || ''
        };
        
        this.currentPage = 1;
        this.updateURL();
        await this.loadRecipes();
    }

    async handleSearch() {
        this.currentFilters.search = document.getElementById('recipe-search')?.value || '';
        this.currentPage = 1;
        this.updateURL();
        await this.loadRecipes();
    }
    
    // Method for global search functionality
    async performGlobalSearch(query) {
        this.currentFilters.search = query;
        this.currentPage = 1;
        
        // Update the search input field
        const searchInput = document.getElementById('recipe-search');
        if (searchInput) {
            searchInput.value = query;
        }
        
        this.updateURL();
        await this.loadRecipes();
    }

    clearFilters() {
        this.currentFilters = {
            cuisine: '',
            dietary: '',
            difficulty: '',
            maxTime: null,
            sort: 'popularity',
            search: ''
        };
        
        document.getElementById('cuisine-filter').value = '';
        document.getElementById('dietary-filter').value = '';
        document.getElementById('difficulty-filter').value = '';
        document.getElementById('time-filter').value = '';
        document.getElementById('sort-filter').value = 'popularity';
        document.getElementById('recipe-search').value = '';
        
        this.currentPage = 1;
        this.updateURL();
        this.loadRecipes();
    }

    async loadRecipes() {
        try {
            this.showLoading();
            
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
                    dietary_info,
                    recipe_ingredients (
                        ingredients:ingredient_id (
                            name
                        )
                    )
                `, { count: 'exact' });

            if (this.currentFilters.search) {
                query = query.or(`title.ilike.%${this.currentFilters.search}%,description.ilike.%${this.currentFilters.search}%`);
            }

            if (this.currentFilters.cuisine) {
                query = query.eq('cuisine', this.currentFilters.cuisine);
            }

            if (this.currentFilters.difficulty) {
                query = query.eq('difficulty', this.currentFilters.difficulty);
            }

            if (this.currentFilters.maxTime) {
                query = query.lte('total_time', parseInt(this.currentFilters.maxTime));
            }

            if (this.currentFilters.dietary) {
                // Use the @> operator to check if the JSON object contains the key with value true
                query = query.filter('dietary_info', 'cs', JSON.stringify({[this.currentFilters.dietary]: true}));
            }

            const sortColumn = this.currentFilters.sort === 'popularity' ? 'popularity_score' 
                             : this.currentFilters.sort === 'rating' ? 'rating'
                             : this.currentFilters.sort === 'time' ? 'total_time'
                             : 'title';
            
            const ascending = this.currentFilters.sort === 'time' || this.currentFilters.sort === 'name';
            query = query.order(sortColumn, { ascending });

            const start = (this.currentPage - 1) * this.pageSize;
            const end = start + this.pageSize - 1;
            query = query.range(start, end);

            const { data, error, count } = await query;

            if (error) throw error;

            this.totalResults = count || 0;
            this.renderRecipes(data || []);
            this.renderPagination();
            this.updateResultsInfo();
        } catch (error) {
            console.error('Error loading recipes:', error);
            this.showError('Error loading recipes. Please try again.');
        }
    }

    showLoading() {
        const container = document.getElementById('cuisine-recipes');
        if (container) {
            container.innerHTML = '<div class="loading">Loading recipes...</div>';
        }
        
        const resultsInfo = document.getElementById('results-count');
        if (resultsInfo) {
            resultsInfo.textContent = 'Loading...';
        }
    }

    showError(message) {
        const container = document.getElementById('cuisine-recipes');
        if (container) {
            container.innerHTML = `
                <div class="error-state">
                    <h3>Oops!</h3>
                    <p>${message}</p>
                    <button onclick="window.location.reload()" class="primary-btn">Try Again</button>
                </div>
            `;
        }
    }

    async loadUserAllergies() {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                this.userAllergies = [];
                this.userAvailableIngredients = [];
                return;
            }

            const { data, error } = await supabase
                .from('allergies')
                .select('allergen')
                .eq('user_id', user.id);

            if (error) throw error;
            this.userAllergies = data?.map(a => a.allergen) || [];

            // Load available ingredients
            const { data: availableData, error: availableError } = await supabase
                .from('available_ingredients')
                .select('ingredients(name)')
                .eq('user_id', user.id);

            if (availableError) throw availableError;
            this.userAvailableIngredients = availableData?.map(ai => ai.ingredients.name) || [];
        } catch (error) {
            console.error('Error loading user allergies:', error);
            this.userAllergies = [];
            this.userAvailableIngredients = [];
        }
    }

    checkRecipeAllergens(recipe) {
        if (!this.userAllergies.length || !recipe.recipe_ingredients) return [];

        const recipeIngredients = recipe.recipe_ingredients
            .map(ri => ri.ingredients.name.toLowerCase()) || [];
        const detectedAllergens = [];

        // Check each user allergy against ingredients
        this.userAllergies.forEach(allergy => {
            const allergyLower = allergy.toLowerCase();
            
            // Direct ingredient match
            if (recipeIngredients.some(ingredient => 
                ingredient.includes(allergyLower) || allergyLower.includes(ingredient)
            )) {
                detectedAllergens.push(allergy);
                return;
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
            if (mappings.some(mapping => 
                recipeIngredients.some(ingredient => ingredient.includes(mapping))
            )) {
                if (!detectedAllergens.includes(allergy)) {
                    detectedAllergens.push(allergy);
                }
            }
        });

        return detectedAllergens;
    }

    checkRecipeAvailableIngredients(recipe) {
        if (!this.userAvailableIngredients.length || !recipe.recipe_ingredients) return [];

        const recipeIngredients = recipe.recipe_ingredients
            .map(ri => ri.ingredients.name.toLowerCase()) || [];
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

    renderRecipes(recipes) {
        const container = document.getElementById('cuisine-recipes');
        if (!container) return;

        if (recipes.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No recipes found</h3>
                    <p>Try adjusting your filters or search terms.</p>
                    <button onclick="cuisinePage.clearFilters()" class="primary-btn">Clear Filters</button>
                </div>
            `;
            return;
        }

        container.innerHTML = recipes.map(recipe => this.createRecipeCard(recipe)).join('');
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

        // Check for allergens
        const allergens = this.checkRecipeAllergens(recipe);
        const hasAllergens = allergens.length > 0;

        // Check for available ingredients
        const availableIngredients = this.checkRecipeAvailableIngredients(recipe);
        const hasAvailableIngredients = availableIngredients.length > 0;

        return `
            <div class="recipe-card ${hasAllergens ? 'has-allergens' : ''} ${hasAvailableIngredients ? 'has-available-ingredients' : ''}" onclick="viewRecipe(${recipe.id})">
                ${hasAllergens ? `<div class="allergen-warning">
                    <span class="warning-icon">⚠️</span>
                    <span class="warning-text">Contains: ${allergens.join(', ')}</span>
                </div>` : ''}
                ${hasAvailableIngredients ? `<div class="available-ingredients-info">
                    <span class="info-icon">✅</span>
                    <span class="info-text">Available: ${availableIngredients.join(', ')}</span>
                </div>` : ''}
                <div class="recipe-card-content">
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
                    ${recipe.recipe_ingredients && recipe.recipe_ingredients.length > 0 ? `
                        <div class="recipe-ingredients">
                            <h4>Ingredients:</h4>
                            <div class="ingredients-list">
                                ${recipe.recipe_ingredients.slice(0, 3).map(ing => {
                                    const isAllergen = this.isIngredientAllergen ? this.isIngredientAllergen(ing.ingredients.name) : false;
                                    const isAvailable = this.isIngredientAvailable ? this.isIngredientAvailable(ing.ingredients.name) : false;
                                    const classes = [
                                        'ingredient-item',
                                        isAllergen ? 'allergen-ingredient' : '',
                                        isAvailable ? 'available-ingredient' : ''
                                    ].filter(c => c).join(' ');
                                    
                                    return `<span class="${classes}">${ing.quantity ? ing.quantity + ' ' : ''}${ing.ingredients.name}</span>`;
                                }).join('')}
                                ${recipe.recipe_ingredients.length > 3 ? `<span class="more-ingredients">+${recipe.recipe_ingredients.length - 3} more</span>` : ''}
                            </div>
                        </div>
                    ` : ''}
                    <div class="recipe-actions">
                        <button class="btn secondary-btn" onclick="event.stopPropagation(); toggleFavorite(${recipe.id})">
                            ❤️ Save
                        </button>
                        <button class="btn primary-btn" onclick="event.stopPropagation(); addToMealPlan(${recipe.id})">
                            📅 Plan
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    renderPagination() {
        const container = document.getElementById('pagination');
        if (!container) return;

        const totalPages = Math.ceil(this.totalResults / this.pageSize);
        if (totalPages <= 1) {
            container.innerHTML = '';
            return;
        }

        let paginationHTML = '';

        if (this.currentPage > 1) {
            paginationHTML += `
                <button onclick="cuisinePage.goToPage(1)">First</button>
                <button onclick="cuisinePage.goToPage(${this.currentPage - 1})">Previous</button>
            `;
        }

        const startPage = Math.max(1, this.currentPage - 2);
        const endPage = Math.min(totalPages, this.currentPage + 2);

        for (let page = startPage; page <= endPage; page++) {
            const isActive = page === this.currentPage ? 'active' : '';
            paginationHTML += `
                <button class="${isActive}" onclick="cuisinePage.goToPage(${page})">${page}</button>
            `;
        }

        if (this.currentPage < totalPages) {
            paginationHTML += `
                <button onclick="cuisinePage.goToPage(${this.currentPage + 1})">Next</button>
                <button onclick="cuisinePage.goToPage(${totalPages})">Last</button>
            `;
        }

        container.innerHTML = paginationHTML;
    }

    updateResultsInfo() {
        const resultsCount = document.getElementById('results-count');
        if (!resultsCount) return;

        if (this.totalResults === 0) {
            resultsCount.textContent = 'No recipes found';
        } else {
            const start = (this.currentPage - 1) * this.pageSize + 1;
            const end = Math.min(this.currentPage * this.pageSize, this.totalResults);
            resultsCount.textContent = `Showing ${start}-${end} of ${this.totalResults} recipes`;
        }
    }

    async goToPage(page) {
        if (page === this.currentPage) return; // Don't reload same page
        
        // Add loading animation to pagination
        const paginationContainer = document.getElementById('pagination');
        if (paginationContainer) {
            paginationContainer.classList.add('pagination-loading');
        }
        
        // Add flashy loading effect to recipe grid
        const recipeGrid = document.getElementById('cuisine-recipes');
        if (recipeGrid) {
            recipeGrid.style.opacity = '0.5';
            recipeGrid.style.transform = 'scale(0.98)';
            recipeGrid.style.transition = 'all 0.3s ease';
        }
        
        this.currentPage = page;
        this.updateURL();
        
        // Smooth scroll to top with a bit of delay for visual effect
        setTimeout(() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 150);
        
        try {
            await this.loadRecipes();
            
            // Remove loading states with smooth transition
            if (paginationContainer) {
                setTimeout(() => {
                    paginationContainer.classList.remove('pagination-loading');
                }, 300);
            }
            
            if (recipeGrid) {
                setTimeout(() => {
                    recipeGrid.style.opacity = '1';
                    recipeGrid.style.transform = 'scale(1)';
                }, 200);
            }
            
            // Add a brief flash effect to show new content loaded
            this.showPageChangeEffect();
            
        } catch (error) {
            // Remove loading states on error
            if (paginationContainer) {
                paginationContainer.classList.remove('pagination-loading');
            }
            if (recipeGrid) {
                recipeGrid.style.opacity = '1';
                recipeGrid.style.transform = 'scale(1)';
            }
            throw error;
        }
    }
    
    showPageChangeEffect() {
        const recipeGrid = document.getElementById('cuisine-recipes');
        if (recipeGrid) {
            // Add a subtle flash effect
            recipeGrid.style.background = 'linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1))';
            recipeGrid.style.borderRadius = '12px';
            recipeGrid.style.transition = 'background 0.5s ease';
            
            setTimeout(() => {
                recipeGrid.style.background = '';
            }, 500);
        }
        
        // Add sparkle effect to active pagination button
        const activeBtn = document.querySelector('.pagination button.active');
        if (activeBtn) {
            activeBtn.style.animation = 'pulse 0.6s ease, sparkle 0.6s ease';
            setTimeout(() => {
                activeBtn.style.animation = 'pulse 2s infinite';
            }, 600);
        }
    }

    async viewRecipe(recipeId) {
        const user = await supabase.auth.getUser();
        if (user.data.user) {
            try {
                await supabase
                    .from('recipe_interactions')
                    .insert({
                        user_id: user.data.user.id,
                        recipe_id: recipeId,
                        interaction_type: 'view'
                    });
            } catch (error) {
                console.error('Error tracking view:', error);
            }
        }
        
        window.location.href = `recipe.html?id=${recipeId}`;
    }

    async toggleFavorite(recipeId) {
        const user = await supabase.auth.getUser();
        if (!user.data.user) {
            showAuthModal();
            return;
        }

        try {
            const { data: existingFavorite } = await supabase
                .from('favorites')
                .select('id')
                .eq('user_id', user.data.user.id)
                .eq('recipe_id', recipeId)
                .single();

            if (existingFavorite) {
                await supabase
                    .from('favorites')
                    .delete()
                    .eq('id', existingFavorite.id);
                
                showNotification('Removed from favorites', 'info');
            } else {
                await supabase
                    .from('favorites')
                    .insert({
                        user_id: user.data.user.id,
                        recipe_id: recipeId
                    });
                
                showNotification('Added to favorites!', 'success');
            }

            await supabase
                .from('recipe_interactions')
                .insert({
                    user_id: user.data.user.id,
                    recipe_id: recipeId,
                    interaction_type: existingFavorite ? 'unfavorite' : 'favorite'
                });
        } catch (error) {
            console.error('Error toggling favorite:', error);
            showNotification('Error updating favorites', 'error');
        }
    }



    async addToMealPlan(recipeId, recipeData = null) {
        const user = await supabase.auth.getUser();
        if (!user.data.user) {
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
        if (typeof showMealPlanModal === 'function') {
            showMealPlanModal(recipe.id, recipe.title);
        } else {
            // Fallback to old behavior
            this.addToMealPlanLegacy(recipeId);
        }
    }

    async addToMealPlanLegacy(recipeId) {
        const user = await supabase.auth.getUser();
        if (!user.data.user) {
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
                    user_id: user.data.user.id,
                    recipe_id: recipeId,
                    planned_date: dateString,
                    meal_type: 'dinner',
                    servings: 1
                });

            await supabase
                .from('recipe_interactions')
                .insert({
                    user_id: user.data.user.id,
                    recipe_id: recipeId,
                    interaction_type: 'plan'
                });

            showNotification('Added to meal plan!', 'success');
        } catch (error) {
            console.error('Error adding to meal plan:', error);
            if (error.code === '23505') {
                showNotification('Recipe already in your meal plan', 'warning');
            } else {
                showNotification('Error adding to meal plan', 'error');
            }
        }
    }
}

let cuisinePage;

document.addEventListener('DOMContentLoaded', () => {
    cuisinePage = new CuisinePage();
    // Make it globally accessible
    window.cuisinePage = cuisinePage;
});

// Global functions for HTML
window.viewRecipe = (recipeId) => cuisinePage?.viewRecipe(recipeId);
window.toggleFavorite = (recipeId) => cuisinePage?.toggleFavorite(recipeId);
window.addToMealPlan = (recipeId, recipeData = null) => {
    if (cuisinePage) {
        cuisinePage.addToMealPlan(recipeId, recipeData);
    }
};