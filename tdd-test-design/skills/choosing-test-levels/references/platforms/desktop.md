# Desktop apps

Covers Windows (WPF, WinForms, WinUI), Electron, Qt and macOS AppKit. For Mac apps written in Swift, also read `apple.md`.

## Shared strategy

Desktop UI automation is slow and brittle, so keep most behavior out of the UI:
- **MVVM / MVP / presenter:** test view models and presenters as plain unit tests. Commands, validation, enable/disable state and dirty tracking all live there.
- **State machines** for documents, connections and wizards (see `designing-test-cases` → state-transitions).
- **File and OS access** behind interfaces, tested in integration tests against a temp directory.
- **A few UI tests** per critical flow, to prove the wiring.

## Per technology

| Tech | Unit | UI automation | Notes |
|---|---|---|---|
| WPF / WinForms / WinUI (.NET) | xUnit, NUnit, MSTest on view models and services | Appium with the **NovaWindows** driver (WinAppDriver is unmaintained), or FlaUI (UI Automation) | Find elements by `AutomationId`. Run UI tests on an interactive desktop session in CI |
| Electron | Vitest or Jest for main-process and renderer logic | **Playwright `_electron.launch()`** (experimental; `firstWindow()`, `evaluate()` in main) | Native dialogs aren't intercepted. Stub `dialog.showOpenDialog` from the main process. Test IPC handlers as functions |
| Qt (C++ / QML) | **Qt Test** (`QCOMPARE`, `QVERIFY`, data-driven `_data()` functions) | `QTest::mouseClick` / `keyClick` on widgets; Qt Quick Test for QML; Squish (commercial) | `QSignalSpy` to assert signals. `init()` and `cleanup()` run around every test |
| macOS AppKit | XCTest or Swift Testing | XCUITest for macOS | Menus, multiple windows and the sandbox all affect tests |

## RED example (view model, C# xUnit)

```csharp
[Fact]
public void Closing_dirty_document_asks_to_save()
{
    var vm = new EditorViewModel(new FakeFileSystem());
    vm.Text = "edited";
    var result = vm.RequestClose();
    Assert.Equal(CloseDecision.AskToSave, result);
}
```

## Desktop-specific cases to consider

Unsaved changes on close or quit, multiple windows and documents, file locked or read-only or on a network drive, very long paths, high DPI and scaling, multiple monitors, keyboard shortcuts and accessibility (UI Automation / AX names), OS dark mode, crash recovery and autosave, installer and upgrade preserving settings, sleep and resume.
