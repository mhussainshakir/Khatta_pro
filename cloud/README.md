# H-H Book Photo State & Book Center — Cloud App

## App kaise deploy karein (Vercel — free)

1. **vercel.com** pe jao, GitHub/Google se sign up karo (free)
2. Dashboard mein **"Add New" → "Project"** click karo
3. **"Deploy without Git"** ya drag-drop option dhoondo — is folder ke **teeno files + icons folder** (`index.html`, `manifest.json`, `sw.js`, `icons/`) ko seedha drag-drop kar do
4. Deploy hote hi ek link milega jese: `hh-book-center.vercel.app` — yehi tumhara app ka link hai

## Phone pe install kaise karein (PWA)

- Us link ko Chrome (Android) ya Safari (iPhone) mein kholo
- Chrome: 3-dot menu → **"Add to Home screen"**
- Safari: Share button → **"Add to Home Screen"**
- App ka icon home screen pe aa jayega, bilkul normal app ki tarah khulega

## Firebase login aur Firestore rules

- Firebase Console → **Authentication → Sign-in method** mein **Email/Password** enable karein.
- Firebase Console → **Authentication → Users** se har allowed device user ka account manually banayein. App mein sign-up/account creation nahi hai.
- Har device/browser profile par pehli baar email aur password se login karein. Session us device par save rahegi; agle dafa seedha app khulega. Logout karne ya browser/site data clear karne par dobara login karna hoga.
- Firebase Console → **Authentication → Users** se allowed accounts ke **UIDs** copy karein. Neeche UID placeholder(s) ko apne UID(s) se replace karke Firestore → **Rules** mein publish karein. Unknown accounts ko yahan access nahi milega.
- Rules editor ka poora purana content replace karein—sirf neeche rules ko existing public `match /{document=**}` ke neeche add na karein. Public catch-all rule rehne par woh data ko phir bhi sab ke liye khol sakta hai.

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAllowedUser() {
      return request.auth != null
        && request.auth.uid in ['PASTE_ALLOWED_FIREBASE_AUTH_UID_HERE'];
    }

    match /records/{recordId} {
      allow read, write: if isAllowedUser();
    }

    match /shares/{shareId} {
      allow get: if true;
      allow list: if false;
      allow create, update, delete: if isAllowedUser();
    }
  }
}
```

`shares` mein sirf random token se direct document read allowed hai taake public share links chal sakein; collection listing public nahi. `records` ka har read/write allowlist login maangta hai. Is Cloud Library ke current data paths `records` aur `shares` hain.

## Zaroori settings jo already ho chuki hain

- ✅ Cloudinary (photos) — connected
- ✅ Google Drive (files/documents) — connected
- ✅ Firebase Auth + Firestore — connected

Agar Firebase Auth login ho jaye lekin files load na hon, rules mein apne authenticated user ka UID allowlist mein add karke rules publish karein.

## Baad mein add ho sakne wale features

- Dashboard (aaj kitni files aayin, total customers)
- Auto-delete old files (30 din baad)
- Multiple staff PINs
