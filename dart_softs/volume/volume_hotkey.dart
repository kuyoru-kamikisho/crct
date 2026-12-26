import 'dart:ffi';
import 'package:ffi/ffi.dart';
import 'package:win32/win32.dart';

const int _vkVolumeDown = 0xAE;
const int _vkVolumeUp = 0xAF;
const int _keyEventKeyUp = 0x0002;
const int _vkMenu = 0x12;

int? _hookHandle;

final Pointer<NativeFunction<HOOKPROC>> _keyboardProc =
    Pointer.fromFunction<HOOKPROC>(_keyboardCallback, 0);

final void Function(int, int, int, int) _keybdEvent =
    DynamicLibrary.open('user32.dll').lookupFunction<
      Void Function(Uint8, Uint8, Uint32, IntPtr),
      void Function(int, int, int, int)
    >('keybd_event');

void main() {
  final pNull = nullptr;

  final hMod = GetModuleHandle(pNull);

  final hookResult = SetWindowsHookEx(WH_KEYBOARD_LL, _keyboardProc, hMod, 0);

  if (hookResult == 0) {
    print('键盘钩子注册失败，GetLastError: ${GetLastError()}');
    return;
  }
  _hookHandle = hookResult;

  print('音量控制程序运行中');
  print('Alt + ↑：增加音量');
  print('Alt + ↓：降低音量');
  print('按 Ctrl+C 退出');

  final msg = calloc<MSG>();
  try {
    int ret;
    while ((ret = GetMessage(msg, 0, 0, 0)) != 0) {
      if (ret == -1) {
        print('GetMessage 错误：${GetLastError()}');
        break;
      }
      TranslateMessage(msg);
      DispatchMessage(msg);
    }
  } finally {
    if (_hookHandle != null) {
      UnhookWindowsHookEx(_hookHandle!);
      _hookHandle = null;
    }
    calloc.free(msg);
  }
}

int _keyboardCallback(int nCode, int wParam, int lParam) {
  if (nCode >= 0 && (wParam == WM_KEYDOWN || wParam == WM_SYSKEYDOWN)) {
    final keyboard = Pointer<KBDLLHOOKSTRUCT>.fromAddress(lParam).ref;
    final vk = keyboard.vkCode;

    final altPressed = (GetAsyncKeyState(_vkMenu) & 0x8000) != 0;
    if (altPressed) {
      if (vk == VK_UP) {
        _changeVolume(true);
      } else if (vk == VK_DOWN) {
        _changeVolume(false);
      }
    }
  }
  return CallNextHookEx(_hookHandle ?? 0, nCode, wParam, lParam);
}

void _changeVolume(bool increase) {
  final vk = increase ? _vkVolumeUp : _vkVolumeDown;
  _keybdEvent(vk, 0, 0, 0);
  _keybdEvent(vk, 0, _keyEventKeyUp, 0);
}
