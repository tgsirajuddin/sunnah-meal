const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");

// used mealplan.json store meal plan data crud
const dataPath = path.join(app.getPath('userData'), "mealplan.json");

// fx read from file
function readData() {
    if (!fs.existsSync(dataPath)) fs.writeFileSync(dataPath, "[]");
    try {
        return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    } catch (e) {
        console.error("Error reading mealplan data:", e);
        return [];
    }
}

// fx write data to file
function writeData(data) {
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf8');
}

function createWindow() {
    const win = new BrowserWindow({
        width: 1000, 
        height: 800, 
        webPreferences: {
            preload: path.join(__dirname, "preload.js"), 
            contextIsolation: true 
        },
    });
    win.loadFile("index.html");
}

app.whenReady().then(createWindow);

// --- IPC HANDLERS CRUD MEAL PLAN ---

//(READ)
ipcMain.handle("get-meal-plan", () => readData());

//(CREATE)
ipcMain.handle("add-meal", (event, meal) => {
    const data = readData();
    data.push(meal);
    writeData(data);
    return data;
});

//(DELETE)
ipcMain.handle("delete-meal", (event, id) => {
    let data = readData();
    // Bandingkan id
    data = data.filter((m) => m.id != id); 
    writeData(data);
    return data;
});

//(UPDATE)
ipcMain.handle("edit-meal", (event, updatedMeal) => {
    let data = readData();
    const index = data.findIndex((m) => m.id == updatedMeal.id); 
    
    if (index !== -1) {
        data[index] = { ...data[index], ...updatedMeal }; 
        writeData(data);
    }
    return data;
});