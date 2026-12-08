HE AND SHE A+ UNISEX SALON — SUPABASE INTEGRATION PHASE 1

This package keeps the existing multi-page website and adds the initial Supabase integration for customer bookings, franchise enquiries, and administrator sign-in/booking review.

BEFORE UPLOADING WEBSITE FILES:
1. In Supabase SQL Editor, run the included supabase-migration-phase1.sql file.
2. Confirm the migration succeeds.
3. Extract this ZIP on your phone/computer. Open the Heandshesalonassam-main folder.
4. Upload the files INSIDE that folder to the ROOT of your GitHub repository. Do not upload the ZIP itself or the enclosing folder.
5. Replace same-named files when GitHub asks. Keep all files in the repository.
6. Wait for GitHub Pages to deploy, then test booking and admin login.

SUPABASE CONFIG:
supabase-config.js contains the project URL and browser-safe publishable key. Publishable keys are intended for browser use; never put a secret/service_role key in website files.

ADMIN LOGIN:
Use the administrator email/password already created in Supabase Authentication. The account must be registered in public.salon_admins.

PHASE 1 SCOPE:
- Customer booking requests saved to Supabase.
- Franchise enquiries saved to Supabase.
- Supabase Auth administrator sign-in and booking review.
- Existing design and separate pages retained.

NOT YET INCLUDED: shared service/price editing, salon settings sync, and admin photo/video uploads. These require a later integration phase.

IMPORTANT: Test the website after deployment. Do not remove the existing repository or change database secrets.
