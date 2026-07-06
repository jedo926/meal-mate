class MealPlanner {
    constructor() {
        this.currentWeek = this.getStartOfWeek(new Date());
        this.currentUser = null;
        this.mealPlans = {};
        this.availableRecipes = [];
        this.favoriteRecipes = [];
        this.currentTab = 'favorites';
        this.pendingDrop = null; // For storing recipe info during meal type selection
        this.mealTypeFilter = 'all';
        this.init();
    }

    async init() {
        await this.checkAuth();
        if (!this.currentUser) {
            this.showAuthRequired();
            return;
        }
        
        this.bindEvents();
        await this.loadData();
        this.renderWeek();
        
        // Ensure the current tab is properly rendered
        this.switchTab(this.currentTab);
        
        // Force initial render of available recipes for the recommended tab
        if (this.availableRecipes.length > 0) {
            this.renderSidebarRecipes(this.availableRecipes);
        }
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
        const container = document.querySelector('.meal-planner-grid');
        if (container) {
            container.innerHTML = `
                <div class="auth-required">
                    <h2>Sign in Required</h2>
                    <p>Please sign in to use the meal planner.</p>
                    <button onclick="showAuthModal()" class="primary-btn">Sign In</button>
                </div>
            `;
        }
    }

    bindEvents() {
        const prevWeekBtn = document.getElementById('prev-week');
        const nextWeekBtn = document.getElementById('next-week');
        const clearWeekBtn = document.getElementById('clear-week');
        const generateListBtn = document.getElementById('generate-shopping-list');
        const sidebarSearch = document.getElementById('sidebar-search');
        const favoritesSearch = document.getElementById('favorites-search');
        const tabBtns = document.querySelectorAll('.tab-btn');
        const mealTypeFilter = document.getElementById('meal-type-filter');
        const mealTypeModal = document.getElementById('meal-type-modal');
        const mealTypeBtns = document.querySelectorAll('.meal-type-btn');
        const mealTypeModalClose = mealTypeModal?.querySelector('.close');

        if (prevWeekBtn) {
            prevWeekBtn.addEventListener('click', () => this.changeWeek(-1));
        }

        if (nextWeekBtn) {
            nextWeekBtn.addEventListener('click', () => this.changeWeek(1));
        }

        if (clearWeekBtn) {
            clearWeekBtn.addEventListener('click', () => this.clearWeek());
        }

        if (generateListBtn) {
            generateListBtn.addEventListener('click', () => this.generateShoppingList());
        }

        if (sidebarSearch) {
            sidebarSearch.addEventListener('input', (e) => this.searchRecipes(e.target.value));
        }

        if (favoritesSearch) {
            favoritesSearch.addEventListener('input', (e) => this.searchFavorites(e.target.value));
        }

        // Tab switching
        tabBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const tabName = btn.dataset.tab;
                this.switchTab(tabName);
            });
        });

        // Meal type filter
        if (mealTypeFilter) {
            mealTypeFilter.addEventListener('change', (e) => {
                this.mealTypeFilter = e.target.value;
                this.renderCalendarGrid();
            });
        }

        // Meal type selection modal
        if (mealTypeBtns) {
            mealTypeBtns.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const mealType = btn.dataset.mealType;
                    this.selectMealType(mealType);
                });
            });
        }

        // Close meal type modal
        if (mealTypeModalClose) {
            mealTypeModalClose.addEventListener('click', () => {
                this.closeMealTypeModal();
            });
        }

        if (mealTypeModal) {
            mealTypeModal.addEventListener('click', (e) => {
                if (e.target === mealTypeModal) {
                    this.closeMealTypeModal();
                }
            });
        }

        supabase.auth.onAuthStateChange(async (event, session) => {
            this.currentUser = session?.user || null;
            if (event === 'SIGNED_IN') {
                await this.loadData();
                this.renderWeek();
            } else if (event === 'SIGNED_OUT') {
                this.showAuthRequired();
            }
        });

        // Close modal when clicking outside or on close button
        const modal = document.getElementById('shopping-list-modal');
        const closeBtn = modal?.querySelector('.close');
        
        if (modal && closeBtn) {
            closeBtn.addEventListener('click', () => {
                modal.classList.add('hidden');
                modal.classList.remove('active');
            });
            
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.add('hidden');
                    modal.classList.remove('active');
                }
            });
        }
    }

    async loadData() {
        console.log('Loading meal planner data...');
        try {
            await Promise.all([
                this.loadMealPlans(),
                this.loadAvailableRecipes(),
                this.loadFavoriteRecipes()
            ]);
            console.log('Data loaded successfully:', {
                availableRecipes: this.availableRecipes.length,
                favoriteRecipes: this.favoriteRecipes.length
            });
        } catch (error) {
            console.error('Error loading meal planner data:', error);
        }
    }

    async loadMealPlans() {
        if (!this.currentUser) return;

        try {
            const startDate = new Date(this.currentWeek);
            const endDate = new Date(startDate.getTime() + 6 * 24 * 60 * 60 * 1000);

            const { data, error } = await supabase
                .from('meal_plans')
                .select(`
                    id,
                    planned_date,
                    meal_type,
                    servings,
                    recipes (
                        id,
                        title,
                        cuisine,
                        total_time,
                        difficulty
                    )
                `)
                .eq('user_id', this.currentUser.id)
                .gte('planned_date', startDate.toISOString().split('T')[0])
                .lte('planned_date', endDate.toISOString().split('T')[0]);

            if (error) throw error;

            this.mealPlans = {};
            data.forEach(plan => {
                const dateKey = plan.planned_date;
                if (!this.mealPlans[dateKey]) {
                    this.mealPlans[dateKey] = [];
                }
                this.mealPlans[dateKey].push(plan);
            });
        } catch (error) {
            console.error('Error loading meal plans:', error);
        }
    }

    async loadAvailableRecipes() {
        try {
            const { data, error } = await supabase
                .from('recipes')
                .select('id, title, cuisine, total_time, difficulty, rating')
                .order('rating', { ascending: false })
                .limit(50);

            if (error) throw error;
            this.availableRecipes = data || [];
            
            console.log('Loaded available recipes:', this.availableRecipes.length);
            
            // Render immediately when tab is active
            if (this.currentTab === 'recommended') {
                this.renderSidebarRecipes(this.availableRecipes);
            }
        } catch (error) {
            console.error('Error loading recipes:', error);
            // Show error in recommended tab
            const container = document.getElementById('sidebar-recipes');
            if (container) {
                container.innerHTML = '<div class="loading-recipes">Failed to load recipes. <button onclick="location.reload()">Retry</button></div>';
            }
        }
    }

    async loadFavoriteRecipes() {
        if (!this.currentUser) return;

        try {
            const { data, error } = await supabase
                .from('favorites')
                .select(`
                    id,
                    recipes (
                        id,
                        title,
                        cuisine,
                        total_time,
                        difficulty,
                        rating
                    )
                `)
                .eq('user_id', this.currentUser.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            
            this.favoriteRecipes = data.map(fav => ({
                ...fav.recipes,
                favorite_id: fav.id,
                is_favorite: true
            })) || [];
            
            if (this.currentTab === 'favorites') {
                this.renderFavoriteRecipes(this.favoriteRecipes);
            }
        } catch (error) {
            console.error('Error loading favorite recipes:', error);
            if (this.currentTab === 'favorites') {
                this.showEmptyFavorites();
            }
        }
    }

    renderSidebarRecipes(recipes) {
        const container = document.getElementById('sidebar-recipes');
        if (!container) return;

        if (!recipes || recipes.length === 0) {
            container.innerHTML = `
                <div class="loading-recipes">
                    <p>No popular recipes found</p>
                    <small>Try refreshing the page</small>
                </div>
            `;
            return;
        }

        container.innerHTML = recipes.map(recipe => `
            <div class="sidebar-recipe" draggable="true" data-recipe-id="${recipe.id}" onclick="viewRecipe(${recipe.id})">
                <h4>${recipe.title}</h4>
                <div class="recipe-meta">
                    <span>${recipe.cuisine}</span>
                    <span>${formatCookTime(recipe.total_time)}</span>
                </div>
                <div class="recipe-rating">⭐ ${recipe.rating?.toFixed(1) || 'N/A'}</div>
            </div>
        `).join('');

        // Add drag event listeners
        container.querySelectorAll('.sidebar-recipe').forEach(recipeEl => {
            recipeEl.addEventListener('dragstart', this.handleDragStart.bind(this));
        });
    }

    renderFavoriteRecipes(recipes) {
        const container = document.getElementById('favorites-recipes');
        if (!container) return;

        if (recipes.length === 0) {
            this.showEmptyFavorites();
            return;
        }

        container.innerHTML = recipes.map(recipe => `
            <div class="sidebar-recipe" draggable="true" data-recipe-id="${recipe.id}" onclick="viewRecipe(${recipe.id})">
                <span class="favorite-indicator">❤️</span>
                <h4>${recipe.title}</h4>
                <div class="recipe-meta">
                    <span>${recipe.cuisine}</span>
                    <span>${formatCookTime(recipe.total_time)}</span>
                </div>
                <div class="recipe-rating">⭐ ${recipe.rating?.toFixed(1) || 'N/A'}</div>
            </div>
        `).join('');

        container.querySelectorAll('.sidebar-recipe').forEach(recipeEl => {
            recipeEl.addEventListener('dragstart', this.handleDragStart.bind(this));
        });
    }

    showEmptyFavorites() {
        const container = document.getElementById('favorites-recipes');
        if (container) {
            container.innerHTML = `
                <div class="empty-favorites">
                    No favorite recipes yet.<br>
                    <small>Add some favorites from the recipe pages!</small>
                </div>
            `;
        }
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `${tabName}-tab`);
        });

        this.currentTab = tabName;

        // Load and render appropriate data
        if (tabName === 'favorites') {
            if (this.favoriteRecipes.length > 0) {
                this.renderFavoriteRecipes(this.favoriteRecipes);
            } else if (this.currentUser) {
                // Try to reload favorites if they haven't loaded yet
                this.loadFavoriteRecipes();
            } else {
                this.showEmptyFavorites();
            }
        } else if (tabName === 'recommended') {
            if (this.availableRecipes.length > 0) {
                this.renderSidebarRecipes(this.availableRecipes);
            } else {
                // Show loading state and try to load
                const container = document.getElementById('sidebar-recipes');
                if (container) {
                    container.innerHTML = '<div class="loading-recipes">Loading popular recipes</div>';
                }
                this.loadAvailableRecipes();
            }
        }
    }

    searchRecipes(query) {
        if (!query) {
            this.renderSidebarRecipes(this.availableRecipes);
            return;
        }

        const filtered = this.availableRecipes.filter(recipe =>
            recipe.title.toLowerCase().includes(query.toLowerCase()) ||
            recipe.cuisine.toLowerCase().includes(query.toLowerCase())
        );

        this.renderSidebarRecipes(filtered);
    }

    searchFavorites(query) {
        if (!query) {
            this.renderFavoriteRecipes(this.favoriteRecipes);
            return;
        }

        const filtered = this.favoriteRecipes.filter(recipe =>
            recipe.title.toLowerCase().includes(query.toLowerCase()) ||
            recipe.cuisine.toLowerCase().includes(query.toLowerCase())
        );

        this.renderFavoriteRecipes(filtered);
    }

    renderWeek() {
        this.updateWeekHeader();
        this.renderCalendarGrid();
    }

    updateWeekHeader() {
        const weekHeader = document.getElementById('current-week');
        if (weekHeader) {
            const endOfWeek = new Date(this.currentWeek.getTime() + 6 * 24 * 60 * 60 * 1000);
            weekHeader.textContent = `Week of ${this.currentWeek.toLocaleDateString()} - ${endOfWeek.toLocaleDateString()}`;
        }
    }

    renderCalendarGrid() {
        const calendarBody = document.getElementById('calendar-body');
        if (!calendarBody) return;

        const days = [];
        for (let i = 0; i < 7; i++) {
            const date = new Date(this.currentWeek.getTime() + i * 24 * 60 * 60 * 1000);
            const dateKey = date.toISOString().split('T')[0];
            const dayPlans = this.mealPlans[dateKey] || [];

            // Group plans by meal type
            const plansByMealType = {
                breakfast: dayPlans.filter(p => p.meal_type === 'breakfast'),
                lunch: dayPlans.filter(p => p.meal_type === 'lunch'),
                dinner: dayPlans.filter(p => p.meal_type === 'dinner')
            };

            const dayClass = this.mealTypeFilter !== 'all' ? 'filtered' : '';

            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
            const dayNumber = date.getDate();
            
            days.push(`
                <div class="day-slot ${dayClass}" data-date="${dateKey}">
                    <div class="day-date">${dayName} ${dayNumber}</div>
                    ${this.renderMealSections(plansByMealType)}
                </div>
            `);
        }

        calendarBody.innerHTML = days.join('');

        // Add event listeners to meal sections
        calendarBody.querySelectorAll('.meal-section').forEach(section => {
            section.addEventListener('dragover', this.handleDragOver.bind(this));
            section.addEventListener('drop', this.handleDrop.bind(this));
        });
    }

    renderMealPlan(plan) {
        const mealIcons = {
            breakfast: '🌅',
            lunch: '🌞', 
            dinner: '🌙'
        };

        return `
            <div class="planned-recipe ${plan.meal_type}" data-plan-id="${plan.id}">
                <span class="meal-type-icon">${mealIcons[plan.meal_type]}</span>
                <span class="recipe-title">${plan.recipes.title}</span>
                <button class="remove-recipe" onclick="removeMealPlan(${plan.id})">&times;</button>
            </div>
        `;
    }

    renderMealSections(plansByMealType) {
        const mealTypes = ['breakfast', 'lunch', 'dinner'];
        const mealIcons = {
            breakfast: '🌅',
            lunch: '🌞', 
            dinner: '🌙'
        };

        return mealTypes.map(mealType => {
            const plans = plansByMealType[mealType] || [];
            const isVisible = this.mealTypeFilter === 'all' || this.mealTypeFilter === mealType;
            const hasPlans = plans.length > 0;
            const sectionClass = `meal-section ${mealType} ${hasPlans ? 'has-meals' : ''} ${isVisible ? 'visible' : ''}`;
            
            return `
                <div class="${sectionClass}" data-meal-type="${mealType}">
                    <div class="meal-section-header">
                        ${mealIcons[mealType]} ${mealType.toUpperCase()}
                    </div>
                    <div class="meal-plans">
                        ${plans.map(plan => this.renderMealPlan(plan)).join('')}
                    </div>
                </div>
            `;
        }).join('');
    }

    handleDragStart(e) {
        const recipeId = e.target.dataset.recipeId;
        e.dataTransfer.setData('text/plain', recipeId);
        e.target.classList.add('dragging');
    }

    handleDragOver(e) {
        e.preventDefault();
        e.currentTarget.classList.add('drop-zone');
    }

    async handleDrop(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('drop-zone');
        
        const recipeId = e.dataTransfer.getData('text/plain');
        let date = e.currentTarget.dataset.date;
        let mealType = e.currentTarget.dataset.mealType;
        
        // If dropped on a day slot (not a meal section), get the date from parent
        if (!date && e.currentTarget.closest('.day-slot')) {
            date = e.currentTarget.closest('.day-slot').dataset.date;
        }
        
        if (recipeId && date) {
            if (mealType) {
                // Direct drop on meal section
                await this.addMealPlan(recipeId, date, mealType);
            } else {
                // Drop on day, show meal type modal
                this.showMealTypeModal(recipeId, date);
            }
        }

        document.querySelectorAll('.sidebar-recipe').forEach(el => {
            el.classList.remove('dragging');
        });
    }

    showMealTypeModal(recipeId, date) {
        this.pendingDrop = { recipeId, date };
        const modal = document.getElementById('meal-type-modal');
        if (modal) {
            modal.classList.remove('hidden');
            modal.classList.add('active');
        }
    }

    closeMealTypeModal() {
        const modal = document.getElementById('meal-type-modal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('active');
        }
        this.pendingDrop = null;
    }

    async selectMealType(mealType) {
        if (this.pendingDrop) {
            await this.addMealPlan(this.pendingDrop.recipeId, this.pendingDrop.date, mealType);
            this.closeMealTypeModal();
        }
    }

    async addMealPlan(recipeId, date, mealType = 'dinner') {
        if (!this.currentUser) return;

        try {
            const { error } = await supabase
                .from('meal_plans')
                .insert({
                    user_id: this.currentUser.id,
                    recipe_id: parseInt(recipeId),
                    planned_date: date,
                    meal_type: mealType,
                    servings: 1
                });

            if (error && error.code === '23505') {
                showNotification(`Recipe already planned for ${mealType} on this day`, 'warning');
                return;
            }

            if (error) throw error;

            const mealTypeLabel = mealType.charAt(0).toUpperCase() + mealType.slice(1);
            showNotification(`Recipe added to ${mealTypeLabel}!`, 'success');
            await this.loadMealPlans();
            this.renderCalendarGrid();

            await supabase
                .from('recipe_interactions')
                .insert({
                    user_id: this.currentUser.id,
                    recipe_id: parseInt(recipeId),
                    interaction_type: 'plan'
                });
        } catch (error) {
            console.error('Error adding meal plan:', error);
            showNotification('Error adding to meal plan', 'error');
        }
    }

    async removeMealPlan(planId) {
        try {
            const { error } = await supabase
                .from('meal_plans')
                .delete()
                .eq('id', planId);

            if (error) throw error;

            showNotification('Recipe removed from meal plan', 'info');
            await this.loadMealPlans();
            this.renderCalendarGrid();
        } catch (error) {
            console.error('Error removing meal plan:', error);
            showNotification('Error removing from meal plan', 'error');
        }
    }

    changeWeek(direction) {
        const newWeek = new Date(this.currentWeek.getTime() + direction * 7 * 24 * 60 * 60 * 1000);
        this.currentWeek = newWeek;
        this.loadMealPlans().then(() => this.renderWeek());
    }

    async clearWeek() {
        if (!confirm('Are you sure you want to clear all meal plans for this week?')) {
            return;
        }

        try {
            const startDate = new Date(this.currentWeek);
            const endDate = new Date(startDate.getTime() + 6 * 24 * 60 * 60 * 1000);

            const { error } = await supabase
                .from('meal_plans')
                .delete()
                .eq('user_id', this.currentUser.id)
                .gte('planned_date', startDate.toISOString().split('T')[0])
                .lte('planned_date', endDate.toISOString().split('T')[0]);

            if (error) throw error;

            showNotification('Week cleared successfully', 'success');
            await this.loadMealPlans();
            this.renderCalendarGrid();
        } catch (error) {
            console.error('Error clearing week:', error);
            showNotification('Error clearing week', 'error');
        }
    }

    async generateShoppingList() {
        try {
            const startDate = new Date(this.currentWeek);
            const endDate = new Date(startDate.getTime() + 6 * 24 * 60 * 60 * 1000);

            const { data: mealPlans, error } = await supabase
                .from('meal_plans')
                .select(`
                    servings,
                    recipes (
                        id,
                        title,
                        recipe_ingredients (
                            quantity,
                            optional,
                            ingredients (
                                name,
                                category
                            )
                        )
                    )
                `)
                .eq('user_id', this.currentUser.id)
                .gte('planned_date', startDate.toISOString().split('T')[0])
                .lte('planned_date', endDate.toISOString().split('T')[0]);

            if (error) throw error;

            if (!mealPlans || mealPlans.length === 0) {
                showNotification('No meal plans found for this week. Add some recipes to your meal plan first!', 'info');
                return;
            }

            const ingredientMap = new Map();
            let totalRecipesWithIngredients = 0;

            mealPlans.forEach(plan => {
                if (plan.recipes && plan.recipes.recipe_ingredients && plan.recipes.recipe_ingredients.length > 0) {
                    totalRecipesWithIngredients++;
                    plan.recipes.recipe_ingredients
                        .filter(ri => !ri.optional && ri.ingredients)
                        .forEach(ri => {
                            const key = ri.ingredients.name;
                            if (ingredientMap.has(key)) {
                                ingredientMap.get(key).quantity += ` + ${ri.quantity}`;
                            } else {
                                ingredientMap.set(key, {
                                    name: ri.ingredients.name,
                                    quantity: ri.quantity,
                                    category: ri.ingredients.category || 'Other'
                                });
                            }
                        });
                } else {
                    console.warn(`Recipe "${plan.recipes?.title}" has no ingredients`);
                }
            });

            const ingredients = Array.from(ingredientMap.values());
            
            if (ingredients.length === 0) {
                showNotification(`Found ${mealPlans.length} meal plans, but no ingredients are available. The database may need to be populated with ingredient data.`, 'warning');
                return;
            }

            console.log(`Generated shopping list: ${ingredients.length} ingredients from ${totalRecipesWithIngredients} recipes`);
            this.showShoppingListModal(ingredients);

        } catch (error) {
            console.error('Error generating shopping list:', error);
            showNotification('Error generating shopping list', 'error');
        }
    }

    showShoppingListModal(ingredients) {
        const modal = document.getElementById('shopping-list-modal');
        const content = document.getElementById('shopping-list-content');
        
        if (!modal || !content) return;

        const groupedIngredients = ingredients.reduce((groups, ingredient) => {
            const category = ingredient.category || 'Other';
            if (!groups[category]) {
                groups[category] = [];
            }
            groups[category].push(ingredient);
            return groups;
        }, {});

        content.innerHTML = `
            <div class="shopping-list">
                ${Object.entries(groupedIngredients).map(([category, items]) => `
                    <div class="category-section">
                        <h4>${category.charAt(0).toUpperCase() + category.slice(1)}</h4>
                        <ul>
                            ${items.map(item => `
                                <li>
                                    <input type="checkbox" id="ingredient-${item.name.replace(/\s+/g, '-')}">
                                    <label for="ingredient-${item.name.replace(/\s+/g, '-')}">
                                        ${item.quantity} ${item.name}
                                    </label>
                                </li>
                            `).join('')}
                        </ul>
                    </div>
                `).join('')}
            </div>
        `;

        modal.classList.remove('hidden');
        modal.classList.add('active');

        const printBtn = document.getElementById('print-list');
        const exportBtn = document.getElementById('export-list');

        if (printBtn) {
            printBtn.onclick = () => window.print();
        }

        if (exportBtn) {
            exportBtn.onclick = () => this.exportShoppingList(ingredients);
        }
    }

    exportShoppingList(ingredients) {
        const text = ingredients
            .map(item => `• ${item.quantity} ${item.name}`)
            .join('\n');
        
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'shopping-list.txt';
        a.click();
        URL.revokeObjectURL(url);
    }

    getStartOfWeek(date) {
        const start = new Date(date);
        const day = start.getDay();
        const diff = start.getDate() - day;
        return new Date(start.setDate(diff));
    }
}

let mealPlanner;

document.addEventListener('DOMContentLoaded', () => {
    mealPlanner = new MealPlanner();
});

// Global functions for HTML
window.removeMealPlan = (planId) => mealPlanner?.removeMealPlan(planId);
window.viewRecipe = (recipeId) => {
    if (mealPlanner?.currentUser) {
        // Track interaction
        supabase
            .from('recipe_interactions')
            .insert({
                user_id: mealPlanner.currentUser.id,
                recipe_id: recipeId,
                interaction_type: 'view'
            });
    }
    window.location.href = `recipe.html?id=${recipeId}`;
};
window.toggleFavorite = async (recipeId) => {
    if (!mealPlanner?.currentUser) {
        showAuthModal();
        return;
    }
    
    try {
        const { data: existingFavorite } = await supabase
            .from('favorites')
            .select('id')
            .eq('user_id', mealPlanner.currentUser.id)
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
                    user_id: mealPlanner.currentUser.id,
                    recipe_id: recipeId
                });
            
            showNotification('Added to favorites!', 'success');
        }
    } catch (error) {
        console.error('Error toggling favorite:', error);
        showNotification('Error updating favorites', 'error');
    }
};
window.addToMealPlan = async (recipeId, recipeData = null) => {
    if (!mealPlanner?.currentUser) {
        showAuthModal();
        return;
    }

    // Use the new modal instead of direct insertion
    if (window.openMealPlanModal) {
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
        
        window.openMealPlanModal(recipe);
    } else {
        // Fallback to original behavior if modal isn't available
        const today = new Date();
        const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
        const dateString = tomorrow.toISOString().split('T')[0];

        try {
            await supabase
                .from('meal_plans')
                .insert({
                    user_id: mealPlanner.currentUser.id,
                    recipe_id: recipeId,
                    planned_date: dateString,
                    meal_type: 'dinner',
                    servings: 1
                });

            showNotification('Added to meal plan!', 'success');
            // Reload meal planner data to show the new addition
            await mealPlanner?.loadData();
            mealPlanner?.renderWeek();
        } catch (error) {
            console.error('Error adding to meal plan:', error);
            if (error.code === '23505') {
                showNotification('Recipe already in your meal plan', 'warning');
            } else {
                showNotification('Error adding to meal plan', 'error');
            }
        }
    }
};