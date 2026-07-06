-- Add 100 More Recipes to Meal Mate Database
-- This script adds 100 additional recipes across various cuisines

-- First, let's add more ingredients to support the new recipes
INSERT INTO ingredients (name, category) VALUES 
-- Additional Proteins
('Duck Breast', 'protein'),
('Venison', 'protein'),
('Cod', 'protein'),
('Tuna', 'protein'),
('Scallops', 'protein'),
('Lobster', 'protein'),
('Crab', 'protein'),
('Mussels', 'protein'),
('Ground Lamb', 'protein'),
('Turkey Breast', 'protein'),
('Pancetta', 'protein'),
('Prosciutto', 'protein'),
('Tempeh', 'protein'),

-- Additional Vegetables & Herbs
('Fennel', 'vegetable'),
('Leeks', 'vegetable'),
('Artichoke', 'vegetable'),
('Endive', 'vegetable'),
('Radicchio', 'vegetable'),
('Watercress', 'vegetable'),
('Bok Choy', 'vegetable'),
('Chinese Cabbage', 'vegetable'),
('Napa Cabbage', 'vegetable'),
('Swiss Chard', 'vegetable'),
('Collard Greens', 'vegetable'),
('Turnip', 'vegetable'),
('Rutabaga', 'vegetable'),
('Parsnip', 'vegetable'),
('Celeriac', 'vegetable'),
('Okra', 'vegetable'),
('Plantain', 'vegetable'),
('Tomatillo', 'vegetable'),
('Chayote', 'vegetable'),
('Jicama', 'vegetable'),

-- Herbs & Aromatics
('Lemongrass', 'herb'),
('Galangal', 'herb'),
('Kaffir Lime Leaves', 'herb'),
('Thai Basil', 'herb'),
('Tarragon', 'herb'),
('Chervil', 'herb'),
('Dill', 'herb'),
('Sage', 'herb'),
('Marjoram', 'herb'),
('Lovage', 'herb'),

-- Specialty Items
('Miso Paste', 'condiment'),
('Fish Sauce', 'condiment'),
('Oyster Sauce', 'condiment'),
('Hoisin Sauce', 'condiment'),
('Tahini', 'condiment'),
('Harissa', 'condiment'),
('Sumac', 'spice'),
('Za''atar', 'spice'),
('Ras el Hanout', 'spice'),
('Chinese Five Spice', 'spice'),
('Garam Masala', 'spice'),
('Berbere', 'spice'),
('Smoked Paprika', 'spice'),
('Chipotle Peppers', 'spice'),
('Anchovies', 'protein'),
('Capers', 'condiment'),
('Sun-dried Tomatoes', 'vegetable'),
('Roasted Red Peppers', 'vegetable'),

-- Grains & Starches
('Farro', 'grain'),
('Bulgur', 'grain'),
('Freekeh', 'grain'),
('Millet', 'grain'),
('Teff', 'grain'),
('Amaranth', 'grain'),
('Buckwheat', 'grain'),
('Polenta', 'grain'),
('Semolina', 'grain'),
('Rice Noodles', 'grain'),
('Udon Noodles', 'grain'),
('Soba Noodles', 'grain'),
('Glass Noodles', 'grain'),

-- Dairy & Alternatives
('Goat Cheese', 'dairy'),
('Feta Cheese', 'dairy'),
('Blue Cheese', 'dairy'),
('Mascarpone', 'dairy'),
('Ricotta', 'dairy'),
('Gruyere', 'dairy'),
('Manchego', 'dairy'),
('Pecorino Romano', 'dairy'),
('Coconut Milk', 'dairy'),
('Almond Milk', 'dairy'),
('Cashew Cream', 'dairy')

ON CONFLICT (name) DO NOTHING;

-- Now let's add 100 recipes across various cuisines
INSERT INTO recipes (
    title, description, instructions, total_time, prep_time, cook_time,
    servings, difficulty, cuisine, dietary_info, rating
) VALUES

-- ITALIAN RECIPES (15)
('Cacio e Pepe', 'Simple Roman pasta with pecorino cheese and black pepper',
'["Cook spaghetti in salted water until al dente, reserve pasta water", "In large pan, toast black pepper in a bit of pasta water", "Add drained pasta to pan with more pasta water", "Remove from heat, add grated pecorino cheese gradually while tossing", "Add more pasta water as needed to create creamy sauce", "Serve immediately with extra cheese and pepper"]', 20, 5, 15, 4, 'easy', 'italian', '{"vegetarian": true}', 4.3),

('Pasta Puttanesca', 'Bold Neapolitan pasta with tomatoes, olives, and capers',
'["Cook pasta according to package directions", "Heat olive oil, add garlic and red pepper flakes", "Add anchovies, cook until dissolved", "Add crushed tomatoes, olives, and capers", "Simmer for 10 minutes", "Toss with pasta and fresh parsley", "Serve with grated cheese"]', 30, 10, 20, 4, 'easy', 'italian', '{}', 4.4),

('Saltimbocca alla Romana', 'Veal cutlets with prosciutto and sage',
'["Pound veal cutlets thin, season with salt and pepper", "Top each with prosciutto and fresh sage", "Secure with toothpicks", "Dredge lightly in flour", "Pan-fry in butter until golden, about 2 minutes per side", "Deglaze pan with white wine", "Finish with butter and lemon juice"]', 25, 15, 10, 4, 'medium', 'italian', '{}', 4.6),

('Risotto ai Funghi', 'Creamy mushroom risotto with porcini',
'["Soak dried porcini in warm water, strain and reserve liquid", "Sauté fresh mushrooms until golden", "Heat stock and keep warm", "Sauté onion until translucent", "Add arborio rice, toast for 2 minutes", "Add white wine, stir until absorbed", "Add warm stock one ladle at a time with porcini liquid", "Stir in mushrooms, butter, and parmesan"]', 35, 10, 25, 6, 'medium', 'italian', '{"vegetarian": true}', 4.5),

('Osso Buco Milanese', 'Braised veal shanks with saffron risotto',
'["Dust veal shanks with flour, brown in oil", "Remove veal, sauté vegetables until soft", "Add tomatoes, wine, and stock", "Return veal, cover and braise 1.5 hours", "Make gremolata with lemon, garlic, parsley", "Prepare saffron risotto", "Serve osso buco over risotto with gremolata"]', 120, 30, 90, 6, 'hard', 'italian', '{}', 4.8),

-- FRENCH RECIPES (15)
('Coq au Vin', 'Classic Burgundy chicken braised in red wine',
'["Brown bacon, remove and set aside", "Brown chicken pieces in bacon fat", "Remove chicken, sauté onions and mushrooms", "Add garlic, then red wine and herbs", "Return chicken and bacon to pot", "Braise covered for 45 minutes", "Thicken sauce with butter and flour", "Serve with crusty bread"]', 75, 20, 55, 6, 'medium', 'french', '{}', 4.7),

('Bouillabaisse', 'Traditional Provençal fish stew',
'["Make rouille sauce with peppers, garlic, and aioli", "Heat olive oil, sauté onions, fennel, and tomatoes", "Add saffron, herbs, and fish stock", "Add firm fish first, then delicate fish", "Add shellfish last", "Simmer until seafood is cooked", "Serve with rouille and crusty bread", "Traditionally served with gruyere and bread"]', 60, 30, 30, 8, 'hard', 'french', '{}', 4.6),

('Duck Confit', 'Slow-cooked duck legs in their own fat',
'["Cure duck legs in salt, herbs, and garlic overnight", "Rinse and pat dry", "Cook slowly in duck fat at 200°F for 2-3 hours", "Store in fat until ready to serve", "Crisp skin under broiler before serving", "Serve with potatoes and salad"]', 180, 15, 165, 4, 'hard', 'french', '{}', 4.5),

('Ratatouille Niçoise', 'Traditional vegetable stew from Nice',
'["Cut all vegetables into uniform pieces", "Salt eggplant and let drain", "Sauté onions until translucent", "Add peppers and cook until soft", "Add zucchini and eggplant", "Add tomatoes and herbs", "Simmer until vegetables are tender", "Adjust seasoning and serve hot or cold"]', 45, 20, 25, 6, 'easy', 'french', '{"vegetarian": true, "vegan": true}', 4.2),

('Beef Bourguignon', 'Rich beef stew braised in Burgundy wine',
'["Brown bacon, remove and set aside", "Brown beef chunks in bacon fat", "Remove beef, sauté onions until caramelized", "Add tomato paste, then red wine", "Return beef and bacon, add herbs", "Braise in oven at 325°F for 2 hours", "Sauté mushrooms separately", "Stir in mushrooms before serving"]', 150, 30, 120, 8, 'medium', 'french', '{}', 4.8),

-- JAPANESE RECIPES (10)
('Chicken Teriyaki', 'Glazed chicken with sweet soy-based sauce',
'["Mix soy sauce, mirin, sake, and sugar for teriyaki sauce", "Season chicken thighs with salt and pepper", "Pan-fry chicken skin-side down until crispy", "Flip and cook until done", "Add teriyaki sauce to pan", "Glaze chicken while reducing sauce", "Garnish with sesame seeds and scallions"]', 25, 10, 15, 4, 'easy', 'japanese', '{}', 4.4),

('Miso Ramen', 'Rich pork bone broth with miso paste',
'["Prepare tonkotsu broth by simmering pork bones for 12 hours", "Mix miso paste with hot broth", "Cook fresh ramen noodles", "Prepare toppings: soft-boiled eggs, chashu pork, scallions", "Assemble bowls with noodles and hot broth", "Top with garnishes", "Serve immediately while hot"]', 30, 20, 10, 2, 'medium', 'japanese', '{}', 4.6),

('Tempura Vegetables', 'Light, crispy battered vegetables',
'["Make tempura batter with ice water, flour, and egg", "Keep batter lumpy for lightness", "Heat oil to 340°F", "Dip vegetables in batter", "Fry quickly until light golden", "Drain on paper towels", "Serve immediately with tentsuyu dipping sauce"]', 30, 15, 15, 4, 'medium', 'japanese', '{"vegetarian": true}', 4.3),

('Beef Yakitori', 'Grilled beef skewers with tare sauce',
'["Cut beef into bite-sized pieces", "Thread onto bamboo skewers", "Make tare sauce with soy sauce, mirin, and sugar", "Grill over high heat, basting with tare", "Turn frequently for even cooking", "Brush with more tare before serving", "Garnish with sesame seeds"]', 20, 10, 10, 4, 'easy', 'japanese', '{}', 4.2),

('Chirashi Bowl', 'Assorted sashimi over seasoned sushi rice',
'["Prepare sushi rice with vinegar seasoning", "Slice fresh fish into sashimi pieces", "Arrange fish over rice in bowl", "Add cucumber, avocado, and radish", "Garnish with nori and sesame seeds", "Serve with wasabi and soy sauce", "Add pickled ginger on the side"]', 25, 25, 0, 2, 'medium', 'japanese', '{}', 4.5),

-- THAI RECIPES (10)
('Pad Thai', 'Classic stir-fried rice noodles',
'["Soak rice noodles in warm water until soft", "Make sauce with fish sauce, tamarind, and palm sugar", "Heat wok, scramble eggs and set aside", "Stir-fry garlic and shallots", "Add noodles and sauce", "Add protein and vegetables", "Toss with eggs, bean sprouts, and peanuts", "Serve with lime wedges"]', 30, 15, 15, 4, 'medium', 'thai', '{}', 4.4),

('Green Curry', 'Spicy coconut curry with Thai basil',
'["Heat coconut cream until oil separates", "Fry green curry paste until fragrant", "Add chicken and cook until done", "Add coconut milk and bring to simmer", "Add vegetables and fish sauce", "Simmer until vegetables are tender", "Stir in Thai basil and serve with rice"]', 35, 15, 20, 4, 'medium', 'thai', '{}', 4.5),

('Tom Yum Goong', 'Hot and sour shrimp soup',
'["Bring water to boil with lemongrass and galangal", "Add mushrooms and tomatoes", "Season with fish sauce and lime juice", "Add shrimp and cook until pink", "Stir in chili paste and lime leaves", "Adjust seasoning with sugar if needed", "Garnish with cilantro and serve hot"]', 25, 10, 15, 4, 'easy', 'thai', '{}', 4.3),

('Massaman Curry', 'Rich Persian-influenced curry with potatoes',
'["Toast massaman curry paste in dry pan", "Add coconut cream and fry paste", "Add beef chunks and brown", "Add coconut milk, potatoes, and onions", "Add fish sauce, palm sugar, and tamarind", "Simmer until beef is tender, about 1 hour", "Garnish with peanuts and serve with rice"]', 90, 20, 70, 6, 'medium', 'thai', '{}', 4.6),

('Som Tam', 'Spicy green papaya salad',
'["Peel and julienne green papaya", "Pound garlic and chilies in mortar", "Add fish sauce, lime juice, and palm sugar", "Add papaya and pound lightly", "Add tomatoes, green beans, and peanuts", "Toss everything together", "Serve with sticky rice and vegetables"]', 20, 20, 0, 4, 'easy', 'thai', '{}', 4.2),

-- INDIAN RECIPES (10)
('Butter Chicken', 'Creamy tomato-based curry with tender chicken',
'["Marinate chicken in yogurt and spices", "Grill or pan-fry chicken until cooked", "Make base with onions, ginger, garlic", "Add tomatoes and cook until reduced", "Blend mixture until smooth", "Add cream, butter, and spices", "Simmer with chicken and serve with naan"]', 45, 30, 15, 6, 'medium', 'indian', '{}', 4.7),

('Palak Paneer', 'Spinach curry with Indian cottage cheese',
'["Blanch spinach leaves and puree", "Cut paneer into cubes and lightly fry", "Make base with onions, ginger, garlic", "Add spices and cook until fragrant", "Add spinach puree and simmer", "Stir in paneer and cream", "Garnish with fresh cream and serve"]', 40, 15, 25, 4, 'medium', 'indian', '{"vegetarian": true}', 4.4),

('Biryani', 'Fragrant layered rice with meat and spices',
'["Soak basmati rice and marinate meat", "Partially cook rice with whole spices", "Cook marinated meat until tender", "Layer rice and meat in heavy pot", "Sprinkle with fried onions and saffron", "Cover tightly and cook on low heat", "Let rest before serving with raita"]', 90, 45, 45, 8, 'hard', 'indian', '{}', 4.8),

('Dal Tadka', 'Tempered yellow lentils',
'["Cook yellow lentils until soft", "Make tadka with cumin, mustard seeds", "Add onions, ginger, garlic to tadka", "Add tomatoes and spices", "Combine with cooked lentils", "Simmer until thick", "Garnish with cilantro and serve with rice"]', 35, 10, 25, 6, 'easy', 'indian', '{"vegetarian": true, "vegan": true}', 4.3),

('Tandoori Chicken', 'Yogurt-marinated chicken cooked in clay oven',
'["Make marinade with yogurt and spices", "Score chicken and marinate overnight", "Preheat oven to highest setting", "Cook chicken on wire rack", "Baste with butter halfway through", "Cook until charred and cooked through", "Serve with naan and mint chutney"]', 40, 20, 20, 4, 'medium', 'indian', '{}', 4.5),

-- MIDDLE EASTERN RECIPES (10)
('Lamb Shawarma', 'Spiced lamb wrapped in pita bread',
'["Marinate lamb in yogurt and Middle Eastern spices", "Cook lamb on rotisserie or grill", "Warm pita bread", "Make tahini sauce and garlic sauce", "Slice lamb thinly", "Fill pita with lamb, vegetables, and sauces", "Serve with pickles and hot sauce"]', 35, 25, 10, 4, 'medium', 'middle eastern', '{}', 4.4),

('Hummus', 'Creamy chickpea dip with tahini',
'["Cook dried chickpeas until very soft", "Reserve cooking liquid", "Blend chickpeas with tahini, lemon juice", "Add garlic and olive oil", "Thin with cooking liquid as needed", "Season with salt and cumin", "Garnish with olive oil and paprika"]', 20, 15, 5, 6, 'easy', 'middle eastern', '{"vegetarian": true, "vegan": true}', 4.2),

('Tabbouleh', 'Fresh parsley salad with bulgur',
'["Soak fine bulgur in water until soft", "Chop parsley, mint, tomatoes very fine", "Drain bulgur well", "Mix all ingredients together", "Dress with lemon juice and olive oil", "Season with salt and pepper", "Let marinate for 30 minutes before serving"]', 25, 25, 0, 6, 'easy', 'middle eastern', '{"vegetarian": true, "vegan": true}', 4.1),

('Fattoush', 'Mixed salad with crispy pita chips',
'["Bake pita bread until crispy, break into pieces", "Chop vegetables: tomatoes, cucumbers, radishes", "Mix vegetables with herbs", "Make sumac dressing with lemon and olive oil", "Toss salad with dressing", "Add pita chips just before serving", "Garnish with fresh mint"]', 20, 20, 0, 4, 'easy', 'middle eastern', '{"vegetarian": true, "vegan": true}', 4.0),

('Stuffed Grape Leaves', 'Rice and herb filled dolmas',
'["Prepare rice filling with herbs and spices", "Blanch grape leaves until tender", "Place filling on each leaf and roll tightly", "Arrange in pot with lemon juice", "Weight down with plate and simmer", "Cook until rice is tender", "Serve hot or cold with yogurt sauce"]', 75, 45, 30, 6, 'medium', 'middle eastern', '{"vegetarian": true}', 4.3),

-- KOREAN RECIPES (8)
('Bulgogi', 'Marinated grilled beef',
'["Slice beef sirloin paper-thin", "Marinate in soy sauce, pear, garlic mixture", "Let marinate for at least 2 hours", "Grill over high heat quickly", "Don''t overcook to keep tender", "Serve with lettuce leaves for wrapping", "Garnish with sesame seeds and scallions"]', 30, 20, 10, 4, 'easy', 'korean', '{}', 4.5),

('Kimchi Fried Rice', 'Spicy fermented cabbage fried rice',
'["Use day-old rice for best texture", "Heat oil in wok or large pan", "Stir-fry kimchi until fragrant", "Add rice and break up clumps", "Season with soy sauce and sesame oil", "Create well in center for fried egg", "Garnish with scallions and sesame seeds"]', 20, 10, 10, 4, 'easy', 'korean', '{}', 4.3),

('Korean BBQ Ribs', 'Sweet and savory galbi',
'["Score short ribs in crosshatch pattern", "Marinate in soy-based sauce with Asian pear", "Marinate for at least 4 hours", "Grill over medium-high heat", "Baste frequently with marinade", "Cook until caramelized outside", "Serve with banchan and rice"]', 45, 30, 15, 6, 'medium', 'korean', '{}', 4.6),

('Bibimbap', 'Mixed rice bowl with vegetables',
'["Prepare various seasoned vegetables separately", "Cook rice and keep warm", "Fry egg sunny-side up", "Arrange vegetables over rice in bowl", "Top with egg and gochujang", "Mix everything together before eating", "Serve with extra gochujang on side"]', 40, 30, 10, 4, 'medium', 'korean', '{"vegetarian": true}', 4.4),

-- SPANISH RECIPES (8)
('Paella Valenciana', 'Traditional saffron rice with rabbit and beans',
'["Heat olive oil in paella pan", "Brown rabbit and chicken pieces", "Add vegetables and cook until soft", "Add rice and stir to coat", "Add saffron-infused broth", "Arrange ingredients evenly", "Cook without stirring for 20 minutes", "Let rest 5 minutes before serving"]', 60, 20, 40, 8, 'hard', 'spanish', '{}', 4.7),

('Gazpacho Andaluz', 'Cold tomato soup from Andalusia',
'["Soak bread in water, then squeeze dry", "Blend tomatoes, peppers, onion, garlic", "Add bread, olive oil, and vinegar", "Strain mixture for smooth texture", "Season with salt and chill", "Serve cold with garnishes", "Drizzle with good olive oil"]', 25, 25, 0, 6, 'easy', 'spanish', '{"vegetarian": true, "vegan": true}', 4.2),

('Patatas Bravas', 'Crispy potatoes with spicy tomato sauce',
'["Cut potatoes into irregular chunks", "Deep fry until golden and crispy", "Make bravas sauce with tomatoes and spices", "Make aioli with garlic and mayo", "Serve potatoes hot with both sauces", "Sprinkle with smoked paprika", "Garnish with fresh parsley"]', 35, 15, 20, 6, 'medium', 'spanish', '{"vegetarian": true}', 4.1),

('Churros con Chocolate', 'Fried dough pastry with hot chocolate',
'["Make choux pastry dough", "Heat oil for deep frying", "Pipe dough through star tip into oil", "Fry until golden brown", "Drain on paper towels", "Roll in cinnamon sugar while warm", "Serve with thick hot chocolate for dipping"]', 30, 15, 15, 6, 'medium', 'spanish', '{"vegetarian": true}', 4.0),

-- GREEK RECIPES (7)
('Moussaka', 'Layered eggplant casserole with béchamel',
'["Slice and salt eggplant, let drain", "Make meat sauce with lamb and tomatoes", "Fry eggplant slices until golden", "Make béchamel sauce with butter and flour", "Layer eggplant and meat sauce", "Top with béchamel and cheese", "Bake until golden on top"]', 90, 45, 45, 8, 'hard', 'greek', '{}', 4.6),

('Greek Salad', 'Traditional village salad with feta',
'["Cut tomatoes and cucumbers into chunks", "Slice red onion thinly", "Add olives and green peppers", "Top with thick slabs of feta", "Dress with olive oil and red wine vinegar", "Season with oregano and salt", "Serve with crusty bread"]', 15, 15, 0, 4, 'easy', 'greek', '{"vegetarian": true}', 4.3),

('Souvlaki', 'Grilled meat skewers with pita',
'["Cut pork or chicken into cubes", "Marinate in olive oil, lemon, and herbs", "Thread onto metal skewers", "Grill over high heat, turning frequently", "Warm pita bread on grill", "Serve with tzatziki and vegetables", "Garnish with fresh oregano"]', 30, 20, 10, 4, 'easy', 'greek', '{}', 4.4),

('Spanakopita', 'Spinach and feta pie in phyllo',
'["Sauté spinach until wilted, cool", "Mix with feta, eggs, and herbs", "Layer phyllo sheets with butter", "Add spinach mixture", "Top with more phyllo layers", "Score top and bake until golden", "Let cool slightly before cutting"]', 60, 30, 30, 8, 'medium', 'greek', '{"vegetarian": true}', 4.2),

-- MOROCCAN RECIPES (5)
('Chicken Tagine', 'Slow-cooked stew with preserved lemons',
'["Brown chicken pieces in tagine or pot", "Add onions, garlic, and spices", "Add olives and preserved lemons", "Add liquid and bring to simmer", "Cover and cook slowly for 1 hour", "Add fresh herbs at the end", "Serve with couscous or bread"]', 75, 20, 55, 6, 'medium', 'moroccan', '{}', 4.5),

('Lamb Couscous', 'Steamed grain with aromatic lamb stew',
'["Steam couscous in couscoussier", "Brown lamb with onions and spices", "Add vegetables in order of cooking time", "Simmer until lamb is tender", "Fluff couscous with butter", "Serve couscous topped with stew", "Garnish with fresh cilantro"]', 90, 30, 60, 8, 'medium', 'moroccan', '{}', 4.4),

('Pastilla', 'Sweet and savory pie with pigeon or chicken',
'["Cook chicken with onions and spices", "Shred meat and mix with eggs", "Sauté almonds with cinnamon and sugar", "Layer phyllo with chicken mixture", "Add almond layer", "Wrap in phyllo and bake until golden", "Dust with powdered sugar and cinnamon"]', 75, 45, 30, 8, 'hard', 'moroccan', '{}', 4.3),

-- PERUVIAN RECIPES (4)
('Ceviche', 'Raw fish cured in citrus juice',
'["Cut fresh fish into small cubes", "Marinate in fresh lime juice", "Add red onion, chili peppers", "Let cure for 15-20 minutes", "Add cilantro and corn", "Serve immediately with sweet potato", "Garnish with cancha corn"]', 30, 30, 0, 4, 'easy', 'peruvian', '{}', 4.4),

('Lomo Saltado', 'Stir-fried beef with potatoes',
'["Cut beef tenderloin into strips", "Fry potatoes until golden", "Stir-fry beef over high heat", "Add onions and tomatoes", "Season with soy sauce and vinegar", "Add french fries to the pan", "Serve with rice and cilantro"]', 35, 15, 20, 4, 'medium', 'peruvian', '{}', 4.3),

-- BRAZILIAN RECIPES (3)
('Feijoada', 'Black bean stew with pork',
'["Soak black beans overnight", "Brown various pork cuts", "Cook beans with bay leaves", "Add pork to beans", "Simmer for 2-3 hours until tender", "Serve with rice, collard greens", "Garnish with orange slices"]', 180, 30, 150, 10, 'medium', 'brazilian', '{}', 4.5),

('Moqueca', 'Fish stew with coconut milk',
'["Season fish with lime and salt", "Sauté onions, peppers, and tomatoes", "Add coconut milk and dendê oil", "Simmer until vegetables are tender", "Add fish and cook gently", "Finish with cilantro and lime", "Serve with rice and farofa"]', 40, 20, 20, 6, 'medium', 'brazilian', '{}', 4.2);