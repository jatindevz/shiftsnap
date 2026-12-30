"""Smoke-test the release build on a new, disposable Android emulator."""
import os
import re
import subprocess
import time
import xml.etree.ElementTree as xml
from pathlib import Path

SERIAL = os.getenv("ANDROID_SERIAL", "emulator-5580")
PACKAGE = "app.shiftsnap.planner"
if not SERIAL.startswith("emulator-"):
    raise RuntimeError("Use a disposable emulator, not a physical phone.")


def adb(*args, raw=False):
    data = subprocess.check_output(["adb", "-s", SERIAL, *map(str, args)], timeout=70)
    return data if raw else data.decode(errors="replace").strip()


def shell(*args):
    return adb("shell", *args)


def ui():
    for _ in range(5):
        try:
            output = adb("exec-out", "uiautomator", "dump", "/dev/tty")
            if "<hierarchy" in output:
                return xml.fromstring(output[output.index("<hierarchy"):output.index("</hierarchy>")+12])
        except (xml.ParseError, ValueError, subprocess.CalledProcessError):
            pass
        time.sleep(1)
    raise RuntimeError("Could not get a screen hierarchy")


def labels(tree):
    return [(n.get("content-desc") or n.get("text"), n.get("bounds")) for n in tree.iter("node")
            if n.get("content-desc") or n.get("text")]


def shot(name):
    dest = Path("test-results")
    dest.mkdir(exist_ok=True)
    (dest / (name + ".png")).write_bytes(adb("exec-out", "screencap", "-p", raw=True))


def tap(label, scroll=0):
    for i in range(scroll+1):
        buttons = labels(ui())
        for text, bounds in sorted(buttons, key=lambda item: item[0] != label):
            if text == label or label.lower() in text.lower():
                x, y, r, b = map(int, re.findall(r"\d+", bounds))
                if b-y < 18:
                    continue
                shell("input", "tap", (x+r)//2, (y+b)//2)
                time.sleep(.55)
                return
        if i < scroll:
            w, h = map(int, re.findall(r"(\d+)x(\d+)", shell("wm", "size"))[-1])
            shell("input", "swipe", w//2, int(h*.78), w//2, int(h*.27), 440)
            time.sleep(.65)
    raise AssertionError((label, buttons))


def expect(label):
    for _ in range(4):
        screen = labels(ui())
        if any(label.lower() in text.lower() for text,_ in screen):
            return
        time.sleep(.7)
    raise AssertionError((label, screen))


def launch():
    shell("am", "start", "-W", "-n", PACKAGE+"/.MainActivity")
    time.sleep(2)


def run():
    if "package:"+PACKAGE in shell("pm", "list", "packages", PACKAGE).splitlines():
        raise RuntimeError("App already installed. Start a fresh emulator to avoid touching saved data.")
    print(adb("install", "artifacts/ShiftSnap.apk"))
    for name in ["roster.png", "roster.pdf","roster.xlsx"]:
        path = "/sdcard/Download/"+name
        adb("push", "samples/"+name, path)
        shell("am", "broadcast", "-a", "android.intent.action.MEDIA_SCANNER_SCAN_FILE", "-d", "file://"+path)
    launch()
    expect("Import roster")
    shot("android-home")
    print("Native launch OK")
    check_rosters(["roster.pdf", "roster.xlsx", "roster.png"])


def check_rosters(names):
    for name in names:
        tap("Import roster")
        tap("Choose file")
        time.sleep(1)
        if not any(item[0] == name for item in labels(ui())):
            tap("Show roots")
            tap("Downloads")
        tap(name, 2)
        time.sleep(1.5)
        expect("Asha")
        tap("Asha")
        expect("22:00")
        shot("android-"+name.split(".")[1])
        print(name, "recognized")
        if name != "roster.png":
            tap("Back")
    check_save()


def check_save():
    tap("Confirm roster review", 3)
    tap("Save 7 changes", 2)
    expect("Today")
    shot("android-calendar")
    tap("Home")
    expect("Edit shift")
    shell("am", "force-stop", PACKAGE)
    launch()
    expect("Edit shift")
    shot("android-schedule")
    print("SQLite relaunch OK")
    tap("More")
    tap("Change history")
    expect("Image scan")
    tap("Undo this edit", 2)
    tap("Back")
    tap("Home")
    expect("Try a sample roster")
    print("Undo OK")
    check_alerts()


def toggle_reminders():
    for node in ui().iter("node"):
        if node.get("content-desc") == "Shift reminders" and node.get("checkable") == "true":
            x, y, r, b = map(int, re.findall(r"\d+", node.get("bounds")))
            shell("input", "tap", (x+r)//2, (y+b)//2)
            time.sleep(1)
            return
    raise AssertionError("Reminder switch missing")


def check_alerts():
    # The sample always starts today, including on the last day of the week.
    tap("Try a sample roster")
    tap("Asha")
    tap("Confirm roster review", 3)
    tap("Save 7 changes", 2)
    tap("Home")
    tap("Reminders")
    toggle_reminders()
    if any(value.lower() == "allow" for value, _ in labels(ui())):
        tap("Allow")
    expect("Upcoming")
    shot("android-reminders")
    alarms = shell("dumpsys", "alarm")
    assert PACKAGE in alarms, "No alarms registered for ShiftSnap"
    print("Upcoming reminders registered with Android")
    toggle_reminders()
    assert any(node.get("content-desc") == "Shift reminders" and node.get("checked") == "false"
               for node in ui().iter("node")), "Switch did not turn off"
    tap("Back")


if __name__ == "__main__":
    try:
        run()
    except Exception:
        shot("android-failure")
        raise
