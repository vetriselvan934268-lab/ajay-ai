# Nexora Hub

A Spring Boot student portal with an administrator workspace, private student profiles, MySQL persistence, and an optional AI assistant. The same image-led campus experience is served by Spring Boot and works with XAMPP MySQL or Docker-managed MySQL.

## Run with XAMPP MySQL

1. Install Java 17+ and Maven, then start **MySQL** in the XAMPP Control Panel. Apache is not required.
2. In phpMyAdmin, create a database named `nexora_hub` (or use the MySQL account's permission to create it automatically).
3. Keep the local `.env` file private. It contains the bootstrap administrator credentials and is excluded from Git. The common local XAMPP MySQL setup uses `root` with an empty password; the commands below set those connection values for this run.
4. From PowerShell in this folder, run:

   ```powershell
   $env:BOOTSTRAP_ADMIN_EMAIL = (Select-String '^BOOTSTRAP_ADMIN_EMAIL=' .env).Line.Split('=', 2)[1]
   $env:BOOTSTRAP_ADMIN_PASSWORD = (Select-String '^BOOTSTRAP_ADMIN_PASSWORD=' .env).Line.Split('=', 2)[1]
   $env:DB_URL = 'jdbc:mysql://localhost:3306/nexora_hub?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC'
   $env:DB_USERNAME = 'root'
   $env:DB_PASSWORD = ''
   mvn spring-boot:run
   ```

   If XAMPP uses a MySQL password, set `$env:DB_PASSWORD` to that value instead. Open `http://localhost:8080`.

## Run in Docker

1. Install and start Docker Desktop.
2. Copy `.env.example` to `.env`. Set `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD`, `DB_PASSWORD`, and `MYSQL_ROOT_PASSWORD` to strong values. The existing ignored local `.env` is configured for the administrator account supplied during setup; its database passwords should be changed before using Docker.
3. Run `docker compose up --build` and open `http://localhost:8080`.

MySQL data is persisted in the `nexora_mysql` Docker volume. Stop the services with `docker compose down`; do not use `docker compose down -v` if you want to keep the database.

### Docker app with XAMPP database

Start MySQL in XAMPP, then run `docker compose -f compose.xampp.yaml up --build`. This connects the app container to Windows' XAMPP MySQL through `host.docker.internal`. Set `XAMPP_DB_USERNAME` and `XAMPP_DB_PASSWORD` in `.env` to match XAMPP. Create `nexora_hub` in phpMyAdmin if the MySQL account cannot create databases.

## Deploy to Render

The repository includes `render.yaml` for the Docker web service. Push the project to GitHub, then in Render choose **New → Blueprint**, select the repository, and apply the blueprint. Render builds the existing `Dockerfile` and assigns a public `onrender.com` URL.

Render does not provide a managed MySQL service. Use a separate hosted MySQL provider for production; XAMPP running on your own laptop is not reachable by Render. In the Render service's **Environment** settings, set:

- `DB_URL` to the provider's JDBC URL, for example `jdbc:mysql://<host>:3306/<database>?useSSL=true&serverTimezone=UTC` (use the SSL options required by your provider).
- `DB_USERNAME` and `DB_PASSWORD` to the hosted database credentials.
- `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` to the initial admin account. Enter secrets only in Render's environment settings, not in `render.yaml` or Git.

Wait for the service deploy and health check to pass, then open the `onrender.com` URL shown in the Render dashboard. To use a custom address such as `edushild.ai`, add it under the service's **Settings → Custom Domains**, then configure the DNS records Render provides at your domain registrar. The domain must be registered and DNS must finish propagating before that URL works. Update `.vscode/launch.json` to the actual live URL when ready.

Render may restart or sleep services depending on the selected plan. Use a production database with persistent storage and network access from Render; do not use an ephemeral/local database for student records.

## Deploy the frontend to Vercel

The repository includes `vercel.json` to publish the static frontend from `src/main/resources/static` and forward `/api/*` requests to the Render backend. In Vercel, import the GitHub repository, keep the project root at the repository root, and deploy. Vercel will give the frontend a `vercel.app` URL.

The Vercel deployment serves only the frontend; Spring Boot and MySQL still run separately. Sign-in, student records, and AI will work only while the Render backend and its hosted MySQL database are healthy. If the Render service URL changes, update the API rewrite destination in `vercel.json` and redeploy Vercel.

## Accounts and privacy

The bootstrap administrator is created on the first successful startup only when both `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` are set. Its password is stored as a BCrypt hash. Changing those environment values does not change an existing account's password. Students are created by an administrator with a unique email, student ID, and temporary password. Give the student their email and password through a private channel.

Students can fetch only their own profile. The administrator endpoints require the `ADMIN` role. Never commit `.env`, use the sample/example credentials in production, or expose AI provider credentials in browser code. Use HTTPS when deployed publicly.

## AI assistant

The assistant works without an external AI account for basic profile-aware help. For generated answers, configure an OpenAI-compatible chat-completions provider in the server environment:

- `AI_BASE_URL`, for example `https://api.openai.com/v1` or an internal provider endpoint.
- `AI_MODEL`, the model name accepted by that endpoint.
- `AI_API_KEY`, when the provider requires a key.

Keys stay on the server. The assistant sends only the signed-in student's own profile context and the question to the configured provider. An administrator does not receive student profile context through the assistant. Set `SESSION_COOKIE_SECURE=true` when serving the application over HTTPS; leave it false for local HTTP.

## Database configuration

`DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` are Spring environment variables. The default JDBC URL targets local XAMPP MySQL. Docker Compose overrides it to point at its MySQL service. The screenshot's Hibernate error occurs when MySQL is not running or these values point to the wrong host/database; start MySQL before the application. No Hibernate dialect override can repair an unavailable database.
