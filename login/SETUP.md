# Login tickets: setup

Two parts. Part 1 makes the database (about 5 minutes). Part 2 makes the private sheet that prints tickets and collects results.
Buttons in Firebase get renamed now and then, so a label may differ a little.

## Part 1. The database (personal Google account)
1. Go to **console.firebase.google.com**, signed in with your **personal** account. **Create a project**, name it `math-tickets`. Turn Google Analytics **off**. Stay on the free **Spark** plan: no card.
2. **Authentication** > **Get started** > **Email/Password** > turn on the first switch only > **Save**. (No student email is used. Firebase wants an email shape, so OTTER27 becomes `otter27@tickets.example.com`, an address that can't exist.)
3. **Firestore Database** > **Create database** > **Standard edition** > keep the name `(default)` > pick a location in the eastern US (this can't be changed later) > **production mode** > **Create**.
4. In Firestore, open the **Rules** tab. Replace everything there with the text of [firestore.rules](firestore.rules) and press **Publish**.
5. The gear > **Project settings** > **General** > **Your apps** > the **</>** button. Nickname `math sites`, leave Hosting off, **Register app**. Copy the `apiKey` and `projectId` lines. These two are meant to be public.

They go in the `FB` line at the top of `js/login.js`.

## Part 2. The private sheet (school Google account)
1. Make a new Google Sheet called `Login tickets (PRIVATE)`. Don't share it.
2. **Extensions > Apps Script**. Delete what is there, paste in all of [Tickets.gs](Tickets.gs), **Save**.
3. In Firebase: the gear > **Project settings** > **Service accounts** > **Generate new private key**. A file downloads. **This file is a master key. Don't email it, post it or paste it into a chat.**
4. In Apps Script: the gear (**Project Settings**) > **Script properties** > add `SERVICE_KEY`, and paste in the whole text of that file. Then delete the file.
5. Reload the sheet. A **Tickets** menu appears. In the **Roster** tab, fill in Name and Period only. Start with a few made-up students.
6. **Tickets > Make tickets for new students** (Google asks you to allow it the first time), then **Print tickets**.
7. **Tickets > Collect results every hour** keeps the period tabs up to date.

## Good to know
- **Lost ticket:** the code is in the Roster tab. To replace it, click the student's row, then **New secret code for the selected student**.
- **Real students:** **Bring in students from my mother file** copies names, periods and IDs into the Roster tab. It never changes the mother file, and nothing goes online until you make tickets.
- **A student leaves, or a family asks:** **Delete the selected student's online data**.
- Only code names, secret codes, periods and game data are online. Names stay in the sheet.
- A student could fake their own progress from the browser. They can't see or change anyone else's.
