
const API_KEY = '25e63dc4dc0c4a0c9e525acb1c654245'; 
const BASE_URL = 'https://api.spoonacular.com/recipes';

let lastSearchedRecipes = [];


function searchRecipes() {
    const ingredient = document.getElementById('ingredient-input').value.trim();
    if (!ingredient) {
        alert("Please enter an ingredient to search.");
        return;
    }
    fetchAndDisplayRecipes(ingredient);
}
window.searchRecipes = searchRecipes;

async function fetchAndDisplayRecipes(ingredient) {
    const url = `${BASE_URL}/findByIngredients?apiKey=${API_KEY}&ingredients=${ingredient}`;
    const resultsContainer = document.getElementById('recipe-results');
    resultsContainer.innerHTML = 'Fetching recipes...';

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
        
        lastSearchedRecipes = await response.json(); 
        
        resultsContainer.innerHTML = ''; 
        if (lastSearchedRecipes.length === 0) {
            resultsContainer.innerHTML = '<p>No recipes found. Try a different Sunnah ingredient.</p>';
            return;
        }

        lastSearchedRecipes.forEach(recipe => {
            const recipeDiv = document.createElement('div');
            recipeDiv.className = 'recipe-card';
            recipeDiv.innerHTML = `
                <h3>${recipe.title}</h3>
                <img src="${recipe.image}" alt="${recipe.title}" style="width:100%; height:auto;">
                <p><strong>Used Ingredients:</strong> ${recipe.usedIngredientCount}</p>
                <p><strong>Missed Ingredients:</strong> ${recipe.missedIngredientCount}</p>
                <button onclick="addRecipeToMealPlan(${recipe.id}, '${recipe.title}')" class="add-button">Add to Meal Plan</button>
            `;
            resultsContainer.appendChild(recipeDiv);
        });

    } catch (error) {
        console.error('Error fetching data:', error);
        resultsContainer.innerHTML = `<p>Error fetching recipes: ${error.message}</p>`;
    }
}


// --- CRUD Logic (Meal Plan Management & Shopping List) ---

// READ: Fetch meal plan entries
async function getMealPlan() {
    return await window.electronAPI.getMealPlan();
}


function getShoppingList() {
    return window.electronAPI.getShoppingList();
}

window.addRecipeToMealPlan = async function(recipeId, recipeTitle) {
    
    if (lastSearchedRecipes.length === 0) {
        alert("Please perform a search first before adding a recipe.");
        return;
    }
    
    const recipeIdNum = Number(recipeId);

    const recipeData = lastSearchedRecipes.find(r => r.id === recipeIdNum);
    
    if (!recipeData) {
        alert("Error: Recipe data not found in current search results. Please search again.");
        return;
    }

    // 1. add recipe to meal plan (IPC)
    const newEntry = {
        id: Date.now(), 
        recipeId: recipeIdNum, 
        title: recipeTitle,
        day: 'Not Assigned', 
        notes: ''
    };
    
    // call IPC to main.js
    await window.electronAPI.addMeal(newEntry); 

    // 2. add things (localStorage)
    let shoppingList = getShoppingList();
    recipeData.missedIngredients.forEach(item => {
        shoppingList[item.name] = item.amount; 
    });
    
    // Panggilan IPC untuk simpan Shopping List
    window.electronAPI.setShoppingList(shoppingList);
    
    alert(`Recipe "${recipeTitle}" added! ${recipeData.missedIngredients.length} ingredients added to your shopping list.`);
}


// READ: Display all meal plan entries
window.displayMealPlan = async function() {
    const mealPlan = await getMealPlan(); 
    const listElement = document.getElementById('meal-plan-list'); 

    if (!listElement) return; 
    listElement.innerHTML = '';
    
    if (mealPlan.length === 0) {
        listElement.innerHTML = '<p class="empty-message">Your meal plan is empty. Search for recipes to add them!</p>';
        return;
    }

    mealPlan.forEach(entry => {
        const item = document.createElement('li');
        item.className = 'plan-item';
        item.innerHTML = `
            <div>
                <strong>${entry.title}</strong>
                <p>Meal Day: <span class="day-label">${entry.day}</span></p>
                <p>Notes: ${entry.notes || 'No notes added.'}</p>
                <button onclick="showUpdateForm(${entry.id})" class="edit-button">Edit</button>
                <button onclick="deleteMealPlanEntry(${entry.id})" class="delete-button">Delete</button>
            </div>
        `;
        listElement.appendChild(item);
    });
}


// DELETE: Remove a meal plan entry
window.deleteMealPlanEntry = async function(entryID) {
    if (!confirm('Are you sure you want to delete this meal? This may affect your shopping list.')) return;
    
    await window.electronAPI.deleteMeal(entryID);
    
    alert('Meal entry deleted.');
    displayMealPlan(); // Re-render the list
}


// UPDATE (Part 1): Show the form and pre-fill data
window.showUpdateForm = async function(entryID) {
    const mealPlan = await getMealPlan(); 
    const entry = mealPlan.find(e => e.id == entryID); 

    if (entry) {
        document.getElementById('edit-id').value = entry.id;
        document.getElementById('edit-day').value = entry.day;
        document.getElementById('edit-notes').value = entry.notes;
        document.getElementById('update-form-container').style.display = 'flex'; 
    } else {
        alert('Error: Meal entry not found.');
    }
}

// UPDATE 
window.saveMealPlanEntry = async function() {
    const entryID = parseInt(document.getElementById('edit-id').value); 
    const newDay = document.getElementById('edit-day').value;
    const newNotes = document.getElementById('edit-notes').value;
    
    const updatedMeal = {
        id: entryID,
        day: newDay,
        notes: newNotes
    };
    
    await window.electronAPI.editMeal(updatedMeal);

    document.getElementById('update-form-container').style.display = 'none'; 
    displayMealPlan(); // Re render the list (READ)
    alert('Meal plan entry updated successfully!');
}


// --- PAPARAN SENARAI BAHAN DAPUR ---
window.displayIngredientsNeeded = function() {
    const shoppingList = getShoppingList();
    const listElement = document.getElementById('ingredients-needed-list');
    
    if (!listElement) return;

    listElement.innerHTML = '';
    const ingredientsArray = Object.keys(shoppingList);

    if (ingredientsArray.length === 0) {
        listElement.innerHTML = '<li>You have all the ingredients!</li>';
        return;
    }

    ingredientsArray.forEach(name => {
        const listItem = document.createElement('li');
        listItem.innerHTML = `**${name.charAt(0).toUpperCase() + name.slice(1)}**`;
        listElement.appendChild(listItem);
    });
}

window.clearShoppingList = function() {
    if (confirm('Are you sure you want to clear your shopping list?')) {
        window.electronAPI.clearShoppingList();
        displayIngredientsNeeded();
    }
}