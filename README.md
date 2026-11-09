CSC 603 – AI-Powered Novel and Story Generator

CSC 603 – Generative AI | Fall 2026

Project Overview

This project is an AI-powered web application that allows users to create customized stories and novels. It will support AI story generation, interactive branching, character and plot consistency, and AI-generated storyboard illustrations.

Technologies Used

* Frontend: React, JavaScript, JSX, CSS, Vite
* Backend: Python, Django, Django REST Framework
* AI: OpenAI API / LLM
* Story Memory: RAG and Vector Database
* Database: SQLite
* Version Control: GitHub

Frontend Features

The React frontend prototype includes:

1. Homepage: Project introduction and navigation.
2. Create Story: Enter story details and customize preferences.
3. Story Outline: Review, edit, regenerate, and approve chapter outlines.
4. Story Reader: Read chapters and navigate between them.
5. Interactive Branching: Choose different story paths.
6. Storyboard Studio: Create scene plans and customize illustration settings.
7. My Stories: Save, search, continue, and delete stories.
8. Authentication: Login, Registration, and Forgot Password interfaces.

User Input Options

Users can customize the story title, description, genre, writing style, characters, setting, chapter count, chapter length, target audience, and ending type. They can also select story paths and storyboard settings.

User Workflow

Homepage → Create Story → Generate Outline → Approve Outline → Read Chapter → Choose Story Path → Generate Next Chapter → Create Storyboard → Save Story

Backend Development

Completed

* Django project setup and configuration.
* Django REST Framework and CORS configuration.
* SQLite database and Story model.
* Health Check API (GET /api/health/).
* Story API (GET /api/stories/, POST /api/stories/).
* React Create Story form connected to Django.
* Successfully tested story creation and database storage (HTTP 201 Created).

Remaining

* User authentication and account management.
* Chapter database model and storage.
* Multi-Agent Story Generation (Planning, Writing, and Review Agents).
* RAG Story Memory and character consistency checking.
* Interactive branching backend logic.
* AI storyboard image generation.
* Database integration for chapters, choices, and storyboards.

Testing

The frontend was tested locally using a sample story called The Lost Kingdom. Testing included navigation, form validation, outline editing, chapter reading, branching choices, storyboard planning, and browser-based story storage.

The React-to-Django connection was also tested successfully using the Story API.

Note: Most frontend features still use sample data. Real AI generation and database-backed story management require further backend development.

How to Run

1. Clone the Repository

git clone https://github.com/Kaung647/CSC603-Project.git
cd CSC603-Project

2. Run the Frontend

cd frontend/react-app
npm install
npm run dev

Frontend: http://localhost:5173/

3. Run the Backend

Open another terminal from the project root:

cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver

Backend: http://127.0.0.1:8000/

Team Members

* Brandon Sanchez
* Kaung Khant Kyaw
* Johnson Ni

Project Status

* Frontend: Prototype completed.
* Backend: Initial Django APIs and Story database completed.
* React–Django Integration: Story creation connected and tested.
* AI Integration: Not started.
* RAG and Storyboard Generation: Planned.

Next Step: Implement the Chapter database model and AI Planning Agent to generate real chapter outlines.