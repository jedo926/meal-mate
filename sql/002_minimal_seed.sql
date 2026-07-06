-- Minimal seed data to get Meal Mate working quickly
-- This version avoids all foreign key issues by keeping it simple

-- Insert essential ingredients
INSERT INTO ingredients (name, category, common) VALUES
('chicken breast', 'protein', true),
('ground beef', 'protein', true),
('eggs', 'protein', true),
('onion', 'vegetable', true),
('garlic', 'vegetable', true),
('tomatoes', 'vegetable', true),
('potatoes', 'vegetable', true),
('rice', 'grain', true),
('pasta', 'grain', true),
('flour', 'grain', true),
('cheese', 'dairy', true),
('mozzarella', 'dairy', true),
('parmesan', 'dairy', true),
('olive oil', 'pantry', true),
('salt', 'pantry', true),
('black pepper', 'pantry', true),
('basil', 'herb', false),
('oregano', 'herb', false);

-- Insert recipes with complete data
INSERT INTO recipes (title, description, cuisine, difficulty, prep_time, cook_time, total_time, servings, calories_per_serving, instructions, dietary_info, popularity_score, rating, rating_count) VALUES

('Spaghetti Carbonara', 'Classic creamy pasta with eggs and cheese', 'italian', 'medium', 10, 15, 25, 4, 520, 
'[{"step": 1, "instruction": "Cook pasta in salted water until al dente"}, 
  {"step": 2, "instruction": "Whisk eggs with parmesan cheese"}, 
  {"step": 3, "instruction": "Toss hot pasta with egg mixture"}, 
  {"step": 4, "instruction": "Serve with black pepper"}]', 
'[]', 4.5, 4.3, 127),

('Margherita Pizza', 'Traditional pizza with tomato and mozzarella', 'italian', 'medium', 20, 12, 32, 4, 280,
'[{"step": 1, "instruction": "Roll out pizza dough"}, 
  {"step": 2, "instruction": "Spread tomato sauce"}, 
  {"step": 3, "instruction": "Add mozzarella cheese"}, 
  {"step": 4, "instruction": "Bake at 475°F for 12 minutes"}]', 
'["vegetarian"]', 4.2, 4.1, 89),

('Fried Rice', 'Simple fried rice with vegetables', 'chinese', 'easy', 10, 10, 20, 4, 280,
'[{"step": 1, "instruction": "Heat oil in large pan"}, 
  {"step": 2, "instruction": "Scramble eggs and set aside"}, 
  {"step": 3, "instruction": "Fry rice until heated through"}, 
  {"step": 4, "instruction": "Add vegetables and eggs"}]', 
'["vegetarian"]', 3.9, 4.2, 203),

('Grilled Chicken', 'Simple seasoned grilled chicken breast', 'american', 'easy', 5, 15, 20, 4, 320,
'[{"step": 1, "instruction": "Season chicken with salt and pepper"}, 
  {"step": 2, "instruction": "Preheat grill to medium-high"}, 
  {"step": 3, "instruction": "Grill chicken 6-7 minutes per side"}, 
  {"step": 4, "instruction": "Rest for 5 minutes before serving"}]', 
'[]', 4.0, 4.0, 156),

('Beef Tacos', 'Quick and easy beef tacos', 'mexican', 'easy', 10, 15, 25, 4, 350,
'[{"step": 1, "instruction": "Brown ground beef in skillet"}, 
  {"step": 2, "instruction": "Add onions and garlic"}, 
  {"step": 3, "instruction": "Season with spices"}, 
  {"step": 4, "instruction": "Serve in tortillas with toppings"}]', 
'[]', 4.1, 4.2, 189),

('Garlic Mashed Potatoes', 'Creamy mashed potatoes with garlic', 'american', 'easy', 10, 20, 30, 6, 220,
'[{"step": 1, "instruction": "Boil potatoes until tender"}, 
  {"step": 2, "instruction": "Mash with butter and garlic"}, 
  {"step": 3, "instruction": "Add salt and pepper to taste"}, 
  {"step": 4, "instruction": "Serve hot"}]', 
'["vegetarian"]', 3.8, 3.9, 134),

('Chicken Stir Fry', 'Quick chicken and vegetable stir fry', 'chinese', 'easy', 15, 10, 25, 4, 300,
'[{"step": 1, "instruction": "Cut chicken into bite-sized pieces"}, 
  {"step": 2, "instruction": "Heat oil in wok or large pan"}, 
  {"step": 3, "instruction": "Stir fry chicken until cooked"}, 
  {"step": 4, "instruction": "Add vegetables and sauce"}]', 
'[]', 4.0, 4.1, 167),

('Tomato Basil Pasta', 'Fresh pasta with tomatoes and basil', 'italian', 'easy', 10, 15, 25, 4, 320,
'[{"step": 1, "instruction": "Cook pasta according to package directions"}, 
  {"step": 2, "instruction": "Sauté garlic in olive oil"}, 
  {"step": 3, "instruction": "Add tomatoes and cook until soft"}, 
  {"step": 4, "instruction": "Toss with pasta and fresh basil"}]', 
'["vegetarian"]', 3.9, 4.0, 145);

-- Add basic nutrition data (optional - can be skipped if still having issues)
-- Note: Only add nutrition if the recipe_nutrition table was created successfully
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'recipe_nutrition') THEN
    INSERT INTO recipe_nutrition (recipe_id, calories, protein, carbs, fat, fiber, sugar, sodium) 
    SELECT 
      r.id,
      r.calories_per_serving,
      25.0, -- protein
      30.0, -- carbs  
      15.0, -- fat
      3.0,  -- fiber
      5.0,  -- sugar
      650.0 -- sodium
    FROM recipes r
    WHERE r.title IN ('Spaghetti Carbonara', 'Margherita Pizza', 'Fried Rice', 'Grilled Chicken', 
                      'Beef Tacos', 'Garlic Mashed Potatoes', 'Chicken Stir Fry', 'Tomato Basil Pasta');
  END IF;
END $$;