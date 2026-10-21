# RemoveBG

An AI-powered background removal web application using BiRefNet,
FastAPI, React, and TypeScript.

## Features

- AI-powered image background removal
- Transparent PNG output
- React and TypeScript frontend
- FastAPI backend
- BiRefNet-DIS5K inference

## Project Structure

- `bg_remover_backend/` — FastAPI backend and AI inference
- `bg_remover_frontend/` — React frontend

## Requirements

- Python 3.12
- Node.js and npm
- BiRefNet-DIS5K model checkpoint

## Backend Setup

1. Create and activate a Python virtual environment.
2. Install the dependencies from `requirements.txt`.
3. Place the required BiRefNet model files in the configured model directory.
4. Start the FastAPI server.

Example:

```powershell
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

Frontend Setup
Open the frontend directory.
Install the dependencies.
Start the Vite development server.

Example:

npm install
npm run dev
Model Weights

Model checkpoints are not included in this repository because of their
large size. Configure the model path and obtain the required checkpoint
before starting the backend.

Status

Under development.


**One thing to verify:** The README assumes your backend entry point is `app.main:app`, which matches your current backend configuration. Update the example frontend directory name if yours differs.

---

## Step 7: Verify that your model wasn't staged

Before pushing, run:

```powershell
git status

You can also check whether the model checkpoint is being ignored:

git check-ignore -v "bg_remover_backend\models\BiRefNet-DIS5K\model.safetensors"

Adjust the path if your model is stored elsewhere.

If Git reports a matching .gitignore rule, that's good.

Important: .gitignore doesn't automatically remove files that Git was already tracking. If the model or other large files were committed previously, we'll need to remove them from Git's index and potentially clean the repository history.

If you accidentally committed a secret, revoke or rotate it rather than relying on deleting it in a later commit.