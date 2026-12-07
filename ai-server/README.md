# BRANCH AI server

Deploy this Node service to a server host such as Railway. Set environment variables `OPENAI_API_KEY` (secret), `ALLOWED_ORIGINS=https://jgh940618-stack.github.io`, and optionally `OPENAI_MODEL=gpt-4.1-mini`. Set the working/root directory to `ai-server` and start command `npm start`. Copy the public HTTPS backend URL into the BRANCH frontend AI server settings. Never place the OpenAI API key in GitHub Pages, HTML, or localStorage.

Note: Add authenticated user access and durable rate limiting before broad public rollout; the current per-IP limiter is in-memory and is only basic protection. API usage incurs charges.
