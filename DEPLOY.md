# How to deploy AKAK DIDDY (step-by-step)

Follow these steps to get a **public link** that anyone can open in a browser to place bets.

---

## Step 1: Put the project on GitHub

1. Create a new repository on [github.com](https://github.com) (e.g. name: `akak-diddy`). Do **not** add a README or .gitignore yet.
2. On your computer, open a terminal and go to the folder that **contains** the `akak-diddy` folder (e.g. your project root).
3. If this folder is not yet a git repo, run:
   ```bash
   git init
   ```
4. Add and commit everything:
   ```bash
   git add .
   git commit -m "Initial commit"
   ```
5. Add the GitHub repo as remote and push (replace `YOUR_USERNAME` and `YOUR_REPO` with your GitHub username and repo name):
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
   git branch -M main
   git push -u origin main
   ```
   If your code is **inside** a subfolder (e.g. `search/akak-diddy`), you can either:
   - Push the whole repo and in Render set **Root Directory** to that subfolder (e.g. `akak-diddy` or `search/akak-diddy`), or  
   - Create a new repo, copy only the contents of `akak-diddy` into it, and push that repo (then leave Root Directory blank in Render).

---

## Step 2: Sign up / log in to Render

1. Go to **[render.com](https://render.com)**.
2. Click **Get Started** (or **Log in** if you have an account).
3. Sign up or log in with **GitHub** so Render can see your repositories.

---

## Step 3: Create a new Web Service

1. From the Render **Dashboard**, click **New +**.
2. Choose **Web Service**.
3. Find and click your repository (e.g. `akak-diddy` or the repo that contains it). If you don’t see it, click **Configure account** and grant Render access to the right GitHub account/repos.
4. Click **Connect** (or **Next**).

---

## Step 4: Set the service settings

1. **Name**  
   - Leave as suggested (e.g. `akak-diddy`) or type a name you want in the URL.

2. **Region**  
   - Pick one close to you (e.g. **Oregon (US West)**).

3. **Root Directory** (important)  
   - If the **root** of your repo is the `akak-diddy` folder (only the app’s files are in the repo), leave this **blank**.  
   - If the repo has a parent folder and `akak-diddy` is inside it (e.g. `search/akak-diddy`), set Root Directory to:  
     `akak-diddy`  
     (or whatever the folder name is).  
   - Render will run all commands from this folder.

4. **Runtime**  
   - Select **Node**.

5. **Build Command**  
   - Enter exactly:  
     ```bash
     npm install && npm run build
     ```

6. **Start Command**  
   - Enter exactly:  
     ```bash
     npm start
     ```

7. **Instance Type**  
   - Leave **Free** (or choose a paid plan if you prefer).

---

## Step 5: Add environment variable

1. Open the **Environment** section on the same page.
2. Click **Add Environment Variable**.
3. **Key**: `NODE_ENV`  
   **Value**: `production`  
4. Leave any other env vars empty unless you add something later (e.g. a database URL).

---

## Step 6: Deploy

1. Click **Create Web Service** at the bottom.
2. Render will clone your repo, run the build, then start the app. This can take a few minutes.
3. Watch the **Logs** tab. When you see something like “AKAK DIDDY on port 10000 (production)”, the app is running.

---

## Step 7: Get your public link

1. At the top of the service page you’ll see a URL, e.g.:  
   **`https://akak-diddy-xxxx.onrender.com`**
2. That is your **public link**. Open it in any browser (phone, another computer, etc.).
3. Share this link with others; they can open it and place bets. Everyone sees the same live odds and transactions.

---

## Summary checklist

- [ ] Code is on GitHub (repo connected to Render).  
- [ ] Render → New → Web Service → your repo.  
- [ ] **Root Directory** set if the app is in a subfolder (e.g. `akak-diddy`).  
- [ ] **Build Command**: `npm install && npm run build`  
- [ ] **Start Command**: `npm start`  
- [ ] **Environment**: `NODE_ENV` = `production`  
- [ ] Deploy finished; you have a URL like `https://akak-diddy-xxxx.onrender.com`.

---

## Optional: Temporary public link (no deploy)

If you only want a quick link for testing (e.g. with friends) and don’t want to deploy yet:

1. In a terminal, from the **akak-diddy** folder, run:
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```
2. In **another** terminal, run (after installing [ngrok](https://ngrok.com)):
   ```bash
   ngrok http 3001
   ```
3. Use the `https://xxxx.ngrok.io` URL ngrok shows. It will stop working when you stop ngrok or the server.

For a permanent link that others can use anytime, use the Render steps above.
