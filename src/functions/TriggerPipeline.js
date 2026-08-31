const { app } = require("@azure/functions");
const axios = require("axios");

app.http("TriggerPipeline", {
  methods: ["GET", "POST"],
  authLevel: "anonymous", //function | anonymous

  handler: async (request, context) => {
    const Key = request.query.get("Key");
    const RequestID = request.query.get("RequestID");
    const ReportID = request.query.get("ReportID");
    const StartDate = request.query.get("StartDate");
    const EndDate = request.query.get("EndDate");

    const requiredFields = [
      { name: "Key", value: Key },
      { name: "RequestID", value: RequestID },
      { name: "ReportID", value: ReportID },
      { name: "StartDate", value: StartDate },
      { name: "EndDate", value: EndDate },
    ];

    const missingFields = requiredFields
      .filter(({ value }) => value === null || String(value).trim() === "")
      .map(({ name }) => name);

    context.log("parameter Key : " + Key);
    context.log("parameter RequestID : " + RequestID);
    context.log("parameter ReportID : " + ReportID);
    context.log("parameter StartDate : " + StartDate);
    context.log("parameter EndDate : " + EndDate);

    if (missingFields.length > 0) {
      return {
        status: 400,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
        },
        body: `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Fabric Pipeline</title>

<style>

body{
    font-family:Segoe UI,Arial;
    background:#f5f5f5;
    margin:40px;
}

.card{
    max-width:700px;
    margin:auto;
    background:white;
    border-radius:10px;
    padding:30px;
    box-shadow:0 2px 12px rgba(0,0,0,.15);
}

.error{
    color:#D13438;
    font-size:30px;
    font-weight:bold;
}

#countdown{
    margin-top:25px;
    color:#666;
    font-size:14px;
    text-align:center;
}

</style>

</head>

<body>

<div class="card">

<div class="error">
❌ Invalid Request
</div>

<p>
Please return to the application and try again.
</p>

<div id="countdown">
This window will close in <span id="sec">3</span> seconds...
</div>

</div>

<script>

const removeKeyFromUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("Key");
    window.history.replaceState(null, "", url.toString());
};

removeKeyFromUrl();

let sec = 3;

const timer = setInterval(() => {

    sec--;

    document.getElementById("sec").textContent = sec;

    if(sec <= 0){

        clearInterval(timer);

        window.close();

        setTimeout(() => {

            if(!window.closed){

                document.getElementById("countdown").innerHTML =
                    "Unable to close this tab automatically.<br>Please close this tab manually.";

            }

        }, 500);

    }

},1000);

</script>

</body>
</html>
`,
      };
    }

    if (!Key || Key !== "dyVks34j5lPcdTkE") {
      return {
        status: 400,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
        },
        body: `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Fabric Pipeline</title>

<style>

body{
    font-family:Segoe UI,Arial;
    background:#f5f5f5;
    margin:40px;
}

.card{
    max-width:700px;
    margin:auto;
    background:white;
    border-radius:10px;
    padding:30px;
    box-shadow:0 2px 12px rgba(0,0,0,.15);
}

.error{
    color:#D13438;
    font-size:30px;
    font-weight:bold;
}

#countdown{
    margin-top:25px;
    color:#666;
    font-size:14px;
    text-align:center;
}

</style>

</head>

<body>

<div class="card">

<div class="error">
❌ Invalid Request
</div>

<p>
Return to application to try again.
</p>

<div id="countdown">
This window will close in <span id="sec">3</span> seconds...
</div>

</div>

<script>

const removeKeyFromUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("Key");
    window.history.replaceState(null, "", url.toString());
};

removeKeyFromUrl();

let sec = 3;

const timer = setInterval(() => {

    sec--;

    document.getElementById("sec").textContent = sec;

    if(sec <= 0){

        clearInterval(timer);

        window.close();

        setTimeout(() => {

            if(!window.closed){

                document.getElementById("countdown").innerHTML =
                    "Unable to close this tab automatically.<br>Please close this tab manually.";

            }

        }, 500);

    }

},1000);

</script>

</body>
</html>
`,
      };
    }

    const tenantId = process.env.TENANT_ID;
    const clientId = process.env.CLIENT_ID;
    const clientSecret = process.env.CLIENT_SECRET;

    const workspaceId = process.env.WORKSPACE_ID;
    const pipelineId = process.env.PIPELINE_ID;

    try {
      //---------------------------------
      // Get Access Token
      //---------------------------------

      context.log("===== START =====");

      context.log("Tenant:", tenantId);
      context.log("Client:", clientId);
      context.log("Workspace:", workspaceId);
      context.log("Pipeline:", pipelineId);

      context.log("Getting Token...");

      const tokenResponse = await axios.post(
        `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
        new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: "client_credentials",
          scope: "https://api.fabric.microsoft.com/.default",
        }),
        {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
        },
      );

      const token = tokenResponse.data.access_token;

      context.log("Getting Token Success...");
      context.log("Token:", token);
      //---------------------------------
      // Trigger Pipeline
      //---------------------------------

      await axios.post(
        `https://api.fabric.microsoft.com/v1/workspaces/${workspaceId}/items/${pipelineId}/jobs/instances?jobType=Pipeline`,
        {
          executionData: {
            parameters: {
              RequestID: RequestID,
              ReportID: ReportID,
              StartDate: StartDate,
              EndDate: EndDate,
            },
          },
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      return {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
        },
        body: `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Fabric Pipeline</title>

<style>

body{
    font-family:Segoe UI,Arial;
    background:#f5f5f5;
    margin:40px;
}

.card{
    max-width:700px;
    margin:auto;
    background:white;
    border-radius:10px;
    padding:30px;
    box-shadow:0 2px 12px rgba(0,0,0,.15);
}

.success{
    color:#107C10;
    font-size:30px;
    font-weight:bold;
}

table{
    width:100%;
    margin-top:20px;
}

td{
    padding:8px;
}

#countdown{
    margin-top:25px;
    color:#666;
    font-size:14px;
    text-align:center;
}

</style>

</head>

<body>

<div class="card">

<div class="success">
✅ Pipeline Triggered
</div>

<p>
Your Fabric Pipeline has been started successfully.
</p>

<table>

<tr>
<td><b>Request ID</b></td>
<td>${RequestID}</td>
</tr>

<tr>
<td><b>Report ID</b></td>
<td>${ReportID}</td>
</tr>

<tr>
<td><b>Start Date</b></td>
<td>${StartDate}</td>
</tr>

<tr>
<td><b>End Date</b></td>
<td>${EndDate}</td>
</tr>

<tr>
<td><b>Time</b></td>
<td>${new Date().toLocaleString()}</td>
</tr>

</table>

<div id="countdown">
This window will close in <span id="sec">3</span> seconds...
</div>

</div>

<script>

const removeKeyFromUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("Key");
    window.history.replaceState(null, "", url.toString());
};

removeKeyFromUrl();

let sec = 3;

const timer = setInterval(() => {

    sec--;

    document.getElementById("sec").textContent = sec;

    if(sec <= 0){

        clearInterval(timer);

        // พยายามปิดหน้าต่าง
        window.close();

        // Browser บางตัวจะไม่ยอมปิด
        setTimeout(() => {

            if(!window.closed){

                document.getElementById("countdown").innerHTML =
                    "Unable to close this tab automatically.<br>Please close this tab manually.";

            }

        }, 500);

    }

},1000);

</script>

</body>
</html>
`,
      };
    } catch (err) {
      context.error(err.response?.data || err.message);

      return {
        status: 500,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
        },
        body: `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Fabric Pipeline</title>

<style>

body{
    font-family:Segoe UI,Arial;
    background:#f5f5f5;
    margin:40px;
}

.card{
    max-width:700px;
    margin:auto;
    background:white;
    border-radius:10px;
    padding:30px;
    box-shadow:0 2px 12px rgba(0,0,0,.15);
}

.error{
    color:#D13438;
    font-size:30px;
    font-weight:bold;
}

pre{
    margin-top:20px;
    background:#f8f8f8;
    padding:15px;
    border-radius:6px;
    overflow:auto;
    white-space:pre-wrap;
    word-break:break-word;
}

#countdown{
    margin-top:25px;
    color:#666;
    font-size:14px;
    text-align:center;
}

</style>

</head>

<body>

<div class="card">

<div class="error">
❌ Pipeline Failed
</div>

<p>
The Fabric Pipeline could not be started.
</p>

<pre>
${JSON.stringify(err.response?.data, null, 2)}
</pre>

<div id="countdown">
This window will close in <span id="sec">3</span> seconds...
</div>

</div>

<script>

const removeKeyFromUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("Key");
    window.history.replaceState(null, "", url.toString());
};

removeKeyFromUrl();

let sec = 3;

const timer = setInterval(() => {

    sec--;

    document.getElementById("sec").textContent = sec;

    if(sec <= 0){

        clearInterval(timer);

        // พยายามปิดหน้าต่าง
        window.close();

        // ถ้าปิดไม่ได้ ให้แจ้งผู้ใช้
        setTimeout(() => {

            if(!window.closed){

                document.getElementById("countdown").innerHTML =
                    "Unable to close this tab automatically.<br>Please close this tab manually.";

            }

        }, 500);

    }

}, 1000);

</script>

</body>
</html>
`,
      };
    }
  },
});


/*
      return {
        status: 200,
        jsonBody: {
          success: true,
          message: "Pipeline Triggered",
        },
      };
    } catch (err) {
      context.error(err.response?.data || err.message);

      return {
        status: 500,
        jsonBody: err.response?.data || {
          error: err.message,
        },
      };
    }
*/