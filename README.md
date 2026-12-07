# ClauseGuard

ClauseGuard is a contract and terms risk analyzer with OCR/text document scanning, animated risk charts, dual-language (**English & Hindi**) summaries, user and admin authentication, and MySQL-backed session and logout tracking.

## Features

- **Contract & Text Risk Analysis:** Evaluates clauses, terms, and potential red flags with visual risk breakdown charts.
- **Document & OCR Support:** Scans uploaded text/documents and extracts text via OCR (`tesseract.js`).
- **Dual-Language Summaries (English & Hindi):** Generates summaries covering parties, tenure/bonds, fees/rent/penalties, and risky clauses.
- **User & Admin Panels:** Separate User and Admin sign-in flows with MySQL persistence (`clauseguard_db`) and session/logout time tracking.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Framer Motion, Lucide Icons
- **Backend:** Node.js, Express, MySQL (`mysql2`), `bcryptjs`, `dotenv`

## Local Setup

### 1. Database & Backend Configuration
1. Ensure MySQL Server is running locally and create/configure the `clauseguard_db` database.
2. Create `backend/.env` with your database and admin credentials (do not commit `.env` to Git):

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=clauseguard_db
ADMIN_EMAIL=your_admin_email@example.com
ADMIN_PASSWORD=YourAdminPassword
ADMIN_NAME=System Admin
