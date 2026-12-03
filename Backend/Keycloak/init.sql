\getenv kc_password KC_DB_PASSWORD
\getenv auth_password AUTH_DB_PASSWORD

CREATE USER keycloak_user
WITH PASSWORD :'kc_password';

CREATE DATABASE keycloak_db
OWNER keycloak_user;

CREATE USER auth_user
WITH PASSWORD :'auth_password';

CREATE DATABASE auth_db
OWNER auth_user;

REVOKE CONNECT ON DATABASE keycloak_db FROM PUBLIC;
REVOKE CONNECT ON DATABASE auth_db FROM PUBLIC;

GRANT CONNECT ON DATABASE keycloak_db TO keycloak_user;
GRANT CONNECT ON DATABASE auth_db TO auth_user;