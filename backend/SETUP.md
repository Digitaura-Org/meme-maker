# MySQL Database Setup

## Prerequisites

1. Install MySQL Server:
   - Windows: Download from https://dev.mysql.com/downloads/mysql/
   - Or use XAMPP/WAMP which includes MySQL

2. Create a database:
   ```sql
   CREATE DATABASE meme_maker;
   ```

## Configuration

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Update `.env` with your MySQL credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=meme_maker
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

4. Start the server:
   ```bash
   npm run dev
   ```

The database tables will be automatically created on first run.

## File Uploads

- Uploaded files are stored in `backend/uploads/`
- Files are served at `http://localhost:3001/uploads/`
- Maximum file size: 10MB (configurable via `MAX_FILE_SIZE` in `.env`)
- Supported formats:
  - Images: JPEG, PNG, GIF, WebP
  - Videos: MP4, WebM, QuickTime, AVI
  - GIFs: Animated GIFs

## Migration from JSON

If you have existing data in `database.json`, you'll need to:
1. Export the data
2. Import it into MySQL manually, or
3. The server will start fresh with sample data


