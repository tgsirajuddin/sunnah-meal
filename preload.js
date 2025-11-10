const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
    // ---------------------------------------------
    // IPC CRUD Handlers 
    // ---------------------------------------------
    
    getMealPlan: () => ipcRenderer.invoke("get-meal-plan"),
    addMeal: (meal) => ipcRenderer.invoke("add-meal", meal),
    deleteMeal: (id) => ipcRenderer.invoke("delete-meal", id),
    editMeal: (meal) => ipcRenderer.invoke("edit-meal", meal),
    

    
    getShoppingList: () => {
        const list = localStorage.getItem('shoppingList');
        try {
            return list ? JSON.parse(list) : {};
        } catch (e) {
            console.error("Error parsing shopping list:", e);
            return {};
        }
    },
    setShoppingList: (list) => localStorage.setItem('shoppingList', JSON.stringify(list)),
    clearShoppingList: () => localStorage.removeItem('shoppingList')
});