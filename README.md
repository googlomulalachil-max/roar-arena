# ROAR — Arena Duel

## Deploy online (no Node.js needed on either player's computer)

The Node.js server runs on Render. Players only need a web browser.

### 1. Put the project on GitHub
1. Extract this ZIP on your computer.
2. Sign in at https://github.com and create a new repository named `roar-arena`.
3. On the new repository page, choose **Add file → Upload files**.
4. Upload the project files and folders from the extracted folder. Upload `package.json`, `server.js`, `render.yaml`, `README.md`, and the entire `public` folder. Do not upload the ZIP itself.
5. Click **Commit changes**.

### 2. Deploy on Render
1. Sign in at https://render.com.
2. Choose **New → Blueprint** (or **New → Web Service** if Blueprint is not shown).
3. Connect GitHub and select the `roar-arena` repository.
4. If creating a Web Service manually, use:
   - Runtime: **Node**
   - Build command: `npm install`
   - Start command: `npm start`
   - Instance type: **Free**
5. Click **Deploy** and wait for the deploy to finish.
6. Open the public `https://...onrender.com` address shown by Render.

Render installs and runs the server on its own computers. You do not install Node.js or npm on your Windows computer.

### 3. Play with a friend
1. Both players open the same Render URL.
2. Player one clicks **CREATE ROOM** and shares the room code.
3. Player two enters that code and clicks **FIND MATCH**.

You can also both use **FIND MATCH** without a room code.

## Free-hosting note
Render's free web services sleep after 15 minutes without traffic. The first connection after sleep can take around a minute. Active matches can also be interrupted if the service restarts. This is suitable for testing, not guaranteed always-on hosting.

## Controls
Blue: A/D move, W jump, F shoot, Space activates Roar of Mehdi.
Orange: Left/Right move, Up jump, Enter shoot, Space activates Roar of Mehdi.

## Powerups
- **Roar of Mehdi**: a short-range shockwave that damages and launches the rival.
- **Fist of Kenzi**: makes your character three times larger for 8 seconds.
- Heavy Rounds, Rapid Fire, Bouncy Shots, Extra Jump, Spring Legs, Vitality, Thick Skin, Explosive Shots, Lifesteal, Glass Cannon.

This is an original game inspired by the broad physics-arena and between-round upgrade loop of ROUNDS. It does not include ROUNDS' proprietary assets or source code.
