# Microsoft Fabric Pipeline Trigger - Azure Function App

A serverless **Azure Function App** (Node.js v4 programming model) built to trigger and pass execution parameters to **Microsoft Fabric Data Pipelines** via the Fabric REST API using an Azure Entra ID Service Principal.

This solution allows external applications, webhooks, or **Power BI reports** (via interactive button links / URL actions) to trigger on-demand Fabric pipeline executions seamlessly.

---

## 📑 Table of Contents

- [Architecture & Workflow](#architecture--workflow)
- [Azure Functions Hosting Plan (Consumption Plan)](#azure-functions-hosting-plan-consumption-plan)
- [End-to-End Setup Guide](#end-to-end-setup-guide)
  - [Step 1: Create Azure Function App](#step-1-create-azure-function-app)
  - [Step 2: Create Microsoft Entra ID App (Service Principal)](#step-2-create-microsoft-entra-id-app-service-principal)
  - [Step 3: Assign Connection & API Permissions](#step-3-assign-connection--api-permissions)
  - [Step 4: Grant Permissions in Power BI & Fabric Workspace](#step-4-grant-permissions-in-power-bi--fabric-workspace)
  - [Step 5: Review & Understand Function App Code](#step-5-review--understand-function-app-code)
  - [Step 6: Deploy Code to Azure Function App](#step-6-deploy-code-to-azure-function-app)
  - [Step 7: Configure Application Settings (Environment Variables)](#step-7-configure-application-settings-environment-variables)
- [Important Caveats & Gotchas](#important-caveats--gotchas)
  - [1. SCM Basic Auth & Publish Profile (`userPWD` REDACTED)](#1-scm-basic-auth--publish-profile-userpwd-redacted)
  - [2. Service Principal Identity vs. User OAuth in Fabric Pipelines](#2-service-principal-identity-vs-user-oauth-in-fabric-pipelines)
- [API Reference & Usage](#api-reference--usage)
- [Local Development](#local-development)

---

## 🏗 Architecture & Workflow

```mermaid
sequenceDiagram
    autonumber
    actor User as User (Browser / Power BI)
    participant Func as Azure Function App
    participant Entra as Microsoft Entra ID (OAuth 2.0)
    participant Fabric as Microsoft Fabric REST API
    participant Pipe as Fabric Pipeline Execution

    User->>Func: GET/POST /api/TriggerPipeline?Key=...&RequestID=...&ReportID=...&StartDate=...&EndDate=...
    Func->>Func: Validate Security Key & Required Query Params
    Func->>Entra: Request Access Token (Client Credentials Grant)
    Entra-->>Func: Return Bearer Token (scope: https://api.fabric.microsoft.com/.default)
    Func->>Fabric: POST /v1/workspaces/{workspaceId}/items/{pipelineId}/jobs/instances?jobType=Pipeline
    Fabric->>Pipe: Start Pipeline with Parameters
    Fabric-->>Func: 202 Accepted / Success Response
    Func-->>User: HTML Visual Confirmation Card (Auto-close timer)
```

---

## 💰 Azure Functions Hosting Plan (Consumption Plan)

This project is optimized for deployment on the **Azure Functions Consumption Plan (Serverless)**.

### Monthly Free Grant per Azure Subscription
Under the Azure Consumption plan, Microsoft provides a monthly free tier:
- **1,000,000 Requests** free per month.
- **400,000 GB-seconds** of compute execution time free per month.

$$\text{GB-seconds} = \text{Memory (GB)} \times \text{Execution Duration (seconds)}$$

> *Example*: If your function uses 128 MB (0.125 GB) of memory and runs for 2 seconds per execution, each execution consumes $0.125 \times 2 = 0.25\text{ GB-seconds}$. 400,000 GB-seconds allows up to 1.6 million executions within the free grant!
>
> 🔗 **Official Reference**: [Azure Functions Pricing Details](https://azure.microsoft.com/en-us/pricing/details/functions/)

---

## 🚀 End-to-End Setup Guide

### Step 1: Create Azure Function App
1. Go to the [Azure Portal](https://portal.azure.com/).
2. Search for **Function App** and click **Create**.
3. Configure the following settings:
   - **Hosting Plan**: Select **Consumption (Serverless)**.
   - **Runtime Stack**: **Node.js** (e.g., Node.js 18 LTS or Node.js 20 LTS).
   - **Operating System**: **Windows** or **Linux** (matches deployment preference).
   - **Storage Account**: Select or create a standard storage account.
4. Click **Review + Create**, then **Create**.

---

### Step 2: Create Microsoft Entra ID App (Service Principal)
To allow Azure Functions to authenticate with Microsoft Fabric:
1. Navigate to **Microsoft Entra ID** (Azure Active Directory) in Azure Portal.
2. Under **Manage**, select **App registrations** > **New registration**.
3. Provide a name (e.g., `Fabric-Pipeline-Trigger-SP`) and click **Register**.
4. Note down:
   - **Application (client) ID**
   - **Directory (tenant) ID**
5. Go to **Certificates & secrets** > **Client secrets** > **New client secret**.
6. Enter a description and expiration period, then click **Add**.
7. **Immediately copy the Secret Value** (it will not be shown again).

---

### Step 3: Assign Connection & API Permissions
1. Under the App Registration, go to **API permissions** > **Add a permission**.
2. Select **Microsoft Graph** / **Power BI Service** / **Azure Data Lake / SharePoint** depending on what resources your pipeline touches.
3. Add appropriate permissions (such as `Item.ReadWrite.All` or `Pipeline.ReadWrite.All` if using Fabric APIs, or Microsoft Graph application permissions if interacting with OneDrive / SharePoint).
4. Click **Grant admin consent for <Tenant>**.

---

### Step 4: Grant Permissions in Power BI & Fabric Workspace

#### A. Enable Service Principal Access in Power BI Admin Portal
1. Open the [Power BI Admin Portal](https://app.powerbi.com/admin-portal).
2. Go to **Tenant settings** > **Developer settings**.
3. Enable **Allow service principals to use Power BI APIs** (or **Allow service principals to use Fabric APIs**).
4. Apply to the entire organization or add a Security Group that contains your Service Principal.

#### B. Grant Workspace Access in Microsoft Fabric
1. Go to [Microsoft Fabric](https://app.fabric.microsoft.com/).
2. Open the target workspace containing the pipeline.
3. Click **Manage access** > **+ Add people or groups**.
4. Search for your Service Principal name / App ID created in Step 2.
5. Assign the role **Contributor** or **Admin** (Contributor is sufficient to run pipelines).

---

### Step 5: Review & Understand Function App Code
The code in `src/functions/TriggerPipeline.js`:
- Exposes an HTTP endpoint (`TriggerPipeline`) accepting `GET` and `POST` requests.
- Validates a security `Key` and query parameters:
  - `Key`: Validation secret token.
  - `RequestID`: Execution or batch request ID.
  - `ReportID`: Associated report ID.
  - `StartDate`: Extraction start date.
  - `EndDate`: Extraction end date.
- Requests an OAuth 2.0 token using client credentials from `https://login.microsoftonline.com/{TENANT_ID}/oauth2/v2.0/token` with scope `https://api.fabric.microsoft.com/.default`.
- Triggers the Fabric pipeline job via:
  ```http
  POST https://api.fabric.microsoft.com/v1/workspaces/{WORKSPACE_ID}/items/{PIPELINE_ID}/jobs/instances?jobType=Pipeline
  ```
- Returns a rich, user-friendly HTML card with an automatic 3-second countdown window closure.

---

### Step 6: Deploy Code to Azure Function App

You can choose either of the following two deployment methods:

#### Method 1: Deploy via VS Code Azure Extension (Recommended for Development)
1. Install the **Azure Functions** extension (`ms-azuretools.vscode-azurefunctions`) in VS Code.
2. Sign in to your Azure Account in VS Code.
3. In the VS Code Azure panel, expand your subscription and locate your Function App under **Function App**.
4. Right-click your Function App and select **Deploy to Function App...**.
5. Select the project root folder (`FabricTrigger`).
6. Confirm the deployment prompts and wait for the upload to finish.

#### Method 2: Deploy using Publish Profile & Batch Script (`Deploy/deploy.bat`)
This repository includes a standalone deployment package in the `Deploy/` directory.

1. Ensure **SCM Basic Auth** is enabled on the Function App (see [SCM Basic Auth Gotcha](#1-scm-basic-auth--publish-profile-userpwd-redacted)).
2. Download the latest **Publish Profile** from the Azure Portal overview page.
3. Save / overwrite the file at:
   ```text
   Deploy/fabric-trigger-api.PublishSettings
   ```
4. Package the project code into `Deploy/FabricTrigger.zip` (including `src`, `host.json`, `package.json`, `package-lock.json`, and `node_modules` or dependencies).
5. Double-click or execute the batch script:
   ```cmd
   cd Deploy
   deploy.bat
   ```
   This invokes `deploy.ps1`, which reads the ZipDeploy endpoint and credentials from `fabric-trigger-api.PublishSettings` and uploads the zip package directly to Kudu (`/api/zipdeploy`).

---

### Step 7: Configure Application Settings (Environment Variables)

In the Azure Portal, open your Function App, go to **Settings** > **Configuration** (or **Environment variables**), and set the following key-value pairs:

| Variable Name | Description | Example |
| :--- | :--- | :--- |
| `TENANT_ID` | Microsoft Entra Directory (tenant) ID | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |
| `CLIENT_ID` | Service Principal Application (client) ID | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |
| `CLIENT_SECRET` | Service Principal client secret value | `your-secret-value` |
| `WORKSPACE_ID` | Microsoft Fabric Workspace GUID | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |
| `PIPELINE_ID` | Microsoft Fabric Pipeline Item GUID | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |

Save the configuration and restart the Function App.

---

## ⚠️ Important Caveats & Gotchas

### 1. SCM Basic Auth & Publish Profile (`userPWD` REDACTED)
> **Problem**: By default, Azure disables SCM Basic Authentication on new Function Apps for security. If you download a Publish Profile while SCM Basic Auth is off, the `userPWD` property in the `.PublishSettings` XML file will be masked as `REDACTED`, causing deployment scripts (`deploy.ps1` / `deploy.bat`) to fail with authentication errors.

**Solution**:
1. Go to your Function App in Azure Portal.
2. Go to **Settings** > **Configuration** > **General settings** (or **Deployment Center** > **FTPS credentials**).
3. Toggle **SCM Basic Auth Publishing Credentials** to **On** (or enable Basic Auth via Azure CLI / Bicep).
4. Click **Save**.
5. **Download a fresh Publish Profile** (`Get publish profile` button) and replace `Deploy/fabric-trigger-api.PublishSettings`.

---

### 2. Service Principal Identity vs. User OAuth in Fabric Pipelines
> **Problem**: If your Microsoft Fabric Pipeline contains activities or connections configured with **OAuth 2.0 User Identity** (e.g., SharePoint Online, OneDrive, SQL Authentication, Dataflows, Fabric Notebooks, Lakehouse shortcuts), triggering the pipeline via Service Principal will fail with authorization or missing user token errors because there is no interactive user session.

**Solution**:
1. **SharePoint / OneDrive / Graph Connections**: Ensure the Service Principal has been granted corresponding Application Permissions (e.g., `Sites.ReadWrite.All`, `Files.ReadWrite.All`) in Microsoft Entra ID with admin consent.
2. **Fabric Lakehouse / Dataflow / SQL**: Use **Service Principal Authentication** or **Organizational Account Service Account** within the Fabric Connection manager rather than individual personal credentials.
3. Check the pipeline activities to confirm all data source connections permit Service Principal invocation.

---

## 📡 API Reference & Usage

### Endpoint
```http
GET/POST https://<your-function-app-name>.azurewebsites.net/api/TriggerPipeline
```

### Query Parameters

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `Key` | String | Yes | Security authorization key configured in code. |
| `RequestID` | String | Yes | Unique identifier for tracking the execution request. |
| `ReportID` | String | Yes | Associated Power BI / system report identifier. |
| `StartDate` | String | Yes | Start date for pipeline processing (e.g. `2026-08-01`). |
| `EndDate` | String | Yes | End date for pipeline processing (e.g. `2026-08-31`). |

### Example Request URL (for Power BI Button / Browser Link)
```text
https://fabric-trigger-api.azurewebsites.net/api/TriggerPipeline?Key=dyVks34j5lPcdTkE&RequestID=REQ-20260831-01&ReportID=REP-FINANCE-001&StartDate=2026-08-01&EndDate=2026-08-31
```

---

## 💻 Local Development

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or v20 LTS recommended)
- [Azure Functions Core Tools](https://learn.microsoft.com/en-us/azure/azure-functions/functions-run-local) (v4.x)
- Visual Studio Code with Azure Functions extension

### Setup & Run Locally
1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Copy `local.settings.json.example` to `local.settings.json` and fill in your credentials:
   ```bash
   cp local.settings.json.example local.settings.json
   ```
3. Start the local Azure Functions runtime:
   ```bash
   npm start
   ```
4. Test the endpoint locally:
   ```text
   http://localhost:7071/api/TriggerPipeline?Key=dyVks34j5lPcdTkE&RequestID=TEST01&ReportID=REP01&StartDate=2026-08-01&EndDate=2026-08-31
   ```
