# Playto Community Feed

A community feed app with text posts, threaded comments (Reddit-style), likes, karma gamification, and a 24h leaderboard.

- **Backend:** Django 4.2 + Django REST Framework (SQLite)
- **Frontend:** React 18 + Vite + Tailwind CSS

## Environment setup

- **Backend:** Python 3.10+
- **Frontend:** Node.js 18+

### Backend

```bash
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Backend runs at **http://127.0.0.1:8000**.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at **http://localhost:3000**. It proxies `/api` to the backend, so you can use the app without CORS issues.

### Create a superuser (optional)

```bash
cd backend
python manage.py createsuperuser
```

Then open http://127.0.0.1:8000/admin to manage data, or use the app’s Register flow.

## Running with Docker

From the project root:

```bash
docker-compose up --build
```

- Backend: http://localhost:8000  
- Frontend (via nginx): http://localhost:3000  

The frontend container proxies `/api` to the backend.

## Tests

```bash
cd backend
python manage.py test apps.leaderboard
```

## API overview

- `GET /api/auth/me/` — current user
- `POST /api/auth/login/` — login (username, password)
- `POST /api/auth/register/` — register
- `POST /api/auth/logout/` — logout
- `GET /api/auth/csrf/` — ensure CSRF cookie is set
- `GET/POST /api/posts/` — list posts, create post
- `GET /api/posts/<id>/` — post detail with nested comments
- `POST /api/posts/comments/` — create comment (post, parent, text)
- `POST/DELETE /api/likes/post/<id>/` — like/unlike post
- `POST/DELETE /api/likes/comment/<id>/` — like/unlike comment
- `GET /api/leaderboard/` — top 5 users by karma in last 24h

See **EXPLAINER.md** for how nested comments, N+1 avoidance, double-like handling, and the 24h leaderboard are implemented.
