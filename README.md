# 🌱 GramSwachh – Rural Waste Management & Circular Economy

**Turning Rural Waste into Compost, Biogas & Value**

GramSwachh is a digital platform designed to improve rural waste management by connecting households, waste collectors, recycling units, and Gram Panchayats through a unified system.

The platform encourages waste segregation at source, simplifies waste collection, tracks resource recovery, and promotes sustainable waste utilization in rural communities.

## 🚀 Key Features

- **Household Management:** Register households, residents, farmers, and village locations.
- **Smart Waste Segregation:** Categorize waste into Wet Organic, Agricultural & Dung, Dry Plastic/Metal, Hazardous/E-Waste, and Sanitary waste.
- **Pickup Scheduling:** Allow villagers to request doorstep waste collection.
- **Collector Interface:** View collection requests and verify collected waste.
- **Panchayat Admin Dashboard:** Monitor village waste collection, segregation rates, and operational activities.
- **Waste Management Analytics:** Visualize waste categories and collection statistics.
- **Green Points & Rewards:** Encourage responsible waste segregation through reward points.
- **Waste-to-Value:** Promote composting, biogas generation, recycling, and agricultural reuse.
- **Open Dumping Reports:** Enable reporting of improper waste disposal.
- **Multilingual Interface:** Support accessible interaction through language selection.

## 🎯 Project Objectives

- Reduce improper waste disposal in rural areas.
- Encourage household-level waste segregation.
- Improve waste collection coordination.
- Promote agricultural waste utilization.
- Support village-level circular economy initiatives.
- Encourage community participation through reward systems.

## 🌍 Vision

To build cleaner, smarter, and more sustainable villages by transforming waste into valuable resources through digital innovation.

## 🛠️ Technology Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend:** PHP 8+ REST-style API (`api/api.php`)
- **Database:** MySQL (XAMPP) with auto-schema initialization (`api/db.php`)
- **Localization:** 11 Indian languages split into modular files (`locales/`)

## 📁 Project Structure

```
GramSwachh/
├── index.html              # Application entry point
├── start-server.bat        # XAMPP PHP + MySQL launcher
├── .htaccess               # Apache routing rules
├── .gitignore              # GitHub ignore rules
├── api/                    # PHP + MySQL Backend
│   ├── api.php             # API router (auth, pickups, complaints, points, CMS)
│   ├── db.php              # MySQL connection, schema & seed data
│   └── helpers.php         # Session, CSRF & state synchronization helpers
├── assets/
│   ├── css/
│   │   └── styles.css      # Application styles
│   └── js/
│       ├── app.js          # Frontend logic & live backend sync
│       └── data.js         # Reference categories & offline seed data
├── locales/                # Individual language packs (11 languages)
│   ├── english.js
│   ├── hindi.js
│   ├── kannada.js
│   ├── telugu.js
│   ├── tamil.js
│   ├── marathi.js
│   ├── bengali.js
│   ├── gujarati.js
│   ├── punjabi.js
│   ├── malayalam.js
│   └── odia.js
└── uploads/                # Uploaded dumping evidence photos
```

## 💡 Future Scope

- AI-powered waste classification.
- Intelligent waste collection route optimization.
- Agricultural waste reuse recommendations.
- Advanced waste generation predictions.
- Integration with local recycling and composting units.

**GramSwachh – Waste Less, Recover More, Build Greener Villages.**
