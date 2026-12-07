StoryForge AI

Multi-Agent Story Generation & Interactive Storytelling

CSC 603 – Generative AI | Fall 2026

Team Members: Brandon Sanchez, Kaung Khant Kyaw, Johnson Ni

1. Project Overview

StoryForge AI is an AI-powered web application that allows users to create personalized, interactive stories using Generative AI.

The application combines three specialized AI agents, Retrieval-Augmented Generation (RAG), and interactive branching to generate stories while maintaining character and plot consistency across chapters.

Users can customize their stories, generate chapter outlines, make decisions that influence the storyline, and create AI-powered visual storyboards.

2. Technologies Used

Component	Technology
Frontend	React, JavaScript, JSX, CSS, Vite
Backend	Python, Django, Django REST Framework
AI Model	Google Gemini API
AI Architecture	Planning, Writing, and Review Agents
Story Memory	RAG-based Memory System
Image Generation	Cloudflare Workers AI
Database	SQLite
Authentication	Django Token Authentication
Version Control	GitHub

3. Main Features

Story Creation: Customize the title, genre, writing style, characters, setting, chapter count, and target audience.

Multi-Agent AI System:

* Planning Agent: Generates structured chapter outlines.
* Writing Agent: Creates chapters using the approved outline and previous story context.
* Review Agent: Evaluates story quality and consistency.

RAG Story Memory: Stores and retrieves important character details, events, and plot information to improve continuity.

Interactive Branching: Allows users to choose how the story continues, influencing subsequent AI-generated chapters.

AI Storyboard Studio: Creates editable scene plans, captions, and image prompts, with Cloudflare Workers AI integration for illustration generation.

Story Management: Supports user authentication, saved stories, and continued story generation.

4. System Architecture

User
  |
React Frontend
  |
Django REST API
  |
  |---- Google Gemini
  |       |---- Planning Agent
  |       |---- Writing Agent
  |       |---- Review Agent
  |
  |---- RAG Story Memory
  |
  |---- SQLite Database
  |
  |---- Cloudflare Workers AI
          |
          AI Storyboard Images

5. User Workflow

1. Create Story: Enter story preferences and character details.
2. Generate Outline: Planning Agent creates chapter titles and summaries.
3. Approve Outline: Review or edit the generated outline.
4. Generate Chapters: Writing Agent produces story content.
5. Review & Memory: Review Agent evaluates chapters while RAG retrieves relevant context.
6. Interactive Branching: Choose decisions that influence future chapters.
7. Storyboard Studio: Generate scene plans and request AI illustrations.
8. Save & Continue: Access saved stories through My Stories.

6. Testing

The application was tested using sample stories, including The Lost Kingdom and The Last Signal.

Successfully tested:

* AI-generated outlines and chapters.
* React-to-Django API integration.
* Story and chapter database storage.
* RAG memory retrieval.
* Interactive story continuation.
* Storyboard scene planning.

Cloudflare Workers AI image generation has been integrated and requires final end-to-end verification.

7. Installation

GitHub Repository:
https://github.com/Kaung647/CSC603-Project

Clone Repository

git clone https://github.com/Kaung647/CSC603-Project.git
cd CSC603-Project

Backend Setup

cd backend
python3 -m venv venv
source venv/bin/activate
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver

Create backend/.env with the required credentials:

GEMINI_API_KEY=your_gemini_api_key
CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_API_TOKEN=your_cloudflare_api_token

Frontend Setup

Open another terminal from the project root:

cd frontend/react-app
npm install
npm run dev

Frontend: http://localhost:5173/
Backend: http://127.0.0.1:8000/

8. Challenges & Future Improvements

Development challenges included AI API quotas, multi-agent coordination, and maintaining story consistency across chapters.

Future improvements include longer stories, more advanced RAG memory, improved character consistency, and additional storyboard illustration styles.

9. Conclusion

StoryForge AI demonstrates how Generative AI, multi-agent systems, RAG memory, and interactive branching can work together to create personalized storytelling experiences.

By integrating React, Django, Gemini, SQLite, and Cloudflare Workers AI, the project combines AI-assisted creative writing with interactive and visual storytelling.