-- Create custom user profiles table
CREATE TABLE public.users (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE,
    email TEXT,
    cooking_experience TEXT CHECK (cooking_experience IN ('beginner', 'intermediate', 'advanced')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (id)
);

-- Create ingredients table
CREATE TABLE public.ingredients (
    id SERIAL PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    category TEXT,
    common BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create recipes table
CREATE TABLE public.recipes (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    cuisine TEXT NOT NULL,
    difficulty TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')) DEFAULT 'medium',
    prep_time INTEGER, -- in minutes
    cook_time INTEGER, -- in minutes
    total_time INTEGER, -- in minutes
    servings INTEGER DEFAULT 4,
    calories_per_serving INTEGER,
    instructions JSONB, -- array of step objects
    dietary_info JSONB, -- array of dietary tags
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    popularity_score DECIMAL DEFAULT 0,
    rating DECIMAL(3,2) DEFAULT 0,
    rating_count INTEGER DEFAULT 0
);

-- Create recipe_ingredients junction table
CREATE TABLE public.recipe_ingredients (
    id SERIAL PRIMARY KEY,
    recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
    ingredient_id INTEGER REFERENCES ingredients(id) ON DELETE CASCADE,
    quantity TEXT, -- e.g., "2 cups", "1 tbsp"
    optional BOOLEAN DEFAULT FALSE,
    UNIQUE(recipe_id, ingredient_id)
);

-- Create nutrition info table
CREATE TABLE public.recipe_nutrition (
    id SERIAL PRIMARY KEY,
    recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE UNIQUE,
    calories INTEGER,
    protein DECIMAL(6,2),
    carbs DECIMAL(6,2),
    fat DECIMAL(6,2),
    fiber DECIMAL(6,2),
    sugar DECIMAL(6,2),
    sodium DECIMAL(8,2)
);

-- Create user favorites table
CREATE TABLE public.favorites (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, recipe_id)
);

-- Create user dislikes table
CREATE TABLE public.dislikes (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, recipe_id)
);

-- Create user allergies table
CREATE TABLE public.allergies (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    allergen TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, allergen)
);

-- Create user available ingredients table
CREATE TABLE public.available_ingredients (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    ingredient_id INTEGER REFERENCES ingredients(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, ingredient_id)
);

-- Create saved dishes table (for meal planning)
CREATE TABLE public.saved_dishes (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
    saved_for_date DATE,
    meal_type TEXT CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, recipe_id, saved_for_date, meal_type)
);

-- Create meal plans table
CREATE TABLE public.meal_plans (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
    planned_date DATE NOT NULL,
    meal_type TEXT CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')) DEFAULT 'dinner',
    servings INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create questionnaire responses table
CREATE TABLE public.questionnaire_responses (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    cuisine_preferences JSONB, -- array of preferred cuisines
    dietary_preferences JSONB, -- array of dietary restrictions/preferences
    cooking_experience TEXT CHECK (cooking_experience IN ('beginner', 'intermediate', 'advanced')),
    max_cooking_time INTEGER, -- preferred max cooking time in minutes
    allergies TEXT[], -- array of allergies
    available_ingredients TEXT[], -- array of commonly available ingredients
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create recipe views/interactions table for analytics
CREATE TABLE public.recipe_interactions (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
    interaction_type TEXT CHECK (interaction_type IN ('view', 'favorite', 'unfavorite', 'dislike', 'undislike', 'plan')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create user dietary preferences table
CREATE TABLE public.user_dietary_preferences (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    preference TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, preference)
);

-- Create user cuisine preferences table
CREATE TABLE public.user_cuisine_preferences (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    cuisine TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, cuisine)
);

-- Create indexes for better performance
CREATE INDEX idx_recipes_cuisine ON recipes(cuisine);
CREATE INDEX idx_recipes_difficulty ON recipes(difficulty);
CREATE INDEX idx_recipes_total_time ON recipes(total_time);
CREATE INDEX idx_recipes_popularity ON recipes(popularity_score DESC);
CREATE INDEX idx_recipes_rating ON recipes(rating DESC);
CREATE INDEX idx_recipe_ingredients_recipe ON recipe_ingredients(recipe_id);
CREATE INDEX idx_recipe_ingredients_ingredient ON recipe_ingredients(ingredient_id);
CREATE INDEX idx_favorites_user ON favorites(user_id);
CREATE INDEX idx_favorites_recipe ON favorites(recipe_id);
CREATE INDEX idx_meal_plans_user_date ON meal_plans(user_id, planned_date);
CREATE INDEX idx_recipe_interactions_user ON recipe_interactions(user_id);
CREATE INDEX idx_recipe_interactions_recipe ON recipe_interactions(recipe_id);

-- Enable Row Level Security on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE dislikes ENABLE ROW LEVEL SECURITY;
ALTER TABLE allergies ENABLE ROW LEVEL SECURITY;
ALTER TABLE available_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_dishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE questionnaire_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipe_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_dietary_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_cuisine_preferences ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for users table
CREATE POLICY "Users can view own profile" ON users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON users
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Create RLS policies for favorites table
CREATE POLICY "Users can manage own favorites" ON favorites
    FOR ALL USING (auth.uid() = user_id);

-- Create RLS policies for dislikes table
CREATE POLICY "Users can manage own dislikes" ON dislikes
    FOR ALL USING (auth.uid() = user_id);

-- Create RLS policies for allergies table
CREATE POLICY "Users can manage own allergies" ON allergies
    FOR ALL USING (auth.uid() = user_id);

-- Create RLS policies for available_ingredients table
CREATE POLICY "Users can manage own ingredients" ON available_ingredients
    FOR ALL USING (auth.uid() = user_id);

-- Create RLS policies for saved_dishes table
CREATE POLICY "Users can manage own saved dishes" ON saved_dishes
    FOR ALL USING (auth.uid() = user_id);

-- Create RLS policies for meal_plans table
CREATE POLICY "Users can manage own meal plans" ON meal_plans
    FOR ALL USING (auth.uid() = user_id);

-- Create RLS policies for questionnaire_responses table
CREATE POLICY "Users can manage own questionnaire responses" ON questionnaire_responses
    FOR ALL USING (auth.uid() = user_id);

-- Create RLS policies for recipe_interactions table
CREATE POLICY "Users can manage own interactions" ON recipe_interactions
    FOR ALL USING (auth.uid() = user_id);

-- Create RLS policies for user dietary preferences table
CREATE POLICY "Users can manage own dietary preferences" ON user_dietary_preferences
    FOR ALL USING (auth.uid() = user_id);

-- Create RLS policies for user cuisine preferences table
CREATE POLICY "Users can manage own cuisine preferences" ON user_cuisine_preferences
    FOR ALL USING (auth.uid() = user_id);

-- Allow public read access to recipes, ingredients, and nutrition data
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read recipes" ON recipes
    FOR SELECT USING (true);

ALTER TABLE ingredients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read ingredients" ON ingredients
    FOR SELECT USING (true);

ALTER TABLE recipe_ingredients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read recipe ingredients" ON recipe_ingredients
    FOR SELECT USING (true);

ALTER TABLE recipe_nutrition ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read nutrition info" ON recipe_nutrition
    FOR SELECT USING (true);

-- Create function to automatically create user profile
CREATE OR REPLACE FUNCTION create_user_profile()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (id, email, username)
    VALUES (NEW.id, NEW.email, SPLIT_PART(NEW.email, '@', 1));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically create user profile
CREATE TRIGGER create_user_profile_trigger
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION create_user_profile();

-- Create function to update recipe popularity
CREATE OR REPLACE FUNCTION update_recipe_popularity()
RETURNS TRIGGER AS $$
BEGIN
    -- Update popularity score based on recent interactions
    UPDATE recipes SET popularity_score = (
        SELECT COUNT(*)::DECIMAL / GREATEST(1, EXTRACT(days FROM NOW() - MIN(created_at))::DECIMAL) * 30
        FROM recipe_interactions 
        WHERE recipe_id = NEW.recipe_id 
        AND interaction_type IN ('view', 'favorite', 'plan')
        AND created_at > NOW() - INTERVAL '30 days'
    )
    WHERE id = NEW.recipe_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to update recipe popularity
CREATE TRIGGER update_recipe_popularity_trigger
    AFTER INSERT ON recipe_interactions
    FOR EACH ROW
    EXECUTE FUNCTION update_recipe_popularity();

-- Create function to get recipe recommendations
CREATE OR REPLACE FUNCTION get_recipe_recommendations(user_uuid UUID, limit_count INTEGER DEFAULT 12)
RETURNS TABLE (
    recipe_id INTEGER,
    title TEXT,
    description TEXT,
    cuisine TEXT,
    difficulty TEXT,
    total_time INTEGER,
    servings INTEGER,
    rating DECIMAL,
    rating_count INTEGER,
    match_score DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    WITH user_prefs AS (
        SELECT 
            COALESCE(qr.cuisine_preferences, '[]'::jsonb) as cuisines,
            COALESCE(qr.dietary_preferences, '[]'::jsonb) as dietary,
            COALESCE(qr.max_cooking_time, 999) as max_time,
            COALESCE(qr.allergies, ARRAY[]::TEXT[]) as allergies
        FROM questionnaire_responses qr 
        WHERE qr.user_id = user_uuid
    ),
    user_ingredients AS (
        SELECT array_agg(i.name) as available
        FROM available_ingredients ai
        JOIN ingredients i ON ai.ingredient_id = i.id
        WHERE ai.user_id = user_uuid
    ),
    recipe_scores AS (
        SELECT 
            r.id,
            r.title,
            r.description,
            r.cuisine,
            r.difficulty,
            r.total_time,
            r.servings,
            r.rating,
            r.rating_count,
            (
                -- Base score
                1.0 +
                -- Cuisine preference match
                CASE WHEN up.cuisines ? r.cuisine THEN 2.0 ELSE 0.0 END +
                -- Time preference match
                CASE WHEN r.total_time <= up.max_time THEN 1.0 ELSE -1.0 END +
                -- Available ingredients match
                COALESCE((
                    SELECT COUNT(*)::DECIMAL / GREATEST(COUNT(*), 1)
                    FROM recipe_ingredients ri
                    JOIN ingredients i ON ri.ingredient_id = i.id
                    WHERE ri.recipe_id = r.id
                    AND i.name = ANY(ui.available)
                ), 0) * 3.0 +
                -- Popularity boost
                LEAST(r.popularity_score / 10.0, 1.0) +
                -- Rating boost
                COALESCE(r.rating / 5.0, 0) +
                -- Avoid allergens penalty
                CASE WHEN EXISTS (
                    SELECT 1 FROM recipe_ingredients ri
                    JOIN ingredients i ON ri.ingredient_id = i.id
                    WHERE ri.recipe_id = r.id
                    AND i.name = ANY(up.allergies)
                ) THEN -10.0 ELSE 0.0 END
            ) as match_score
        FROM recipes r
        CROSS JOIN user_prefs up
        CROSS JOIN user_ingredients ui
        WHERE NOT EXISTS (
            SELECT 1 FROM dislikes d 
            WHERE d.user_id = user_uuid AND d.recipe_id = r.id
        )
    )
    SELECT 
        rs.id::INTEGER,
        rs.title,
        rs.description,
        rs.cuisine,
        rs.difficulty,
        rs.total_time,
        rs.servings,
        rs.rating,
        rs.rating_count,
        rs.match_score
    FROM recipe_scores rs
    ORDER BY rs.match_score DESC, rs.rating DESC, rs.popularity_score DESC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;