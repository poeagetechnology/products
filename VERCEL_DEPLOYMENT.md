# Deploying Multiple Projects on Vercel from This Repository

This repository contains **50 standalone Vite + React + TypeScript demo applications**, one per top-level folder. Every folder already includes its own `package.json` and `vercel.json` configured for Vite (`outputDirectory: "dist"`, SPA rewrites to `/index.html`).

> **Important before pushing to GitHub:** 49 of the 50 subfolders currently contain their own nested `.git/` directory (`Agricultural Machinery Sales & Service ERP` is the only one without it). If you run `git init && git add .` at the root without removing those nested `.git/` directories first, Git will store them as empty gitlinks/submodules and Vercel will not see their source files.

## How to Deploy Any Product on Vercel

1. Push this repository to GitHub (with the nested `.git/` folders removed if you want all 50 tracked as normal folders inside one repo).
2. In the [Vercel Dashboard](https://vercel.com/new), click **Add New → Project** and select this GitHub repository.
3. Click **Edit** next to **Root Directory** and pick the product folder you want to deploy (for example, `AC Field Service & AMC Management System`).
4. Vercel will automatically detect `vercel.json` and `vite` inside that folder:
   - **Framework Preset:** Vite
   - **Output Directory:** `dist`
   - **Build Command:** `npm run build` (as defined in each folder's `vercel.json`)
5. Click **Deploy**. Repeat steps 2–5 for each additional product you want to host from the same repository.

## Optional: Prevent Unnecessary Redeploys on Shared Pushes

In each Vercel project under **Settings → Git → Ignored Build Step**, you can use Vercel's built-in monorepo check so pushing changes to one product doesn't trigger rebuilds for the other 49:

```bash
git diff --quiet HEAD^ HEAD -- .
```

## Notes on Specific Folders

- **No `package-lock.json` (already configured to use `npm install` in `vercel.json`):**
  - `AI-Powered Electronics & Mobile Shop Management System` (`npm install`)
  - `Furniture Inventory & Custom Order Management System` (`npm install --legacy-peer-deps`)
- **Pre-existing `tsc -b` / `vitest` type mismatch in `vite.config.ts`:**
  - `Hotel Property & Reservation Management System`
  - `Industrial Manufacturing & Production Management ERP`
  - Both build cleanly with `vite build`. If Vercel's build fails on `tsc -b`, set the project's Build Command override in Vercel to `npx vite build`.

## Included Products (50)

1. `AC Field Service & AMC Management System`
2. `Agricultural Machinery Sales & Service ERP`
3. `AI-Powered Electronics & Mobile Shop Management System`
4. `Applicant Tracking & Recruitment Management System`
5. `Architecture Project & Client Management Software`
6. `Automobile Dealership Management CRM`
7. `Bakery Billing, Production & Inventory System`
8. `Beauty Parlour Appointment & Billing Software`
9. `Catering Order & Event Management Software`
10. `CCTV Installation, Service & Maintenance CRM`
11. `Chartered Accountant Client, Compliance & Document Management Software`
12. `Civil Engineering Site, Labour & Materials Management System`
13. `Coaching Institute Management Software`
14. `College Management ERP`
15. `Computer Training Institute Management ERP`
16. `Construction Project Management ERP`
17. `Dental Clinic & Patient Management System`
18. `Digital Marketing Campaign & Client Management Software`
19. `Driving School & Student Scheduling System`
20. `Event Planning & Resource Management ERP`
21. `Film Production & Artist Management ERP`
22. `Furniture Inventory & Custom Order Management System`
23. `Garment Manufacturing & Order Management ERP`
24. `Gym Membership & Fitness Management ERP`
25. `Hospital Management ERP`
26. `Hotel Property & Reservation Management System`
27. `Industrial Manufacturing & Production Management ERP`
28. `Interior Design Project & Quotation Management System`
29. `IT Project, Employee & Client Management ERP`
30. `Jewellery Billing & Stock Management System`
31. `Logistics & Transport Management ERP`
32. `Marriage Hall Booking & Billing System`
33. `NGO Donation, Volunteer & Beneficiary Management System`
34. `Online Examination & Learning Management System`
35. `Packers & Movers Booking & Quotation Management System`
36. `Photography Booking & Client Gallery Management System`
37. `Preschool & Parent Communication System`
38. `Real Estate Property & Lead Management CRM`
39. `Restaurant POS & Kitchen Management System`
40. `Salon Membership & Staff Management System`
41. `School Management ERP`
42. `Solar Installation & Project Management CRM`
43. `Taxi Booking & Fleet Management System`
44. `Temple Administration, Donation & Pooja Booking ERP`
45. `Textile Production & Inventory ERP`
46. `Travel Agency & Tour Booking CRM`
47. `Used Vehicle Inventory & Sales Management CRM`
48. `Water Purifier Service & AMC Management System`
49. `Wedding Planning & Vendor Management CRM`
50. `Yoga Class & Subscription Management System`
