// Meal Plan Modal Functionality
let currentRecipeForMealPlan = null;

function showMealPlanModal(recipeId, recipeTitle) {
    currentRecipeForMealPlan = { id: recipeId, title: recipeTitle };
    
    const modal = document.getElementById('meal-plan-modal');
    
    // Reset form state
    resetModalForm();
    
    // Set default to tomorrow
    selectDateOption(1);
    
    modal.classList.remove('hidden');
    modal.classList.add('active');
}

function resetModalForm() {
    // Reset date selection
    document.querySelectorAll('.quick-date-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById('custom-date-input').style.display = 'none';
    
    // Reset meal selection
    document.querySelectorAll('.meal-option').forEach(option => option.classList.remove('selected'));
    document.getElementById('meal-type').value = '';
    
    // Reset servings
    document.getElementById('servings-display').textContent = '4';
    document.getElementById('servings').value = '4';
}

function selectDateOption(days) {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + days);
    
    // Update hidden input
    const dateInput = document.getElementById('meal-date');
    if (dateInput) {
        dateInput.value = targetDate.toISOString().split('T')[0];
    }
    
    // Update display
    const dateText = document.getElementById('date-text');
    const selectedDateDisplay = document.getElementById('selected-date-display');
    
    if (dateText && selectedDateDisplay) {
        const options = { 
            weekday: 'long', 
            month: 'long', 
            day: 'numeric'
        };
        dateText.textContent = targetDate.toLocaleDateString('en-US', options);
        
        let dateLabel = '';
        if (days === 0) dateLabel = 'Today';
        else if (days === 1) dateLabel = 'Tomorrow';
        else if (days === 2) dateLabel = 'In 2 Days';
        else if (days === 7) dateLabel = 'Next Week';
        else dateLabel = 'Custom Date';
        
        selectedDateDisplay.querySelector('.date-preview').innerHTML = `${dateLabel} - <span id="date-text">${dateText.textContent}</span>`;
    }
    
    // Update button states
    document.querySelectorAll('.quick-date-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-days') == days.toString()) {
            btn.classList.add('active');
        }
    });
}

function closeMealPlanModal() {
    const modal = document.getElementById('meal-plan-modal');
    modal.classList.add('hidden');
    modal.classList.remove('active');
    currentRecipeForMealPlan = null;
}

// Handle form submission
document.addEventListener('DOMContentLoaded', () => {
    // Add event listeners for quick date buttons
    document.querySelectorAll('.quick-date-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const days = btn.getAttribute('data-days');
            
            if (btn.classList.contains('custom-date-btn')) {
                // Show custom date input
                document.getElementById('custom-date-input').style.display = 'block';
                document.querySelectorAll('.quick-date-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            } else {
                // Hide custom date input
                document.getElementById('custom-date-input').style.display = 'none';
                selectDateOption(parseInt(days));
            }
        });
    });
    
    // Add event listeners for meal options
    document.querySelectorAll('.meal-option').forEach(option => {
        option.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            // Remove selected class from all options
            document.querySelectorAll('.meal-option').forEach(opt => opt.classList.remove('selected'));
            // Add selected class to clicked option
            option.classList.add('selected');
            // Update hidden input
            const mealType = option.getAttribute('data-meal');
            document.getElementById('meal-type').value = mealType;
            
            console.log('Selected meal type:', mealType); // Debug log
        });
    });
    
    // Add event listeners for servings buttons
    const decreaseBtn = document.querySelector('.servings-btn.decrease');
    const increaseBtn = document.querySelector('.servings-btn.increase');
    const servingsDisplay = document.getElementById('servings-display');
    const servingsInput = document.getElementById('servings');
    
    if (decreaseBtn) {
        decreaseBtn.addEventListener('click', (e) => {
        e.preventDefault();
        let current = parseInt(servingsDisplay.textContent);
        if (current > 1) {
            current--;
            servingsDisplay.textContent = current;
            servingsInput.value = current;
        }
        });
    }
    
    if (increaseBtn) {
        increaseBtn.addEventListener('click', (e) => {
            e.preventDefault();
            let current = parseInt(servingsDisplay.textContent);
            if (current < 10) {
                current++;
                servingsDisplay.textContent = current;
                servingsInput.value = current;
            }
        });
    }
    
    // Handle custom date input
    const mealDateInput = document.getElementById('meal-date');
    if (mealDateInput) {
        mealDateInput.addEventListener('change', (e) => {
        const customDate = new Date(e.target.value);
        const dateText = document.getElementById('date-text');
        const selectedDateDisplay = document.getElementById('selected-date-display');
        
        if (dateText && selectedDateDisplay) {
            const options = { 
                weekday: 'long', 
                month: 'long', 
                day: 'numeric'
            };
            const formattedDate = customDate.toLocaleDateString('en-US', options);
            dateText.textContent = formattedDate;
            selectedDateDisplay.querySelector('.date-preview').innerHTML = `Custom Date - <span id="date-text">${formattedDate}</span>`;
        }
        });
    }

    const form = document.getElementById('meal-plan-form');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            if (!currentRecipeForMealPlan) {
                showNotification('No recipe selected', 'error');
                return;
            }

            const formData = new FormData(form);
            const mealDate = formData.get('meal_date');
            const mealType = formData.get('meal_type');
            const servings = parseInt(formData.get('servings'));

            // Validate required fields
            if (!mealDate) {
                showNotification('Please select a date', 'error');
                return;
            }
            
            if (!mealType) {
                showNotification('Please select a meal type', 'error');
                return;
            }

            try {
                // Get current user
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) {
                    showNotification('Please sign in to add to meal plan', 'warning');
                    return;
                }

                // Add to meal plan
                const { error } = await supabase
                    .from('meal_plans')
                    .insert({
                        user_id: user.id,
                        recipe_id: currentRecipeForMealPlan.id,
                        planned_date: mealDate,
                        meal_type: mealType,
                        servings: servings
                    });

                if (error && error.code === '23505') {
                    showNotification('Recipe already planned for this date and meal type', 'warning');
                    return;
                }

                if (error) throw error;

                // Track interaction
                await supabase
                    .from('recipe_interactions')
                    .insert({
                        user_id: user.id,
                        recipe_id: currentRecipeForMealPlan.id,
                        interaction_type: 'plan'
                    });

                showNotification(`${currentRecipeForMealPlan.title} added to ${mealType} on ${formatDateForDisplay(mealDate)}!`, 'success');
                closeMealPlanModal();
            } catch (error) {
                console.error('Error adding to meal plan:', error);
                showNotification('Error adding to meal plan', 'error');
            }
        });
    }
});

function formatDateForDisplay(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Close modal when clicking outside
document.addEventListener('click', (e) => {
    const modal = document.getElementById('meal-plan-modal');
    if (modal && e.target === modal) {
        closeMealPlanModal();
    }
});

// Close modal with Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const modal = document.getElementById('meal-plan-modal');
        if (modal && !modal.classList.contains('hidden')) {
            closeMealPlanModal();
        }
    }
});