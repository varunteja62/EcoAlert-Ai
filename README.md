# EcoAlert-AI

## Overview
**EcoAlert-AI** is an AI-powered environmental monitoring system designed to **analyze, detect, and alert** users about pollution levels, environmental changes, and sustainability metrics.  
It uses **machine learning** and **real-time data visualization** to help communities and organizations take immediate eco-friendly actions.

---

## Features
✅ Real-time environmental data analysis  
✅ Smart alerts for high pollution levels  
✅ Interactive web dashboard for visualization  
✅ AI-based prediction for environmental trends  
✅ Clean and responsive UI design  
✅ Secure backend with FastAPI  
✅ Automated data refresh every 30 seconds  

---

## Project Architecture

### **1. Frontend (User Interface)**
- **Technology Used:** HTML, CSS, JavaScript  
- **Files:**  
  - `index.html` – Main dashboard page  
  - `style.css` – Styles for layout and components  
  - `script.js` – Fetches and updates data dynamically  
- **Features:**  
  - Displays live sensor/environmental data  
  - Updates charts automatically  
  - User-friendly and mobile-responsive design  

### **2. Backend (AI + API Layer)**
- **Technology Used:** Python (FastAPI Framework)
- **Files:**  
  - `main.py` – Main FastAPI app file handling requests  
  - `__pycache__/` – Compiled Python files  
- **Responsibilities:**  
  - Collect and process environmental data  
  - Apply AI models to predict pollution levels  
  - Provide RESTful APIs for frontend integration  
-**https://openweathermap.org/api**
  - API_KEY = os.getenv("AQI_API_KEY", "8123ca84fc4359eac4d52b7342fadd43")
  - API KEY is for real data from openweathermap


## 🧩 Tech Stack
| Layer | Technology |
|-------|-------------|
| **Frontend** | HTML, CSS, JavaScript |
| **Backend** | FastAPI (Python) |
| **Database** | CSV / JSON / SQLite (optional) |
| **Version Control** | Git & GitHub |
| **IDE** | VS Code |

---

##  Installation & Setup

Clone the repository: 

```bash
git clone https://github.com/varunteja62/EcoAlert-Ai.git
cd EcoAlert-Ai

Install dependencies:

copy
Edit
pip install -r requirements.txt

Run the app:

copy
Edit
uvicorn main:app --reload
open the local URL provided in the terminal to start using the app.
