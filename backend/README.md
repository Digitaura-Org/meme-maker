# Meme Maker Backend API

Backend server for managing categories and memes for the Meme Maker website.

## Features

- RESTful API for categories and memes
- JSON file-based storage (no native dependencies required)
- Support for subcategories
- Like and download tracking
- Search and filtering capabilities

## Setup

1. Install dependencies:
```bash
cd backend
npm install
```

2. Start the development server:
```bash
npm run dev
```

The server will run on `http://localhost:3001` by default.

## API Endpoints

### Categories

- `GET /api/categories` - Get all categories with subcategories
- `GET /api/categories/:id` - Get a single category
- `POST /api/categories` - Create a new category
- `PUT /api/categories/:id` - Update a category
- `DELETE /api/categories/:id` - Delete a category

### Subcategories

- `GET /api/categories/:categoryId/subcategories` - Get all subcategories for a category
- `POST /api/categories/:categoryId/subcategories` - Create a subcategory
- `PUT /api/categories/subcategories/:id` - Update a subcategory
- `DELETE /api/categories/subcategories/:id` - Delete a subcategory

### Memes

- `GET /api/memes` - Get all memes (supports query params: category, subcategory, search, limit, offset)
- `GET /api/memes/:id` - Get a single meme
- `POST /api/memes` - Create a new meme
- `PUT /api/memes/:id` - Update a meme
- `DELETE /api/memes/:id` - Delete a meme
- `POST /api/memes/:id/like` - Increment like count
- `POST /api/memes/:id/download` - Increment download count

## Database

The database is automatically created as a JSON file in `backend/data/database.json` on first run. Sample data is initialized if the database is empty. The JSON file format makes it easy to inspect and backup your data.

## Environment Variables

- `PORT` - Server port (default: 3001)

