CREATE ROLE devdoctor_migrate LOGIN PASSWORD 'devdoctor_migrate_smoke';
CREATE ROLE devdoctor_app LOGIN PASSWORD 'devdoctor_app_smoke';

GRANT CONNECT, CREATE ON DATABASE devdoctor TO devdoctor_migrate;
GRANT CONNECT ON DATABASE devdoctor TO devdoctor_app;
GRANT USAGE, CREATE ON SCHEMA public TO devdoctor_migrate;
GRANT USAGE ON SCHEMA public TO devdoctor_app;

ALTER DEFAULT PRIVILEGES FOR ROLE devdoctor_migrate IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO devdoctor_app;
