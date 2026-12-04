# Migration from JSON to MySQL

## What Changed

1. **Database**: Switched from JSON file storage to MySQL
2. **File Uploads**: Added support for uploading images, videos, GIFs, and stickers
3. **File Storage**: Files are stored in `backend/uploads/` directory

## Setup Steps

### 1. Install MySQL

Download and install MySQL Server:
- Windows: https://dev.mysql.com/downloads/mysql/
- Or use XAMPP/WAMP (includes MySQL)

### 2. Create Database

```sql
CREATE DATABASE meme_maker;
```

### 3. Configure Environment

Create `backend/.env` file:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=meme_maker

ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
ADMIN_TOKEN=admin-secret-token-change-in-production

PORT=3001

UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760
```

### 4. Install Dependencies

```bash
cd backend
npm install
```

### 5. Start Server

```bash
npm run dev
```

The database tables will be automatically created on first run.

## File Upload Features

- **Supported Formats**:
  - Images: JPEG, PNG, GIF, WebP
  - Videos: MP4, WebM, QuickTime, AVI
  - GIFs: Animated GIFs
  - Stickers: Image formats

- **Upload Location**: `backend/uploads/`
- **Max File Size**: 10MB (configurable)
- **File Serving**: Files are served at `http://localhost:3001/uploads/`

## Admin Dashboard

The admin dashboard now supports:
- **File Upload**: Upload images/videos/GIFs directly
- **URL Input**: Or provide a URL to an existing file
- **Auto Type Detection**: File type is automatically detected from uploaded file

## API Changes

- All database operations are now async
- File uploads use `multipart/form-data`
- GET endpoints remain public (no auth required)
- POST/PUT/DELETE endpoints require authentication

## Data Migration

If you have existing data in `database.json`:
1. Export the JSON data
2. Manually import into MySQL, or
3. Start fresh (sample data will be initialized automatically)


