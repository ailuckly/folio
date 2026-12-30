; The original project's app is called Folio, too: this one is installed into a folder of its own beside it.
!ifdef APP_FILENAME
  !undef APP_FILENAME
!endif
!define APP_FILENAME "folio-ailuckly"

; Folio is offered under "Open with" for these files. (electron-builder's own fileAssociations would make it the default
; for them, and take PDFs away from the reader's usual program.)
!macro folioOffer EXT
  WriteRegNone SHELL_CONTEXT "Software\Classes\.${EXT}\OpenWithProgids" "Ailuckly.Folio.Book"
!macroend
!macro folioWithdraw EXT
  DeleteRegValue SHELL_CONTEXT "Software\Classes\.${EXT}\OpenWithProgids" "Ailuckly.Folio.Book"
!macroend

!macro folioTell ; Explorer hears of it (SHCNE_ASSOCCHANGED)
  System::Call "shell32::SHChangeNotify(i 0x08000000, i 0x1000, p 0, p 0)"
!macroend

!macro customInstall
  WriteRegStr SHELL_CONTEXT "Software\Classes\Ailuckly.Folio.Book" "" "Book"
  WriteRegStr SHELL_CONTEXT "Software\Classes\Ailuckly.Folio.Book\DefaultIcon" "" "$appExe,0"
  WriteRegStr SHELL_CONTEXT "Software\Classes\Ailuckly.Folio.Book\shell\open\command" "" '"$appExe" "%1"'
  !insertmacro folioOffer "pdf"
  !insertmacro folioOffer "epub"
  !insertmacro folioOffer "txt"
  !insertmacro folioOffer "md"
  !insertmacro folioTell
!macroend

!macro customUnInstall
  !insertmacro folioWithdraw "pdf"
  !insertmacro folioWithdraw "epub"
  !insertmacro folioWithdraw "txt"
  !insertmacro folioWithdraw "md"
  DeleteRegKey SHELL_CONTEXT "Software\Classes\Ailuckly.Folio.Book"
  !insertmacro folioTell
!macroend
