# EcoAlert AI – India Air Quality Intelligence

An interactive air quality monitoring dashboard designed to visualize and understand air pollution across India. EcoAlert AI brings together air quality data, pollutant measurements, and an interactive India map to help users explore environmental conditions across different states.

## Project Overview

Air pollution is a major environmental challenge in India. EcoAlert AI aims to make air quality information easier to understand through a centralized, interactive dashboard.

The application uses the OpenWeatherMap Air Pollution API to retrieve air quality information and presents it through a visual dashboard with state-level monitoring, pollution indicators, and pollutant measurements.

## Features

- **Interactive India Map:** Visualize air quality across Indian states and union territories.
- **Multiple Map Metrics:** Switch between Indian National AQI (NAQI), OpenWeatherMap AQI, and PM2.5.
- **AQI Color Visualization:** Different colors represent different pollution levels.
- **National Dashboard:** View overall air quality statistics and summary indicators.
- **State-Level Details:** Explore air quality information for individual regions.
- **Pollutant Monitoring:** View PM2.5, PM10, NO2, O3, SO2, CO, and NH3 measurements.
- **Search and Filtering:** Find specific states and explore their air quality information.
- **Cleanest and Most Polluted Regions:** Identify regions with comparatively better and worse air quality.
- **Automatic Refresh:** Dashboard data refreshes periodically, with a manual refresh option.
- **Responsive Interface:** Designed for desktop and mobile screens.

## Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI |
| Frontend | HTML5, CSS3, JavaScript |
| API | OpenWeatherMap Air Pollution API |
| Geographic Data | GeoJSON |
| Data Visualization | Interactive SVG-based map |
| Server | Uvicorn |
| Version Control | Git and GitHub |

## Project Structure

```text
EcoAlert-AI/
│
├── main.py
├── README.md
├── .gitignore
│
└── static/
    ├── index.html
    ├── style.css
    ├── script.js
    └── india_states.geojson
```

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/varunteja62/EcoAlert-Ai.git
```

### 2. Navigate to the Project Directory

```bash
cd EcoAlert-Ai
```

### 3. Create a Virtual Environment

```bash
python -m venv venv
```

Activate it on Windows:

```bash
venv\Scripts\activate
```

### 4. Install Dependencies

If a `requirements.txt` file is available:

```bash
pip install -r requirements.txt
```

Otherwise, install the dependencies required by `main.py`.

### 5. Configure the API Key

1. Create an account at [OpenWeatherMap](https://openweathermap.org/).
2. Generate an API key.
3. Configure the key using the environment variable or configuration method expected by `main.py`.
4. Keep your API key private. Never upload it to GitHub.

### 6. Start the Application

```bash
uvicorn main:app --reload
```

### 7. Open the Dashboard

Visit:

```text
http://127.0.0.1:8000
```

## API Endpoints

| Endpoint | Description |
|---|---|
| `/` | Serves the dashboard |
| `/get_data` | Retrieves air quality dashboard data |
| `/get_data?force=true` | Forces a fresh data retrieval |

## Air Quality Indicators

EcoAlert AI supports visualization of three important indicators:

**1. Indian National Air Quality Index (NAQI)**

Uses the Indian AQI scale to represent air quality from Good to Severe.

**2. OpenWeatherMap AQI**

Uses the OpenWeatherMap AQI scale from 1 to 5:

- 1 – Good
- 2 – Fair
- 3 – Moderate
- 4 – Poor
- 5 – Very Poor

**3. PM2.5**

Displays fine particulate matter concentration, an important indicator of air pollution.

*Note: OpenWeatherMap AQI and Indian National AQI use different scales and should not be interpreted as equivalent measurements.*

## Screenshots

Add your dashboard screenshots here after capturing them.

Suggested screenshots:

- Main dashboard and national statistics
- Interactive India AQI map
- State-level air quality details
- Pollutant monitoring section

Example:

```markdown
![EcoAlert AI Dashboard](screenshots/dashboard.png)
```

## Future Enhancements

- AI-based air quality forecasting.
- Machine learning models for pollution prediction.
- Historical air quality analysis.
- Pollution trend visualization.
- Weather and air quality correlation analysis.
- Health recommendations based on pollution levels.
- Real-time pollution alerts and notifications.
- Integration of additional environmental data sources.

## Project Goals

The main goal of EcoAlert AI is to make environmental information more accessible and understandable through interactive visualization and intelligent data analysis.

The project also provides a foundation for future AI-driven environmental monitoring and air quality prediction systems.

## Author

**Varun Teja Macharla**

B.Tech – Computer Data Science

Balaji Institute of Technology and Science, Warangal

- GitHub: https://github.com/varunteja62
- LinkedIn: https://linkedin.com/in/varun-teja-macharla-2b768a262

## Contributing

Suggestions, feedback, and contributions are welcome.

If you find an issue or have an idea for improvement, feel free to open an issue or submit a pull request.

## License

This project is intended for educational and portfolio purposes. Add an appropriate open-source license if you plan to distribute it under specific reuse terms.

---

**EcoAlert AI – Making India's Air Quality Easier to Understand.**
