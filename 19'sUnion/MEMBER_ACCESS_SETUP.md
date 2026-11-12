# Owner-only member details setup

The member directory is public and shows each member's photo, name, and ID. Only the owner login can retrieve profile details. No per-member passwords are used. The financial workbook remains separate and unchanged.

## 1. Restrict the member workbook

In Google Sheets, set **General access** to **Restricted**. Keep the Google account that owns the member Apps Script project as an editor. Limit Apps Script project editors to trusted maintainers because they can read Script Properties.

## 2. Update the member API script

Copy `backend/apps-script/Code.gs` into the Apps Script project whose deployed URL matches `MEMBER_API_URL` in `js/main.js`. Do not update the separate account API project. The member API reads the `MemberDetails` tab from its dedicated workbook, with headers on row 4; the existing financial spreadsheet configuration stays unchanged.

## 3. Configure the owner credentials

From the Apps Script editor, run `initializeAuthPeppers()` once. It creates an owner-only pepper without displaying it and removes leftover temporary member-pass setup properties. Keep the existing `OWNER_AUTH_PEPPER`, `OWNER_PASS_HMAC`, and `OWNER_KEY_HMAC` properties if your owner setup already succeeded.

In **Project Settings → Script Properties**, temporarily add:

- `OWNER_PASS_SETUP` — a new random pass of at least 20 characters
- `OWNER_KEY_SETUP` — a different new random key of at least 32 characters

Save the properties, return to the editor, and run `finalizeOwnerAuthSetup()`. It stores HMAC verifiers and removes the temporary plaintext properties. Do not reuse credentials shared in chat or place credentials in source code or the workbook. If you already ran this successfully, do not set the temporary properties again.

## 4. Remove old member pass values

Run `clearLegacyMemberPassHashes()` once from the Apps Script editor. It clears only the old values under the `PassHash` column; it does not change member IDs, names, photos, or profiles. The owner-only version does not use member pass values.

## 5. Deploy and publish

In the member API project, choose **Deploy → Manage deployments**, edit the existing web app deployment, select **New version**, and deploy. Execute as the deploying account that has access to the restricted member workbook. The static website needs the API endpoint to accept anonymous requests; the owner action still checks both credentials on the server.

Publish `Index.html`, `js/main.js`, and `sw.js` through the existing website hosting process. The owner view clears and relocks after logout, after ten minutes, or when leaving the Members page.

Profile details must reach the owner's browser to be displayed. Use owner access only on a trusted device.
