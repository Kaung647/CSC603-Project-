CSC 603 – AI-Powered Novel and Story Generator

CSC 603 – Generative AI | Fall 2026

Project Overview

This project focuses on developing an AI-powered web application that allows users to create stories and novels based on their own ideas. The application will support AI story generation, interactive storytelling, story memory, and AI-generated storyboard illustrations.

Technologies Used

* Frontend: React, JavaScript, JSX, CSS, Vite
* Backend: Python, Django
* AI Integration: OpenAI API / LLM
* Story Memory: RAG and vector database
* Database: SQLite
* Version Control: GitHub

Frontend Features

The frontend prototype has been developed using React and JavaScript.

1. Homepage: Displays project information and navigation.
2. Create Story: Allows users to enter story details and preferences.
3. Story Outline: Displays chapter outlines that users can edit, regenerate, and approve.
4. Story Reader: Displays chapters and allows users to navigate between them.
5. Interactive Branching: Allows users to choose different paths that affect the storyline.
6. Storyboard Studio: Allows users to create storyboard scene plans and customize illustration settings.
7. My Stories: Allows users to save, continue, search, and delete stories.
8. Authentication: Login, Registration, and Forgot Password interfaces with frontend validation.

User Input Options

Users can customize their stories by entering:

* Story title and description
* Genre and writing style
* Main character and character description
* Story setting
* Number of chapters and chapter length
* Target audience and ending type
* Story branching choices
* Storyboard art style, number of scenes, and image ratio

User Workflow

Homepage → Create Story → Generate Outline → Approve Outline → Read Chapter → Choose Story Path → Generate Next Chapter → Create Storyboard → Save Story

Frontend Testing

The frontend was tested locally using a sample story called The Lost Kingdom.

Testing focused on page navigation, story input validation, outline editing, chapter reading, interactive choices, storyboard scene planning, and saving stories using browser localStorage.

Currently, the frontend uses sample data and image placeholders to demonstrate the application’s functionality.

Backend Development Required

The frontend prototype is completed, but backend development and integration are still required to make the application fully functional.

The backend team needs to develop:

1. Django REST APIs to connect the React frontend to the backend.
2. User Authentication for registration, login, logout, and password reset.
3. Multi-Agent Story Generation using Planning, Writing, and Review Agents.
4. RAG Story Memory to maintain character and plot consistency.
5. Interactive Branching Logic to generate chapters based on user choices.
6. AI Image Generation to create storyboard illustrations.
7. Database Integration to save users, stories, chapters, choices, and storyboards.

Once the backend is implemented, the frontend’s sample data and localStorage functionality will be replaced or supplemented with real API responses and database storage.

How to Run the Frontend

Clone the repository:

git clone https://github.com/Kaung647/CSC603-Project.git
cd CSC603-Project

Navigate to the React application:

cd frontend/react-app
npm install
npm run dev

Open the local URL displayed by Vite, typically http://localhost:5173/.

Team Members

* Brandon Sanchez
* Kaung Khant Kyaw
* Johnson Ni

Project Status

* GitHub Repository: Created
* React Frontend: Prototype completed
* Frontend Testing: Main workflow tested with sample data
* Django Backend: Development required
* AI Integration: Not started
* Database Integration: Not started

Next Step: Develop the Django backend and connect it to the React frontend to enable real AI story generation, RAG memory, interactive branching, storyboard image generation, and persistent story storage.