!macro customCheckAppRunning
  nsExec::Exec 'taskkill /F /IM "Tinsel.exe"'
  Pop $0
  Sleep 400
!macroend
