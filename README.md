# PyMoDAQ Logo Lab (standalone site)

Design a logo, export it, submit it to a gallery and vote on other people's versions.
No accounts. Free hosting on GitHub Pages; submissions and votes live in a Google Sheet you own.

## Files
- `index.html`: the whole site (one file).
- `apps-script/Code.gs`: the small script that stores submissions and votes in the Sheet.

## Setup (about 30 minutes, once)

### 1. The Google Sheet and script
1. Create a new Google Sheet (name it e.g. "PyMoDAQ logo gallery").
2. Menu **Extensions > Apps Script**. Delete the sample code, paste all of `apps-script/Code.gs`, save.
3. Click **Deploy > New deployment**, type **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Click **Deploy**, authorize when asked (Advanced > Go to project), and copy the **Web app URL** (ends in `/exec`).
5. Test: open `<that URL>?action=list` in a browser. You should see `{"designs":[]}`.

### 2. Point the site at the script
Open `index.html`, find the line `var API = 'PASTE_APPS_SCRIPT_URL_HERE';` and paste your URL between the quotes.

### 3. Publish on your GitHub account
1. Create a repository, e.g. `pymodaq-logo-lab` (public).
2. Upload `index.html` (and, if you like, this README and the `apps-script` folder).
3. **Settings > Pages**: Source = "Deploy from a branch", Branch = `main`, folder `/ (root)`. Save.
4. After a minute the site is at `https://<your-username>.github.io/pymodaq-logo-lab/`.

## Running it
- **Hide an entry:** in the `designs` tab, type `TRUE` in its `hidden` column. It disappears from the gallery.
- **See results:** the `designs` and `votes` tabs are plain sheets; sort or pivot as you like.
- **Change the script later:** edit it, then **Deploy > Manage deployments > Edit > New version**.

## Things to know
- Votes are limited to one per design per browser (stored in the browser) and 40 per browser. A determined person can stuff the ballot by clearing browser data; fine for a friendly community, not for a binding vote. Use the votes as a signal and confirm finalists with a proper poll.
- The script limits each browser to 60 actions per hour, ignores bots that fill a hidden field, strips markup and formula characters from names and notes, and accepts only valid design codes.
- Names and notes are public. The page says so before people submit.
- The Google account that owns the Sheet can see everything. The script itself does not store IP addresses.
- Google Apps Script has daily quotas (generous for this use).
