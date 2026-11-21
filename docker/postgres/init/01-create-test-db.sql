-- Scripts in /docker-entrypoint-initdb.d run ONCE, when the Postgres data
-- volume is first created. We add a separate database for the test suite so
-- running tests never touches your dev data.
-- (To re-run: `docker compose down -v` deletes the volume, then `up` again.)
CREATE DATABASE expense_tracker_test;
