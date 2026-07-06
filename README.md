# Meal Mate v10 🍽️

A comprehensive meal planning and recipe management web application that helps users discover, plan, and track their meals with personalized recommendations.

## Features

### 🍳 Core Functionality
- **Recipe Discovery**: Browse recipes by cuisine, difficulty, and dietary preferences
- **Personalized Recommendations**: AI-powered recipe suggestions based on user preferences
- **Meal Planning**: Create weekly meal plans with shopping lists
- **Favorites Management**: Save and organize favorite recipes
- **Dietary Preferences**: Filter recipes by dietary restrictions and allergies
- **Nutrition Tracking**: Detailed nutritional information for all recipes

### 👤 User Management
- **User Profiles**: Customizable profiles with cooking experience levels
- **Allergy Management**: Track and avoid allergens
- **Available Ingredients**: Mark ingredients you have on hand
- **Cuisine Preferences**: Set preferred cuisines and cooking styles

### 🎨 User Interface
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile
- **Modern UI**: Clean, intuitive interface with enhanced user experience
- **Interactive Elements**: Smooth animations and user-friendly interactions
- **Accessibility**: Designed with accessibility best practices

## Project Structure

```
meal-mate-v10/
├── index.html              # Main landing page
├── login.html              # User authentication
├── dashboard.html          # Main user dashboard
├── meal-planner.html       # Meal planning interface
├── questionnaire.html      # User preference setup
├── recipe.html             # Individual recipe view
├── favorites.html          # User favorites
├── cuisines.html           # Cuisine browsing
├── account.html            # User account management
├── css/                    # Stylesheets
│   ├── styles.css          # Main styles
│   ├── login.css           # Authentication styles
│   ├── meal_plan_modal.css # Meal planning modal
│   ├── questionnaire_fixes.css # Questionnaire styling
│   ├── ui_improvements.css # UI enhancements
│   ├── enhanced_buttons.css # Button styling
│   └── meal_planner_improvements.css # Meal planner UI
├── js/                     # JavaScript files
│   ├── app.js              # Main application logic
│   ├── auth.js             # Authentication handling
│   ├── auth-callback.js    # Auth callback processing
│   ├── config.js           # Configuration settings
│   ├── login.js            # Login functionality
│   ├── meal-planner.js     # Meal planning logic
│   ├── questionnaire.js    # User preference setup
│   ├── recipe.js           # Recipe display and interaction
│   ├── favorites.js        # Favorites management
│   ├── cuisines.js         # Cuisine browsing
│   ├── account.js          # Account management
│   └── meal_plan_modal.js  # Meal planning modal
└── sql/                    # Database schema and data
    ├── 001_initial_schema.sql    # Core database schema
    ├── 002_minimal_seed.sql      # Basic seed data
    └── add_100_more_recipes.sql  # Additional recipe data
```

## Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Supabase (PostgreSQL database, authentication, real-time features)
- **Styling**: Custom CSS with modern design principles
- **Authentication**: Supabase Auth with social login support
- **Database**: Supabase 

## Database Schema

### Core Tables
- **users**: User profiles and preferences
- **recipes**: Recipe information and metadata
- **ingredients**: Ingredient catalog
- **recipe_ingredients**: Recipe-ingredient relationships
- **recipe_nutrition**: Nutritional information
- **favorites**: User favorite recipes
- **dislikes**: User disliked recipes
- **allergies**: User allergy tracking
- **available_ingredients**: User's available ingredients

## Usage

### Getting Started
1. **Sign up/Login**: Create an account or sign in with existing credentials
2. **Complete Questionnaire**: Set up your dietary preferences and cooking experience
3. **Browse Recipes**: Explore recipes by cuisine or use the search feature
4. **Plan Meals**: Create weekly meal plans with the meal planner
5. **Save Favorites**: Mark recipes you love for quick access

### Key Features
- **Smart Recommendations**: Get personalized recipe suggestions
- **Nutrition Tracking**: View detailed nutritional information
- **Shopping Lists**: Automatically generate shopping lists from meal plans
- **Dietary Filters**: Filter recipes by dietary restrictions
- **Cuisine Exploration**: Discover new cuisines and cooking styles



**Meal Mate v10** - Making meal planning deliciously simple! 🍽️✨
