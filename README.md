# SmartFM

## Project Overview

SmartFM is a web-based fleet management system developed for ABC-Trans. It connects customers, staff and drivers throughout the shipment process, from order creation to delivery and invoice payment.

Demo video: [Google Drive](https://drive.google.com/drive/folders/1aj7Ch1JcNH74tKKVI8r_HOC07_3VinFv?hl=vi)

## Implemented Features

- Customer registration and JWT-based login.
- Shipment offering search and order management.
- Staff pricing, rejection and order processing.
- Driver and vehicle assignment management.
- Shipment tracking from assignment to delivery.
- Invoice management and simulated payment.

## Technology & Architecture

- Frontend: React 19, TypeScript, Vite 8 and Tailwind CSS 4.
- Backend: Java 21, Spring Boot 4, Spring Security, JWT and Spring Data JPA.
- Database: PostgreSQL.

### Backend - Layered Architecture

- Controller receives HTTP requests and returns API responses.
- Service contains business rules and manages workflows.
- Repository uses Spring Data JPA to access PostgreSQL.
- Entity represents database data, while DTO transfers data through APIs.

### Frontend - Component-Based Architecture

- Pages manage screen-specific state and user actions.
- Components provide reusable user interface elements.
- API modules communicate with backend REST endpoints.
- Contexts share language and theme settings across the application.

## Setup and Run

The project was developed and tested on Windows. It can be run with any Java and web development IDE, but Visual Studio Code is recommended.

Requirements: Java 21, Node.js, npm and an internet connection. For Visual Studio Code, the Extension Pack for Java and ESLint extensions are recommended.

A local PostgreSQL installation is **not required**. SmartFM uses an existing PostgreSQL database hosted on Supabase, and the backend connects to it directly through JDBC using the configuration provided in `backend/app/src/main/resources/application.yaml`.

The Supabase database already contains the required schema and demonstration data. Therefore, no database server installation, schema creation, migration, SQL import or seed-data setup is needed before running the application.

Open the project root folder in Visual Studio Code, then use two integrated terminals:

### Option 1: Run from Source Code

Start the backend:

```powershell
cd backend/app
.\mvnw.cmd spring-boot:run
```

Start the frontend in another terminal:

```powershell
cd frontend/app
npm install
npm run dev
```

### Option 2: Run Pre-built Files

Run the backend JAR:

```powershell
cd backend/app/target
java -jar app-0.0.1-SNAPSHOT.jar
```

Serve the built frontend in another terminal:

```powershell
cd frontend/app/dist
npx serve -s . -l 5173
```

Open `http://localhost:5173`. The frontend uses `http://localhost:8080` as the default backend URL.

## Demo Accounts & Scenarios

Use the following demo accounts to test each role and the complete workflow:

| Role | Email | Password |
| --- | --- | --- |
| Customer | `kien@gmail.com` | `kien1234*` |
| Staff | `hoan@gmail.com` | `hoan1234*` |
| Driver | `minh@gmail.com` | `minh1234*` |

> **Note:** To complete the workflow correctly, the Customer must select a shipment offering from **SmartFM Hanoi**, which is the branch assigned to the demo Staff and Driver.

1. Customer logs in and creates a shipment order.
2. Staff prepares a price, then the customer confirms the order.
3. Staff assigns a suitable driver and vehicle.
4. Driver updates shipment tracking; the customer views the delivery and pays the invoice through simulated payment.
