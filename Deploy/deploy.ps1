Write-Host "Script Path: $PSScriptRoot"

Set-Location $PSScriptRoot

Write-Host "Current Directory: $(Get-Location)"
Write-Host ""

Write-Host "Files:"
Get-ChildItem | Format-Table Name

Write-Host ""

$publishProfile = "fabric-trigger-api.PublishSettings"
$zipFile = "FabricTrigger.zip"

if (!(Test-Path $publishProfile)) {
    Write-Host "Publish profile not found!" -ForegroundColor Red
    exit
}

if (!(Test-Path $zipFile)) {
    Write-Host "function.zip not found!" -ForegroundColor Red
    exit
}

# Read publish profile XML
[xml]$xml = Get-Content $publishProfile

# Find ZipDeploy profile
$profile = $xml.publishData.publishProfile |
    Where-Object { $_.publishMethod -eq "ZipDeploy" } |
    Select-Object -First 1

if ($null -eq $profile) {
    Write-Host "ZipDeploy profile not found." -ForegroundColor Red
    exit
}

$username = $profile.userName
$password = $profile.userPWD

# Kudu URL
$publishUrl = $profile.publishUrl.Replace(":443", "")
$kuduUrl = "https://$publishUrl/api/zipdeploy"

Write-Host "Deploy URL:"
Write-Host $kuduUrl

# Create Basic Authentication Header
$pair = "$username`:$password"
$bytes = [System.Text.Encoding]::ASCII.GetBytes($pair)
$base64 = [Convert]::ToBase64String($bytes)

$headers = @{
    Authorization = "Basic $base64"
}

try {

    $response = Invoke-WebRequest `
        -Uri $kuduUrl `
        -Method POST `
        -InFile $zipFile `
        -ContentType "application/zip" `
        -Headers $headers `
        -UseBasicParsing

    Write-Host ""
    Write-Host "Deployment Request Sent" -ForegroundColor Green

    Write-Host "HTTP Status:"
    Write-Host $response.StatusCode

    Write-Host "Response:"
    Write-Host $response.Content

}
catch {
    Write-Host ""
    Write-Host "Deployment Failed" -ForegroundColor Red
    Write-Host $_.Exception.Message
}