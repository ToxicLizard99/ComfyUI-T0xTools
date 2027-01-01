"""Windows' own folder window and file manager, called from Python through ctypes: no other program is started for it.
Only for Windows; on other systems `available` is False."""
import os
import sys

available = sys.platform == "win32"

if available:
    import ctypes
    from ctypes import wintypes

    _HRESULT = ctypes.c_long
    _CANCELLED = -2147023673  # 0x800704C7: the window was closed without picking
    _PICK_FOLDERS, _REAL_FOLDERS = 0x20, 0x40
    _FULL_PATH = 0x80058000

    class _GUID(ctypes.Structure):
        _fields_ = [("a", wintypes.DWORD), ("b", wintypes.WORD), ("c", wintypes.WORD), ("d", ctypes.c_ubyte * 8)]

    _ole, _shell, _user = (ctypes.WinDLL(n, use_last_error=True) for n in ("ole32", "shell32", "user32"))
    _P = ctypes.c_void_p
    _ole.CLSIDFromString.argtypes = [wintypes.LPCWSTR, ctypes.POINTER(_GUID)]
    _ole.CoInitializeEx.argtypes = [_P, wintypes.DWORD]
    _ole.CoInitializeEx.restype = _HRESULT
    _ole.CoCreateInstance.argtypes = [ctypes.POINTER(_GUID), _P, wintypes.DWORD, ctypes.POINTER(_GUID), ctypes.POINTER(_P)]
    _ole.CoCreateInstance.restype = _HRESULT
    _ole.CoTaskMemFree.argtypes = [_P]
    _shell.SHCreateItemFromParsingName.argtypes = [wintypes.LPCWSTR, _P, ctypes.POINTER(_GUID), ctypes.POINTER(_P)]
    _shell.SHCreateItemFromParsingName.restype = _HRESULT
    _shell.ILCreateFromPathW.argtypes = [wintypes.LPCWSTR]
    _shell.ILCreateFromPathW.restype = _P
    _shell.ILFree.argtypes = [_P]
    _shell.SHOpenFolderAndSelectItems.argtypes = [_P, wintypes.UINT, _P, wintypes.DWORD]
    _shell.SHOpenFolderAndSelectItems.restype = _HRESULT
    _user.CreateWindowExW.argtypes = [wintypes.DWORD, wintypes.LPCWSTR, wintypes.LPCWSTR, wintypes.DWORD] + [ctypes.c_int] * 4 + [_P] * 4
    _user.CreateWindowExW.restype = _P
    _user.DestroyWindow.argtypes = [_P]

    def _guid(text):
        g = _GUID()
        _ole.CLSIDFromString(text, ctypes.byref(g))
        return g

    def _call(obj, index, types, *args):
        """Calls method number `index` of a COM object."""
        table = ctypes.cast(obj, ctypes.POINTER(ctypes.POINTER(_P))).contents
        return ctypes.WINFUNCTYPE(_HRESULT, _P, *types)(table[index])(obj, *args)

    def _check(result):
        if result < 0:
            raise OSError(f"Windows error 0x{result & 0xFFFFFFFF:08X}")

    class _Com:
        """COM for this thread, for as long as it is needed."""
        def __enter__(self):
            self.result = _ole.CoInitializeEx(None, 2)

        def __exit__(self, *_):
            if self.result >= 0:
                _ole.CoUninitialize()

    def pick_folder(start, title):
        """Shows Windows' folder window, in front, starting in `start`. The picked folder's path, or "" if it was closed.
        Blocks until then, so call it from a worker thread."""
        item_id = _guid("{43826D1E-E718-42EE-BC55-A1E261C37BFE}")
        dialog, item, picked, text = _P(), _P(), _P(), _P()
        with _Com():
            # an invisible window that stays on top, so the folder window opens in front of the browser
            owner = _user.CreateWindowExW(0x88, "STATIC", "", 0x80000000, 0, 0, 0, 0, None, None, None, None)
            try:
                _check(_ole.CoCreateInstance(ctypes.byref(_guid("{DC1C5A9C-E88A-4DDE-A5A1-60F82A20AEF7}")), None, 1,
                                             ctypes.byref(_guid("{D57C7288-D4AD-4768-BE02-9D969532D960}")), ctypes.byref(dialog)))
                _check(_call(dialog, 9, [wintypes.DWORD], _PICK_FOLDERS | _REAL_FOLDERS))
                _check(_call(dialog, 17, [wintypes.LPCWSTR], title))
                if _shell.SHCreateItemFromParsingName(start, None, ctypes.byref(item_id), ctypes.byref(item)) >= 0:
                    _call(dialog, 12, [_P], item)
                result = _call(dialog, 3, [_P], owner)
                if result == _CANCELLED:
                    return ""
                _check(result)
                _check(_call(dialog, 20, [ctypes.POINTER(_P)], ctypes.byref(picked)))
                _check(_call(picked, 5, [wintypes.DWORD, ctypes.POINTER(_P)], _FULL_PATH, ctypes.byref(text)))
                return ctypes.wstring_at(text.value)
            finally:
                if text:
                    _ole.CoTaskMemFree(text)
                for obj in (picked, item, dialog):
                    if obj:
                        _call(obj, 2, [])  # Release
                if owner:
                    _user.DestroyWindow(owner)

    def show(path, select=False):
        """Opens a folder, or a file's folder with the file selected."""
        path = os.path.normpath(path)
        if not select:
            os.startfile(path)
            return
        with _Com():
            ids = _shell.ILCreateFromPathW(path)
            if not ids:
                raise OSError("that file is no longer there")
            try:
                _check(_shell.SHOpenFolderAndSelectItems(ids, 0, None, 0))
            finally:
                _shell.ILFree(ids)
