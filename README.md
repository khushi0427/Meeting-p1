# AI Meeting Intelligence System - Phase 1

This is Phase 1 of the AI Meeting Intelligence System, featuring a complete MERN stack foundation with user authentication and meeting audio file uploading capabilities.

## Project Structure

```
c:\Users\KIIT\OneDrive\Desktop\meeting\
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── meetingController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── uploadMiddleware.js
│   ├── models/
│   │   ├── Meeting.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── meetingRoutes.js
│   ├── uploads/          # Auto-created via Multer
│   ├── .env
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   └── ProtectedRoute.jsx
    │   ├── context/
    │   │   └── AuthContext.jsx
    │   ├── pages/
    │   │   ├── CreateMeeting.jsx
    │   │   ├── Dashboard.jsx
    │   │   ├── Login.jsx
    │   │   ├── MeetingDetails.jsx
    │   │   └── Register.jsx
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── tailwind.config.js
    └── package.json
```

## Prerequisites

- Node.js installed locally.
- A local MongoDB instance running on default port `27017` or change the `MONGODB_URI` string inside `backend/.env` to point to MongoDB Atlas.

## Backend Setup & Execution

1. Open a terminal and navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Install dependencies (already installed during scaffolding, but useful to run once):
   ```bash
   npm install
   ```
3. Start the Express server in development mode:
   ```bash
   npx nodemon server.js
   ```
   *The server runs on `http://localhost:5000`.*

## Frontend Setup & Execution

1. Open another terminal and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
   *The UI is accessible at `http://localhost:5173`. Register an account, log in, and try uploading an audio meeting file!*

## Phase 2: Python AI Transcription Service

### Prerequisites
- Python 3.9+ 
- **FFmpeg**: You MUST install FFmpeg system-wide for the `whisper` model to process audio files.
  - **Windows**: Download from [gyan.dev](https://www.gyan.dev/ffmpeg/builds/), extract, and add the `bin` folder to your System PATH. Confirm by running `ffmpeg -version` in a new terminal.
  - **MacOS**: `brew install ffmpeg`
  - **Linux**: `sudo apt install ffmpeg`

### Python Setup & Execution
1. Open a new terminal and navigate to the `python_service` folder:
   ```bash
   cd python_service
   ```
2. (Optional but recommended) Create and activate a virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On OSX/Linux:
   # source venv/bin/activate
   ```
3. Install the dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the FastAPI server:
   ```bash
   uvicorn main:app --host 0.0.0.0 --port 8000
   ```
*(Note: The first time you upload audio, Whisper will download the `base` language model to your machine).*
