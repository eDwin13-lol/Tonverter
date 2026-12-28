# Step-by-Step Guide: Connecting Tonverter to Google Drive

This beginner-friendly guide walks you through **every single click, menu, button position, and field** required to connect **Tonverter** to your Google Drive.

You only need to do the Google Cloud setup **once**. It is completely free for personal use (no credit card required for Google Drive API / Google Picker API).

---

## What You Will Get at the End

By the end of this guide, you will have **3 values** to paste into Tonverter:

| Value | Looks Like | Required? |
| :--- | :--- | :--- |
| **OAuth 2.0 Client ID** | `1234567890-abc123def.apps.googleusercontent.com` | Yes (for Google Picker & uploading back to Drive) |
| **Google Picker API Key** | `AIzaSyB1234567890abcdef...` | Yes (for Google Picker & public Drive links) |
| **Google Cloud Project Number (App ID)** | `123456789012` | Optional (recommended for Google Picker) |

> **Tip:** Open a blank Notepad/Notes window so you can temporarily paste these 3 values as you create them.

---

## Part 1: Find Your Tonverter Website Address (Origin)

Before going to Google Cloud, you need the exact address where you open Tonverter.

- **If running Tonverter locally on your computer:** Look at your browser's address bar at the top of the screen. It is usually:
  ```text
  http://localhost:5173
  ```
- **If deployed online (e.g., Vercel, Netlify, GitHub Pages, custom domain):** Copy the base URL from your browser's address bar, for example:
  ```text
  https://tonverter.vercel.app
  ```

> **Important rule:** Do **NOT** include a trailing slash `/` or anything after the port/domain.
> - Correct: `http://localhost:5173`
> - Wrong: `http://localhost:5173/`

---

## Part 2: Create a Google Cloud Project

1. Open your browser and go to: **https://console.cloud.google.com/**
2. Sign in with your Google account (if prompted to agree to Terms of Service, check the box and click **Agree and Continue** in the bottom-right of the popup).
3. Look at the **top-left blue/white bar** of Google Cloud Console. Right next to the "Google Cloud" logo, there is a **project dropdown button** (it may say **Select a project** or the name of an existing project). Click it.
4. A popup window titled **Select a resource** appears in the center of the screen. Click the **New Project** button in the **top-right corner** of that popup window.
5. On the **New Project** page:
   - **Project name:** Type `Tonverter` (or any name you like).
   - **Location:** Leave it as **No organization** (default).
6. Click the blue **Create** button below the form.
7. Wait 5–10 seconds. A notification bell icon in the **top-right corner** will show a green checkmark when it is ready.
8. Click the **project dropdown button** in the **top-left bar** again, and click **Tonverter** in the list so it is selected as your active project.
9. **Save your Project Number (App ID):**
   - Look at the **Welcome** / **Project info** card on the left side of the dashboard.
   - Find the line labeled **Project number** (it is a 12-digit number, **not** Project ID).
   - Copy that number into your Notepad and label it **App ID**.
   - *(If you don't see it, click the **☰ Navigation menu** button in the very top-left corner → **Cloud Overview** → **Dashboard**, and look in the **Project info** box.)*

---

## Part 3: Enable the Two Required Google APIs

Tonverter needs **Google Drive API** and **Google Picker API** turned on.

### 3A. Enable Google Drive API
1. Click the **☰ Navigation menu** (three horizontal lines) in the **very top-left corner** of the screen.
2. In the left sidebar, hover over or click **APIs & Services**.
3. In the submenu, click **Library**.
4. In the **center** of the page, click the search bar labeled **Search for APIs & Services**.
5. Type **`Google Drive API`** and press **Enter**.
6. Click the card labeled **Google Drive API** (by Google).
7. On the next page, click the blue **Enable** button near the top-left (under the API title).
8. Wait a few seconds until it redirects you to the Google Drive API overview page.

### 3B. Enable Google Picker API
1. Click the **☰ Navigation menu** in the **very top-left corner** → **APIs & Services** → **Library** again.
2. Click the **Search for APIs & Services** bar in the center.
3. Type **`Google Picker API`** and press **Enter**.
4. Click the card labeled **Google Picker API** (by Google).
5. Click the blue **Enable** button near the top-left.
6. Wait a few seconds until it finishes enabling.

---

## Part 4: Set Up the OAuth Consent Screen

Before Google lets you create a Client ID, it asks you to set up the consent screen (the popup where users click "Allow").

1. Click the **☰ Navigation menu** in the **very top-left corner**.
2. Go to **APIs & Services** → **OAuth consent screen**.
   - *(Google's newer UI calls this **Google Auth platform** — if you see a left sidebar with **Overview**, **Branding**, **Audience**, **Clients**, follow the **New UI** labels below. Both set up the exact same thing.)*

### If You See the "Google Auth platform" UI (New UI)
1. Click the blue **Get started** button in the center.
2. **Step 1 — App information:**
   - **App name:** Type `Tonverter`.
   - **User support email:** Click the dropdown and select your Gmail address.
   - Click the blue **Next** button.
3. **Step 2 — Audience:**
   - Select the **External** radio button (works with any regular `@gmail.com` account).
   - Click **Next**.
4. **Step 3 — Contact information:**
   - **Email addresses:** Type your Gmail address and press Enter.
   - Click **Next**.
5. **Step 4 — Finish:**
   - Check the box **I agree to the Google API Services: User Data Policy**.
   - Click **Continue**, then click the blue **Create** button.
6. Now click **Audience** in the **left-hand sidebar** (under Google Auth platform).
7. Under **Test users**, click the **+ Add users** button.
8. In the slide-out panel on the **right side** of the screen, type your Gmail address (and any friends/testers who will use Tonverter, up to 100 people) and press Enter.
9. Click the blue **Save** button at the **bottom** of the right-hand panel.
10. Next, click **Data Access** in the **left-hand sidebar**.
11. Click the **Add or remove scopes** button near the top.
12. In the right-hand slide-out panel, scroll down to the section **Manually add scopes**.
13. Paste this exact URL into the text box:
    ```text
    https://www.googleapis.com/auth/drive.file
    ```
14. Click the **Add to table** button right below that box.
15. Click the blue **Update** button at the **bottom-left** of the slide-out panel.
16. Back on the Data Access page, click the blue **Save** button at the **bottom**.

### If You See the Classic "OAuth consent screen" UI
1. Select the **External** radio button, then click the blue **Create** button.
2. **Page 1 (OAuth consent screen):**
   - **App name:** `Tonverter`
   - **User support email:** Select your Gmail address.
   - Scroll to the bottom under **Developer contact information** and type your Gmail address.
   - Click **Save and continue** at the bottom.
3. **Page 2 (Scopes):**
   - Click **Add or remove scopes** near the top.
   - Scroll down in the right-hand panel to **Manually add scopes**, paste:
     ```text
     https://www.googleapis.com/auth/drive.file
     ```
   - Click **Add to table**, then click the blue **Update** button at the bottom of the panel.
   - Click **Save and continue** at the bottom of the page.
4. **Page 3 (Test users):**
   - Click the **+ Add users** button.
   - Type your Gmail address in the right-hand panel and click **Add**.
   - Click **Save and continue** at the bottom.
5. **Page 4 (Summary):** Click **Back to dashboard** at the bottom.

> **Why `drive.file`?** It is Google's safest, most minimal Drive scope. Tonverter can **only** access files you explicitly select with Google Picker and the converted files it uploads — it cannot read the rest of your Drive.

---

## Part 5: Create Your OAuth 2.0 Client ID

1. In the **left-hand sidebar**, go to:
   - **New UI:** **Google Auth platform** → **Clients**
   - **Classic UI:** **APIs & Services** → **Credentials**
2. Look near the **top** of the main page:
   - **New UI:** Click the **+ Create client** button (top-left of the Clients list).
   - **Classic UI:** Click the **+ Create credentials** button (top center-left), then click **OAuth client ID** in the dropdown menu.
3. **Application type:** Click the dropdown and select **Web application**.
4. **Name:** Type `Tonverter Web`.
5. Scroll down to **Authorized JavaScript origins**:
   - Click the **+ Add URI** button right below the heading.
   - Paste the exact website origin you saved in Part 1:
     - For local development: `http://localhost:5173`
     - For production: `https://your-site.example.com`
   - *(If you use both local and deployed, click **+ Add URI** a second time and add both.)*
   - **Leave "Authorized redirect URIs" completely empty.** Tonverter uses Google Identity Services popup tokens, so it does not use a redirect URI.
6. Scroll to the **bottom-left** and click the blue **Create** button.
7. A popup titled **OAuth client created** appears in the center of the screen.
8. Copy the value under **Client ID** (ends in `.apps.googleusercontent.com`) and save it in your Notepad as **Client ID**.
9. Click **OK** in the bottom-right of the popup.

---

## Part 6: Create Your Google Picker API Key

1. Click the **☰ Navigation menu** in the **very top-left corner** → **APIs & Services** → **Credentials**.
2. Near the **top** of the page, click the **+ Create credentials** button.
3. In the dropdown menu, click **API key**.
4. A popup titled **API key created** appears showing your key (starts with `AIza...`).
5. Click the **copy icon** (two overlapping squares) next to the key, and paste it into your Notepad as **API Key**.
6. Click **Close** in the bottom-right of the popup.

### Strongly Recommended: Restrict Your API Key
Restricting your key prevents anyone else from abusing it.

1. Back on the **Credentials** page, find your new key under **API Keys** and click its name (e.g., **API key 1**).
2. Under **Application restrictions**, select the **Websites** radio button.
3. Under **Website restrictions**, click **Add**.
4. In the **New item** box, paste your website URL with `/*` at the end:
   - Local development: `http://localhost:5173/*`
   - Production: `https://your-site.example.com/*`
5. Click **Done** below the box.
6. Scroll down to **API restrictions**:
   - Select the **Restrict key** radio button.
   - Click the **Select APIs** dropdown.
   - Check the boxes for:
     - **Google Picker API**
     - **Google Drive API** *(needed if you want to paste public "Anyone with the link" Drive URLs)*
   - Click **OK** at the bottom of the dropdown.
7. Click the blue **Save** button at the **bottom** of the page.

> It can take 1–5 minutes for API key restrictions to take effect across Google's servers.

---

## Part 7: Enter Your Keys into Tonverter

You can enter the keys directly in the website UI (fastest for beginners) **or** via `.env.local` (for developers).

### Option A: Directly in the Website (Recommended for Beginners)
1. Open **Tonverter** in your browser.
2. Look at the **top-right corner** of the header bar:
   - Click either the blue **Configure Drive Keys** button, **OR**
   - Click the **gear icon button (⚙)** located at the **far top-right edge** of the header bar (tooltip: *Google Drive API Settings*).
3. A modal dialog titled **Google Drive Credentials** opens in the center of the screen.
4. Fill in the 3 fields from your Notepad:
   - **OAuth 2.0 Client ID** (top box): Paste your `.apps.googleusercontent.com` value.
   - **Google Picker API Key** (middle box): Paste your `AIza...` value.
   - **Google Cloud Project Number (App ID, optional)** (bottom box): Paste your 12-digit Project Number.
5. Click the blue **Save Credentials** button in the **bottom-right corner** of the dialog.
   - *(The dialog closes automatically, and your keys are saved safely in your browser's `localStorage`.)*

> **Other buttons inside this dialog:**
> - **Reset to .env** (bottom-left link): Clears keys saved in the browser and falls back to `.env.local`.
> - **Cancel** (bottom-right, left of Save): Closes the dialog without saving changes.

### Option B: Using `.env.local` (For Developers)
1. In the project root folder, copy `.env.example` to a new file named `.env.local`.
2. Fill in the values:
   ```env
   VITE_GOOGLE_CLIENT_ID=1234567890-abc.apps.googleusercontent.com
   VITE_GOOGLE_API_KEY=AIzaSy...
   VITE_GOOGLE_APP_ID=123456789012
   ```
3. Restart the dev server (`npm run dev`).

---

## Part 8: Connect Your Google Drive Account

1. Look at the **top-right corner** of the Tonverter header bar.
2. The blue button now reads **Connect Google Drive** (next to the **⚙ gear icon**). Click it.
3. A Google sign-in popup window opens:
   - Click your Google account (must be listed under **Test users** in Part 4 if the app is in Testing mode).
   - If you see a warning screen saying **"Google hasn't verified this app"**: this is completely normal for your own personal project in Testing mode. Click **Continue** (at the bottom of the warning card).
   - On the permissions screen, click **Allow** / **Continue** to grant Tonverter access to files you select.
4. The popup closes. In the **top-right corner** of Tonverter, you will now see:
   - A green badge reading **Google Drive Connected**.
   - A **Disconnect** button right next to it (click this anytime to revoke access and sign out).

---

## Part 9: Convert Videos from Google Drive

Once connected, look at the **left card** labeled **Google Drive Videos** (on desktop, it is on the left side; on mobile, it is on top).

### Method 1: Pick Videos from Your Google Drive (Recommended)
1. Click the blue **Pick Videos from Google Drive** button inside the **Google Drive Videos** card.
2. A Google Picker popup window opens showing videos from your Drive.
3. Click a video to select it (hold **Ctrl** on Windows or **Cmd** on Mac to select multiple videos).
4. Click the blue **Select** button in the **bottom-left corner** of the Google Picker popup.
5. Your videos appear in the **Conversion Queue** section at the bottom of the page and start downloading, converting, and uploading automatically.

### Method 2: Paste a Public ("Anyone with the link") Drive URL
This works even if you are **not** signed in with OAuth — it only needs the **Google Picker API Key** saved in Settings (Part 7).

1. Inside the **Google Drive Videos** card, look directly below the blue **Pick Videos from Google Drive** button.
2. Click the URL text box labeled **`https://drive.google.com/file/d/...`**.
3. Paste a Google Drive link whose sharing is set to **Anyone with the link (Viewer)**.
4. Click the **Add Link** button directly to the **right** of the text box.
   - *(Tip: If you are signed in to Drive and have **Save converted file to same Google Drive folder** checked, the converted file will be saved to your own Drive root folder. If you are signed out, it stays in the queue for local download.)*

### Choosing Your Output Format
In the **Format & Quality** card right above the **Google Drive Videos** card:
- **Target Format** (left side): Click **MP4**, **MOV**, **MKV**, or **MP3**.
- **Speed & Quality Preset** (right side): Click **Auto / Remux**, **High Quality**, **Balanced**, or **Compact 720p**.
- **Save converted file to same Google Drive folder** (checkbox, bottom-left): Leave checked to automatically upload converted videos back to Google Drive.
- **Also download to computer** (checkbox, next to it): Check this if you also want a local copy saved automatically to your Downloads folder.
- **Advanced Settings** (button, bottom-right of the card): Click to expand **Video Codec**, **Max Resolution**, **Frame Rate (FPS)**, and **Audio Bitrate** dropdowns.

---

## Troubleshooting Common Errors

| Error / Problem | What Caused It & How to Fix It |
| :--- | :--- |
| **`Error 400: redirect_uri_mismatch` or `origin_mismatch`** | Your website address in **Authorized JavaScript origins** (Part 5) does not exactly match the browser address bar. Check `http` vs `https`, port number (`:5173`), and remove any trailing `/`. |
| **`Error 403: access_denied` ("has not completed the Google verification process")** | The Google account you picked is not added under **Test users** (Part 4). Go to **Google Auth platform → Audience → Test users → + Add users**, add your Gmail, and click **Save**. |
| **Google Picker shows a blank error or `API key not valid`** | Either **Google Picker API** isn't enabled (Part 3B), or the **Website restrictions** on your API key don't include `http://localhost:5173/*` (Part 6). Wait 2–5 minutes after saving key changes. |
| **"Cannot access this Drive link" when pasting a URL** | The file isn't shared publicly. In Google Drive, right-click the file → **Share** → under **General access**, change to **Anyone with the link** (Viewer). Or use **Pick Videos from Google Drive** instead. |
| **Button still says `Configure Drive Keys`** | Both **OAuth 2.0 Client ID** and **Google Picker API Key** are required. Click the **⚙ gear icon** in the top-right corner, verify both fields are non-empty, and click **Save Credentials**. |
| **Access token expired** | Google OAuth access tokens expire after about 1 hour. Click **Connect Google Drive** in the top-right corner to refresh your session, then click the retry button on any failed job in the **Conversion Queue**. |
