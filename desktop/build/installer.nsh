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

  ; A file that something holds for a moment (a virus scanner looking at a new program, say) would be left behind: tried again
  ; for up to ten seconds. (An update moves the files away in its own manner, and puts them back if it can't.)
  ${ifNot} ${isUpdated}
    Push $R1
    SetOutPath $TEMP
    ${For} $R1 1 40
      ClearErrors
      RMDir /r $INSTDIR
      ${ifNot} ${Errors}
        ${Break}
      ${endIf}
      Sleep 250
    ${Next}
    Pop $R1
  ${endIf}
!macroend
