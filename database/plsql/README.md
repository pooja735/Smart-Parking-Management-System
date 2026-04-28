## PL/SQL (Oracle-style) scripts for Review 2

This folder contains the required **PL/SQL procedures** and **PL/SQL triggers** (with **exception handling**).

Your current running application uses **MySQL** + Node/Express, but during review you can present these scripts as required PL/SQL artifacts.

### Files
- `parking_procedures.sql`: `reserve_parking_slot` procedure (includes `EXCEPTION` handling)
- `parking_triggers.sql`: triggers to set `parking_slot` to `Occupied` on `entry_log` insert and back to `Available` when an entry log becomes `Completed`

