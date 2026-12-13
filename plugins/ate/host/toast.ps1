# ATE's pop-up: one Windows toast with no module (no BurntToast). Windows PowerShell 5.1 only: it loads
# the WinRT types ToastNotificationManager and XmlDocument and raises the toast under the AppUserModelID of the
# Windows PowerShell Start-menu shortcut (a desktop app needs a Start shortcut with an AppUserModelID: Microsoft Learn,
# ToastNotificationManager.CreateToastNotifier). Exit 0 means Show() returned, not that the toast was seen.
param(
  [string]$Title = 'ATE pop-up probe B',
  [string]$Text = 'If you can see this, tell the chat that B showed.'
)
$ErrorActionPreference = 'Stop'
$appId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
[void][Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
[void][Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime]
$t = [System.Security.SecurityElement]::Escape($Title)
$b = [System.Security.SecurityElement]::Escape($Text)
$xml = New-Object Windows.Data.Xml.Dom.XmlDocument
$xml.LoadXml("<toast><visual><binding template=""ToastGeneric""><text>$t</text><text>$b</text></binding></visual></toast>")
$toast = New-Object Windows.UI.Notifications.ToastNotification $xml
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($appId).Show($toast)
Write-Output "show returned; appId $appId; PowerShell $($PSVersionTable.PSVersion)"
