CSC 603 – AI-Powered Novel and Story Generator

Project Overview

This project is developed for CSC 603 – Generative AI at San Francisco State University.

Our goal is to build a web application that allows users to generate creative stories and novels using Generative AI.

Users can enter a story idea, select a genre, customize the writing style and story length, and generate stories using a Large Language Model (LLM).

The application will also support AI-generated illustrations for individual chapters or important scenes.

Main Features

* AI Story Generation: Generate stories based on user-provided text prompts.
* Genre Selection: Choose fantasy, horror, romance, science fiction, and other genres.
* Story Customization: Select story length and writing style.
* Chapter Continuation: Generate additional chapters while maintaining storyline consistency.
* AI Image Generation: Generate illustrations for chapters and important scenes.
* Story Saving: Save generated stories and retrieve them later.
* Character Consistency: Maintain important character and plot information across chapters.

Technologies

Component	Technology
Backend	Python, Django
Frontend	HTML, CSS, JavaScript
AI Text Generation	OpenAI API or open-source LLM
AI Image Generation	Image Generation API
Database	SQLite
Version Control	Git and GitHub

Project Structure

The planned project structure is:

CSC603-Project/
│
├── frontend/
│   ├── templates/
│   │   └── index.html
│   └── static/
│       ├── css/
│       │   └── style.css
│       └── js/
│           └── script.js
│
├── backend/
│   ├── manage.py
│   ├── story_generator/
│   └── stories/
│
├── .gitignore
├── README.md
└── requirements.txt

Installation

1. Clone the Repository

git clone https://github.com/Kaung647/CSC603-Project.git
cd CSC603-Project

2. Create a Virtual Environment

python3 -m venv venv
source venv/bin/activate

3. Install Dependencies

pip install -r requirements.txt

4. Run Django

cd backend
python manage.py migrate
python manage.py runserver

Open your browser:

http://127.0.0.1:8000/

Note: The application is currently under development. AI generation features are not yet implemented.

Development Plan

Phase 1: Project Setup

* Initialize Django.
* Create frontend and backend folders.
* Set up GitHub.

Phase 2: Frontend Development

* Design the homepage.
* Create the story input form.
* Add genre and writing-style selection.
* Display generated stories.

Phase 3: AI Integration

* Integrate an LLM API.
* Generate stories based on user prompts.
* Implement chapter continuation.

Phase 4: Image Generation

* Integrate an image-generation API.
* Generate cover images and chapter illustrations.

Phase 5: Database Integration

* Save stories and chapters.
* Implement story retrieval.
* Maintain character and storyline consistency.

Phase 6: Testing and Presentation

* Test application functionality.
* Fix bugs.
* Prepare the final report and presentation.

Team Members

* Brandon Sanchez
* Kaung Khant Kyaw
* Johnson Ni

Collaboration Guidelines

Each team member should work on their assigned feature branch.

Create a branch:

git checkout -b feature/your-feature

After making changes:

git add .
git commit -m "Describe your changes"
git push -u origin feature/your-feature

Create a Pull Request on GitHub to merge your changes into the main branch.

Do not upload API keys, passwords, or virtual environment files.

Project Status

In Development

Current progress:

* Django project initialized.
* GitHub repository created.
* Frontend and backend folder structure started.
* Django database migrations completed.
* AI integration pending.

Course

CSC 603 – Generative AI
San Francisco State University
Fall 2026# CSC603-Project-
CSC 603 Generative AI Capstone Project – AI-Powered Novel and Story Generator
