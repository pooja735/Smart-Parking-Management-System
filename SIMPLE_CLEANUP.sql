USE smart_parking_db;
-- Try to delete users other than 10. If this fails due to FK, we'll see the error.
DELETE FROM user WHERE user_id != 10;
SELECT * FROM user;
