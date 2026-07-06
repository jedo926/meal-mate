class FavoritesPage {
    constructor() {
        this.currentUser = null;
        this.favorites = [];
        this.filteredFavorites = [];
        this.filters = {
            cuisine: '',
            sort: 'date_added',
            search: ''
        };
        this.init();
    }

    async init() {
        await this.checkAuth();
        if (!this.currentUser) {
            this.showAuthRequired();
            return;
        }

        this.bindEvents();
        await Promise.all([
            this.loadFavorites(),
            this.loadUserAvailableIngredients()
        ]);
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
                    <p>Please sign in to view your favorite recipes.</p>
                    <button onclick="showAuthModal()" class="primary-btn">Sign In</button>
                </div>
            `;
        }
    }

    bindEvents() {
        const cuisineFilter = document.getElementById('favorites-cuisine');
        const sortFilter = document.getElementById('favorites-sort');
        const searchInput = document.getElementById('favorites-search');

        if (cuisineFilter) {
            cuisineFilter.addEventListener('change', this.handleFilterChange.bind(this));
        }

        if (sortFilter) {
            sortFilter.addEventListener('change', this.handleFilterChange.bind(this));
        }

        if (searchInput) {
            searchInput.addEventListener('input', this.handleSearch.bind(this));
        }

        supabase.auth.onAuthStateChange(async (event, session) => {
            this.currentUser = session?.user || null;
            if (event === 'SIGNED_IN') {
                await this.loadFavorites();
            } else if (event === 'SIGNED_OUT') {
                this.showAuthRequired();
            }
        });
    }

    async loadFavorites() {
        if (!this.currentUser) return;

        try {
            this.showLoading();

            const { data, error } = await supabase
                .from('favorites')
                .select(`
                    id,
                    created_at,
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
                .order('created_at', { ascending: false });

            if (error) throw error;

            this.favorites = data.map(fav => ({
                ...fav.recipes,
                favorited_at: fav.created_at,
                favorite_id: fav.id
            }));

            this.applyFilters();
            this.updateStats();
        } catch (error) {
            console.error('Error loading favorites:', error);
            this.showError('Failed to load favorites');
        }
    }

    async loadUserAvailableIngredients() {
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

    checkRecipeAvailableIngredients(recipe) {
        if (!this.userAvailableIngredients || !this.userAvailableIngredients.length) return [];

        // For favorites, we don't have ingredient details, so we'll return empty for now
        // This could be enhanced later if ingredient data is added to favorites
        return [];
    }

    showLoading() {
        const container = document.getElementById('favorites-grid');
        if (container) {
            container.innerHTML = '<div class="loading">Loading your favorites...</div>';
        }
    }

    showError(message) {
        const container = document.getElementById('favorites-grid');
        if (container) {
            container.innerHTML = `
                <div class="error-state">
                    <h3>Error</h3>
                    <p>${message}</p>
                    <button onclick="favoritesPage.loadFavorites()" class="primary-btn">Try Again</button>
                </div>
            `;
        }
    }

    handleFilterChange() {
        this.filters.cuisine = document.getElementById('favorites-cuisine')?.value || '';
        this.filters.sort = document.getElementById('favorites-sort')?.value || 'date_added';
        this.applyFilters();
    }

    handleSearch() {
        this.filters.search = document.getElementById('favorites-search')?.value || '';
        this.applyFilters();
    }

    applyFilters() {
        let filtered = [...this.favorites];

        // Apply cuisine filter
        if (this.filters.cuisine) {
            filtered = filtered.filter(recipe => recipe.cuisine === this.filters.cuisine);
        }

        // Apply search filter
        if (this.filters.search) {
            const searchTerm = this.filters.search.toLowerCase();
            filtered = filtered.filter(recipe =>
                recipe.title.toLowerCase().includes(searchTerm) ||
                recipe.description?.toLowerCase().includes(searchTerm) ||
                recipe.cuisine.toLowerCase().includes(searchTerm)
            );
        }

        // Apply sorting
        filtered.sort((a, b) => {
            switch (this.filters.sort) {
                case 'date_added':
                    return new Date(b.favorited_at) - new Date(a.favorited_at);
                case 'name':
                    return a.title.localeCompare(b.title);
                case 'cuisine':
                    return a.cuisine.localeCompare(b.cuisine);
                case 'cook_time':
                    return a.total_time - b.total_time;
                default:
                    return 0;
            }
        });

        this.filteredFavorites = filtered;
        this.renderFavorites();
    }

    renderFavorites() {
        const container = document.getElementById('favorites-grid');
        const emptyState = document.getElementById('empty-favorites');

        if (!container) return;

        if (this.filteredFavorites.length === 0) {
            container.style.display = 'none';
            if (emptyState) {
                emptyState.style.display = 'block';
                
                if (this.favorites.length > 0) {
                    // Has favorites but filtered out
                    emptyState.innerHTML = `
                        <h3>No recipes match your filters</h3>
                        <p>Try adjusting your search or filters.</p>
                        <button onclick="favoritesPage.clearFilters()" class="primary-btn">Clear Filters</button>
                    `;
                }
            }
            return;
        }

        container.style.display = 'grid';
        if (emptyState) {
            emptyState.style.display = 'none';
        }

        container.innerHTML = this.filteredFavorites
            .map(recipe => this.createRecipeCard(recipe))
            .join('');
    }

    createRecipeCard(recipe) {
        let dietaryTags = [];
        
        if (Array.isArray(recipe.dietary_info)) {
            dietaryTags = recipe.dietary_info;
        } else if (recipe.dietary_info && typeof recipe.dietary_info === 'object') {
            // If it's an object, convert to array of keys where value is truthy
            dietaryTags = Object.keys(recipe.dietary_info).filter(key => recipe.dietary_info[key]);
        } else if (recipe.dietary_info && typeof recipe.dietary_info === 'string') {
            try {
                const parsed = JSON.parse(recipe.dietary_info);
                if (Array.isArray(parsed)) {
                    dietaryTags = parsed;
                } else if (typeof parsed === 'object') {
                    dietaryTags = Object.keys(parsed).filter(key => parsed[key]);
                } else {
                    dietaryTags = [];
                }
            } catch (e) {
                console.warn('Failed to parse dietary_info for recipe', recipe.id, ':', e);
                dietaryTags = [];
            }
        }

        // Check for available ingredients
        const availableIngredients = this.checkRecipeAvailableIngredients(recipe);
        const hasAvailableIngredients = availableIngredients.length > 0;

        return `
            <div class="recipe-card ${hasAvailableIngredients ? 'has-available-ingredients' : ''}" onclick="viewRecipe(${recipe.id})">
                ${hasAvailableIngredients ? `<div class="available-ingredients-info">
                    <span class="info-icon">✅</span>
                    <span class="info-text">Available: ${availableIngredients.join(', ')}</span>
                </div>` : ''}
                <div class="recipe-card-content">
                    <div class="favorite-badge">❤️ Favorited</div>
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
                    <div class="favorite-date">
                        Saved on ${formatDate(recipe.favorited_at)}
                    </div>
                    <div class="recipe-actions">
                        <button class="btn danger-btn" onclick="event.stopPropagation(); removeFavorite(${recipe.favorite_id})">
                            💔 Remove
                        </button>
                        <button class="btn primary-btn" onclick="event.stopPropagation(); addToMealPlan(${recipe.id})">
                            📅 Plan
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    updateStats() {
        const totalFavoritesEl = document.getElementById('total-favorites');
        const cuisinesCountEl = document.getElementById('cuisines-count');

        if (totalFavoritesEl) {
            totalFavoritesEl.textContent = this.favorites.length;
        }

        if (cuisinesCountEl) {
            const uniqueCuisines = new Set(this.favorites.map(recipe => recipe.cuisine));
            cuisinesCountEl.textContent = uniqueCuisines.size;
        }
    }

    clearFilters() {
        this.filters = {
            cuisine: '',
            sort: 'date_added',
            search: ''
        };

        document.getElementById('favorites-cuisine').value = '';
        document.getElementById('favorites-sort').value = 'date_added';
        document.getElementById('favorites-search').value = '';

        this.applyFilters();
    }

    async viewRecipe(recipeId) {
        if (this.currentUser) {
            try {
                await supabase
                    .from('recipe_interactions')
                    .insert({
                        user_id: this.currentUser.id,
                        recipe_id: recipeId,
                        interaction_type: 'view'
                    });
            } catch (error) {
                console.error('Error tracking view:', error);
            }
        }

        window.location.href = `recipe.html?id=${recipeId}`;
    }

    async removeFavorite(favoriteId) {
        if (!confirm('Are you sure you want to remove this recipe from your favorites?')) {
            return;
        }

        try {
            const { error } = await supabase
                .from('favorites')
                .delete()
                .eq('id', favoriteId);

            if (error) throw error;

            showNotification('Recipe removed from favorites', 'info');
            await this.loadFavorites();
        } catch (error) {
            console.error('Error removing favorite:', error);
            showNotification('Error removing favorite', 'error');
        }
    }



    async addToMealPlan(recipeId, recipeData = null) {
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
        const today = new Date();
        const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
        const dateString = nextWeek.toISOString().split('T')[0];

        try {
            const { error } = await supabase
                .from('meal_plans')
                .insert({
                    user_id: this.currentUser.id,
                    recipe_id: recipeId,
                    planned_date: dateString,
                    meal_type: 'dinner',
                    servings: 1
                });

            if (error && error.code === '23505') {
                showNotification('Recipe already in your meal plan', 'warning');
                return;
            }

            if (error) throw error;

            await supabase
                .from('recipe_interactions')
                .insert({
                    user_id: this.currentUser.id,
                    recipe_id: recipeId,
                    interaction_type: 'plan'
                });

            showNotification('Added to meal plan!', 'success');
        } catch (error) {
            console.error('Error adding to meal plan:', error);
            showNotification('Error adding to meal plan', 'error');
        }
    }
}

let favoritesPage;

document.addEventListener('DOMContentLoaded', () => {
    favoritesPage = new FavoritesPage();
});

// Global functions for HTML
window.viewRecipe = (recipeId) => favoritesPage?.viewRecipe(recipeId);
window.removeFavorite = (favoriteId) => favoritesPage?.removeFavorite(favoriteId);
window.addToMealPlan = (recipeId, recipeData = null) => {
    if (favoritesPage) {
        favoritesPage.addToMealPlan(recipeId, recipeData);
    }
};