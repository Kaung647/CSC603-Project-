CSC 603 – AI-Powered Novel and Story Generator

CSC 603 – Generative AI | Fall 2026

1. Project Overview

Our project is an AI-powered web application that allows users to create personalized stories and novels using Generative AI. Users can customize their stories, generate chapter outlines, develop interactive storylines, and create visual storyboards.

Unlike basic AI story generators, our application uses a Multi-Agent AI System and Retrieval-Augmented Generation (RAG) to improve story consistency, character development, and plot continuity across multiple chapters.

2. Technologies Used

Component	Technology
Frontend	React, JavaScript, JSX, CSS, Vite
Backend	Python, Django, Django REST Framework
AI Model	Google Gemini API
AI Architecture	Planning, Writing, and Review Agents
Story Memory	RAG-based Memory System
Database	SQLite
Version Control	GitHub

3. Main Features

Story Creation and Customization

Users can enter a story title, description, genre, writing style, characters, setting, chapter count, and ending preferences.

Multi-Agent AI Story Generation

Our application includes three specialized AI agents:

* Planning Agent: Generates structured chapter outlines based on user input.
* Writing Agent: Generates full story chapters using the approved outline and previous story context.
* Review Agent: Evaluates character consistency, plot continuity, and overall story quality.

RAG Story Memory

The application stores and retrieves important story information, including character details, previous events, and plot developments. This helps the AI maintain consistency when generating additional chapters.

Interactive Story Branching

Users can select different choices after reading a chapter. The AI generates the next chapter based on the selected decision.

AI Storyboard Studio

Users can select chapters, generate scene plans, edit captions, and customize illustration styles.

AI-generated storyboard images are currently under development.

Story Management and Authentication

Users can register, log in, create stories, and access their saved content through the My Stories page.

4. User Workflow

The application follows this process:

1. Create Story
Users enter their story ideas and preferences.

2. AI Planning Agent
Gemini generates a structured outline with chapter titles and summaries.

3. Review and Approve Outline
Users can edit, regenerate, or approve the AI-generated outline.

4. AI Writing Agent
Gemini generates full chapter content based on the approved outline.

5. AI Review Agent and RAG Memory
The system reviews story consistency and retrieves important information from previous chapters.

6. Interactive Story Branching
Users choose how the story continues, and the AI generates additional chapters.

7. Storyboard Studio
Users generate scene descriptions and prepare visual storyboards.

8. Save and Continue
Users can save their stories and return to continue writing.

5. Testing and Evaluation

We tested the application using sample stories, including The Lost Kingdom and The Last Signal.

Testing included:

* Creating stories through the React interface.
* Generating real AI chapter outlines.
* Generating full chapters using Gemini.
* Saving story information in SQLite.
* Retrieving stored story memories through the RAG API.
* Creating storyboard scene plans.

For consistency testing, we established character details such as age, abilities, relationships, and important objects to evaluate whether the AI remembers them across chapters.

Additional testing will focus on measuring contradictions, verifying Review Agent feedback, and checking whether retrieved memories improve story continuity.

6. How to Run the Project

GitHub Repository:
https://github.com/Kaung647/CSC603-Project

Clone the Repository

git clone https://github.com/Kaung647/CSC603-Project.git
cd CSC603-Project

Run the React Frontend

cd frontend/react-app
npm install
npm run dev

Frontend: http://localhost:5173/

Run the Django Backend

Open another terminal from the project root:

cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver

Backend: http://127.0.0.1:8000/

Note: Gemini functionality requires a valid API key configured in the backend environment.

7. Team Members

* Brandon Sanchez
* Kaung Khant Kyaw
* Johnson Ni

8. Next Steps

Our primary remaining development task is implementing AI storyboard image generation.

After completing image generation, we will conduct final testing of the Multi-Agent AI system, RAG memory, character consistency, interactive branching, and story management.

Our goal is to deliver a complete AI-powered storytelling application that combines creative writing, interactive decision-making, and visual storytelling.